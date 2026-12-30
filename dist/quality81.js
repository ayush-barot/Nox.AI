/* Repeatable small synthetic quality smoke test. This is not a global model
   benchmark, nor a comparison with any external product. Keys stay local. */
;(()=>{
 const cases=[
  {id:'math',label:'Arithmetic',prompt:'Return only the integer: 46 * 17',expected:'782'},
  {id:'logic',label:'Logical deduction',prompt:'A fictional group contains only blue birds. R is a member of that group. Return only the color of R in English.',expected:'blue'},
  {id:'json',label:'Structured output',prompt:'Return raw JSON only, no Markdown. Create an object with status set to "ready" and count set to integer 3. Use exactly these two keys.',expected:'{"status":"ready","count":3}',kind:'json'},
  {id:'code',label:'Code reasoning',prompt:'In Python 3, what is len([2, 4, 6][1:])? Return only the integer.',expected:'2'},
  {id:'context',label:'Provided evidence',prompt:'A fictional invoice states subtotal 850, tax 50, total 900. Based only on the invoice, return the total as an integer.',expected:'900'},
  {id:'hindi',label:'Hindi instruction',prompt:'केवल संख्या में उत्तर दें: 14 + 9',expected:'23'}
 ]
 function score(test,text){
  if(test.kind==='json'){try{const a=JSON.parse(text),b=JSON.parse(test.expected);return a!==null&&!Array.isArray(a)&&typeof a==='object'&&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>Object.hasOwn(a,k)&&a[k]===b[k])}catch{return false}}
  return String(text).trim().normalize('NFKC').toLowerCase()===test.expected.toLowerCase()
 }
 function aggregate(rows,plan){
  return ['Fast','Deep'].filter(route=>plan.some(x=>x.route===route)).map(route=>{
   const planned=plan.filter(x=>x.route===route).length,attempts=rows.filter(x=>x.route===route&&x.state!=='Running'),completed=attempts.filter(x=>x.state==='Completed'),matched=completed.filter(x=>x.match)
   const times=completed.map(x=>x.total).filter(Number.isFinite).sort((a,b)=>a-b)
   const median=times.length?(times[Math.floor((times.length-1)/2)]+times[Math.ceil((times.length-1)/2)])/2:null
   return {route,planned,attempted:attempts.length,completed:completed.length,matched:matched.length,medianMs:median}
  })
 }
 const node=(tag,value='',parent)=>{const n=document.createElement(tag);n.textContent=value;if(parent)parent.append(n);return n}
 const d=node('dialog');d.id='quality81';d.setAttribute('aria-label','Model quality check')
 const bar=node('header','',d);node('h2','Model quality check',bar);const close=node('button','Close',bar);close.type='button';close.onclick=()=>d.close()
 node('p','Choose up to three fixed synthetic questions. Test one route or both (maximum six requests). The expected answers and scoring stay in this browser. Results measure this small suite only; not overall intelligence.',d)
 const select=node('select','',d);select.setAttribute('aria-label','Quality test route');for(const [v,label] of [['fast','Fast only'],['deep','Deep only'],['both','Fast and Deep']])select.add(new Option(label,v));select.value='fast'
 const picker=node('div','',d);picker.className='qualityPick81'
 const boxes=cases.map((c,i)=>{const label=node('label','',picker),check=node('input','',label);check.type='checkbox';check.checked=i<3;check.setAttribute('aria-label',c.label);node('span',c.label,label);return check})
 const count=node('p','',d);count.setAttribute('aria-live','polite')
 const controls=node('div','',d),run=node('button','Start quality check',controls),stop=node('button','Stop',controls),download=node('button','Download report',controls);run.type=stop.type=download.type='button';stop.hidden=download.hidden=true
 const status=node('p','',d);status.setAttribute('role','status')
 const summary=node('div','',d),detail=node('div','',d);document.body.append(d)
 let runState=null,plan=[],rows=[],startedAt=null,lastReport=null
 function selection(){
  const chosen=cases.filter((_,i)=>boxes[i].checked),routes=select.value==='both'?['Fast','Deep']:select.value==='deep'?['Deep']:['Fast']
  return chosen.flatMap(c=>routes.map(route=>({case:c,route})))
 }
 function refreshCount(){const n=boxes.filter(x=>x.checked).length;count.textContent=n+' / 3 cases selected · '+selection().length+' planned model requests';run.disabled=!!runState||n<1||n>3}
 boxes.forEach(b=>b.onchange=refreshCount);select.onchange=refreshCount;refreshCount()
 function render(){
  summary.replaceChildren();detail.replaceChildren()
  for(const s of aggregate(rows,plan)){
   const card=node('section','',summary);card.className='qualityResult81'
   node('h3',s.route,card);node('strong',s.matched+' exact matches / '+s.completed+' completed',card)
   node('p',s.attempted+' attempted / '+s.planned+' planned · '+(s.medianMs===null?'No completed timing':'Median '+(s.medianMs/1000).toFixed(2)+'s'),card)
  }
  for(const row of rows){
   const test=cases.find(x=>x.id===row.caseId),card=node('section','',detail);card.className='qualityResult81'
   node('strong',test.label+' · '+row.route,card);node('p',(row.provider||'Provider not reported')+(row.model?' · '+row.model:'')+' · '+row.state,card)
   if(row.state==='Completed')node('p',(row.match?'Match':'Mismatch')+' · '+(row.total/1000).toFixed(2)+'s total'+(Number.isFinite(row.first)?' · '+(row.first/1000).toFixed(2)+'s first text':'')+' · expected '+test.expected,card)
   if(row.text)node('pre',row.text,card)
  }
 }
 function report(){return {suite:'nox-quality-smoke-v1',startedAt,createdAt:new Date().toISOString(),planned:plan.map(x=>({caseId:x.case.id,route:x.route})),summary:aggregate(rows,plan),results:rows.filter(x=>x.state!=='Running').map(x=>({...x,expected:cases.find(c=>c.id===x.caseId).expected})),note:'Small fixed exact-match/JSON smoke test; errors are not passed or completed. Provider fallback and latency vary; not overall intelligence or external-product parity.'}}
 run.onclick=async()=>{
  if(runState||!NoxCompare80.eligible()||busy||reading)return status.textContent='Open an idle, signed-in regular Cloud AI chat without attachments.'
  const selected=selection(),n=boxes.filter(x=>x.checked).length
  if(!n||n>3)return
  if(!confirm('Run '+selected.length+' separate synthetic model requests? Free-provider limits apply. No personal data or answer keys are sent.'))return
  const ctrl=runState=new AbortController();plan=selected;rows=[];startedAt=new Date().toISOString();lastReport=null;stop.hidden=false;download.hidden=true;boxes.forEach(x=>x.disabled=true);select.disabled=true;refreshCount();render()
  try{
   for(const item of plan){
    if(ctrl.signal.aborted||!d.open||runState!==ctrl)break
    const row={caseId:item.case.id,route:item.route,provider:'',model:'',state:'Running',text:'',first:null,total:null,match:null};rows.push(row);status.textContent='Running '+rows.length+' / '+plan.length+' · '+item.case.label+' · '+item.route;render()
    const one=new AbortController(),cancel=()=>one.abort();ctrl.signal.addEventListener('abort',cancel,{once:true});const timer=setTimeout(()=>one.abort('timeout'),42000)
    try{await NoxCompare80.request(item.route==='Deep',item.case.prompt,one.signal,row,{maxTokens:256,usageKind:'Model quality check'})}finally{clearTimeout(timer);ctrl.signal.removeEventListener('abort',cancel)}
    if(row.state==='Completed')row.match=score(item.case,row.text)
    if(runState!==ctrl||!d.open)break;render()
    if(/^HTTP (401|403|429|503)$/.test(row.state)){status.textContent='Stopped on provider/session limitation: '+row.state+'. Remaining requests were not sent.';break}
   }
   if(d.open&&runState===ctrl){
    lastReport=report();download.hidden=!lastReport.results.length
    if(ctrl.signal.aborted)status.textContent='Stopped; partial results are available.'
    else if(lastReport.results.length===plan.length)status.textContent='Quality check finished. Review exact matches and any incomplete requests.'
    else if(!status.textContent.startsWith('Stopped on'))status.textContent='Partial results; remaining requests were not sent.'
   }
  }finally{if(runState===ctrl){runState=null;stop.hidden=true;boxes.forEach(x=>x.disabled=false);select.disabled=false;refreshCount()}}
 }
 stop.onclick=()=>runState?.abort()
 download.onclick=()=>{if(lastReport)save40('Nox-quality-check.json',JSON.stringify(lastReport,null,2),'application/json')}
 d.addEventListener('close',()=>{runState?.abort();runState=null;stop.hidden=download.hidden=true;lastReport=null;rows=[];plan=[];boxes.forEach(x=>x.disabled=false);select.disabled=false;status.textContent='';render();refreshCount()})
 window.NoxQuality81={open(){if(temporary||busy||reading)return notice('Use an idle regular chat.');if(!d.open)d.showModal()},score,aggregate}
})()
