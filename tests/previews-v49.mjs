// Exercise the shipped handler against an in-memory conditional blob store.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/previews.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map(),tasks=[]
const deps={...common,randomBytes,waitUntil:p=>tasks.push(p),async head(name){return {etag:blobs.get(name)?.etag}},async get(name){
 const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:`"${b.etag}"`,url:name},stream:new Response(b.data).body}:null
},async put(name,data,options){
 assert.equal(options.ifMatch,blobs.get(name)?.etag)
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
 return handler.fetch(new Request(origin+'/api/previews',{method:'POST',headers:{origin,cookie,'x-nox-preview':'49'},body:JSON.stringify(body)}))
}

const files=[['index.html','<p>Private project sample</p>'],['app.js','document.title="Test"']]
assert.equal((await call({op:'deploy',files})).status,401)
cookie=await login()
assert.equal((await call({op:'deploy',files:[...files,['api/handler.js','bad']]})).status,400)
assert.equal((await call({op:'deploy',files:[...files,['../local.js','bad']]})).status,400)
const created=await call({op:'deploy',files})
assert.equal(created.status,201)
const {id,revision}=await created.json()
assert.equal(revision,1)
assert(!JSON.stringify([...blobs.values()]).includes('Private project sample'))
const updated=await call({op:'save',id,revision,data:{count:8}})
assert.equal((await updated.json()).revision,2)
assert.equal((await call({op:'save',id,revision,data:{count:5}})).status,409)
const restored=await (await call({op:'load',id})).json()
assert.deepEqual(restored.files,files);assert.equal(restored.data.count,8)
const first=cookie;cookie=await login()
assert.equal((await call({op:'load',id})).status,404)
cookie=first
assert.equal((await call({op:'remove',id,revision:2})).status,200)
assert.equal((await call({op:'load',id})).status,404)
console.log('PASS deploy, encrypted storage, update, stale revision, reload, session isolation and removal')
