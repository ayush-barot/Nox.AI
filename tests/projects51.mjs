// Exercise the shipped handler against an in-memory conditional blob store.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/projects.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map(),tasks=[]
const deps={...common,createHash,randomBytes,waitUntil:p=>tasks.push(p),async head(name){return {etag:blobs.get(name)?.etag}},async get(name){
 const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:`"${b.etag}"`,url:name},stream:new Response(b.data).body}:null
},async put(name,data,options){
 assert.equal(options.ifMatch?.replace(/^"|"$/g,''),blobs.get(name)?.etag)
 const etag=randomBytes(16).toString('hex')
 blobs.set(name,{data,etag})
 return {etag}
}}
deps.del=async name=>blobs.delete(name)
delete deps.default
const handler=new Function(...Object.keys(deps),source)(...Object.values(deps))
process.env.BLOB_READ_WRITE_TOKEN=randomBytes(32).toString('hex')
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture'
const origin='https://nox.devs.surf'
let cookie=''
async function login(){
 const r=await chat.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'x-nox-session-action':'login','x-nox-access':process.env.NOX_ACCESS_CODE}}))
 return r.headers.get('set-cookie').split(';')[0]
}
async function call(body){
 return handler.fetch(new Request(origin+'/api/projects',{method:'POST',headers:{origin,cookie,'x-nox-project':'51'},body:JSON.stringify(body)}))
}
assert.equal((await call({op:'create',name:'Board'})).status,401)
cookie=await login()
const create=await call({op:'create',name:'Board'})
assert.equal(create.status,201)
const {code}=await create.json()
const editor=(await (await call({op:'invite',code,revision:1,label:'Ana',role:'editor'})).json()).invite
const view=await (await call({op:'invite',code,revision:2,label:'Jay',role:'viewer'})).json()
const viewer=view.invite
cookie=await login()
assert.equal((await call({op:'add',code:viewer,kind:'task',text:'bad',revision:3})).status,403)
const added=await (await call({op:'add',code:editor,kind:'task',text:'Run tests',revision:3})).json()
assert.equal(added.items[0].author,'Ana')
assert(!added.members&&!added.code)
assert.equal((await call({op:'invite',code:editor,role:'editor',label:'x',revision:4})).status,403)
assert.equal((await call({op:'add',code:editor,kind:'task',text:'stale',revision:3})).status,409)
assert.equal((await call({op:'toggle',code:editor,item:added.items[0].id,revision:4})).status,200)
assert.equal((await (await call({op:'read',code:viewer})).json()).items[0].done,true)
assert.equal((await call({op:'revoke',code,member:view.members[1].id,revision:5})).status,200)
assert.equal((await call({op:'read',code:editor})).status,403)
assert(!JSON.stringify([...blobs.values()]).includes('Run tests'))
assert.equal((await call({op:'delete',code,revision:6})).status,200)
assert.equal((await call({op:'read',code:viewer})).status,403)
deps.get=async()=>{throw Object.assign(Error('Private blob not found'),{statusCode:404})}
const absent=new Function(...Object.keys(deps),source)(...Object.values(deps))
const missing=await absent.fetch(new Request(origin+'/api/projects',{method:'POST',headers:{origin,cookie,'x-nox-project':'51'},body:JSON.stringify({op:'read',code})}))
assert.equal(missing.status,403)
console.log('PASS board access, invitations, separate sessions, revision checks, revocation and removal')
