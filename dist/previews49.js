// Nox private previews. Generated code only runs inside an opaque-origin iframe.
;(()=>{
 const box=add('dialog','',document.body)
 box.id='preview49'
 box.style.cssText='width:min(940px,96vw);max-height:94dvh;overflow:auto;padding:18px;border-radius:20px'
 const button=(name,fn,parent=box)=>{
  const b=add('button',name,parent);b.type='button'
  b.onclick=async()=>{
   if(b.disabled)return
   b.disabled=true
   try{await fn()}catch(e){status.textContent=e.message}finally{b.disabled=false}
  }
  return b
 }
 button('Close',()=>box.close()).style.float='right'
 add('h2','Private app previews',box)
 add('p','Run HTML, CSS and JavaScript with a private JSON backend. Access lasts up to 24 hours in this sign-in session. Review the code first. Do not enter passwords or sensitive data.',box)
 const status=add('p','',box);status.setAttribute('role','status')
 const controls=add('div','',box),screen=add('div','',box)
 const storage=ns+'preview49'
 let generation=0,port=null
 function reset(){
  generation++;port?.close();port=null
  controls.replaceChildren();screen.replaceChildren();status.textContent=''
 }
 box.onclose=reset
 const read=()=>JSON.parse(localStorage.getItem(storage)||'[]').filter(v=>v.exp>Date.now())
 function save(records){localStorage.setItem(storage,JSON.stringify(records))}
 function failure(status,message){
  return Object.assign(new Error(message),{status})
 }
 async function api(data){
  if(!cloudEligible()||!cloudAccess||!cloudConsent)throw failure(401,'Sign in to Cloud AI in a regular chat without attachments first.')
  let r
  try{r=await fetch('/api/previews',{method:'POST',headers:{'content-type':'application/json','x-nox-preview':'49'},body:JSON.stringify(data),signal:AbortSignal.timeout(25000)})}
  catch(e){
   if(e.name==='TimeoutError')throw failure(504,'Request timed out. Reload to check the latest saved version.')
   throw failure(503,'Cannot reach preview storage. Check your connection and retry.')
  }
  const result=await r.json().catch(()=>null)
  if(!r.ok)throw failure(r.status,result?.error||'Preview unavailable. Please try again.')
  if(!result)throw failure(502,'Invalid preview response. Please try again.')
  return result
 }
 function bridge(){
  const waiting=new Map()
  let channel,count=0,ready
  const connected=new Promise(resolve=>ready=resolve)
  window.addEventListener('message',event=>{
   if(channel||event.source!==parent||event.data!=='nox-private-preview'||!event.ports[0])return
   channel=event.ports[0]
   channel.onmessage=({data})=>{
    const resolve=waiting.get(data.id);waiting.delete(data.id)
    if(resolve)resolve(new Response(JSON.stringify(data.value),{status:data.status,headers:{'content-type':'application/json'}}))
   }
   ready()
  })
  window.fetch=async (url,opts={})=>{
   if(url!=='/api/data')throw Error('Only /api/data is available in this preview.')
   await connected
   const id=++count
   return new Promise(resolve=>{
    waiting.set(id,resolve);channel.postMessage({id,method:String(opts.method||'GET').toUpperCase(),body:opts.body})
   })
  }
 }
 function compile(files){
  const src=Object.fromEntries(files),template=document.createElement('template')
  template.innerHTML=src['index.html']
  const doc=template.content
  doc.querySelectorAll('base,meta[http-equiv],iframe,object,embed').forEach(x=>x.remove())
  for(const n of doc.querySelectorAll('script[src],link[href]')){
   const path=(n.getAttribute('src')||n.getAttribute('href')||'').replace(/^\.?\//,'')
   if(!Object.hasOwn(src,path)){n.remove();continue}
   const replacement=doc.ownerDocument.createElement(n.tagName==='SCRIPT'?'script':'style')
   replacement.textContent=src[path].replace(/<\/(script|style)/gi,'<\\/$1')
   if(n.type==='module')replacement.type='module'
   n.replaceWith(replacement)
  }
  const policy=doc.ownerDocument.createElement('meta')
  policy.httpEquiv='Content-Security-Policy'
  policy.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; form-action 'none'; base-uri 'none'; connect-src 'none'; frame-src 'none'"
  const init=doc.ownerDocument.createElement('script');init.textContent='('+bridge.toString()+')()'
  doc.prepend(policy,init)
  return '<!doctype html>'+template.innerHTML
 }
 async function open(id){
  reset();const run=generation
  status.textContent='Loading private preview…'
  button('All previews',list,controls)
  let project
  try{project=await api({op:'load',id})}
  catch(e){
   if(run!==generation||!box.open)return
   status.textContent=e.message
   button('Retry',()=>open(id),controls)
   return
  }
  if(run!==generation||!box.open)return
  button('Reload saved app',()=>open(id),controls)
  button('Remove preview',async()=>{
   if(!confirm('Remove this preview and its app data? Your original chat is kept.'))return
   await api({op:'remove',id,revision:project.revision});save(read().filter(v=>v.id!==id));list()
  },controls)
  const frame=add('iframe','',screen)
  frame.title='Private app';frame.sandbox='allow-scripts';frame.referrerPolicy='no-referrer'
  frame.style.cssText='display:block;width:100%;height:52dvh;border:1px solid #8885;border-radius:14px;background:white;margin-top:14px'
  let loaded=false,writes=0,inFlight=false
  frame.onload=()=>{
   if(run!==generation)return
   if(loaded){port?.close();screen.replaceChildren();status.textContent='Navigation stopped. Reload to run again.';return}
   loaded=true
   const channel=new MessageChannel();port=channel.port1
   const own=port
   own.onmessage=async({data:m})=>{
    if(run!==generation||!m||!Number.isSafeInteger(m.id))return
    const respond=(code,value)=>own.postMessage({id:m.id,status:code,value})
    if(m.method==='GET')return respond(200,project.data)
    if(!['POST','PUT'].includes(m.method)||typeof m.body!=='string')return respond(400,{error:'Send JSON up to 32 KB.'})
    if(m.body.length>32000||new TextEncoder().encode(m.body).length>32000)return respond(413,{error:'App data exceeds 32 KB.'})
    let value
    try{value=JSON.parse(m.body)}catch{return respond(400,{error:'Invalid JSON.'})}
    if(inFlight||writes>=60)return respond(429,{error:'Wait or reload preview.'})
    inFlight=true;writes++
    try{
     const result=await api({op:'save',id,revision:project.revision,data:value})
     project.revision=result.revision;project.data=value
     if(run===generation)status.textContent='Saved revision '+result.revision+' · private preview'
     respond(200,value)
    }catch(e){if(run===generation)status.textContent=e.message;respond(e.status||503,{error:e.message})}
    finally{inFlight=false}
   }
   frame.contentWindow.postMessage('nox-private-preview','*',[channel.port2])
  }
  frame.srcdoc=compile(project.files)
  status.textContent='Revision '+project.revision+' · available until '+new Date(project.exp).toLocaleString()
 }
 async function deploy(files,name){
  if(!confirm('Store this project privately for up to 24 hours and run it in a sandbox? The app can save its own JSON data.'))return
  if(!box.open)box.showModal()
  reset();const run=generation;status.textContent='Deploying private preview…'
  const result=await api({op:'deploy',files})
  save([{...result,name:String(name).slice(0,80)},...read()])
  if(run===generation&&box.open)await open(result.id)
 }
 function list(){
  reset();if(!box.open)box.showModal()
  const records=read()
  status.textContent=records.length?'Choose a preview to run.':'Deploy from a generated /app project or try the counter.'
  button('Deploy example counter',()=>deploy([
   ['index.html','<meta name="viewport" content="width=device-width"><link rel="stylesheet" href="styles.css"><main><small>NOX / CLOUD COUNTER</small><h1 id="count">…</h1><button id="inc" disabled>Increment</button><p id="state">Loading…</p></main><script src="app.js"></script>'],
   ['styles.css','body{margin:0;background:#101620;color:#f5f6fc;font:16px system-ui;display:grid;place-items:center;height:100vh;text-align:center}small{letter-spacing:2px;color:#9eaec6}h1{font-size:74px;margin:14px}button{padding:13px 28px;border:none;border-radius:30px;background:#acf3d5;color:#14372b;font-weight:650}p{font-size:13px;color:#bdccdf}'],
   ['app.js',`const el=id=>document.getElementById(id);async function update(write){el('inc').disabled=true;try{const r=await fetch('/api/data',write?{method:'PUT',body:JSON.stringify({count:Number(el('count').textContent)+1})}:{});const data=await r.json();if(!r.ok)throw Error(data.error);el('count').textContent=data.count||0;el('state').textContent=write?'Saved in Nox':'Loaded from Nox'}catch(e){el('state').textContent=e.message}finally{el('inc').disabled=false}}el('inc').onclick=()=>update(true);update(false)`]
  ],'Cloud counter'),controls)
  for(const entry of records)button(entry.name,()=>open(entry.id),screen).style.display='block'
 }
 button('Private app previews',()=>{$('account').close();list()},$('account'))
 window.NoxPreview49={deploy,list}
})()
