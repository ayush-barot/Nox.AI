"""Read-only, owner-bound connector adapters. No token storage in browser/database."""
import json, os, urllib.request, urllib.parse

PROVIDERS={'gmail':'NOX_GMAIL_TOKEN','drive':'NOX_DRIVE_TOKEN','github':'NOX_GITHUB_TOKEN'}
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None

def fetch(url,token):
    req=urllib.request.Request(url,headers={'Authorization':'Bearer '+token,'Accept':'application/json','User-Agent':'Nox-local-companion'})
    with urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect()).open(req,timeout=15) as r:
        raw=r.read(2_000_001)
        if len(raw)>2_000_000:raise ValueError('Oversized provider response')
        return json.loads(raw)

def operation(user,path,b,need):
    owner=os.environ.get('NOX_CONNECTOR_OWNER','').strip().lower()
    allowed=bool(owner and user==owner)
    if path=='connectors/status':
        import oauth
        states=oauth.status(user)
        return {'providers':{p:allowed and (bool(os.environ.get(k)) or states[p]['connected']) for p,k in PROVIDERS.items()}}
    need(allowed,'Connectors are restricted to the configured owner',403)
    p=b.get('provider');need(isinstance(p,str) and p in PROVIDERS,'Unknown connector')
    need(b.get('user')==user,'Account changed',409)
    import oauth
    try:token=oauth.token(user,p) or os.environ.get(PROVIDERS[p])
    except Exception:need(False,'OAuth token expired. Reconnect the provider.',503)
    need(token,'Connect OAuth or configure the read-only access token on the server',503)
    need(path=='connectors/list','Unknown connector operation',404)
    try:
        if p=='gmail':
            data=fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=5&labelIds=INBOX',token)
            out=[]
            for m in data.get('messages',[])[:5]:
                mid=urllib.parse.quote(m['id'],safe='')
                v=fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/'+mid+'?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=Date',token)
                out.append({'id':m['id'],'headers':{h['name']:h['value'] for h in v.get('payload',{}).get('headers',[]) if h['name'].lower() in ('subject','from','date')}})
        elif p=='drive':
            q=urllib.parse.urlencode({'pageSize':10,'q':'trashed = false','fields':'nextPageToken,files(id,name,mimeType,modifiedTime)','orderBy':'modifiedTime desc'})
            out=fetch('https://www.googleapis.com/drive/v3/files?'+q,token).get('files',[])[:10]
            out=[{k:v.get(k) for k in ('id','name','mimeType','modifiedTime')} for v in out]
        else:
            out=fetch('https://api.github.com/user/repos?per_page=10&sort=updated&affiliation=owner,collaborator,organization_member',token)[:10]
            out=[{k:v.get(k) for k in ('full_name','private','description','html_url','language','updated_at')} for v in out]
        return {'provider':p,'items':out,'scope':'Metadata only; first page'}
    except Exception:need(False,'Provider request failed. Check token expiry, scope and API access.',502)
