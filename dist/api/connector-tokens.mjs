/* User-provided, read-only service tokens. Fixed endpoints only; never exposed to models. */
import {authenticated, owner47, seal47, unseal47} from './chat.mjs'
const baseHeaders={'cache-control':'no-store','x-content-type-options':'nosniff'}
const respond=(b,status=200,headers={})=>Response.json(b,{status,headers:{...baseHeaders,...headers}})
const configs={
 airtable:{label:'Airtable',scope:'schema.bases:read',url:'https://api.airtable.com/v0/meta/bases',extract:d=>d.bases.map(x=>x.name)},
 dropbox:{label:'Dropbox',scope:'files.metadata.read',url:'https://api.dropboxapi.com/2/files/list_folder',body:{path:'',recursive:false,limit:15},extract:d=>d.entries.map(x=>x.name)},
 hubspot:{label:'HubSpot',scope:'crm.objects.companies.read',url:'https://api.hubapi.com/crm/v3/objects/companies?limit=15&properties=name',extract:d=>d.results.map(x=>x.properties?.name)},
 survey:{label:'SurveyMonkey',scope:'surveys_read',url:'https://api.surveymonkey.com/v3/surveys?per_page=15',extract:d=>d.data.map(x=>x.title)}
}
const nameFor=n=>'__Host-nox_meta83_'+n
const get=(req,n)=>(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(nameFor(n)+'='))?.slice(nameFor(n).length+1)
const cookie=(n,v,ttl)=>nameFor(n)+'='+v+'; Path=/; Max-Age='+ttl+'; HttpOnly; Secure; SameSite=Strict'
const ctx=(req,n)=>'metadata83/'+owner47(req)+'/'+n
async function read(cfg,token){
 const r=await fetch(cfg.url,{method:cfg.body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json',...(cfg.body?{'content-type':'application/json'}:{})},...(cfg.body?{body:JSON.stringify(cfg.body)}:{}),redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Object.assign(Error(r.status===401||r.status===403?'Token rejected or required scope missing. Check the service settings.':r.status===429?'Provider rate limited this request. Try again later.':'Provider request failed.'),{status:r.status===401||r.status===403?403:r.status===429?429:502})
 return cfg.extract(await r.json()).filter(x=>typeof x==='string').slice(0,15).map(x=>x.slice(0,240))
}
export default {async fetch(req){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('x-nox-connector')!=='83'||!(req.headers.get('content-type')||'').startsWith('application/json'))return respond({error:'Invalid request.'},403)
 if(!authenticated(req))return respond({error:'Sign in to Nox first.'},401)
 const key=process.env.NOX_SESSION_SECRET||process.env.BLOB_READ_WRITE_TOKEN||''
 if(key.length<32)return respond({error:'Secure connector session not configured.'},503)
 let b
 try{
  if(Number(req.headers.get('content-length'))>8000)return respond({error:'Request too large.'},413)
  const reader=req.body.getReader();let chunks=[],size=0
  try{while(true){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>8000){await reader.cancel();return respond({error:'Request too large.'},413)}chunks.push(Buffer.from(value))}}finally{reader.releaseLock()}
  b=JSON.parse(Buffer.concat(chunks).toString('utf8'))
 }catch{return respond({error:'Invalid JSON.'},400)}
 const n=b?.provider
 if(b?.op==='status'){
  return respond({providers:Object.fromEntries(Object.entries(configs).map(([id,cfg])=>{const s=unseal47(key,ctx(req,id),get(req,id));return [id,{label:cfg.label,scope:cfg.scope,connected:!!s,expiresAt:s?.exp||null}]}))})
 }
 if(!Object.hasOwn(configs,n))return respond({error:'Unknown provider.'},400)
 const cfg=configs[n],session=unseal47(key,ctx(req,n),get(req,n))
 if(b.op==='disconnect')return respond({connected:false,providerRevoked:false},200,{'set-cookie':cookie(n,'',0)})
 try{
  if(b.op==='connect'){
   if(typeof b.token!=='string'||!/^\S{16,1200}$/.test(b.token)||b.confirm!==true)return respond({error:'Enter a scoped access token and confirm the connection.'},400)
   // Validate scope/access through the one supported read. Returned names are discarded.
   await read(cfg,b.token)
   const exp=Date.now()+1800000,value=seal47(key,ctx(req,n),{token:b.token,exp})
   return respond({connected:true,expiresAt:exp},200,{'set-cookie':cookie(n,value,1800)})
  }
  if(b.op!=='list')return respond({error:'Unknown operation.'},400)
  if(!session)return respond({error:'Connect this plugin first.'},401)
  return respond({items:await read(cfg,session.token)})
 }catch(e){return respond({error:e.status?e.message:'Provider response unavailable.'},e.status||502)}
}}
