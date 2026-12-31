/* User-provided, read-only service tokens. Fixed endpoints only; never exposed to models. */
import {createHash} from 'node:crypto'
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
async function providerRead(cfg,token){
 const r=await fetch(cfg.url,{method:cfg.body?'POST':'GET',headers:{Authorization:'Bearer '+token,Accept:'application/json',...(cfg.body?{'content-type':'application/json'}:{})},...(cfg.body?{body:JSON.stringify(cfg.body)}:{}),redirect:'error',signal:AbortSignal.timeout(12000)})
 if(!r.ok)throw Object.assign(Error(r.status===401||r.status===403?'Token rejected or required scope missing. Check the service settings.':r.status===429?'Provider rate limited this request. Try again later.':'Provider request failed.'),{status:r.status===401||r.status===403?403:r.status===429?429:502})
 return r.json()
}
async function read(cfg,token){return cfg.extract(await providerRead(cfg,token)).filter(x=>typeof x==='string').slice(0,15).map(x=>x.slice(0,240))}
const label=x=>typeof x==='string'?x.slice(0,240):''
const fingerprint=s=>createHash('sha256').update(s.token+'\0'+s.exp).digest('hex')
const selectCtx=(req,n)=>ctx(req,n)+'/selected91'
const airId=x=>typeof x==='string'&&/^app[A-Za-z0-9]{10,32}$/.test(x)
const numericId=x=>typeof x==='string'&&/^\d{1,24}$/.test(x)
const folderPath=x=>typeof x==='string'&&x.startsWith('/')&&x.length<=1024&&!/[\u0000-\u001f]/.test(x)
async function browse(req,n,key,s,selection){
 const seal=(id,name,depth)=>seal47(key,selectCtx(req,n),{id,name,depth,session:fingerprint(s),exp:Math.min(s.exp,Date.now()+300000)})
 const choose=(items,depth)=>items.slice(0,15).map(({name,id,kind})=>({name:label(name),kind,...(id&&depth<4?{selection:seal(id,label(name),depth)}:{})})).filter(x=>x.name)
 if(n==='airtable'){
  if(selection){
   if(!airId(selection.id))throw Object.assign(Error('Invalid selected base.'),{status:400})
   const raw=await providerRead({url:'https://api.airtable.com/v0/meta/bases/'+selection.id+'/tables'},s.token)
   if(!Array.isArray(raw.tables))throw Error('Invalid provider response')
   const items=raw.tables.slice(0,15).filter(t=>label(t.name)).map(t=>label(t.name)+' · '+(Array.isArray(t.fields)?t.fields.slice(0,12).map(f=>label(f.name)+' ('+label(f.type)+')').join(', ')+(t.fields.length>12?' …':''):'No field metadata').trim()).map(x=>x.slice(0,480))
   return {title:selection.name,items,limited:raw.tables.length>15||raw.tables.some(t=>t.fields?.length>12)}
  }
  const raw=await providerRead(configs.airtable,s.token)
  if(!Array.isArray(raw.bases))throw Error('Invalid provider response')
  return {title:'Accessible bases',choices:choose(raw.bases.filter(b=>airId(b.id)).map(b=>({name:b.name,id:b.id,kind:'Base'})),0),limited:!!raw.offset||raw.bases.length>15}
 }
 if(n==='dropbox'){
  if(selection&&!folderPath(selection.id))throw Object.assign(Error('Invalid selected folder.'),{status:400})
  const raw=await providerRead({...configs.dropbox,body:{path:selection?.id||'',recursive:false,limit:15}},s.token)
  if(!Array.isArray(raw.entries))throw Error('Invalid provider response')
  const items=raw.entries.filter(f=>['file','folder'].includes(f['.tag'])).map(f=>({name:f.name,id:f['.tag']==='folder'&&folderPath(f.path_lower)?f.path_lower:null,kind:f['.tag']==='folder'?'Folder':'File'}))
  return {title:selection?.name||'Root folder',choices:choose(items,selection?selection.depth+1:0),limited:!!raw.has_more||items.length>15}
 }
 if(n==='hubspot'){
  if(selection){
   if(!numericId(selection.id))throw Object.assign(Error('Invalid selected company.'),{status:400})
   const fields=['name','domain','industry','city','country'],url='https://api.hubapi.com/crm/v3/objects/companies/'+selection.id+'?properties='+fields.join(',')
   const raw=await providerRead({url},s.token)
   if(String(raw.id)!==selection.id||!raw.properties)throw Error('Invalid provider response')
   return {title:selection.name,items:fields.filter(k=>label(raw.properties[k])).map(k=>k+': '+label(raw.properties[k])),limited:false}
  }
  const raw=await providerRead(configs.hubspot,s.token)
  if(!Array.isArray(raw.results))throw Error('Invalid provider response')
  return {title:'Accessible companies',choices:choose(raw.results.filter(x=>numericId(String(x.id))).map(x=>({name:x.properties?.name,id:String(x.id),kind:'Company'})),0),limited:!!raw.paging?.next||raw.results.length>15}
 }
 if(n==='survey'){
  if(selection){
   if(!numericId(selection.id))throw Object.assign(Error('Invalid selected survey.'),{status:400})
   const raw=await providerRead({url:'https://api.surveymonkey.com/v3/surveys/'+selection.id+'/details'},s.token)
   if(!Array.isArray(raw.pages)||String(raw.id)!==selection.id)throw Error('Invalid provider response')
   const items=[];let count=0
   for(const page of raw.pages)for(const q of Array.isArray(page.questions)?page.questions:[]){
    count++
    if(items.length>=15)continue
    const heading=Array.isArray(q.headings)?q.headings.map(h=>label(h.heading)).filter(Boolean).join(' / ').slice(0,300):''
    if(heading||label(q.family))items.push('Q'+count+' · '+(heading||'Untitled question')+' ('+[label(q.family),label(q.subtype)].filter(Boolean).join(' / ')+')')
   }
   return {title:selection.name,items,limited:count>15}
  }
  const raw=await providerRead(configs.survey,s.token)
  if(!Array.isArray(raw.data))throw Error('Invalid provider response')
  return {title:'Accessible surveys',choices:choose(raw.data.filter(x=>numericId(String(x.id))).map(x=>({name:x.title,id:String(x.id),kind:'Survey'})),0),limited:!!raw.links?.next||raw.data.length>15}
 }
 throw Object.assign(Error('Unsupported metadata browser.'),{status:400})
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
  if(!['list','browse','inspect','verify'].includes(b.op))return respond({error:'Unknown operation.'},400)
  if(!session)return respond({error:'Connect this plugin first.'},401)
  if(b.op==='verify'){
   if(b.confirm!==true)return respond({error:'Confirm the read-only access check.'},400)
   await read(cfg,session.token)
   return respond({verified:true})
  }
  if(b.op==='list')return respond({items:await read(cfg,session.token)})
  let selection=null
  if(b.op==='inspect'){
   if(typeof b.selection!=='string'||b.selection.length>3500||b.confirm!==true)return respond({error:'Choose and confirm a displayed item first.'},400)
   selection=unseal47(key,selectCtx(req,n),b.selection)
   if(!selection||selection.session!==fingerprint(session)||!Number.isInteger(selection.depth)||selection.depth<0||selection.depth>3)return respond({error:'Selection expired or invalid. Browse again.'},409)
  }
  return respond(await browse(req,n,key,session,selection))
 }catch(e){return respond({error:e.status?e.message:'Provider response unavailable.'},e.status||502)}
}}
