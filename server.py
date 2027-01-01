"""Optional Nox companion, loopback-only, standard library. Not production cloud hosting."""
import base64, hashlib, hmac, http.cookies, json, os, re, secrets, sqlite3, time, urllib.request, sys
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import jobs, connectors, oauth, urllib.parse, threading, artifacts
ROOT=Path(__file__).resolve().parent
DEFAULT_DB=(Path(os.environ.get('LOCALAPPDATA',str(Path.home()))) / 'Nox' / 'nox-private.sqlite3') if getattr(sys,'frozen',False) else ROOT/'nox-private.sqlite3'
DB=Path(os.environ.get('NOX_DB',str(DEFAULT_DB)))
PORT=int(os.environ.get('NOX_PORT','8765'))
MAX=32_000_000
AUTH_LOCK=threading.Lock(); AUTH_ATTEMPTS=[]
def auth_limit():
    now=time.monotonic()
    with AUTH_LOCK:
        AUTH_ATTEMPTS[:]=[t for t in AUTH_ATTEMPTS if now-t<60]
        need(len(AUTH_ATTEMPTS)<30,'Too many sign-in attempts. Try again in one minute.',429);AUTH_ATTEMPTS.append(now)
class APIError(Exception):
    def __init__(self,message,status=400): super().__init__(message); self.status=status

class ClosingConnection(sqlite3.Connection):
    def __exit__(self,*args):
        try:return super().__exit__(*args)
        finally:self.close()

def conn():
    c=sqlite3.connect(DB,timeout=10,factory=ClosingConnection);c.row_factory=sqlite3.Row;c.execute('PRAGMA foreign_keys=ON');return c

def init():
    DB.parent.mkdir(parents=True,exist_ok=True)
    with conn() as c:
        c.executescript('''CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, salt TEXT, digest TEXT);
        CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user TEXT REFERENCES users(id), expires INTEGER);
        CREATE TABLE IF NOT EXISTS snapshots(user TEXT REFERENCES users(id),space TEXT,data TEXT,PRIMARY KEY(user,space));
        CREATE TABLE IF NOT EXISTS teams(id TEXT PRIMARY KEY,name TEXT,note TEXT DEFAULT '');
        CREATE TABLE IF NOT EXISTS members(team TEXT REFERENCES teams(id),user TEXT REFERENCES users(id),role TEXT,PRIMARY KEY(team,user));
        CREATE TABLE IF NOT EXISTS invites(code TEXT PRIMARY KEY,team TEXT REFERENCES teams(id),expires INTEGER);''')
        cols={r['name'] for r in c.execute('PRAGMA table_info(snapshots)')}
        if 'revision' not in cols:c.execute('ALTER TABLE snapshots ADD COLUMN revision INTEGER NOT NULL DEFAULT 1')
        team_cols={r['name'] for r in c.execute('PRAGMA table_info(teams)')}
        if 'revision' not in team_cols:c.execute('ALTER TABLE teams ADD COLUMN revision INTEGER NOT NULL DEFAULT 0')
        if 'updated_by' not in team_cols:c.execute('ALTER TABLE teams ADD COLUMN updated_by TEXT')
        c.execute("CREATE TABLE IF NOT EXISTS workspace_notes(user TEXT REFERENCES users(id),space TEXT,note TEXT NOT NULL,revision INTEGER NOT NULL,PRIMARY KEY(user,space))")
        c.execute("CREATE TABLE IF NOT EXISTS vault_records(user TEXT REFERENCES users(id),space TEXT,id TEXT,kind TEXT,name TEXT,content TEXT,revision INTEGER NOT NULL,PRIMARY KEY(user,space,id))")
        jobs.init(c)
    try: DB.chmod(0o600)
    except OSError: pass

def digest(password,salt): return hashlib.pbkdf2_hmac('sha256',password.encode(),bytes.fromhex(salt),600000).hex()
def hash_token(s):return hashlib.sha256(s.encode()).hexdigest()
def need(ok,msg='Invalid request',status=400):
    if not ok:raise APIError(msg,status)
def string(b,k,limit=6000):
    v=b.get(k,'');need(isinstance(v,str) and len(v)<=limit,'Invalid '+k);return v

