import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import chat from '../dist/api/chat.mjs'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture';process.env.VERCEL='1'
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.CLOUDFLARE_ACCOUNT_ID='a'.repeat(32);process.env.CLOUDFLARE_API_TOKEN='t'.repeat(40)
const base='https://nox.devs.surf'
globalThis.fetch=async()=>Response.json({user:{id:'fixture',name:'Account',emailVerified:true},session:{userId:'fixture',expiresAt:new Date(Date.now()+600000)}})
const login=await chat.fetch(new Request(base+'/api/auth/exchange',{method:'POST',headers:{origin:base,cookie:'__Host-noxid-test=managed'}}))
assert.equal(login.status,200)
const cookie=login.headers.get('set-cookie').split(';')[0],calls=[]
let reply
globalThis.fetch=async(url,opts)=>{calls.push(url);return reply()}
const send=()=>chat.fetch(new Request(base+'/api/chat',{method:'POST',headers:{origin:base,cookie,'content-type':'application/json','x-nox-session-action':'image'},body:JSON.stringify({prompt:'Fictional photo',aspect:'square',references:[]})}))
const cf=(status,code,message,headers={})=>()=>Response.json({success:false,errors:[{code,message}]},{status,headers})
reply=cf(400,9001,'Private prompt and token should never appear. Width must be divisible by 32.')
let r=await send(),d=await r.json();assert.equal(r.status,400);assert.equal(d.reason,'dimensions');assert.equal(d.providerCode,9001);assert.equal(d.providerStatus,400);assert(!JSON.stringify(d).includes('Private prompt'))
reply=cf(429,3036,'Daily free allocation used. Private account info.')
r=await send();d=await r.json();assert.equal(r.status,429);assert.equal(d.reason,'daily-quota');assert.equal(d.retryAfter,undefined);assert(!JSON.stringify(d).includes('Private account'))
reply=cf(429,'3040','Capacity temporarily exceeded.',{'retry-after':'7'})
r=await send();d=await r.json();assert.equal(d.reason,'temporary-capacity');assert.equal(d.retryAfter,7)
reply=cf(400,9002,'Arbitrary untrusted message secret')
r=await send();d=await r.json();assert.equal(d.reason,'invalid-request');assert.equal(d.providerCode,9002);assert(!JSON.stringify(d).includes('untrusted'))
r=await send();d=await r.json();assert.equal(d.reason,'local-rate');assert(d.retryAfter>=1&&d.retryAfter<=60);assert.equal(calls.length,4)
const now=Date.now;Date.now=()=>now()+61000
try{
 reply=()=>new Response(Buffer.from([255,216,255,217]),{headers:{'content-type':'image/jpeg'}})
 assert.equal((await send()).status,200)
 reply=()=>new Response('secret'.repeat(2500),{status:400})
 r=await send();d=await r.json();assert.equal(d.reason,'invalid-request');assert(!JSON.stringify(d).includes('secret'))
 reply=()=>Response.json({success:false,errors:[{code:3036,message:'Daily free allocation'}]})
 r=await send();d=await r.json();assert.equal(d.reason,'daily-quota')
}finally{Date.now=now}
console.log('PASS upstream diagnostic numeric code, safe classification, quota/capacity/local retry and bounded private body')
