// Actual shipped handler, synthetic verified identities and conditional private-blob adapter.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/projects.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map();let reads=0,writes=0
const deps={...common,createHash,randomBytes,async head(name){reads++;const b=blobs.get(name);if(!b)throw Object.assign(Error('not found'),{statusCode:404});return {etag:b.etag}},async get(name){
 reads++;const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:'"'+b.etag+'"',url:name},stream:new Response(b.data).body}:null
},async put(name,data,opts){
 assert.equal(opts.access,'private');const prior=blobs.get(name)
 if(opts.ifMatch?.replace(/^"|"$/g,'')!==prior?.etag||(!opts.allowOverwrite&&prior))throw Error('Precondition failed')
 const etag=randomBytes(16).toString('hex');blobs.set(name,{data,etag});writes++;return {etag}
},async del(name,opts){if(blobs.get(name)?.etag!==opts.ifMatch?.replace(/^"|"$/g,''))throw Error('Precondition failed');blobs.delete(name)}}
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
const create=await call(owner,{op:'create',name:'Fictional project'});assert.equal(create.status,201)
const {code}=await create.json()
const invite=await (await call(owner,{op:'invite',code,revision:1,label:'Editor',role:'editor'})).json()
const editorCode=invite.invite
const viewerCode=(await (await call(owner,{op:'invite',code,revision:2,label:'Viewer',role:'viewer'})).json()).invite
let result=await (await call(owner,{op:'add',code,kind:'note',text:'Original note',revision:3})).json()
const item=result.items[0].id,original=result.items[0]
assert.equal(result.revision,4)
const deniedBefore=reads
assert.equal((await call(editor,{op:'edit',code:editorCode,item,text:'wrong account',revision:4,accountBinding:owner.account})).status,409)
assert.equal(reads,deniedBefore)
assert.equal((await call(editor,{op:'edit',code:editorCode,item,text:'missing binding',revision:4,accountBinding:undefined})).status,409)
assert.equal((await call(viewer,{op:'edit',code:viewerCode,item,text:'bad',revision:4})).status,403)
assert.equal((await call(editor,{op:'edit',code:editorCode,item,text:'',revision:4})).status,400)
const before=writes
const race=await Promise.all([call(owner,{op:'edit',code,item,text:'Owner revision',revision:4}),call(editor,{op:'edit',code:editorCode,item,text:'Editor revision',revision:4})])
assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);assert.equal(writes,before+1)
const success=await race.find(r=>r.status===200).json()
assert.equal(success.revision,5)
assert.equal(success.items[0].id,item)
assert.equal(success.items[0].author,original.author);assert.equal(success.items[0].time,original.time)
assert(['Owner','Editor'].includes(success.items[0].editedBy))
const latest=await (await call(editor,{op:'read',code:editorCode})).json()
assert.equal(latest.items[0].text,success.items[0].text)
assert.equal((await call(editor,{op:'edit',code:editorCode,item,text:'stale',revision:4})).status,409)
let change=await (await call(editor,{op:'edit',code:editorCode,item,text:'Reviewed revision',revision:5})).json()
assert.equal(change.items[0].text,'Reviewed revision');assert.equal(change.items[0].editedBy,'Editor')
assert.equal((await call(owner,{op:'add',code,kind:'task',text:'Task',revision:6})).status,200)
result=await (await call(owner,{op:'read',code})).json()
assert.equal((await call(editor,{op:'edit',code:editorCode,item:result.items[1].id,text:'not a note',revision:7})).status,400)
const member=result.members.find(m=>m.label==='Editor').id
assert.equal((await call(owner,{op:'revoke',code,member,revision:7})).status,200)
assert.equal((await call(editor,{op:'edit',code:editorCode,item,text:'revoked',revision:8})).status,403)
assert.equal((await call(editor,{op:'read',code:editorCode})).status,403)
assert.equal((await call(viewer,{op:'read',code:viewerCode})).status,200)
assert(!JSON.stringify([...blobs.values()]).includes('Reviewed revision'))
assert.equal((await call(owner,{op:'delete',code,revision:8})).status,200)
assert.equal(blobs.size,0)
console.log('PASS actual board handler: signed fixture identities, account binding before storage, editor/viewer/revoked permissions, conditional concurrency, revision history metadata and encrypted storage')