def identity(c,user,password,register=False):
    user=user.strip().lower();need(re.fullmatch(r'[a-z0-9_.-]{3,40}',user),'Account name must be 3–40 letters, numbers, dots, underscores or dashes')
    need(12<=len(password)<=200,'Password must be 12–200 characters')
    if register:
        salt=secrets.token_hex(16)
        try:c.execute('INSERT INTO users VALUES(?,?,?)',(user,salt,digest(password,salt)))
        except sqlite3.IntegrityError:raise APIError('Account already exists',409)
    else:
        row=c.execute('SELECT salt,digest FROM users WHERE id=?',(user,)).fetchone()
        computed=digest(password,row['salt'] if row else '0'*32)
        need(row and hmac.compare_digest(computed,row['digest']),'Incorrect account or password',401)
    token=secrets.token_urlsafe(32);c.execute('DELETE FROM sessions WHERE expires<?',(int(time.time()),));c.execute('INSERT INTO sessions VALUES(?,?,?)',(hash_token(token),user,int(time.time())+86400));return user,token

def actor(c,token):
    row=c.execute('SELECT user FROM sessions WHERE token=? AND expires>?',(hash_token(token),int(time.time()))).fetchone();need(row,'Sign in first',401);return row['user']

def role(c,user,team):
    row=c.execute('SELECT role FROM members WHERE team=? AND user=?',(team,user)).fetchone();need(row,'Team access denied',403);return row['role']

