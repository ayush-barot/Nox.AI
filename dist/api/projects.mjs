import {get,put,del,head} from '@vercel/blob'
import {randomBytes,createHash} from 'node:crypto'
import {identity52,seal47,unseal47} from './chat.mjs'

const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff'}})
const token=()=>randomBytes(32).toString('hex')
const hash=v=>createHash('sha256').update(v).digest('hex')
const boundAccount=account=>hash('nox-board-account-v1:'+account)
const verified=account=>/^[a-f0-9]{64}$/.test(account)
const valid=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n
const exactBlobUrl=(value,path)=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&u.hostname.endsWith('.private.blob.vercel-storage.com')&&!u.search&&!u.hash&&u.pathname==='/'+path}catch{return false}}
const validEtag=value=>typeof value==='string'&&value.length>0&&value.length<=256&&!/[\r\n*]/.test(value)&&!/^W\//i.test(value)
const HISTORY_MAX=5,HISTORY_BYTES=100000,BOARD_BYTES=500000
function snapshotNote(item,revision){
 const prior={id:token(),text:item.text,by:item.editedBy||item.author,at:item.editedAt||item.time,revision}
 item.history=[...(item.history||[]),prior].slice(-HISTORY_MAX)
}
function pruneHistory(state){
 // Current notes always take priority over history; prune oldest versions first.
 const all=state.items.flatMap(item=>(item.history||[]).map(v=>({item,v}))).sort((a,b)=>a.v.at-b.v.at||a.v.revision-b.v.revision)
 let bytes=all.reduce((n,{v})=>n+Buffer.byteLength(JSON.stringify(v)),0)
 while(all.length&&(bytes>HISTORY_BYTES||Buffer.byteLength(JSON.stringify(state))>BOARD_BYTES)){
  const {item,v}=all.shift();item.history=item.history.filter(x=>x.id!==v.id);bytes-=Buffer.byteLength(JSON.stringify(v))
 }
}
const conflict=()=>reply({error:'Project changed. Review the latest revision before saving.'},409)
const denied=()=>reply({error:'Project unavailable or access revoked.'},403)
export default {async fetch(req){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('x-nox-project')!=='51')return denied()
 const account=identity52(req)
 if(!account)return reply({error:'Sign in to Nox Cloud first.'},401)
 const secret=process.env.BLOB_READ_WRITE_TOKEN
 if(!secret)return reply({error:'Project storage unavailable.'},503)
 let b
 try{
  const raw=await req.text()
  if(Buffer.byteLength(raw)>64000)return reply({error:'Request too large.'},413)
  b=JSON.parse(raw)
 }catch{return reply({error:'Expected JSON.'},400)}
 if(!b||typeof b!=='object'||Array.isArray(b))return reply({error:'Expected JSON object.'},400)
 // Pin new clients to the identity they opened the board with; existing bearer-code access remains compatible.
 if((b.accountBinding!==undefined&&b.accountBinding!==account)||(['edit','restore','history'].includes(b.op)&&account!=='legacy'&&b.accountBinding!==account))return reply({error:'Account changed. Reopen the board.',code:'account_changed'},409)
 const fresh=b?.op==='create'
 const code=fresh?token()+'.'+token():b?.code
 if(typeof code!=='string'||!/^([0-9a-f]{64})\.([0-9a-f]{64})$/.test(code))return denied()
 const [id,key]=code.split('.'),path='nox/projects51/'+id+'.enc',who=hash(key)
 let state,etag,invite,blobUrl,readCiphertext,stage='read'
 const staleTag=()=>b.op==='delete'?reply({error:'Storage revision could not be verified. Nothing was removed.',code:'delete_etag'},409):conflict()
 async function ensureWriteTag(){
  if(validEtag(etag))return true
  // A consistent read can omit a strong entity tag. Recover the tag only when
  // two metadata reads bracket a second consistent read of identical ciphertext.
  // The final storage ifMatch still prevents a concurrent write or removal.
  stage='metadata_fallback'
  const before=await head(path),again=await get(path,{access:'private',useCache:false})
  if(!again||again.statusCode!==200)return false
  const sameBytes=await new Response(again.stream).text()===readCiphertext
  const after=await head(path)
  if(!sameBytes||!validEtag(before?.etag)||before.etag!==after?.etag)return false
  const normalize=t=>String(t).replace(/^"|"$/g,'')
  if(validEtag(again.blob?.etag)&&normalize(again.blob.etag)!==normalize(before.etag))return false
  etag=before.etag;blobUrl=after.url||again.blob?.url||blobUrl;return true
 }
 try{
  if(fresh){
   if(!valid(b.name,80))return reply({error:'Use a project name of 1–80 characters.'},400)
   if(b.accountBound===true&&(!verified(account)||b.accountBinding!==account))return reply({error:'Verified account required for an account-bound board.'},403)
   const accountBound=b.accountBound===true
   state={name:b.name.trim(),...(accountBound?{accessMode:'account-v1'}:{}),members:[{id:who,label:'Owner',role:'owner',...(accountBound?{account:boundAccount(account)}:{})}],items:[],revision:0,exp:Date.now()+90*86400000}
  }else{
   const readOnly=['read','status','history'].includes(b.op)
   const found=await get(path,{access:'private',useCache:false})
   if(!found||found.statusCode!==200)return denied()
   blobUrl=found.blob?.url
   readCiphertext=await new Response(found.stream).text()
   state=unseal47(secret,path,readCiphertext)
   if(!state)return denied()
   if(!readOnly){
    etag=found.blob?.etag
   }
  }
  const actor=state.members.find(m=>m.id===who)
  if(!actor)return denied()
  const accountBound=state.accessMode==='account-v1'
  const view=()=>({name:state.name,role:actor.role,revision:state.revision,items:state.items.map(({history,...item})=>({...item,hasHistory:!!history?.length})),exp:state.exp,accessMode:accountBound?'account-v1':'code',
    ...(actor.role==='owner'?{members:state.members.map(m=>({id:m.id,label:m.label,role:m.role,...(accountBound?{claimed:!!m.account}:{})}))}:{}),...(fresh?{code}:{}),...(invite?{invite}:{})})
  if(accountBound){
   if(!verified(account)||b.accountBinding!==account)return denied()
   if(actor.account&&actor.account!==boundAccount(account))return denied()
   if(!actor.account){
    if(actor.role==='owner')return denied()
    if(b.op!=='claim')return b.op==='read'?reply({error:'This invite has not been claimed. Claim it for your verified account.',code:'claim_required'},409):denied()
    if(b.confirm!==true)return reply({error:'Confirm claiming the invite for your signed-in account.'},400)
    if(!await ensureWriteTag())return staleTag()
    actor.account=boundAccount(account);state.revision++
    await put(path,seal47(secret,path,state),{access:'private',contentType:'text/plain',addRandomSuffix:false,allowOverwrite:true,ifMatch:etag})
    return reply(view())
   }
   if(b.op==='claim')return reply(view())
  }else if(b.op==='claim')return reply({error:'This board uses a personal access code. Open it normally.'},400)
  if(b.op==='history'){
   if(actor.role==='viewer')return denied()
   const item=state.items.find(v=>v.id===b.item&&v.kind==='note')
   if(!item)return reply({error:'Choose an existing note.'},400)
   return reply({item:item.id,revision:state.revision,current:{text:item.text,by:item.editedBy||item.author,at:item.editedAt||item.time},versions:[...(item.history||[])].reverse().slice(0,HISTORY_MAX)})
  }
  if(b.op==='status')return reply({revision:state.revision,role:actor.role,accessMode:accountBound?'account-v1':'code'})
  if(b.op==='read')return reply(view())
  if(!fresh){
   if(actor.role==='viewer'||(['invite','revoke','delete'].includes(b.op)&&actor.role!=='owner'))return denied()
   if(b.revision!==state.revision)return b.op==='delete'?reply({error:'Board revision changed. Refresh before deletion.',code:'delete_revision'},409):conflict()
   if(!await ensureWriteTag())return staleTag()
   switch(b.op){
    case 'invite':{
     if(!valid(b.label,48)||!['editor','viewer'].includes(b.role)||state.members.length>=24)return reply({error:'Choose a role and a name. Limit 24 members.'},400)
     const access=token()
     invite=id+'.'+access
     state.members.push({id:hash(access),label:b.label.trim(),role:b.role})
     break
    }
    case 'revoke':{
     const index=state.members.findIndex(m=>m.id===b.member&&m.role!=='owner')
     if(index<0)return denied()
     state.members.splice(index,1);break
    }
    case 'add':
     if(!['task','note','chat'].includes(b.kind)||!valid(b.text,12000)||state.items.length>=200)return reply({error:'Use 1–12,000 characters. Limit 200 entries.'},400)
     state.items.push({id:token(),author:actor.label,time:Date.now(),kind:b.kind,text:b.text.trim(),done:false});break
    case 'edit':{
     const item=state.items.find(v=>v.id===b.item&&v.kind==='note')
     if(!item)return reply({error:'Choose an existing note; chat excerpts and tasks are not editable here.'},400)
     if(!valid(b.text,12000))return reply({error:'Use 1–12,000 characters.'},400)
     if(item.text!==b.text.trim())snapshotNote(item,state.revision)
     item.text=b.text.trim();item.editedBy=actor.label;item.editedAt=Date.now();delete item.restoredFrom
     break
    }
    case 'restore':{
     const item=state.items.find(v=>v.id===b.item&&v.kind==='note')
     const prior=item?.history?.find(v=>v.id===b.version)
     if(!prior||b.confirm!==true)return reply({error:'Review and confirm an available note version.'},400)
     if(item.text!==prior.text)snapshotNote(item,state.revision)
     item.text=prior.text;item.editedBy=actor.label;item.editedAt=Date.now();item.restoredFrom=prior.revision
     break
    }
    case 'toggle':{
     const task=state.items.find(v=>v.id===b.item&&v.kind==='task')
     if(!task)return reply({error:'Unknown task.'},400)
     task.done=!task.done;break
    }
    case 'delete':{
     // A rev-checked replacement makes access and all board content disappear atomically.
     // The empty, expired marker cannot be reopened or changed by any old capability.
     // Keep conditional physical deletion too; never delete an unconfirmed newer object.
     // Some storage adapters require the returned full URL for conditional deletion.
     // If this fails, the exact same CAS still guards the content-free overwrite.
     if(exactBlobUrl(blobUrl,path)){
      stage='conditional_delete'
      try{await del(blobUrl,{ifMatch:etag});return reply({removed:true,cleanup:'deleted'})}catch{/* Do not retry unconditionally. */}
     }
     stage='conditional_marker'
     const tomb=await put(path,seal47(secret,path,{deleted:true,exp:Date.now()-1}),{access:'private',contentType:'text/plain',addRandomSuffix:false,allowOverwrite:true,ifMatch:etag,ttlDays:1})
     if(validEtag(tomb?.etag)){
      try{await del(tomb.url||path,{ifMatch:tomb.etag});return reply({removed:true,cleanup:'deleted'})}
      catch{/* The content-free expired marker is scheduled for storage expiry. */}
     }
     return reply({removed:true,cleanup:Number.isFinite(Date.parse(tomb?.expiresAt))&&Date.parse(tomb.expiresAt)>Date.now()?'scheduled':'pending'})
    }
    default:return reply({error:'Unknown operation.'},400)
   }
  }
  state.revision++
  pruneHistory(state)
  if(Buffer.byteLength(JSON.stringify(state))>BOARD_BYTES)return reply({error:'Project full. Start another board.'},413)
  await put(path,seal47(secret,path,state),{access:'private',contentType:'text/plain',addRandomSuffix:false,allowOverwrite:!fresh,...(etag?{ifMatch:etag}:{})})
  return reply(view(),fresh?201:200)
 }catch(e){
  if(e.statusCode===404||e.status===404||/not[ _-]?found|does not exist|no such blob/i.test(e.name+' '+e.message))return denied()
  if(b.op==='delete'){const precondition=/precondition|already exists/i.test(e.name+' '+e.message);return reply({error:precondition?'Storage revision conflict at '+stage+'. Nothing was removed.':'Private storage could not complete removal at '+stage+'.',code:'delete_'+stage},precondition?409:503)}
  return /precondition|already exists/i.test(e.name+' '+e.message)?conflict():reply({error:'Private project storage unavailable.'},503)
 }
}}
