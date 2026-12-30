import {get,put,del,head} from '@vercel/blob'
import {randomBytes} from 'node:crypto'
import {authenticated,owner47,seal47,unseal47} from './chat.mjs'

const reply=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}})
const limit=240000
const allowed=/^(?:[a-z0-9_-]+\/)*[a-z0-9_-][a-z0-9_.-]*\.(?:html|css|js|json|txt|md|svg)$/i
const valid=files=>Array.isArray(files)&&files.length>=1&&files.length<=30&&
 files.every(e=>Array.isArray(e)&&e.length===2&&typeof e[0]==='string'&&allowed.test(e[0])&&!e[0].includes('..')&&typeof e[1]==='string'&&!/^api\//i.test(e[0]))&&
 new Set(files.map(e=>e[0])).size===files.length&&files.some(e=>e[0]==='index.html'&&e[1].trim())

export default {async fetch(req){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('x-nox-preview')!=='49')return reply({error:'Invalid request.'},403)
 if(!authenticated(req))return reply({error:'Sign in to Cloud AI first.'},401)
 const secret=process.env.BLOB_READ_WRITE_TOKEN
 if(!secret)return reply({error:'Storage unavailable.'},503)
 if(Number(req.headers.get('content-length'))>limit)return reply({error:'Maximum project size is 240 KB.'},413)
 let body
 try{const raw=await req.text();if(Buffer.byteLength(raw)>limit)return reply({error:'Maximum project size is 240 KB.'},413);body=JSON.parse(raw)}catch{return reply({error:'Invalid project.'},400)}
 if(!body||!['deploy','load','save','remove'].includes(body.op))return reply({error:'Unknown operation.'},400)
 const fresh=body.op==='deploy',id=fresh?randomBytes(16).toString('hex'):body.id
 if(typeof id!=='string'||!/^[0-9a-f]{32}$/.test(id))return reply({error:'Invalid preview ID.'},400)
 const path='nox/previews49/'+owner47(req)+'/'+id+'.enc'
 let value,expected
 try{
  if(fresh){
   if(!valid(body.files))return reply({error:'Use a browser project with index.html. Custom server code requires the Vercel runner.'},400)
   value={files:body.files,data:{},exp:Date.now()+86400000,revision:1}
  }else{
   // Use the storage API's canonical write token. A download may have a
   // representation-specific ETag. Bracket the read to detect concurrent edits.
   const changing=body.op!=='load'
   const before=changing?await head(path):null
   const existing=await get(path,{access:'private',useCache:false})
   if(!existing)return reply({error:'Preview expired or belongs to a different session.'},404)
   if(existing.statusCode!==200||!existing.blob.etag)throw Error('Read failed')

   value=unseal47(secret,path,await new Response(existing.stream).text())
   if(!value){return reply({error:'Preview expired.'},410)}
   if(body.op==='load')return reply({id,...value})
   expected=(await head(path)).etag
   if(!expected||expected!==before.etag||body.revision!==value.revision)return reply({error:'A newer version exists. Reopen this preview.'},409)
   if(body.op==='remove'){
    await del(existing.blob.url,{ifMatch:expected})
    return reply({removed:true})
   }
   if(body.data===undefined||Buffer.byteLength(JSON.stringify(body.data))>32000)return reply({error:'App data exceeds 32 KB.'},413)
   value.data=body.data;value.revision++
  }
  await put(path,seal47(secret,path,value),{access:'private',contentType:'text/plain',addRandomSuffix:false,allowOverwrite:!fresh,...(expected?{ifMatch:expected}:{})})
  return reply({id,revision:value.revision,exp:value.exp},fresh?201:200)
 }catch(e){if(/BlobNotFound/i.test(String(e)))return reply({error:'Preview unavailable.'},404)
  return /precondition/i.test(String(e))?reply({error:'Changed in another tab. Reopen your preview.'},409):reply({error:'Private preview storage unavailable.'},503)}
}}