def operation(c,user,path,b):
    if path.startswith('connectors/'):return connectors.operation(user,path,b,need)
    if path.startswith('jobs/'):return jobs.operation(c,user,path,b,need,string)
    if path=='artifact/export':
        need(b.get('user')==user,'Account changed',409)
        need(len(json.dumps(b.get('spec'),ensure_ascii=True))<=1_000_000,'Artifact data too large',413)
        try:return artifacts.build(b.get('kind'),b.get('spec'))
        except ImportError:raise APIError('Install optional Office export dependencies from requirements-office.txt',503)
        except ValueError as e:raise APIError(str(e))
    if path=='account/status':return {'user':user,'reason_configured':bool(os.environ.get('NOX_REASON_MODEL')),'fast_configured':bool(os.environ.get('NOX_FAST_MODEL')),'vision_configured':bool(os.environ.get('NOX_VISION_MODEL')),'image_configured':os.environ.get('NOX_SD_ENABLED')=='1'}
    if path.startswith('vault/'):
        space=b.get('space');need(space in ('Personal','Business'),'Invalid workspace');need(b.get('user')==user,'Account changed',409)
        if path=='vault/list':return {'records':[dict(x) for x in c.execute('SELECT id,kind,name,revision FROM vault_records WHERE user=? AND space=? ORDER BY name,id',(user,space))]}
        rid=string(b,'id',40);need(re.fullmatch(r'[a-f0-9]{24}',rid),'Invalid record ID')
        if path=='vault/get':
            row=c.execute('SELECT id,kind,name,content,revision FROM vault_records WHERE user=? AND space=? AND id=?',(user,space,rid)).fetchone();need(row,'Record not found',404);return dict(row)
        rev=b.get('revision');need(type(rev) is int and rev>=0,'Invalid revision');c.execute('BEGIN IMMEDIATE')
        row=c.execute('SELECT revision FROM vault_records WHERE user=? AND space=? AND id=?',(user,space,rid)).fetchone()
        need(rev==(row['revision'] if row else 0),'Record changed elsewhere',409)
        if path=='vault/delete':
            need(row,'Record not found',404);c.execute('DELETE FROM vault_records WHERE user=? AND space=? AND id=?',(user,space,rid));return {'deleted':True}
        if path=='vault/save':
            kind=b.get('kind');need(kind in ('chat','file'),'Invalid record type');name=string(b,'name',120).strip();need(name,'Name required');content=string(b,'content',500000)
            if kind=='chat':
                turns=json.loads(content);need(isinstance(turns,list) and len(turns)<=200 and len(turns)>0,'Invalid chat')
                need(all(isinstance(t,dict) and t.get('role') in ('user','assistant') and isinstance(t.get('content'),str) and len(t['content'])<=30000 for t in turns),'Invalid chat messages')
            if not row:need(c.execute('SELECT count(*) FROM vault_records WHERE user=? AND space=?',(user,space)).fetchone()[0]<100,'Vault record limit reached')
            c.execute('INSERT INTO vault_records VALUES(?,?,?,?,?,?,?) ON CONFLICT(user,space,id) DO UPDATE SET kind=excluded.kind,name=excluded.name,content=excluded.content,revision=excluded.revision',(user,space,rid,kind,name,content,rev+1));return {'id':rid,'kind':kind,'name':name,'content':content,'revision':rev+1}
    if path.startswith('notebook/'):
        space=b.get('space');need(space in ('Personal','Business'),'Invalid workspace');need(b.get('user')==user,'Account changed',409)
        if path=='notebook/get':
            row=c.execute('SELECT note,revision FROM workspace_notes WHERE user=? AND space=?',(user,space)).fetchone()
            return {'user':user,'space':space,'note':row['note'] if row else '', 'revision':row['revision'] if row else 0}
        if path=='notebook/save':
            note=string(b,'note',200000);rev=b.get('revision');need(type(rev) is int and rev>=0,'Invalid revision')
            c.execute('BEGIN IMMEDIATE');row=c.execute('SELECT revision FROM workspace_notes WHERE user=? AND space=?',(user,space)).fetchone()
            need(rev==(row['revision'] if row else 0),'Notebook changed elsewhere; review before saving',409)
            c.execute('INSERT INTO workspace_notes VALUES(?,?,?,?) ON CONFLICT(user,space) DO UPDATE SET note=excluded.note,revision=excluded.revision',(user,space,note,rev+1))
            return {'user':user,'space':space,'note':note,'revision':rev+1}
    if path.startswith('sync/'):
        space=b.get('space');need(space in ('Personal','Business'),'Invalid workspace')
        if path in ('sync/push','sync/compare-push'):
            snap=b.get('snapshot');need(isinstance(snap,dict) and snap.get('format')=='nox-workspace' and snap.get('version')==1 and snap.get('space')==space and isinstance(snap.get('data'),dict),'Invalid workspace snapshot')
            c.execute('BEGIN IMMEDIATE')
            row=c.execute('SELECT revision FROM snapshots WHERE user=? AND space=?',(user,space)).fetchone();rev=row['revision'] if row else 0
            if path=='sync/compare-push':
                need(b.get('user')==user,'Account changed. Reopen sync and review again.',409)
                need(type(b.get('revision')) is int and b['revision']==rev,'Snapshot changed. Download and review latest version before replacing.',409)
            else:need(rev==0,'Existing snapshot protected. Use versioned sync to review before replacing.',409)
            c.execute('INSERT INTO snapshots(user,space,data,revision) VALUES(?,?,?,?) ON CONFLICT(user,space) DO UPDATE SET data=excluded.data,revision=excluded.revision',(user,space,json.dumps(snap),rev+1));return {'message':'Account snapshot saved. No automatic merge.','revision':rev+1}
        if path=='sync/status':
            row=c.execute('SELECT revision FROM snapshots WHERE user=? AND space=?',(user,space)).fetchone();return {'user':user,'revision':row['revision'] if row else 0} 
        if path=='sync/pull':
            row=c.execute('SELECT data,revision FROM snapshots WHERE user=? AND space=?',(user,space)).fetchone();need(row,'No snapshot saved',404);return {'user':user,'snapshot':json.loads(row['data']),'revision':row['revision']}
    if path=='team/create':
        name=string(b,'team',100).strip();need(name,'Enter team name');tid=secrets.token_hex(12);c.execute('INSERT INTO teams(id,name) VALUES(?,?)',(tid,name));c.execute('INSERT INTO members VALUES(?,?,?)',(tid,user,'owner'));return {'id':tid,'name':name,'role':'owner'}
    if path=='team/list':return {'teams':[dict(r) for r in c.execute('SELECT teams.id,name,role FROM teams JOIN members ON teams.id=members.team WHERE user=?',(user,))]}
    if path=='team/join':
        code=hash_token(string(b,'invite',100));row=c.execute('SELECT team FROM invites WHERE code=? AND expires>?',(code,int(time.time()))).fetchone();need(row,'Invite invalid or expired',403);tid=row['team'];need(c.execute('DELETE FROM invites WHERE code=?',(code,)).rowcount==1,'Invite already used',403);c.execute('INSERT OR IGNORE INTO members VALUES(?,?,?)',(tid,user,'member'));return {'id':tid,'message':'Joined team'}
    if path.startswith('team/'):
        tid=string(b,'team',100)
        # Serialize authorization and writes so removal cannot race a stale save.
        if path in ('team/write','team/remove','team/invite'):c.execute('BEGIN IMMEDIATE')
        else:c.execute('BEGIN')
        r=role(c,user,tid)
        if path=='team/members':return {'members':[dict(x) for x in c.execute('SELECT user,role FROM members WHERE team=? ORDER BY role,user',(tid,))]}
        if path=='team/invite':
            need(r=='owner','Owner only',403);code=secrets.token_urlsafe(24);c.execute('INSERT INTO invites VALUES(?,?,?)',(hash_token(code),tid,int(time.time())+86400));return {'invite':code,'expires':'24 hours; single use'}
        if path=='team/remove':
            need(r=='owner','Owner only',403);member=string(b,'member',40).lower();need(member!=user,'Cannot remove team owner');need(c.execute('DELETE FROM members WHERE team=? AND user=?',(tid,member)).rowcount,'Member not found',404);return {'message':'Member removed'}
        if path=='team/status':
            row=c.execute('SELECT revision,updated_by FROM teams WHERE id=?',(tid,)).fetchone()
            return {'team':tid,'user':user,'revision':row['revision'],'updated_by':row['updated_by'],'role':r}
        if path=='team/read':
            row=c.execute('SELECT note,revision,updated_by FROM teams WHERE id=?',(tid,)).fetchone()
            return {'team':tid,'user':user,'note':row['note'],'revision':row['revision'],'updated_by':row['updated_by'],'role':r}
        if path=='team/write':
            need(b.get('user')==user,'Account changed. Read the team note again.',409)
            note=string(b,'note',200000);rev=b.get('revision');need(type(rev) is int and rev>=0,'Read the latest team note before saving',409)
            row=c.execute('SELECT revision FROM teams WHERE id=?',(tid,)).fetchone()
            need(rev==row['revision'],'Team note changed elsewhere. Keep your draft and review the latest revision.',409)
            c.execute('UPDATE teams SET note=?,revision=revision+1,updated_by=? WHERE id=?',(note,user,tid))
            return {'message':'Team note updated','team':tid,'user':user,'revision':rev+1,'updated_by':user}
    raise APIError('Unknown operation',404)

