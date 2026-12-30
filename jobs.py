"""Account-scoped bounded recurring local prompt jobs. No external actions or unattended tools."""
import time, threading, secrets

def init(c):
    c.execute('''CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,user TEXT NOT NULL REFERENCES users(id),space TEXT NOT NULL,prompt TEXT NOT NULL,due INTEGER NOT NULL,state TEXT NOT NULL,result TEXT NOT NULL DEFAULT '',updated INTEGER NOT NULL)''')
    cols={r['name'] for r in c.execute('PRAGMA table_info(jobs)')}
    for name,default in [('interval_seconds',0),('remaining',1),('runs',0),('revision',0)]:
        if name not in cols:c.execute(f'ALTER TABLE jobs ADD COLUMN {name} INTEGER NOT NULL DEFAULT {default}')
    c.execute('CREATE INDEX IF NOT EXISTS jobs_due ON jobs(state,due)')

def recover(c):
    c.execute("UPDATE jobs SET state='interrupted',result='Server restarted during execution. Create a new job to retry.',updated=?,revision=revision+1 WHERE state='running'",(int(time.time()),))

def operation(c,user,path,b,need,string):
    space=b.get('space');need(space in ('Personal','Business'),'Invalid workspace')
    if path=='jobs/list':
        return {'jobs':[dict(r) for r in c.execute('SELECT id,prompt,due,state,result,updated,interval_seconds,remaining,runs,revision FROM jobs WHERE user=? AND space=? ORDER BY due DESC LIMIT 100',(user,space))]}
    if path=='jobs/create':
        need(b.get('user')==user,'Account changed. Review job again.',409)
        prompt=string(b,'prompt').strip();due=b.get('due');now=int(time.time())
        need(prompt,'Enter a prompt');need(type(due) is int and now-60<=due<=now+366*86400,'Choose a date within the next year')
        interval=b.get('interval_seconds',0);count=b.get('count',1)
        need(type(interval) is int and interval in (0,3600,86400,604800),'Invalid repeat interval')
        need(type(count) is int and 1<=count<=30 and (interval!=0 or count==1),'Choose 1–30 runs')
        c.execute('BEGIN IMMEDIATE');need(c.execute('SELECT count(*) FROM jobs WHERE user=? AND space=?',(user,space)).fetchone()[0]<100,'Maximum 100 jobs per workspace; delete old jobs')
        jid=secrets.token_hex(16);c.execute('INSERT INTO jobs(id,user,space,prompt,due,state,result,updated,interval_seconds,remaining,runs) VALUES(?,?,?,?,?,?,?,?,?,?,?)',(jid,user,space,prompt,due,'queued','',now,interval,count,0));return {'id':jid,'state':'queued'}
    jid=string(b,'id',64)
    if path in ('jobs/pause','jobs/resume','jobs/edit'):
        need(b.get('user')==user,'Account changed. Review job again.',409)
        revision=b.get('revision');need(type(revision) is int and revision>=0,'Refresh the job before changing it.',409)
        now=int(time.time())
        if path=='jobs/pause':
            need(c.execute("UPDATE jobs SET state='paused',updated=?,revision=revision+1 WHERE id=? AND user=? AND space=? AND state='queued' AND revision=?",(now,jid,user,space,revision)).rowcount,'Job changed or already running. Refresh.',409)
            return {'state':'paused','revision':revision+1}
        due=b.get('due');need(type(due) is int and now-2<=due<=now+366*86400,'Choose a future date within the next year')
        if path=='jobs/resume':
            need(c.execute("UPDATE jobs SET state='queued',due=?,updated=?,revision=revision+1 WHERE id=? AND user=? AND space=? AND state='paused' AND revision=?",(due,now,jid,user,space,revision)).rowcount,'Job changed or is not paused. Refresh.',409)
            return {'state':'queued','revision':revision+1,'due':due}
        prompt=string(b,'prompt').strip();need(prompt,'Enter a prompt')
        interval=b.get('interval_seconds',0);remaining=b.get('count',1)
        need(type(interval) is int and interval in (0,3600,86400,604800),'Invalid repeat interval')
        need(type(remaining) is int and 1<=remaining<=30 and (interval!=0 or remaining==1),'Choose 1–30 remaining runs')
        need(c.execute("UPDATE jobs SET prompt=?,due=?,interval_seconds=?,remaining=?,updated=?,revision=revision+1 WHERE id=? AND user=? AND space=? AND state IN ('queued','paused') AND revision=? AND runs+?<=30",(prompt,due,interval,remaining,now,jid,user,space,revision,remaining)).rowcount,'Job changed, is running, or exceeds 30 total runs. Refresh.',409)
        return {'message':'Updated schedule','revision':revision+1}
    if path in ('jobs/cancel','jobs/delete'):
        revision=b.get('revision')
        if revision is not None:need(type(revision) is int and revision>=0,'Refresh the job before changing it.',409)
        lease=' AND revision=?' if revision is not None else ''
        tail=(revision,) if revision is not None else ()
        if path=='jobs/cancel':
            need(c.execute("UPDATE jobs SET state='cancelled',updated=?,revision=revision+1 WHERE id=? AND user=? AND space=? AND state IN ('queued','paused')"+lease,(int(time.time()),jid,user,space)+tail).rowcount,'Job changed or is not queued/paused. Refresh.',409)
            return {'state':'cancelled'}
        need(c.execute("DELETE FROM jobs WHERE id=? AND user=? AND space=? AND state NOT IN ('queued','paused','running')"+lease,(jid,user,space)+tail).rowcount,'Job changed or is not finished. Refresh.',409)
        return {'message':'Deleted'}
    need(False,'Unknown job operation',404)

def run_once(connect, infer, now=None):
    now=int(time.time()) if now is None else now
    with connect() as c:
        c.execute('BEGIN IMMEDIATE')
        row=c.execute("SELECT id,prompt,due,interval_seconds,remaining FROM jobs WHERE state='queued' AND due<=? ORDER BY due,id LIMIT 1",(now,)).fetchone()
        if not row:return False
        c.execute("UPDATE jobs SET state='running',updated=?,revision=revision+1 WHERE id=?",(now,row['id']))
    try:
        result=infer(row['prompt']);state='completed'
        if not isinstance(result,str) or not result.strip():raise ValueError('Empty response')
        result=result[:100000]
    except Exception:
        state='failed';result='Local model unavailable or returned an error. Check provider configuration and create a new job to retry.'
    finished=max(now,int(time.time()))
    remaining=max(0,row['remaining']-1);due=row['due']
    if state=='completed' and remaining and row['interval_seconds']:
        interval=row['interval_seconds']
        due+=max(1,(finished-due)//interval+1)*interval # skip missed slots, never burst
        state='queued'
    with connect() as c:
        c.execute("UPDATE jobs SET state=?,result=?,updated=?,due=?,remaining=?,runs=runs+1,revision=revision+1 WHERE id=? AND state='running'",(state,result,finished,due,remaining,row['id']))
    return True

def start(connect,infer):
    with connect() as c:recover(c)
    def loop():
        while True:
            try:worked=run_once(connect,infer)
            except Exception:worked=False
            if not worked:time.sleep(2)
    threading.Thread(target=loop,daemon=True,name='nox-local-jobs').start()
