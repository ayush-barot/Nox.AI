// Discard a running synthetic job; conditional storage prevents late overwrite.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/jobs.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map(),tasks=[]
let changed=false
const deps={...common,randomBytes,waitUntil:p=>tasks.push(p),async head(name){return {etag:changed?'different':blobs.get(name).etag}},async get(name){
 const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:'"'+b.etag+'"'},stream:new Response(b.data).body}:null
},async put(name,data,options){
 assert.equal(options.ifMatch,blobs.get(name)?.etag)
 const etag=randomBytes(16).toString('hex')
 blobs.set(name,{data,etag})
 return {etag}
}}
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
 return handler.fetch(new Request(origin+'/api/jobs',{method:'POST',headers:{origin,cookie,'x-nox-job':'48'},body:JSON.stringify(body)}))
}
assert.equal((await call({op:'status'})).status,401)
cookie=await login()
assert.equal((await call({op:'start',kind:'answer',prompt:''})).status,400)
let finish
globalThis.fetch=()=>new Promise(resolve=>finish=()=>resolve(Response.json({choices:[{finish_reason:'stop',message:{content:'mock answer'}}]})))
const start=await call({op:'start',kind:'answer',prompt:'private question'})
assert.equal(start.status,202)
const {run}=await start.json()
assert.equal((await call({op:'discard',previous:'wrong'})).status,409)
assert.equal((await call({op:'status'})).status,200)
const discarded=await call({op:'discard',previous:run})
assert.equal(discarded.status,200)
const d=await discarded.json();assert.equal(d.state,'discarded');assert(d.blockedUntil>Date.now())
assert.equal((await call({op:'start',kind:'answer',prompt:'another',previous:run})).status,409)
assert.equal((await call({op:'clear',previous:run})).status,409)
finish();await Promise.all(tasks)
const late=await (await call({op:'status'})).json()
assert.equal(late.state,'discarded');assert(!late.text.includes('mock answer'))
assert.equal((await call({op:'discard',previous:run})).status,409)
const realNow=Date.now;Date.now=()=>realNow()+71000
try{
 assert.equal((await call({op:'clear',previous:run})).status,200)
 assert.equal((await (await call({op:'status'})).json()).state,'empty')
}finally{Date.now=realNow}
console.log('PASS discard current run, stale run denied, late answer cannot overwrite, no new job/clear before original time bound')