# Model endpoints are fixed loopback addresses, never caller-supplied URLs.
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def provider(url,body):
    try:
        req=urllib.request.Request(url,data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
        with urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()).open(req,timeout=160) as r:
            raw=r.read(MAX+1);need(len(raw)<=MAX,'Provider output too large');return json.loads(raw)
    except APIError:raise
    except Exception:raise APIError('Local model provider unavailable or failed. Verify setup and model installation.',503)

def model_operation(path,b):
    p=string(b,'prompt').strip();need(p,'Enter a prompt')
    kind=b.get('kind');image=b.get('image')
    if path=='reason' or kind=='vision':
        mode=b.get('route','deep');need(mode in ('fast','deep'),'Invalid model route');model=os.environ.get('NOX_VISION_MODEL' if kind=='vision' else 'NOX_REASON_MODEL');
        if kind!='vision' and mode=='fast':model=os.environ.get('NOX_FAST_MODEL') or model
        need(model,'Set the local Ollama model environment variable first',503)
        message={'role':'user','content':p}
        if kind=='vision':message['images']=[image_data(image)]
        started=time.perf_counter()
        result=provider('http://127.0.0.1:11434/api/chat',{'model':model,'messages':[message],'stream':False,'options':{'num_predict':2048 if b.get('depth')=='extended' else 1024}})
        answer=result.get('message',{}).get('content');need(isinstance(answer,str) and answer.strip(),'Model returned no visible answer',502);return {'answer':answer,'metrics':{'model':model,'elapsed_ms':round((time.perf_counter()-started)*1000),'load_ms':round(result['load_duration']/1e6) if type(result.get('load_duration')) is int and result['load_duration']>=0 else None,'output_tokens':result.get('eval_count') if type(result.get('eval_count')) is int and result['eval_count']>=0 else None}}
    need(kind in ('generate','edit'),'Unknown image action');need(os.environ.get('NOX_SD_ENABLED')=='1','Local Stable Diffusion WebUI is not enabled',503)
    size=b.get('size',512);steps=b.get('steps',20);strength=b.get('strength',0.55)
    need(type(size) is int and size in (512,768),'Choose 512 or 768 pixels');need(type(steps) is int and 10<=steps<=35,'Choose 10–35 steps');need(type(strength) in (int,float) and 0.1<=strength<=0.9,'Invalid edit strength')
    body={'prompt':p,'steps':steps,'width':size,'height':size,'batch_size':1,'n_iter':1}
    negative=string(b,'negative_prompt',1000);seed=b.get('seed',-1);need(type(seed) is int and -1<=seed<=4294967295,'Invalid seed')
    if negative:body['negative_prompt']=negative
    if seed!=-1:body['seed']=seed
    if kind=='edit':body.update(init_images=[image_data(image)],denoising_strength=strength)
    result=provider('http://127.0.0.1:7860/sdapi/v1/'+('img2img' if kind=='edit' else 'txt2img'),body)
    imgs=result.get('images');need(isinstance(imgs,list) and imgs,'Provider returned no image',502);return {'image':image_data(imgs[0])}

