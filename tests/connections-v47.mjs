import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import app from '../dist/api/chat.mjs'
const origin='https://nox.devs.surf',base=origin+'/api/chat'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.GEMINI_API_KEY='fixture'
for(const n of ['GITHUB','GOOGLE','LINKEDIN']){
 process.env[n+'_CLIENT_ID']='fixture'
 process.env[n+'_CLIENT_SECRET']=randomBytes(32).toString('hex')
}
let cookie=''
const post=(action,body={},extra={})=>app.fetch(new Request(base,{method:'POST',headers:{origin,cookie,'x-nox-session-action':action,'content-type':'application/json',...extra},body:JSON.stringify(body)}))
assert.equal((await post('apps47',{op:'status'})).status,401)
const login=await post('login',{}, {'x-nox-access':process.env.NOX_ACCESS_CODE})
assert.equal(login.status,200)
cookie=login.headers.get('set-cookie').split(';')[0]
const session=cookie
const info=await (await app.fetch(new Request(base,{headers:{cookie}}))).json()
assert(info.syncSession)
assert.equal((await post('apps47',{op:'list',name:'github'})).status,401)
const endpoints=[]
globalThis.fetch=async (u,opts)=>{
 endpoints.push(String(u))
 if(opts.method==='POST'&&String(u).includes('generateContent')){
  const content=JSON.parse(opts.body)
  assert.equal(content.contents[0].parts[0].inline_data.mime_type,'video/mp4')
  return Response.json({candidates:[{content:{parts:[{text:'test audiovisual result'}]}}]})
 }
 if(opts.method==='POST')return Response.json({access_token:'mock-access-token',expires_in:3600,...(String(u).includes('github')?{scope:''}:String(u).includes('linkedin')?{scope:'openid profile extra_fixture'}:{})})
 assert.equal(opts.headers.Authorization,'Bearer mock-access-token')
 return Response.json(u.includes('/user/repos')?[{full_name:'team/project',default_branch:'main',private:false},{full_name:'team/private-fixture',default_branch:'main',private:true}]:u.includes('drive/v3')?{files:[{name:'Report',modifiedTime:'now'}]}:u.includes('linkedin')?{name:'Example'}:u.includes('maxResults')?{messages:[{id:'1'}]}:{payload:{headers:[{name:'Subject',value:'Fixture'}]}})
}
for(const name of ['github','gmail','linkedin','drive']){
 cookie=session
 const before=await (await post('apps47',{op:'status'})).json();assert.equal(before.apps[name],'Connect');assert.equal(before.permissions[name].granted,null);assert.equal(before.permissions[name].expiresAt,null)
 const start=await post('apps47',{op:'start',name})
 assert.equal(start.status,200)
 const url=new URL((await start.json()).url)
 const pending=start.headers.get('set-cookie').split(';')[0]
 const cb=base+'?code=mock&state='+url.searchParams.get('state')
 const invalid=await app.fetch(new Request(cb+'x',{headers:{cookie:pending}}))
 assert.equal(invalid.headers.get('location'),'/#connections-failed')
 const ok=await app.fetch(new Request(cb,{headers:{cookie:pending}}))
 assert.equal(ok.headers.get('location'),'/#connections-'+name)
 const cookies=ok.headers.getSetCookie()
 assert(!cookies.join('').includes('mock-access-token'))
 cookie=session+'; '+cookies.at(-1).split(';')[0]
 const status=await (await post('apps47',{op:'status'})).json()
 assert.equal(status.apps[name],'Connected')
 assert(status.permissions[name].expiresAt>Date.now())
 assert(!JSON.stringify(status).includes('mock-access-token'))
 if(name==='github'){assert.deepEqual(status.permissions[name].requested,[]);assert.deepEqual(status.permissions[name].granted,[])}
 if(name==='linkedin')assert.deepEqual(status.permissions[name].extraScopes,['extra_fixture'])
 if(name==='gmail'||name==='drive')assert.equal(status.permissions[name].scopeStatus,'Provider did not report scopes')
 const items=await (await post('apps47',{op:'list',name})).json()
 assert.equal(items.items.length,1);assert(!JSON.stringify(items).includes('private-fixture'))
 const other=await post('login',{}, {'x-nox-access':process.env.NOX_ACCESS_CODE})
 const different=other.headers.get('set-cookie').split(';')[0]+'; '+cookies.at(-1).split(';')[0]
 assert.equal((await post('apps47',{op:'list',name},{cookie:different})).status,401)
 const disconnected=await post('apps47',{op:'disconnect',name});assert.match(disconnected.headers.get('set-cookie'),/Max-Age=0/);assert.equal((await disconnected.json()).providerRevoked,false)
}
assert(endpoints.some(x=>x.includes('/user/repos?visibility=public')));assert(!endpoints.some(x=>x.includes('visibility=private')))
assert.equal((await post('clip47',{type:'audio/aac'})).status,400)
assert.equal((await (await post('clip47',{type:'video/mp4',data:'AAAA'.repeat(40),question:'what happened'})).json()).text,'test audiovisual result')
cookie=session
const previousFetch=globalThis.fetch
globalThis.fetch=async ()=>Response.json({access_token:'fixture',scope:'openid',expires_in:120})
const start=await post('apps47',{op:'start',name:'gmail'}),url=new URL((await start.json()).url),pending=start.headers.get('set-cookie').split(';')[0]
const denied=await app.fetch(new Request(base+'?code=mock&state='+url.searchParams.get('state'),{headers:{cookie:pending}}))
assert.equal(denied.headers.get('location'),'/#connections-failed')
globalThis.fetch=previousFetch
console.log('PASS four simulated OAuth round trips, session isolation, disconnect and video transport')
