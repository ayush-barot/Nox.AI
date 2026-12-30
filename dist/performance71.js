/* Measured latency telemetry, local to this account/workspace. No prompts,
   responses, credentials or per-request token/billing estimates are stored. */
;(()=>{
 const by=id=>document.getElementById(id),key=ns+'performance71',day=86400000
 const kinds=['Local','Cloud'],providers=['Local','Cloud','Groq','Gemini','OpenRouter','Cloudflare']
 const knownId=v=>typeof v==='string'&&/^[A-Za-z0-9._:/-]{1,80}$/.test(v)?v:'Unknown'
 const timing=v=>Number.isFinite(v)&&v>=0?Math.round(v):null
 const statuses=new Set(['complete','completed','output limit','interrupted','provider error','invalid artifact','timeout','cancelled','failed','idle timeout','total timeout','worker error','worker message error','worker startup error','empty reply'])
 const status=v=>statuses.has(v)||/^HTTP [1-5]\d\d$/.test(v)?v:'Unknown'
 function clean(v){
  if(!v||!kinds.includes(v.kind)||!Number.isFinite(v.at))return null
  return {at:v.at,kind:v.kind,provider:providers.includes(v.provider)?v.provider:'Cloud',model:knownId(v.model),profile:knownId(v.profile),status:status(v.status),device:['narrow viewport','Mobile layout'].includes(v.device)?'Mobile layout':'Desktop layout',firstMs:timing(v.firstMs),readyMs:timing(v.readyMs),totalMs:timing(v.totalMs)}
 }
 function read(){try{const raw=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(raw)?raw.map(clean).filter(v=>v&&v.at>=Date.now()-7*day).slice(-100):[]}catch{return []}}
 function record(attempt){
  if(temporary)return
  const item=clean({...attempt,at:Date.now()})
  if(!item)return
  try{const a=read();a.push(item);localStorage.setItem(key,JSON.stringify(a.slice(-100)))}catch{}
 }
 function complete(row){return ['complete','completed','output limit'].includes(row.status)}
 function median(values){const n=values.filter(v=>v!==null&&Number.isFinite(v)).sort((a,b)=>a-b);if(!n.length)return null;const m=n.length>>1;return n.length%2?n[m]:Math.round((n[m-1]+n[m])/2)}
 function summarize(rows){return kinds.map(kind=>{const all=rows.filter(v=>v.kind===kind),ok=all.filter(complete);return {kind,attempts:all.length,completed:ok.length,medianFirstMs:median(ok.map(v=>v.firstMs)),medianTotalMs:median(ok.map(v=>v.totalMs))}})}
 const make=(tag,text='',parent)=>{const n=document.createElement(tag);n.textContent=text;if(parent)parent.append(n);return n}
 const btn=(text,fn,parent)=>{const b=make('button',text,parent);b.type='button';b.onclick=fn;return b}
 const fmt=n=>n===null?'—':(n/1000).toFixed(2)+' s'
 const box=make('dialog');box.id='performanceDialog71';box.setAttribute('aria-label','Performance dashboard');document.body.append(box)
 const close=btn('Close',()=>box.close(),box);close.className='close';make('h2','Performance dashboard',box);const body=make('div','',box)
 const launcher=btn('Performance dashboard',()=>open(by('account')),by('account'));launcher.id='perf71';launcher.className='item'
 btn('Performance dashboard',()=>open(by('manager')),by('manager'))
 function open(parent){if(parent?.open)parent.close();render();box.showModal()}
 function render(){
  body.replaceChildren()
  make('p','Actual local timings of up to 100 regular chat attempts in the last seven days on this account and browser. Temporary chats are excluded. These are observed response times, not an AI-quality score or comparison against ChatGPT.',body).className='note71'
  const rows=read(),grid=make('div','',body);grid.className='perfGrid71'
  for(const s of summarize(rows)){const card=make('section','',grid);make('h3',s.kind,card);make('small',s.completed+' completed / '+s.attempts+' attempts',card);make('p','Median first text',card);make('strong',fmt(s.medianFirstMs),card);make('p','Median total',card);make('strong',fmt(s.medianTotalMs),card)}
  make('p','Medians use completed responses (including output-limit responses). Missing timings remain blank. Local and cloud workloads may differ; use the figures as your own latency evidence.',body).className='note71'
  make('h3','Recent measured attempts',body)
  if(!rows.length)make('p','No measurements yet. Send a regular question with a real AI model. Quick greetings, calculator results and temporary chats do not create model measurements.',body)
  for(const r of rows.slice(-10).reverse()){
   const item=make('section','',body);item.className='perfRow71';make('strong',r.kind+' · '+r.provider+' · '+r.model,item);make('p',r.profile+' · '+r.status+' · '+r.device,item);make('small','First text '+fmt(r.firstMs)+' | '+(r.kind==='Cloud'?'Response headers ':'Worker ready ')+fmt(r.readyMs)+' | Total '+fmt(r.totalMs),item)
  }
  btn('Refresh',render,body)
  btn('Download timing report',()=>{const data=read(),href=URL.createObjectURL(new Blob([JSON.stringify({format:'nox-performance-report',version:1,summary:summarize(data),measurements:data},null,2)],{type:'application/json'}));const a=make('a');a.href=href;a.download='Nox-performance-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(href),30000)},body)
  btn('Clear local timing history',()=>{if(confirm('Clear only the timing measurements on this browser workspace? Chats and usage counters remain unchanged.')){try{localStorage.removeItem(key)}catch{}render()}},body)
 }
 const css=make('style');css.textContent=`
 #performanceDialog71{max-width:min(94vw,620px);max-height:88dvh;overflow:auto}.note71{font-size:12px;color:var(--muted);line-height:1.5}.perfGrid71{display:grid;grid-template-columns:1fr 1fr;gap:8px}.perfGrid71 section,.perfRow71{border:1px solid var(--line);border-radius:13px;padding:12px;margin:6px 0;background:var(--panel);min-width:0;overflow-wrap:anywhere}.perfGrid71 h3{margin:0 0 5px}.perfGrid71 p{font-size:12px;margin:10px 0 2px}.perfGrid71 strong{font-size:22px}.perfRow71 p,.perfRow71 small{font-size:12px}.perfRow71 p{margin:5px 0}
 @media(max-width:700px){#performanceDialog71[open]{position:fixed;inset:var(--phoneY,0px) 0 auto;width:100%;height:var(--phoneH,100dvh);max-width:none;max-height:none;margin:0;border:0;border-radius:0;overflow:auto;padding:calc(15px + env(safe-area-inset-top)) 16px 24px}}
 `;document.head.append(css)
 window.NoxPerf71={record,read,summarize}
})()
