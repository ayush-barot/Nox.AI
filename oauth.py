"""Loopback OAuth authorization code + PKCE. Credentials remain in server RAM.
Disconnect/restart clears local grants; revoke separately at provider.
"""
import base64, hashlib, json, os, secrets, threading, time, urllib.parse, urllib.request
from connectors import NoRedirect
PROVIDERS={
 'gmail':('GOOGLE','https://accounts.google.com/o/oauth2/v2/auth','https://oauth2.googleapis.com/token','https://www.googleapis.com/auth/gmail.metadata'),
 'drive':('GOOGLE','https://accounts.google.com/o/oauth2/v2/auth','https://oauth2.googleapis.com/token','https://www.googleapis.com/auth/drive.metadata.readonly'),
 'github':('GITHUB','https://github.com/login/oauth/authorize','https://github.com/login/oauth/access_token','offline_access')}
LOCK=threading.RLock(); PENDING={}; GRANTS={}
def configured(p):
    k=PROVIDERS[p][0];return bool(os.getenv('NOX_'+k+'_CLIENT_ID') and os.getenv('NOX_'+k+'_CLIENT_SECRET'))
def client(p):
    k=PROVIDERS[p][0];return {'client_id':os.environ['NOX_'+k+'_CLIENT_ID'],'client_secret':os.environ['NOX_'+k+'_CLIENT_SECRET']}
def owner(user):return bool(user and user==os.getenv('NOX_CONNECTOR_OWNER','').strip().lower())
def challenge(v):return base64.urlsafe_b64encode(hashlib.sha256(v.encode()).digest()).decode().rstrip('=')
def exchange(p,params):
    req=urllib.request.Request(PROVIDERS[p][2],data=urllib.parse.urlencode({**client(p),**params}).encode(),headers={'Accept':'application/json','Content-Type':'application/x-www-form-urlencoded'})
    with urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()).open(req,timeout=20) as r:
        raw=r.read(100001)
        if len(raw)>100000:raise ValueError('Oversized response')
        return json.loads(raw)
def save(user,p,data,old=None):
    token=data.get('access_token');
    if not isinstance(token,str) or not token or len(token)>16000 or data.get('error'):raise ValueError('Provider authorization failed')
    expires=data.get('expires_in');refresh=data.get('refresh_token') or (old or {}).get('refresh')
    if refresh is not None and (not isinstance(refresh,str) or len(refresh)>16000):raise ValueError('Invalid refresh token')
    GRANTS[user,p]={'token':token,'refresh':refresh,'expires':time.time()+max(0,int(expires)) if expires is not None else None}
def start(user,p,session,origin,need):
    need(owner(user),'Owner only',403);need(isinstance(p,str) and p in PROVIDERS,'Unknown provider');need(configured(p),'Configure OAuth app credentials on companion',503)
    state=secrets.token_urlsafe(32);verifier=secrets.token_urlsafe(48);redirect=origin+'/oauth/callback';now=time.time()
    with LOCK:
        for k,v in list(PENDING.items()):
            if v['until']<now or (v['user']==user and v['provider']==p):PENDING.pop(k,None)
        need(len(PENDING)<100,'Too many pending requests',429)
        PENDING[state]={'user':user,'provider':p,'session':session,'verifier':verifier,'redirect':redirect,'until':now+600}
    args={'client_id':client(p)['client_id'],'redirect_uri':redirect,'state':state,'code_challenge':challenge(verifier),'code_challenge_method':'S256','response_type':'code','scope':PROVIDERS[p][3]}
    if p!='github':args.update(access_type='offline',prompt='consent')
    return {'url':PROVIDERS[p][1]+'?'+urllib.parse.urlencode(args)}
def finish(user,session,state,code,need):
    need(owner(user),'Owner only',403)
    with LOCK:
        pending=PENDING.get(state);need(pending and pending['until']>time.time() and pending['user']==user and pending['session']==session,'Invalid or expired authorization state',403)
        PENDING.pop(state)
        need(isinstance(code,str) and 0<len(code)<4000,'Authorization cancelled or missing code')
        p=pending['provider']
        try:save(user,p,exchange(p,{'grant_type':'authorization_code','code':code,'code_verifier':pending['verifier'],'redirect_uri':pending['redirect']}))
        except Exception:need(False,'OAuth exchange failed; check provider setup',502)
        return p
def token(user,p):
    if not owner(user):return None
    with LOCK:
        grant=GRANTS.get((user,p))
        if not grant:return None
        if grant['expires'] is not None and grant['expires']<time.time()+60:
            if not grant['refresh']:raise ValueError('Reconnect provider')
            save(user,p,exchange(p,{'grant_type':'refresh_token','refresh_token':grant['refresh']}),grant);grant=GRANTS[user,p]
        return grant['token']
def status(user):
    with LOCK:return {p:{'configured':owner(user) and configured(p),'connected':owner(user) and (user,p) in GRANTS} for p in PROVIDERS}
def disconnect(user,p):
    with LOCK:
        GRANTS.pop((user,p),None)
        for k,v in list(PENDING.items()):
            if v['user']==user and v['provider']==p:PENDING.pop(k,None)
