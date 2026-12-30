/* Explicit, bounded model comparison using the real hosted provider routes.
   No chat history, attachments, memory, or answer keys are sent. */
;(()=>{
 const by=id=>document.getElementById(id),el=(tag,value='',parent)=>{const x=document.createElement(tag);x.textContent=value;if(parent)parent.append(x);return x}
 const normalize=s=>String(s).trim().normalize('NFKC').toLowerCase().replace(/\s+/g,' ')
 const d=el('dialog');d.id='compare80';d.setAttribute('aria-label','Compare AI answers')
 const title=el('h2','Compare AI answers',d),close=el('button','Close',d);close.type='button';close.className='close';close.onclick=()=>d.close()
 el('p','Send the same standalone prompt once through Fast and once through Deep. Compare actual provider/model, first text and total time. No previous chats, saved memories or files are sent. This uses two model requests and is not a general quality benchmark.',d)
 const q=el('textarea','',d);q.maxLength=2000;q.rows=5;q.placeholder='Standalone question or coding problem';q.setAttribute('aria-label','Comparison prompt')
 const expected=el('input','',d);expected.maxLength=200;expected.placeholder='Optional expected short answer (stays local)';expected.setAttribute('aria-label','Expected answer')
 const controls=el('div','',d),run=el('button','Run Fast + Deep',controls),stop=el('button','Stop comparison',controls);run.type=stop.type='button';stop.hidden=true
 const summary=el('p','',d);summary.setAttribute('role','status');const results=el('div','',d);results.className='compareGrid80';document.body.append(d)
 let active80=null,rows=[]
 function eligible(){return !temporary&&!business&&!doc&&!imageRefs35.length&&cloudAccess&&cloudConsent&&cloudEligible()}
 function render(){
  results.replaceChildren()
  for(const row of rows){
   const card=el('section','',results);card.className='compareCard80';el('h3',row.route,card);el('p',row.provider?(row.provider+' · '+(row.model||'Model not reported')):'Provider not reported',card)
   const durations=[row.first!==null?'First text '+(row.first/1000).toFixed(2)+'s':'First text unavailable',row.total!==null?'Total '+(row.total/1000).toFixed(2)+'s':'Total pending']
   el('p',row.state+' · '+durations.join(' · '),card)
   const pre=el('pre',row.text||'No answer yet.',card);pre.tabIndex=0
   const answerKey=expected.value.trim();if(answerKey&&row.state==='Completed')el('p',normalize(row.text)===normalize(answerKey)?'Exact match to your expected answer':'Does not exactly match your expected answer (not a semantic grade).',card)
   if(row.state==='Completed'){
    const copy=el('button','Copy answer',card);copy.type='button';copy.onclick=()=>{navigator.clipboard.writeText(row.text).then(()=>summary.textContent='Answer copied.').catch(()=>summary.textContent='Select the answer text to copy it.')}
    const use=el('button','Insert in chat draft',card);use.type='button';use.onclick=()=>{if(row.text.length>6000)return summary.textContent='Answer too long for the composer. Copy it instead.';if(by('q').value.trim()&&!confirm('Replace your existing chat draft with this answer?'))return;d.close();draft(row.text)}
   }
  }
 }
 expected.oninput=render
 async function request(deep,prompt,signal,row,{maxTokens=1024,usageKind='Answer comparison'}={}){
  const started=performance.now(),messages=[{role:'system',content:'You are Nox. Answer the standalone question accurately, follow the requested format, and state uncertainty when needed. Do not claim external actions or browsing.'},{role:'user',content:prompt}]
  let response
  try{
   response=await fetch('/api/chat',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({messages,deep,maxTokens}),signal})
   if(!response.ok||!response.body)throw Error('HTTP '+response.status)
   const reader=response.body.getReader(),decoder=new TextDecoder();let pending='',doneEvent=false
   function line(s){
    if(!s.trim())return
    const event=JSON.parse(s)
    if(event.type==='provider'){row.provider=String(event.name||'').slice(0,80);row.model=String(event.model||'').slice(0,120)}
    if(event.type==='chunk'&&typeof event.text==='string'){if(row.first===null&&event.text.trim())row.first=Math.round(performance.now()-started);row.text+=event.text;if(row.text.length>24000)throw Error('Response exceeded comparison limit.')}
    if(event.type==='done'){doneEvent=true;if(event.truncated)throw Error('Output limit reached; answer is incomplete.')}
    if(event.type==='error')throw Error('Provider failed to complete answer.')
   }
   try{while(true){const {value,done}=await reader.read();if(done)break;signal.throwIfAborted();pending+=decoder.decode(value,{stream:true});if(pending.length>100000)throw Error('Invalid stream');let i;while((i=pending.indexOf('\n'))>=0){line(pending.slice(0,i));pending=pending.slice(i+1)}}pending+=decoder.decode();if(pending.trim())line(pending)}
   finally{try{await reader.cancel()}catch{}reader.releaseLock()}
   if(!doneEvent||!row.text.trim())throw Error('Incomplete response.')
   row.state='Completed'
  }catch(e){row.state=signal.aborted?(signal.reason==='timeout'?'Timed out':'Stopped'):String(e.message||'Request failed').slice(0,120)}
  finally{row.total=Math.round(performance.now()-started);window.NoxUsage65?.record(usageKind,row.state,row.provider||'Unknown')}
 }
 run.onclick=async()=>{
  if(active80)return;if(!eligible())return summary.textContent='Open a signed-in regular Cloud AI chat without attachments.'
  const prompt=q.value.trim();if(!prompt||prompt.length>2000)return summary.textContent='Enter a standalone prompt up to 2,000 characters.'
  if(!confirm('Send this prompt twice to the configured cloud AI providers? Free-provider limits apply. The optional expected answer stays local.'))return
  const ctrl=active80=new AbortController();run.disabled=true;stop.hidden=false;q.disabled=true;rows=[]
  try{
   for(const [route,deep] of [['Fast',false],['Deep',true]]){
    if(ctrl.signal.aborted||!d.open)break
    const row={route,provider:'',model:'',text:'',state:'Running',first:null,total:null};rows.push(row);summary.textContent='Running '+route+' route…';render()
    const one=new AbortController(),cancel=()=>one.abort();ctrl.signal.addEventListener('abort',cancel,{once:true});const timer=setTimeout(()=>one.abort('timeout'),42000)
    try{await request(deep,prompt,one.signal,row)}finally{clearTimeout(timer);ctrl.signal.removeEventListener('abort',cancel)}
    if(d.open&&active80===ctrl)render()
   }
   if(d.open&&active80===ctrl){const good=rows.filter(x=>x.state==='Completed');summary.textContent=good.length===2?'Both routes completed. Compare the answers yourself; identical provider models or fallback may limit differences.':ctrl.signal.aborted?'Comparison stopped.':'Partial comparison; one or more routes did not complete.'}
  }finally{if(active80===ctrl){active80=null;run.disabled=false;stop.hidden=true;q.disabled=false}}
 }
 stop.onclick=()=>active80?.abort()
 d.addEventListener('close',()=>{active80?.abort();active80=null;run.disabled=false;stop.hidden=true;q.disabled=false;q.value='';expected.value='';rows=[];render();summary.textContent=''})
 window.NoxCompare80={request,eligible,open(){if(temporary||busy||reading)return notice('Open an idle regular chat first.');if(!d.open)d.showModal()}}
})()
