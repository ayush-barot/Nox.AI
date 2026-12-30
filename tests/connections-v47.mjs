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
 if(opts.method==='POST')return Response.json({access_token:'mock-access-token',expires_in:3600})
 assert.equal(opts.headers.Authorization,'Bearer mock-access-token')
 return Response.json(u.includes('/user/repos')?[{full_name:'team/project',default_branch:'main'}]:u.includes('drive/v3')?{files:[{name:'Report',modifiedTime:'now'}]}:u.includes('linkedin')?{name:'Example'}:u.includes('maxResults')?{messages:[{id:'1'}]}:{payload:{headers:[{name:'Subject',value:'Fixture'}]}})
}
for(const name of ['github','gmail','linkedin','drive']){
 cookie=session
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
 const items=await (await post('apps47',{op:'list',name})).json()
 assert.equal(items.items.length,1)
 const other=await post('login',{}, {'x-nox-access':process.env.NOX_ACCESS_CODE})
 const different=other.headers.get('set-cookie').split(';')[0]+'; '+cookies.at(-1).split(';')[0]
 assert.equal((await post('apps47',{op:'list',name},{cookie:different})).status,401)
 assert.match((await post('apps47',{op:'disconnect',name})).headers.get('set-cookie'),/Max-Age=0/)
}
assert.equal((await post('clip47',{type:'audio/aac'})).status,400)
assert.equal((await (await post('clip47',{type:'video/mp4',data:'AAAA'.repeat(40),question:'what happened'})).json()).text,'test audiovisual result')
console.log('PASS four simulated OAuth round trips, session isolation, disconnect and video transport')
