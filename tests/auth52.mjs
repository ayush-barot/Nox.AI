import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import chat from '../dist/api/chat.mjs'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='test'
const base='https://nox.devs.surf'
process.env.VERCEL='1'
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
const old=await chat.fetch(new Request(base+'/api/chat',{method:'POST',headers:{origin:base,'x-nox-session-action':'login','x-nox-access':process.env.NOX_ACCESS_CODE}}))
assert.equal(old.status,410)
const exchange=(origin=base,cookie='__Host-noxid-test=managed; private=do-not-forward')=>chat.fetch(new Request(base+'/api/auth/exchange',{method:'POST',headers:{origin,cookie}}))
const state=cookie=>chat.fetch(new Request(base+'/api/chat',{headers:{cookie}})).then(r=>r.json())
let verified=false,user='alice'
globalThis.fetch=async (url,options)=>{
 assert.equal(url.pathname,'/neondb/auth/get-session')
 assert.equal(options.headers.cookie,'test=managed')
 return Response.json({user:{id:user,name:'Account',emailVerified:verified},session:{userId:user,expiresAt:new Date(Date.now()+60000)}})
}
assert.equal((await exchange('https://example.test')).status,403)
assert.equal((await exchange()).status,401)
verified=true
const login=await exchange()
assert.equal(login.status,200)
const cookie=login.headers.get('set-cookie').split(';')[0]
assert.match(login.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict/)
const a=await state(cookie)
assert(a.authenticated&&a.account.length===64)
assert.equal((await state(cookie+'z')).authenticated,false)
assert.equal((await exchange(base,cookie+'; __Host-noxid-test=managed')).headers.get('set-cookie'),null)
user='bob'
const b=await (await exchange()).json()
assert.notEqual(a.account,b.account)
console.log('PASS origin, provider cookie isolation, verified email, signature, stable session, separate account IDs')
const social=(callbackURL=base+'/')=>chat.fetch(new Request(base+'/api/auth/sign-in/social',{method:'POST',headers:{origin:base,'content-type':'application/json'},body:JSON.stringify({provider:'google',callbackURL,errorCallbackURL:'https://example.invalid/',scope:'extra'})}))
let redirect='https://managed.example.test/start'
globalThis.fetch=async(url,opts)=>{
 assert.equal(url.pathname,'/neondb/auth/sign-in/social')
 assert.deepEqual(JSON.parse(opts.body),{provider:'google',callbackURL:base+'/',disableRedirect:true})
 return Response.json({url:redirect})
}
assert.equal((await social('https://example.invalid/')).status,400)
assert.equal((await (await social()).json()).url,redirect)
redirect='javascript:void(0)'
assert.equal((await social()).status,502)
globalThis.fetch=async url=>Response.json({path:url.pathname})
const otp=await chat.fetch(new Request(base+'/api/auth/sign-in/email-otp',{method:'POST',headers:{origin:base},body:'{}'}))
assert.equal((await otp.json()).path,'/neondb/auth/sign-in/email-otp')
console.log('PASS managed OAuth URL, fixed callback, unsafe scheme rejection and email OTP routing')
