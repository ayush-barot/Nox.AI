import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import chat from '../dist/api/chat.mjs'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture';process.env.VERCEL='1'
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.CLOUDFLARE_ACCOUNT_ID='a'.repeat(32);process.env.CLOUDFLARE_API_TOKEN='t'.repeat(40)
const base='https://nox.devs.surf'
globalThis.fetch=async()=>Response.json({user:{id:'fixture',name:'Account',emailVerified:true},session:{userId:'fixture',expiresAt:new Date(Date.now()+3600000)}})
const login=await chat.fetch(new Request(base+'/api/auth/exchange',{method:'POST',headers:{origin:base,cookie:'__Host-noxid-test=managed'}}))
assert.equal(login.status,200)
const cookie=login.headers.get('set-cookie').split(';')[0],now=Date.now
let n=0,reply,offset=0
globalThis.fetch=async()=>{n++;return reply()}
const send=()=>chat.fetch(new Request(base+'/api/chat',{method:'POST',headers:{origin:base,cookie,'content-type':'application/json','x-nox-session-action':'image'},body:JSON.stringify({prompt:'Fictional photo',aspect:'square',references:[]})}))
Date.now=()=>now()+offset
async function check(make,status,reason,providerStatus){
 const before=n;offset+=61000;reply=make
 const r=await send();assert.equal(n,before+1);assert.equal(r.status,status)
 const d=await r.json();assert.equal(d.reason,reason);assert.equal(d.providerStatus,providerStatus)
 assert.equal(d.retryAfter,undefined);assert(!JSON.stringify(d).includes('private-marker'))
}
try{
 let cancelled=false,pulls=0
 await check(()=>new Response(new ReadableStream({pull(c){pulls++;c.enqueue(new Uint8Array(1024*1024));if(pulls>=20)c.close()},cancel(){cancelled=true}})),502,'invalid-output',200)
 assert(cancelled&&pulls<20,{cancelled,pulls})
 let headerCancelled=false
 await check(()=>new Response(new ReadableStream({pull(c){c.enqueue(new Uint8Array(8))},cancel(){headerCancelled=true}}),{headers:{'content-length':'9000000'}}),502,'invalid-output',200)
 assert(headerCancelled)
 await check(()=>new Response(''),502,'invalid-output',200)
 await check(()=>new Response('{"private-marker":'),502,'invalid-output',200)
 await check(()=>Response.json({success:true,result:{text:'private-marker'}}),502,'invalid-output',200)
 await check(()=>new Response('private-marker'),502,'invalid-output',200)
 await check(()=>new Response(new Uint8Array(3000001).fill(1)),502,'invalid-output',200)
 await check(()=>Response.json({success:false,errors:[{code:3030,message:'private-marker'}]}),400,'model-input',200)
 await check(()=>{throw new DOMException('private-marker','TimeoutError')},504,'timeout',undefined)
 await check(()=>{throw new TypeError('private-marker')},502,'network-or-interrupted',undefined)
 // Valid raw and JSON-encoded image preserve exact bytes; no real provider.
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+WUDsAAAAASUVORK5CYII=','base64')
 for(const make of [()=>new Response(png),()=>Response.json({success:true,result:{image:png.toString('base64')}})]){
  offset+=61000;reply=make;const r=await send()
  assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await r.arrayBuffer()),png)
 }
}finally{Date.now=now}
console.log('PASS bounded streaming, oversized/empty/malformed HTTP 200, envelope status, safe timeout/network causes, raw/encoded valid output')
