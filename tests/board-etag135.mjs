// Actual shipped handler, synthetic verified identities and conditional private-blob adapter.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/projects.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map();let reads=0,writes=0,fullUrl=false,failDelete=false,missingExpiry=false,deletedUrl=null,beforePut=null,missingGetTag=false,weakGetTag=false,headAllowed=false,headRace=false,readRace=false,heads=0,readsSinceHead=0
const deps={...common,createHash,randomBytes,async head(name){heads++;readsSinceHead=0;if(!headAllowed)throw Error('HEAD unavailable');const b=blobs.get(name);if(!b)throw Object.assign(Error('not found'),{statusCode:404});return {etag:'"'+(headRace&&heads%2===0?'wrong-tag':b.etag)+'"',url:'https://fixture.private.blob.vercel-storage.com/'+name}},async get(name){
 reads++;readsSinceHead++;const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:missingGetTag?undefined:weakGetTag?'W/"'+b.etag+'"':'"'+b.etag+'"',url:fullUrl?'https://fixture.private.blob.vercel-storage.com/'+name:name},stream:new Response(readRace&&heads%2===1&&readsSinceHead===1?b.data+'changed':b.data).body}:null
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
missingGetTag=true;headAllowed=true;heads=0;let oldWrites=writes
let result=await (await call(owner,{op:'delete',code:t.code,revision:t.revision})).json()
assert.deepEqual(result,{removed:true,cleanup:'deleted'});assert.equal(heads,2);assert.equal(writes,oldWrites);assert.equal(blobs.has(t.path),false)
missingGetTag=false;weakGetTag=false;headAllowed=false
t=await make()
weakGetTag=true;headAllowed=true;heads=0
result=await (await call(owner,{op:'delete',code:t.code,revision:t.revision})).json();assert.deepEqual(result,{removed:true,cleanup:'deleted'});assert.equal(heads,2)
weakGetTag=false;headAllowed=false;t=await make()
missingGetTag=true;headAllowed=true;heads=0;headRace=true
let r=await call(owner,{op:'delete',code:t.code,revision:t.revision})
assert.equal(r.status,409);assert(blobs.has(t.path))
headRace=false;heads=0;readRace=true
r=await call(owner,{op:'delete',code:t.code,revision:t.revision})
assert.equal(r.status,409);assert(blobs.has(t.path))
readRace=false;heads=0;headAllowed=false
r=await call(owner,{op:'delete',code:t.code,revision:t.revision});assert.equal(r.status,503);assert(blobs.has(t.path))
missingGetTag=false;headAllowed=true
assert.equal((await call(owner,{op:'read',code:t.code})).status,200)
assert.equal((await call(owner,{op:'delete',code:t.code,revision:t.revision})).status,200)
console.log('PASS missing/weak GET ETag guarded metadata recovery, exact ciphertext and two HEAD match, incorrect/stale/missing HEAD fails closed, no extra HEAD on strong tags.')
