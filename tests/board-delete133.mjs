// Actual shipped handler, synthetic verified identities and conditional private-blob adapter.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/projects.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map();let reads=0,writes=0,fullUrl=false,failDelete=false,missingExpiry=false,deletedUrl=null,beforePut=null
const deps={...common,createHash,randomBytes,async head(){throw Error('Stale HEAD must not be used for writes')},async get(name){
 reads++;const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:'"'+b.etag+'"',url:fullUrl?'https://fixture.private.blob.vercel-storage.com/'+name:name},stream:new Response(b.data).body}:null
},async put(name,data,opts){
 assert.equal(opts.access,'private');if(beforePut){const hook=beforePut;beforePut=null;hook(name)}const prior=blobs.get(name)
 if(opts.ifMatch?.replace(/^"|"$/g,'')!==prior?.etag||(!opts.allowOverwrite&&prior))throw Error('Precondition failed')
 const etag=randomBytes(16).toString('hex');blobs.set(name,{data,etag,ttlDays:opts.ttlDays});writes++;return {etag:'"'+etag+'"',url:name,...(opts.ttlDays&&!missingExpiry?{expiresAt:new Date(Date.now()+86400000)}:{})}
},async del(name,opts){deletedUrl=name;name=name.replace('https://fixture.private.blob.vercel-storage.com/','');if(blobs.get(name)?.etag!==opts.ifMatch?.replace(/^"|"$/g,''))throw Error('Precondition failed');if(failDelete)throw Error('Provider delete unavailable');blobs.delete(name)}}
delete deps.default
const handler=new Function(...Object.keys(deps),source)(...Object.values(deps))
process.env.BLOB_READ_WRITE_TOKEN=randomBytes(32).toString('hex')
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture';process.env.VERCEL='1'
const origin='https://nox.devs.surf'
async function login(user){
 globalThis.fetch=async()=>Response.json({user:{id:user,name:user,emailVerified:true},session:{userId:user,expiresAt:new Date(Date.now()+60000)}})
 const r=await chat.fetch(new Request(origin+'/api/auth/exchange',{method:'POST',headers:{origin,cookie:'__Host-noxid-test=fixture'}}))
 assert.equal(r.status,200)
 return {cookie:r.headers.get('set-cookie').split(';')[0],account:(await r.json()).account}
}
const owner=await login('fictional-owner'),editor=await login('fictional-editor'),viewer=await login('fictional-viewer')
assert.notEqual(owner.account,editor.account)
const call=(actor,body)=>handler.fetch(new Request(origin+'/api/projects',{method:'POST',headers:{origin,cookie:actor.cookie,'x-nox-project':'51'},body:JSON.stringify({accountBinding:actor.account,...body})}))

async function make(){
 let board=await (await call(owner,{op:'create',name:'Disposable test board',accountBound:true})).json()
 const code=board.code
 const invited=await (await call(owner,{op:'invite',code,revision:1,label:'Editor',role:'editor'})).json()
 const editorCode=invited.invite
 assert.equal((await call(editor,{op:'claim',code:editorCode,confirm:true})).status,200)
 board=await (await call(owner,{op:'add',code,revision:3,kind:'note',text:'fixture private note'})).json()
 return {code,editorCode,revision:board.revision,path:'nox/projects51/'+code.split('.')[0]+'.enc'}
}
let t=await make()
assert.equal((await call(editor,{op:'delete',code:t.editorCode,revision:t.revision})).status,403)
assert.equal((await call(owner,{op:'delete',code:t.code,revision:t.revision-1})).status,409)
assert.equal((await call(owner,{op:'read',code:t.code})).status,200)
beforePut=name=>{const old=blobs.get(name);blobs.set(name,{...old,etag:randomBytes(16).toString('hex')})}
assert.equal((await call(owner,{op:'delete',code:t.code,revision:t.revision})).status,409)
assert.equal((await call(owner,{op:'read',code:t.code})).status,200)
let result=await (await call(owner,{op:'delete',code:t.code,revision:t.revision})).json()
assert.deepEqual(result,{removed:true,cleanup:'deleted'});assert.equal(deletedUrl,t.path);assert.equal(blobs.has(t.path),false)
assert.equal((await call(owner,{op:'read',code:t.code})).status,403)
t=await make();failDelete=true
result=await (await call(owner,{op:'delete',code:t.code,revision:t.revision})).json()
assert.deepEqual(result,{removed:true,cleanup:'scheduled'})
const tomb=blobs.get(t.path);assert.equal(tomb.ttlDays,1)
assert.equal(common.unseal47(process.env.BLOB_READ_WRITE_TOKEN,t.path,tomb.data),undefined)
assert(!JSON.stringify(tomb).includes('fixture private note'))
assert.equal((await call(owner,{op:'read',code:t.code})).status,403)
assert.equal((await call(editor,{op:'read',code:t.editorCode})).status,403)
assert.equal((await call(editor,{op:'add',code:t.editorCode,revision:t.revision,kind:'note',text:'revive'})).status,403)
t=await make();missingExpiry=true
result=await (await call(owner,{op:'delete',code:t.code,revision:t.revision})).json()
assert.deepEqual(result,{removed:true,cleanup:'pending'})
assert.equal((await call(owner,{op:'read',code:t.code})).status,403)
console.log('PASS exact read ETag with stale HEAD unavailable, stale/concurrent/non-owner deletion denied, CAS removes content and access, conditional physical deletion and truthful scheduled/pending fallback')

fullUrl=true;failDelete=false;missingExpiry=false;t=await make();let beforeDirect=writes;result=await (await call(owner,{op:'delete',code:t.code,revision:t.revision})).json();assert.deepEqual(result,{removed:true,cleanup:'deleted'});assert.equal(writes,beforeDirect);assert.equal(deletedUrl,'https://fixture.private.blob.vercel-storage.com/'+t.path);assert.equal(blobs.has(t.path),false);console.log('PASS exact full URL conditional primary delete; no marker write if provider succeeds')