def image_data(v):
    need(isinstance(v,str) and len(v)<=20_000_000,'Invalid image');v=v.split(',',1)[-1] if v.startswith('data:image/') else v
    try:raw=base64.b64decode(v,validate=True)
    except Exception:raise APIError('Invalid base64 image')
    need(raw.startswith(b'\x89PNG\r\n\x1a\n') or raw.startswith(b'\xff\xd8\xff'),'PNG or JPEG required');return v

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT/'dist'),**kw)
    def list_directory(self,path):
        self.send_error(403);return None
    def setup(self):
        super().setup();self.connection.settimeout(30)
    def log_message(self,*args):pass # Do not log prompts, account names or tokens.
    def end_headers(self):
        self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY');super().end_headers()
    def allowed(self):return self.headers.get('Host') in (f'127.0.0.1:{PORT}',f'localhost:{PORT}')
    def do_GET(self):
        if not self.allowed():self.send_error(403);return
        if urllib.parse.urlsplit(self.path).path=='/oauth/callback':
            try:
                q=urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query);cookies=http.cookies.SimpleCookie(self.headers.get('Cookie',''));token=cookies['nox_session'].value if 'nox_session' in cookies else ''
                with conn() as c:user=actor(c,token)
                oauth.finish(user,hash_token(token),q.get('state',[''])[0],q.get('code',[''])[0],need)
                self.send_response(303);self.send_header('Location','/');self.send_header('Cache-Control','no-store');self.end_headers();return
            except Exception:return self.reply({'error':'OAuth callback rejected. Return to Nox and retry.'},403)
        if self.path.startswith('/api/'):self.send_error(405);return
        super().do_GET()
    def do_HEAD(self):
        if not self.allowed():self.send_error(403);return
        super().do_HEAD()
    def reply(self,value,status=200,cookie=None):
        raw=json.dumps(value).encode();self.send_response(status);self.send_header('Content-Type','application/json');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(raw)))
        if cookie is not None:self.send_header('Set-Cookie','nox_session='+cookie+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+('86400' if cookie else '0'))
        self.end_headers();self.wfile.write(raw)
    def do_POST(self):
        try:
            need(self.allowed() and self.headers.get('Origin') in (f'http://127.0.0.1:{PORT}',f'http://localhost:{PORT}'),'Origin denied',403)
            need(self.path.startswith('/api/') and self.headers.get('Content-Type','').split(';')[0]=='application/json','JSON API only',415)
            need(not self.headers.get('Transfer-Encoding'),'Transfer encoding not supported',400)
            size=int(self.headers.get('Content-Length','0'));need(0<size<=MAX,'Request too large',413);b=json.loads(self.rfile.read(size));need(isinstance(b,dict),'JSON object required');path=self.path[5:]
            cookies=http.cookies.SimpleCookie(self.headers.get('Cookie',''));token=cookies['nox_session'].value if 'nox_session' in cookies else ''
            with conn() as c:
                if path in ('register','login'):
                    auth_limit()
                    user,new=identity(c,string(b,'user',40),string(b,'password',200),path=='register');c.commit();return self.reply({'message':'Signed in as '+user},cookie=new)
                if path=='logout':c.execute('DELETE FROM sessions WHERE token=?',(hash_token(token),));c.commit();return self.reply({'message':'Signed out'},cookie='')
                user=actor(c,token)
                if path=='oauth/status':return self.reply(oauth.status(user))
                if path=='oauth/start':return self.reply(oauth.start(user,b.get('provider'),hash_token(token),self.headers['Origin'],need))
                if path=='oauth/disconnect':
                    need(oauth.owner(user),'Owner only',403);p=b.get('provider');need(isinstance(p,str) and p in oauth.PROVIDERS,'Unknown provider');oauth.disconnect(user,p);return self.reply({'message':'Local OAuth grant removed; revoke at provider separately.'})
                if path in ('reason','image') and 'user' in b:need(b['user']==user,'Account changed',409)
                if path not in ('reason','image'):
                    value=operation(c,user,path,b);c.commit();return self.reply(value)
            return self.reply(model_operation(path,b))
        except APIError as e:return self.reply({'error':str(e)},e.status)
        except (ValueError,TypeError):return self.reply({'error':'Invalid request'},400)
        except Exception:return self.reply({'error':'Server operation failed'},500)

if __name__=='__main__':
    init()
    with ThreadingHTTPServer(('127.0.0.1',PORT),Handler) as http:
        jobs.start(conn,lambda p:model_operation('reason',{'prompt':p})['answer'])
        print(f'Nox optional companion: http://127.0.0.1:{PORT}/ (loopback only)')
        http.serve_forever()
