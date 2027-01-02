import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import chat from '../dist/api/chat.mjs'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture';process.env.VERCEL='1'
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.CLOUDFLARE_ACCOUNT_ID='a'.repeat(32)
process.env.CLOUDFLARE_API_TOKEN='t'.repeat(40)
const base='https://nox.devs.surf'
globalThis.fetch=async()=>Response.json({user:{id:'fixture',name:'Account',emailVerified:true},session:{userId:'fixture',expiresAt:new Date(Date.now()+60000)}})
const login=await chat.fetch(new Request(base+'/api/auth/exchange',{method:'POST',headers:{origin:base,cookie:'__Host-noxid-test=managed'}}))
assert.equal(login.status,200)
const cookie=login.headers.get('set-cookie').split(';')[0],calls=[],prompts=[]
globalThis.fetch=async(url,opts)=>{
 assert.match(url,/\/flux-2-klein-4b$/)
 const f=await new Response(opts.body,{headers:{'content-type':opts.headers['content-type']}}).formData()
 prompts.push(f.get('prompt'));calls.push([f.get('width'),f.get('height'),f.get('input_image_0')?.type||null])
 return new Response(Buffer.from([255,216,255,217]),{headers:{'content-type':'image/jpeg'}})
}
const send=(aspect,prompt='a fictional red cube')=>chat.fetch(new Request(base+'/api/chat',{method:'POST',headers:{origin:base,cookie,'content-type':'application/json','x-nox-session-action':'image'},body:JSON.stringify({prompt,aspect,references:[Buffer.from([255,216,255,217]).toString('base64')]})}))
assert.equal((await send('wide')).status,200)
assert.equal((await send('tall')).status,200)
assert.equal((await send('portrait')).status,200)
assert.deepEqual(calls,[['1280','720','image/jpeg'],['576','1024','image/jpeg'],['768','1024','image/jpeg']])
const max='a'.repeat(2045)+'🟦x';assert.equal(max.length,2048)
assert.equal((await send('square',max+'x')).status,400)
assert.equal((await send('square','bad '+String.fromCharCode(0xd800))).status,400)
assert.equal(calls.length,3)
assert.equal((await send('square',max)).status,200)
assert.equal(prompts.at(-1),max)
console.log('PASS authenticated model dimensions, reference multipart, exact Unicode boundary, no upstream for invalid prompt')
