import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import app from '../dist/api/chat.mjs'
const origin='https://nox.devs.surf',base=origin+'/api/chat'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture'
delete process.env.GEMINI_API_KEY;delete process.env.OPENROUTER_API_KEY
let cookie=''
const post=(action,body={},extra={})=>app.fetch(new Request(base,{method:'POST',headers:{origin,cookie,'x-nox-session-action':action,'content-type':'application/json',...extra},body:JSON.stringify(body)}))
const login=await post('login',{}, {'x-nox-access':process.env.NOX_ACCESS_CODE})
assert.equal(login.status,200)
cookie=login.headers.get('set-cookie').split(';')[0]
const prompt={messages:[{role:'system',content:'Test fixture only.'},{role:'user',content:'Test response'}]}
const enc=new TextEncoder(),evt=(content,finish_reason=null)=>'data: '+JSON.stringify({choices:[{delta:content?{content}:{},finish_reason}]})+'\n\n'
let cancelled=0
for(const reason of ['stop','length','content_filter','tool_calls','DONE','missing']){
 globalThis.fetch=async()=>{
  return new Response(new ReadableStream({
   start(controller){
    controller.enqueue(enc.encode(evt('Fixture answer')+(reason==='DONE'?'data: [DONE]\n\n':reason==='missing'?'':evt('',reason))))
    if(reason==='missing')controller.close()
    // terminal events deliberately leave the transport open
   },
   cancel(){cancelled++;return new Promise(()=>{})}
  }),{headers:{'content-type':'text/event-stream'}})
 }
 const response=await post('',prompt)
 assert.equal(response.status,200)
 let timer
 const got=await Promise.race([response.text(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Stream never returned: '+reason)),1500)})]).finally(()=>clearTimeout(timer))
 const events=got.trim().split('\n').map(JSON.parse)
 assert.equal(events[0].type,'provider');assert.deepEqual(events[1],{type:'chunk',text:'Fixture answer'})
 if(['stop','length','DONE'].includes(reason))assert.deepEqual(events[2],{type:'done',truncated:reason==='length'})
 else assert.equal(events[2].type,'error')
 console.log('PASS upstream '+reason+' terminal handling')
}
assert.equal(cancelled,5)
