import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import chat from '../dist/api/chat.mjs'
import connector from '../dist/api/connector-tokens.mjs'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.GEMINI_API_KEY="fixture"
const origin='https://nox.devs.surf',token='fixture_'+randomBytes(25).toString('hex')
const login=async()=> (await chat.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'content-type':'application/json','x-nox-session-action':'login','x-nox-access':process.env.NOX_ACCESS_CODE},body:'{}'}))).headers.get('set-cookie').split(';')[0]
const session=await login(),other=await login()
const post=(body,cookie=session)=>connector.fetch(new Request(origin+'/api/connector-tokens',{method:'POST',headers:{origin,cookie,'content-type':'application/json','x-nox-connector':'83'},body:JSON.stringify(body)}))
const requests=[]
globalThis.fetch=async(url,opts)=>{
 assert.equal(opts.headers.Authorization,'Bearer '+token);const u=new URL(url);requests.push([u.href,opts.method,opts.body])
 if(u.href==='https://api.airtable.com/v0/meta/bases')return Response.json({bases:[{id:'appABCDEFGHIJKLMN',name:'Demo base'}]})
 if(u.href==='https://api.airtable.com/v0/meta/bases/appABCDEFGHIJKLMN/tables')return Response.json({tables:[{name:'Projects',description:'PRIVATE',fields:[{name:'Title',type:'singleLineText',options:{private:'PRIVATE'}}]}]})
 if(u.href==='https://api.dropboxapi.com/2/files/list_folder'){
  const path=JSON.parse(opts.body).path
  if(path==='')return Response.json({entries:[{'.tag':'folder',name:'Design',path_lower:'/design',id:'PRIVATE'},{'.tag':'file',name:'README',path_lower:'/readme',id:'PRIVATE'}]})
  if(path==='/design')return Response.json({entries:[{'.tag':'folder',name:'Archive',path_lower:'/design/archive'},{'.tag':'file',name:'Draft.png',path_lower:'/design/draft.png',id:'PRIVATE'}]})
 }
 if(u.href==='https://api.hubapi.com/crm/v3/objects/companies?limit=15&properties=name')return Response.json({results:[{id:'123',properties:{name:'Demo company',phone:'PRIVATE'}}]})
 if(u.href==='https://api.hubapi.com/crm/v3/objects/companies/123?properties=name,domain,industry,city,country')return Response.json({id:'123',properties:{name:'Demo company',domain:'example.test',industry:'SOFTWARE',phone:'PRIVATE',email:'PRIVATE'}})
 if(u.href==='https://api.surveymonkey.com/v3/surveys?per_page=15')return Response.json({data:[{id:'456',title:'Demo survey',href:'PRIVATE'}]})
 if(u.href==='https://api.surveymonkey.com/v3/surveys/456/details')return Response.json({id:'456',pages:[{questions:[{headings:[{heading:'How was the demo?'}],family:'single_choice',subtype:'vertical',answers:{choices:[{text:'PRIVATE'}]}}]}],response_count:12,collect_url:'PRIVATE'})
 throw Error('Unexpected endpoint '+url)
}
async function connect(provider){const r=await post({op:'connect',provider,token,confirm:true});assert.equal(r.status,200);return session+'; '+r.headers.get('set-cookie').split(';')[0]}
for(const provider of ['airtable','dropbox','hubspot','survey']){
 const cookie=await connect(provider)
 const root=await post({op:'browse',provider},cookie);assert.equal(root.status,200)
 const data=await root.json(),selected=data.choices[0];assert(selected.selection);assert(!JSON.stringify(data).includes('PRIVATE'));assert(!JSON.stringify(data).includes(token))
 const request={op:'inspect',provider,selection:selected.selection,confirm:true}
 const n=requests.length
 assert.equal((await post({...request,confirm:false},cookie)).status,400)
 assert.equal((await post({...request,selection:'forged'},cookie)).status,409)
 assert.equal((await post(request,other+'; '+cookie.split('; ')[1])).status,401)
 assert.equal(requests.length,n)
 const details=await post(request,cookie);assert.equal(details.status,200);const v=await details.json();assert(!JSON.stringify(v).includes('PRIVATE'))
 if(provider==='airtable')assert.deepEqual(v.items,['Projects · Title (singleLineText)'])
 else if(provider==='dropbox'){assert.deepEqual(v.choices.map(x=>[x.name,x.kind]),[['Archive','Folder'],['Draft.png','File']]);assert(!v.choices[1].selection);assert(!JSON.stringify(v).includes('/design'))}
 else if(provider==='hubspot')assert.deepEqual(v.items,['name: Demo company','domain: example.test','industry: SOFTWARE'])
 else assert.deepEqual(v.items,['Q1 · How was the demo? (single_choice / vertical)'])
}
console.log('PASS sealed provider selection, explicit confirmation, owner isolation, exact read-only schema, folder, company and survey endpoints')
