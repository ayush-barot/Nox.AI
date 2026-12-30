import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import chat from '../dist/api/chat.mjs'
import connector from '../dist/api/connector-tokens.mjs'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.GEMINI_API_KEY='fixture'
for(const prefix of ['GOOGLE','MICROSOFT']){process.env[prefix+'_CLIENT_ID']='fixture';process.env[prefix+'_CLIENT_SECRET']=randomBytes(32).toString('hex')}
const origin='https://nox.devs.surf',url=origin+'/api/chat'
const req=(body={},action='apps47',cookie='',extra={})=>chat.fetch(new Request(url,{method:'POST',headers:{origin,cookie,'content-type':'application/json','x-nox-session-action':action,...extra},body:JSON.stringify(body)}))
const login=async()=> (await req({},'login','',{'x-nox-access':process.env.NOX_ACCESS_CODE})).headers.get('set-cookie').split(';')[0]
const session=await login(),other=await login()
let scope='',provider='',calls=[]
globalThis.fetch=async (target,opts)=>{
 const u=new URL(target);calls.push({host:u.hostname,path:u.pathname,method:opts.method})
 if(u.hostname==='oauth2.googleapis.com'||u.hostname==='login.microsoftonline.com')return Response.json({access_token:'oauth-fixture-token',scope,expires_in:1800})
 assert.equal(opts.headers.Authorization,provider.startsWith('oauth:')?'Bearer oauth-fixture-token':'Bearer '+token)
 if(u.hostname==='www.googleapis.com'){assert.match(u.pathname,/calendar\/v3\/calendars\/primary\/events/);return Response.json({items:[{summary:'Calendar fixture',start:{date:'2027-01-01'},description:'PRIVATE'}]})}
 if(u.hostname==='graph.microsoft.com'){
  if(u.pathname.endsWith('/calendarView'))return Response.json({value:[{subject:'Event fixture',start:{dateTime:'2027-01-01',timeZone:'UTC'},body:'PRIVATE'}]})
  if(u.pathname.endsWith('/messages'))return Response.json({value:[{subject:'Mail fixture',from:{emailAddress:{name:'Sender'}},body:'PRIVATE'}]})
  if(u.pathname.endsWith('/joinedTeams'))return Response.json({value:[{displayName:'Team fixture',description:'PRIVATE'}]})
 }
 if(u.hostname==='api.airtable.com')return Response.json({bases:[{name:'Base fixture',id:'PRIVATE'}]})
 if(u.hostname==='api.dropboxapi.com'){assert.equal(opts.method,'POST');assert.deepEqual(JSON.parse(opts.body),{path:'',recursive:false,limit:15});return Response.json({entries:[{name:'File fixture',path_display:'PRIVATE'}]})}
 if(u.hostname==='api.hubapi.com')return Response.json({results:[{properties:{name:'Company fixture',email:'PRIVATE'}}]})
 if(u.hostname==='api.surveymonkey.com')return Response.json({data:[{title:'Survey fixture',id:'PRIVATE'}]})
 throw Error('unexpected endpoint')
}
for(const id of ['calendar','outlookcal','outlook','teams']){
 provider='oauth:'+id
 const status=await (await req({op:'status'},'apps47',session)).json()
 assert.equal(status.apps[id],'Connect')
 const start=await req({op:'start',name:id},'apps47',session);assert.equal(start.status,200)
 const auth=new URL((await start.json()).url);scope=auth.searchParams.get('scope');assert(scope);assert(auth.searchParams.has('code_challenge'))
 const pending=start.headers.get('set-cookie').split(';')[0]
 const callback=await chat.fetch(new Request(url+'?code=fixture&state='+auth.searchParams.get('state'),{headers:{cookie:pending}}))
 assert.equal(callback.headers.get('location'),'/#connections-'+id)
 const authCookie=callback.headers.getSetCookie().at(-1).split(';')[0]
 const result=await req({op:'list',name:id},'apps47',session+'; '+authCookie);assert.equal(result.status,200)
 const v=await result.json();assert.match(v.items[0],/fixture/);assert(!JSON.stringify(v).includes('PRIVATE'))
 assert.equal((await req({op:'list',name:id},'apps47',other+'; '+authCookie)).status,401)
}
const token='test_token_'+randomBytes(25).toString('hex')
const post=(b,cookie=session,extra={})=>connector.fetch(new Request(origin+'/api/connector-tokens',{method:'POST',headers:{origin,cookie,'x-nox-connector':'83','content-type':'application/json',...extra},body:JSON.stringify(b)}))
assert.equal((await post({op:'status'},'')).status,401)
assert.equal((await post({op:'status'},session,{origin:'https://evil.test'})).status,403)
for(const id of ['airtable','dropbox','hubspot','survey']){
 provider=id
 assert.equal((await post({op:'list',provider:id})).status,401)
 assert.equal((await post({op:'connect',provider:id,token,confirm:false})).status,400)
 const c=await post({op:'connect',provider:id,token,confirm:true});assert.equal(c.status,200)
 const rawCookie=c.headers.get('set-cookie');assert.match(rawCookie,/HttpOnly; Secure; SameSite=Strict/);assert(!rawCookie.includes(token))
 assert(!JSON.stringify(await c.json()).includes(token))
 const connected=session+'; '+rawCookie.split(';')[0]
 const s=await (await post({op:'status'},connected)).json();assert(s.providers[id].connected);assert(!JSON.stringify(s).includes(token))
 const otherS=await (await post({op:'status'},other+'; '+rawCookie.split(';')[0])).json();assert(!otherS.providers[id].connected)
 const r=await post({op:'list',provider:id},connected);assert.equal(r.status,200);const v=await r.json();assert.match(v.items[0],/fixture/);assert(!JSON.stringify(v).includes('PRIVATE'))
 const disconnected=await post({op:'disconnect',provider:id},connected);assert.match(disconnected.headers.get('set-cookie'),/Max-Age=0/)
}
assert.equal((await post({op:'connect',provider:'https://evil.test/',token,confirm:true})).status,400)
console.log('PASS 4 OAuth connectors, 4 scoped token connectors, private-field stripping, session isolation, disconnect and fixed destinations')
