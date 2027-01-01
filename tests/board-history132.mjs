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

let board=await (await call(owner,{op:'create',name:'History fixture',accountBound:true})).json()
const code=board.code
let inv=await (await call(owner,{op:'invite',code,revision:1,label:'Editor',role:'editor'})).json(),editorCode=inv.invite
inv=await (await call(owner,{op:'invite',code,revision:2,label:'Viewer',role:'viewer'})).json();const viewerCode=inv.invite
assert.equal((await call(editor,{op:'claim',code:editorCode,confirm:true})).status,200)
assert.equal((await call(viewer,{op:'claim',code:viewerCode,confirm:true})).status,200)
board=await (await call(owner,{op:'add',code,revision:5,kind:'note',text:'Original private prior text'})).json()
const item=board.items[0].id
board=await (await call(editor,{op:'edit',code:editorCode,revision:6,item,text:'Second text'})).json();assert.equal(board.items[0].hasHistory,true)
assert(!JSON.stringify(board).includes('Original private prior text'))
assert.equal((await call(viewer,{op:'history',code:viewerCode,item})).status,403)
assert(!JSON.stringify(await (await call(viewer,{op:'read',code:viewerCode})).json()).includes('Original private prior text'))
let h=await (await call(editor,{op:'history',code:editorCode,item})).json()
assert.equal(h.current.text,'Second text');assert.equal(h.versions[0].text,'Original private prior text')
assert.equal(h.versions[0].by,'Owner');assert.equal(h.versions[0].revision,6)
const selected=h.versions[0].id
assert.equal((await call(editor,{op:'restore',code:editorCode,item,version:selected,revision:7})).status,400)
assert.equal((await call(viewer,{op:'restore',code:viewerCode,item,version:selected,revision:7,confirm:true})).status,403)
assert.equal((await call(owner,{op:'edit',code,revision:7,item,text:'Third text'})).status,200)
assert.equal((await call(editor,{op:'restore',code:editorCode,item,version:selected,revision:7,confirm:true})).status,409)
h=await (await call(editor,{op:'history',code:editorCode,item})).json();assert.equal(h.revision,8)
board=await (await call(editor,{op:'restore',code:editorCode,item,version:selected,revision:8,confirm:true})).json()
assert.equal(board.revision,9);assert.equal(board.items[0].text,'Original private prior text');assert.equal(board.items[0].restoredFrom,6);assert.equal(board.items[0].author,'Owner')
h=await (await call(owner,{op:'history',code,item})).json();assert.equal(h.versions[0].text,'Third text')
let rev=9
for(let i=0;i<8;i++){
 const r=await call(owner,{op:'edit',code,revision:rev++,item,text:'v'+i+'x'.repeat(11990)});assert.equal(r.status,200)
}
h=await (await call(owner,{op:'history',code,item})).json();assert.equal(h.versions.length,5);assert.equal(h.current.text,'v7'+'x'.repeat(11990))
board=await (await call(owner,{op:'add',code,revision:rev++,kind:'note',text:'other note'})).json()
const other=board.items.find(n=>n.id!==item).id
for(let i=0;i<7;i++){const r=await call(owner,{op:'edit',code,revision:rev++,item:other,text:'v'+i+'z'.repeat(11990)});assert.equal(r.status,200)}
const [path,blob]=[...blobs.entries()][0];const state=common.unseal47(process.env.BLOB_READ_WRITE_TOKEN,path,blob.data)
assert(state.items.every(x=>(x.history||[]).length<=5))
assert(state.items.flatMap(x=>x.history||[]).reduce((n,v)=>n+Buffer.byteLength(JSON.stringify(v)),0)<=100000)
assert.equal(state.items.find(n=>n.id===item).text,'v7'+'x'.repeat(11990))
assert.equal(state.items.find(n=>n.id===other).text,'v6'+'z'.repeat(11990))
const member=board.members.find(m=>m.label==='Editor').id
assert.equal((await call(owner,{op:'revoke',code,member,revision:rev++})).status,200)
assert.equal((await call(editor,{op:'history',code:editorCode,item})).status,403)
assert.equal((await call(owner,{op:'delete',code,revision:rev})).status,200)
console.log('PASS history privacy, bounded snapshot retention, stale restore conflict, explicit restore as new revision, original author preserved, viewer/revocation denial, current notes protected')
