/* Explicit access check: no provider data in response, exact endpoints, no write. */
import assert from 'node:assert/strict'
import {randomBytes,createHmac} from 'node:crypto'
import chat,{owner47,seal47} from '../dist/api/chat.mjs'
import tokens from '../dist/api/connector-tokens.mjs'
import git from '../dist/api/github-write.mjs'
const origin='https://nox.devs.surf',secret='fixture_'+randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=secret
process.env.NOX_ACCESS_CODE=secret
process.env.GROQ_API_KEY='fixture'
process.env.GOOGLE_CLIENT_ID='fixture'
process.env.GOOGLE_CLIENT_SECRET=secret
const account='a'.repeat(64),other='b'.repeat(64),token='fixture-token-123456789'
function session(id){
 const p=(Math.floor(Date.now()/1000)+3600)+'.'+randomBytes(24).toString('base64url')+id
 return '__Host-nox_session='+p+'.'+createHmac('sha256',secret).update('nox-session-v30:'+p).digest('base64url')
}
function request(path,header,value,b,cookie,site=origin){
 return new Request(origin+path,{method:'POST',headers:{origin:site,'content-type':'application/json',[header]:value,cookie:cookie||''},body:JSON.stringify(b)})
}
const sessionCookie=session(account),otherSession=session(other),now=Date.now()
const identity=owner47(request('/api/chat','x-nox-session-action','apps47',{},sessionCookie))
const oauthCookie='__Host-n47_calendar='+seal47(secret,'calendar/'+identity,{token,scopes:['https://www.googleapis.com/auth/calendar.events.owned.readonly'],exp:now+3600000})
const tokenCookie='__Host-nox_meta83_airtable='+seal47(secret,'metadata83/'+identity+'/airtable',{token,exp:now+1800000})
const gitCookie='__Host-nox_gitwrite82='+seal47(secret,'gitwrite82/'+identity,{token,repo:'sample/fixture',login:'sample',connection:'fixture',defaultBranch:'main',exp:now+1800000})
const cookie=sessionCookie+'; '+[oauthCookie,tokenCookie,gitCookie].join('; ')
const calls=[]
let refuse=false,denyPush=false
globalThis.fetch=async(url,opts)=>{
 const u=new URL(url)
 assert.equal(opts.headers.Authorization,'Bearer '+token)
 assert.equal(opts.redirect,'error')
 calls.push([u.origin+u.pathname,opts.method||'GET'])
 if(refuse)return Response.json({error:'PRIVATE upstream'}, {status:403})
 if(u.origin+u.pathname==='https://www.googleapis.com/calendar/v3/calendars/primary/events')return Response.json({items:[{summary:'PRIVATE event',start:{date:'2026-12-31'}}]})
 if(u.href==='https://api.airtable.com/v0/meta/bases')return Response.json({bases:[{name:'PRIVATE base'}]})
 if(u.href==='https://api.github.com/repos/sample/fixture')return Response.json({full_name:'sample/fixture',permissions:{push:!denyPush},private:true})
 throw Error('Unexpected fixture endpoint: '+u.origin+u.pathname)
}
const oauth=(b,c=cookie,site=origin)=>chat.fetch(request('/api/chat','x-nox-session-action','apps47',b,c,site))
const scoped=(b,c=cookie,site=origin)=>tokens.fetch(request('/api/connector-tokens','x-nox-connector','83',b,c,site))
const github=(b,c=cookie,site=origin)=>git.fetch(request('/api/github-write','x-nox-github-write','82',b,c,site))
const checks=[[oauth,{name:'calendar'},oauthCookie],[scoped,{provider:'airtable'},tokenCookie],[github,{},gitCookie]]
for(const [post,key,local] of checks){
 const status=await post({op:'status'});assert(status.ok)
 const pre=calls.length
 assert.equal((await post({op:'verify',...key})).status,400)
 assert.equal((await post({op:'verify',...key,confirm:true},otherSession+'; '+local)).status,401)
 assert.equal((await post({op:'verify',...key,confirm:true},cookie,'https://evil.test')).status,403)
 assert.equal(calls.length,pre)
 const res=await post({op:'verify',...key,confirm:true})
 assert.equal(res.status,200);assert.deepEqual(await res.json(),{verified:true})
 assert.equal(res.headers.get('set-cookie'),null)
 assert.match(res.headers.get('cache-control'),/no-store/)
 assert.equal(calls.length,pre+1)
 refuse=true
 const bad=await post({op:'verify',...key,confirm:true})
 assert(!bad.ok);const value=JSON.stringify(await bad.json())
 assert(!value.includes('PRIVATE')&&!value.includes(token))
 refuse=false
}
denyPush=true;assert.equal((await github({op:'verify',confirm:true})).status,403)
assert.deepEqual([...new Set(calls.map(([url])=>url))],['https://www.googleapis.com/calendar/v3/calendars/primary/events','https://api.airtable.com/v0/meta/bases','https://api.github.com/repos/sample/fixture'])
assert(calls.every(([,method])=>method==='GET'))
console.log('PASS explicit confirmation, status-only no read, owner/origin guards, verified boolean only, provider rejection, GitHub reported push permission, no cookie change or write')
