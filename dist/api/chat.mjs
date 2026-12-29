import {createHash,timingSafeEqual} from 'node:crypto';
// Never log prompts, provider keys, access codes or upstream error bodies.
const headers={'cache-control':'no-store','x-content-type-options':'nosniff'};
const reply=(body,status=200)=>Response.json(body,{status,headers});
const digest=s=>createHash('sha256').update(s).digest();
let windowStart=0,requests=0,active=0;
const providers=(deep)=>[
 {name:'Groq',model:deep?'openai/gpt-oss-120b':'openai/gpt-oss-20b',url:'https://api.groq.com/openai/v1/chat/completions',key:process.env.GROQ_API_KEY},
 {name:'Gemini',model:'gemini-3.5-flash-lite',url:'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',key:process.env.GEMINI_API_KEY},
 {name:'OpenRouter',model:'openrouter/free',url:'https://openrouter.ai/api/v1/chat/completions',key:process.env.OPENROUTER_API_KEY}
].filter(p=>p.key);
function enabled(){return (process.env.NOX_ACCESS_CODE||'').length>=16&&providers(false).length>0}
function validate(body){
 if(!body||!Array.isArray(body.messages)||body.messages.length<2||body.messages.length>18)return null;
 let size=0;
 const messages=[];
 for(const m of body.messages){
  if(!m||!['system','user','assistant'].includes(m.role)||typeof m.content!=='string'||!m.content.trim()||m.content.length>16000)return null;
  size+=m.content.length;messages.push({role:m.role,content:m.content});
 }
 if(size>42000||messages[0].role!=='system'||messages.slice(1).some(m=>m.role==='system')||messages.at(-1).role!=='user')return null;
 return {messages,deep:body.deep===true,maxTokens:Math.min(3000,Math.max(128,Number.isInteger(body.maxTokens)?body.maxTokens:1024))};
}
async function* lines(body){
 const reader=body.getReader(),decoder=new TextDecoder();let buffer='';
 try{while(true){
  const {done,value}=await reader.read();if(done)break;
  buffer+=decoder.decode(value,{stream:true});
  if(buffer.length>1000000)throw Error('Oversized stream');
  let i;while((i=buffer.indexOf('\n'))>=0){yield buffer.slice(0,i).trim();buffer=buffer.slice(i+1)}
 }buffer+=decoder.decode();if(buffer.trim())yield buffer.trim()}
 finally{try{await reader.cancel()}catch{}reader.releaseLock()}
}
export default {async fetch(req){
 if(req.method==='GET')return reply({cloud:enabled(),accessRequired:true,version:'28',setup:enabled()?'ready':(process.env.NOX_ACCESS_CODE||'').length<16?'access-code-missing-or-too-short':'provider-configuration-missing'});
 if(req.method!=='POST')return reply({error:'Method not allowed'},405);
 if(!enabled())return reply({error:'Cloud access not configured'},503);
 if(req.headers.get('origin')!==new URL(req.url).origin)return reply({error:'Origin denied'},403);
 const token=req.headers.get('x-nox-access')||'';
 if(token.length>256||!timingSafeEqual(digest(token),digest(process.env.NOX_ACCESS_CODE)))return reply({error:'Invalid access code'},401);
 if(!(req.headers.get('content-type')||'').startsWith('application/json'))return reply({error:'JSON required'},415);
 const size=Number(req.headers.get('content-length')||0);if(size>160000)return reply({error:'Request too large'},413);
 let input;
 try{
  const reader=req.body.getReader(),decoder=new TextDecoder();let raw='',bytes=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>160000){await reader.cancel();return reply({error:'Request too large'},413)}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode()}
  finally{reader.releaseLock()}
  input=validate(JSON.parse(raw))
 }catch{return reply({error:'Invalid request'},400)}
 if(!input)return reply({error:'Invalid or oversized chat context'},400);
 // Best-effort per-instance limit; provider free-tier limits remain authoritative.
 if(Date.now()-windowStart>60000){windowStart=Date.now();requests=0}
 if(requests>=10||active>=2)return reply({error:'Busy, retry later'},429);
 requests++;active++;
 const enc=new TextEncoder(),lifetime=new AbortController();
 const abort=()=>lifetime.abort();
 req.signal.addEventListener('abort',abort,{once:true});
 if(req.signal.aborted)abort();
 const deadline=setTimeout(abort,48000);
 const stream=new ReadableStream({
  async start(controller){
   let started=false,finished=false;
   const send=(v)=>{if(!lifetime.signal.aborted)controller.enqueue(enc.encode(JSON.stringify(v)+'\n'))};
   try{
    for(const p of providers(input.deep)){
     if(lifetime.signal.aborted)break;
     const attempt=new AbortController(),cancel=()=>attempt.abort();
     lifetime.signal.addEventListener('abort',cancel,{once:true});
     const timeout=setTimeout(cancel,12000);
     try{
      const payload={model:p.model,messages:input.messages,stream:true,max_tokens:input.maxTokens};
      if(p.name==='Groq'){delete payload.max_tokens;payload.max_completion_tokens=input.maxTokens;payload.reasoning_effort='low'}
      if(p.name==='OpenRouter')payload.provider={allow_fallbacks:true,max_price:{prompt:0,completion:0}};
      const upstream=await fetch(p.url,{method:'POST',headers:{authorization:'Bearer '+p.key,'content-type':'application/json'},body:JSON.stringify(payload),signal:attempt.signal});
      if(!upstream.ok||!upstream.body){await upstream.body?.cancel();continue}
      let end=false;
      for await(const line of lines(upstream.body)){
       if(!line.startsWith('data:'))continue;
       const data=line.slice(5).trim();if(data==='[DONE]'){end=true;break}
       let event;try{event=JSON.parse(data)}catch{continue}
       if(event.error)throw Error('Upstream error');
       const chunk=event.choices?.[0]?.delta?.content;
       if(typeof chunk==='string'&&chunk.length){
        if(!started){started=true;clearTimeout(timeout);send({type:'provider',name:p.name,model:p.model})}
        send({type:'chunk',text:chunk});
       }
       if(event.choices?.[0]?.finish_reason!=null)end=true;
      }
      if(started&&end){send({type:'done'});finished=true;break}
      if(started)throw Error('Interrupted stream');
     }catch{if(started)break}
     finally{clearTimeout(timeout);lifetime.signal.removeEventListener('abort',cancel);attempt.abort()}
    }
    if(!finished)send({type:'error',message:started?'Cloud response interrupted.':'Free cloud providers unavailable or quota reached.'});
   }catch{try{send({type:'error',message:'Cloud response interrupted.'})}catch{}}
   finally{clearTimeout(deadline);req.signal.removeEventListener('abort',abort);active--;try{controller.close()}catch{}}
  },
  cancel(){abort()}
 });
 return new Response(stream,{headers:{...headers,'content-type':'application/x-ndjson; charset=utf-8','x-accel-buffering':'no'}});
}};
