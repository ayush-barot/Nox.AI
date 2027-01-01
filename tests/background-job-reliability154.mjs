// Test actual job handler with missing/weak storage tags and incomplete provider output.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/jobs.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map(),tasks=[]
let changed=false,weak=false,missing=false,missingPut=false,race=false,reads=0,heads=0,writes=0
const deps={...common,randomBytes,waitUntil:p=>tasks.push(p),async head(name){heads++;return {etag:changed?'different':race&&heads%2===0?'race':blobs.get(name).etag}},async get(name){
 reads++;const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:missing?undefined:weak?'W/\"'+b.etag+'\"':'\"'+b.etag+'\"'},stream:new Response(b.data).body}:null
},async put(name,data,options){
 assert.equal(options.ifMatch,blobs.get(name)?.etag)
 const etag=randomBytes(16).toString('hex')
 blobs.set(name,{data,etag});writes++
 return missingPut?{}:{etag}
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
assert.equal((await call({op:'status',accountBinding:'b'.repeat(64)})).status,409)
assert.equal((await call({op:'status',accountBinding:'legacy'})).status,200)
assert.equal((await call({op:'start',kind:'answer',prompt:''})).status,400)
let finish
globalThis.fetch=()=>new Promise(resolve=>finish=()=>resolve(Response.json({choices:[{finish_reason:'stop',message:{content:'mock answer'}}]})))
const start=await call({op:'start',kind:'answer',prompt:'private question'})
assert.equal(start.status,202)
const {run}=await start.json()
assert.equal((await call({op:'clear',previous:run})).status,409)
assert.equal((await (await call({op:'status'})).json()).state,'running')
finish();await Promise.all(tasks)
assert.equal((await (await call({op:'status'})).json()).text,'mock answer')
assert(!JSON.stringify([...blobs.values()]).includes('mock answer'))
assert.equal((await call({op:'clear',previous:'stale'})).status,409)
const first=cookie;cookie=await login()
assert.equal((await (await call({op:'status'})).json()).state,'empty')
cookie=first
changed=true
assert.equal((await call({op:'clear',previous:run})).status,409)
assert.equal((await (await call({op:'status'})).json()).text,'mock answer')
changed=false
assert.equal((await (await call({op:'clear',previous:run})).json()).state,'empty')
assert.equal((await (await call({op:'status'})).json()).state,'empty')
// Missing GET/PUT tag: exact ciphertext and two HEAD revisions must agree.
missing=true;missingPut=true;heads=0;let calls=0
globalThis.fetch=async()=>{calls++;return Response.json({model:'fixture',choices:[{finish_reason:'stop',message:{content:'complete fixture'}}]})}
let r=await call({op:'start',kind:'answer',prompt:'fictional task'})
assert.equal(r.status,202);let entry=await r.json()
await Promise.all(tasks)
let completed=await (await call({op:'status'})).json()
assert.equal(completed.text,'complete fixture');assert.equal(completed.provider,'Groq');assert.equal(completed.model,'openai/gpt-oss-120b');assert.equal(calls,1)
assert(heads>=4)
const before=writes;race=true;heads=0
r=await call({op:'clear',previous:entry.run});assert.equal(r.status,409);assert.equal(writes,before)
assert.equal((await (await call({op:'status'})).json()).text,'complete fixture')
race=false;missing=false;weak=true;heads=0
r=await call({op:'clear',previous:entry.run});assert.equal(r.status,200)
assert(heads>=2)
// A truncated response cannot be stored as successful; fallback requires complete output.
missingPut=false;weak=false;process.env.GEMINI_API_KEY='fixture-gemini';calls=0
globalThis.fetch=async()=>{calls++;return Response.json({choices:[{finish_reason:calls===1?'length':'stop',message:{content:calls===1?'partial answer':'complete fallback'}}]})}
r=await call({op:'start',kind:'answer',prompt:'fictional second task'});assert.equal(r.status,202)
entry=await r.json();await Promise.all(tasks);completed=await (await call({op:'status'})).json();assert.equal(completed.text,'complete fallback');assert.equal(completed.provider,'Gemini');assert.equal(calls,2)
assert.equal((await call({op:'clear',previous:entry.run})).status,200)
globalThis.fetch=async()=>Response.json({choices:[{finish_reason:'length',message:{content:'partial answer'}}]})
r=await call({op:'start',kind:'answer',prompt:'fictional incomplete task'});assert.equal(r.status,202);await Promise.all(tasks)
completed=await (await call({op:'status'})).json();assert.equal(completed.state,'failed');assert.match(completed.text,/No complete AI result/);assert(!completed.text.includes('partial answer'))
console.log('PASS authenticated encrypted jobs, stable missing/weak GET/PUT tag recovery, race denial, complete-provider attribution/fallback, failed incomplete answers')
