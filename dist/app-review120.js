/* Read-only comparison of original app source and current working project. */
;(()=>{
 const el=(tag,text='',parent)=>{const node=document.createElement(tag);node.textContent=text;parent?.append(node);return node}
 const btn=(label,fn,parent)=>{const e=el('button',label,parent);e.type='button';e.onclick=fn;return e}
 const d=el('dialog','',document.body);d.id='appReview120';d.setAttribute('aria-label','Review project changes')
 const header=el('header','',d),heading=el('h2','Review project changes',header);btn('Close review',()=>d.close(),header)
 const explanation=el('p','',d)
 const status=el('p','',d);status.setAttribute('role','status')
 const checkButton=btn('Compare static checks',compareChecks,d);checkButton.hidden=true
 const accessButton=btn('Compare accessibility checks',compareAccess,d);accessButton.hidden=true
 const layoutButton150=btn('Compare measured layout',layoutCompare150,d);layoutButton150.hidden=true
 let layoutAbort150=null
 function stopLayout150(){layoutAbort150?.abort();layoutAbort150=null}
 const checkResults=el('section','',d);checkResults.hidden=true;checkResults.id='appRevisionChecks124';checkResults.setAttribute('aria-label','Static check comparison')
 const picker=el('select','',d);picker.setAttribute('aria-label','Changed project file')
 const note=el('p','',d);note.id='appDiffNote120'
 const diff=el('pre','',d);diff.setAttribute('aria-label','Line changes')
 const raw=el('details','',d),rawTitle=el('summary','View exact original and working file',raw)
 const panes=el('div','',raw);panes.className='appReviewPanes120'
 const labels=[];const areas=['Original file','Working file'].map(label=>{const box=el('label',label,panes),area=el('textarea','',box);area.readOnly=true;area.rows=10;area.setAttribute('aria-label',label);labels.push(box.firstChild);return area})
 let review=null
 // Bounded LCS of actual source lines. Never claim a minimal diff if too large.
 function lines(a,b){
  const x=a===''?[]:a.split('\n'),y=b===''?[]:b.split('\n')
  let prefix=0,suffix=0
  while(prefix<x.length&&prefix<y.length&&x[prefix]===y[prefix])prefix++
  while(suffix<x.length-prefix&&suffix<y.length-prefix&&x[x.length-1-suffix]===y[y.length-1-suffix])suffix++
  const left=x.slice(prefix,x.length-suffix),right=y.slice(prefix,y.length-suffix)
  const m=left.length,n=right.length
  if(m*n>250000||m+n>1200||a.length+b.length>50000)return null
  const dp=Array.from({length:m+1},()=>new Uint16Array(n+1))
  for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)dp[i][j]=left[i]===right[j]?1+dp[i+1][j+1]:Math.max(dp[i+1][j],dp[i][j+1])
  const rows=[];let added=0,removed=0,i=0,j=0
  while(i<m||j<n){
   if(i<m&&j<n&&left[i]===right[j]){rows.push([' ',left[i]]);i++;j++}
   else if(i<m&&(j===n||dp[i+1][j]>=dp[i][j+1])){rows.push(['-',left[i++]]);removed++}
   else{rows.push(['+',right[j++]]);added++}
  }
  return {rows,added,removed,prefix,suffix}
 }
 function renderFile(){
  const item=review?.changes[Number(picker.value)]
  diff.replaceChildren();raw.open=false
  if(!item){note.textContent='No source changes to review.';raw.hidden=true;return}
  raw.hidden=false;areas[0].value=item.original??'';areas[1].value=item.working??''
  const label=item.kind+' · '+item.path+(item.trailing?' · Trailing whitespace only':'')
  const result=item.kind==='Modified'?lines(item.original,item.working):null
  if(!result){
   note.textContent=label+(item.kind==='Modified'?' · Large or compact source: inspect the exact full files below.':' · Inspect the exact file below.')
   raw.open=true
   return
  }
  note.textContent=label+' · '+result.added+' added / '+result.removed+' removed line(s). Identical leading or trailing lines are omitted.'
  if(result.prefix)el('span','… '+result.prefix+' unchanged leading line(s)',diff)
  for(const [kind,text] of result.rows){
   const row=el('span',kind+' '+text,diff);row.className=kind==='+'?'appDiffAdd120':kind==='-'?'appDiffDel120':'appDiffSame120'
  }
  if(result.suffix)el('span','… '+result.suffix+' unchanged trailing line(s)',diff)
 }
 // Compare exact sent/returned source, independently of subsequent working edits.
 // Match findings as a multiset, not a Set: repeated identical messages count separately.
 function compareChecks(){
  if(!review?.revision||active!==review.owner||busy||reading)return
  stopLayout150();try{
   const before=NoxAppChecks121.inspect(review.before),after=NoxAppChecks121.inspect(review.after)
   checkResults.replaceChildren();checkResults.hidden=false;checkResults.setAttribute('aria-label','Static check comparison')
   const totals=label=>{const x=label==='Sent'?before:after;return label+': '+x.issues+' issue(s), '+x.notes+' note(s), '+x.pages.length+' HTML page(s), '+x.checked+' references checked'}
   el('h3','Static checks before and after',checkResults)
   const summary=el('p',totals('Sent')+' · '+totals('Returned'),checkResults);summary.setAttribute('role','status')
   el('p','Matches listed diagnostic text and multiplicity. A finding no longer listed does not prove a runtime fix. External references are not requested. This is not a security, accessibility or runtime test.',checkResults)
   if(before.omitted||after.omitted){el('p','Too many findings for a complete comparison. Sent omitted: '+before.omitted+'; returned omitted: '+after.omitted+'. No individual changes classified.',checkResults);return}
   const key=x=>JSON.stringify([x.page,x.kind,x.description])
   const pending=new Map()
   for(const item of after.findings){const k=key(item);if(!pending.has(k))pending.set(k,[]);pending.get(k).push(item)}
   const gone=[],same=[]
   for(const item of before.findings){const row=pending.get(key(item));if(row?.length){row.pop();same.push(item)}else gone.push(item)}
   const introduced=[...pending.values()].flat()
   for(const [label,items] of [['No longer listed',gone],['Still listed',same],['Newly listed',introduced]]){
    const group=el('details','',checkResults);group.open=label!=='Still listed'
    const issues=items.filter(x=>x.kind==='Issue').length
    el('summary',label+' · '+issues+' issue(s) · '+(items.length-issues)+' note(s)',group)
    if(!items.length)el('p','None.',group)
    for(const item of items)el('p',item.kind+' · '+item.page+' · '+item.description,group)
   }
  }catch(e){checkResults.hidden=false;checkResults.textContent=e.message||'Could not compare static checks.'}
 }
 function compareAccess(){
  if(!review?.revision||active!==review.owner||busy||reading)return
  stopLayout150();try{
   const before=NoxAppChecks121.inspectAccessibility(review.before),after=NoxAppChecks121.inspectAccessibility(review.after)
   checkResults.replaceChildren();checkResults.hidden=false;checkResults.setAttribute('aria-label','Accessibility check comparison')
   const totals=(label,x)=>label+': '+x.issues+' issue(s), '+x.reviews+' review note(s), '+x.pages.length+' HTML page(s), '+x.checked+' elements checked'
   el('h3','Accessibility findings before and after',checkResults)
   const summary=el('p',totals('Sent',before)+' · '+totals('Returned',after),checkResults);summary.setAttribute('role','status')
   el('p','Compares exact sent and returned source heuristics, not later working edits. Matching uses path, diagnostic text and multiplicity. A finding no longer listed does not prove accessibility compliance; no runtime, contrast or screen-reader test.',checkResults)
   if(before.omitted||after.omitted){el('p','Too many findings for a complete comparison. Sent omitted: '+before.omitted+'; returned omitted: '+after.omitted+'. No individual changes classified.',checkResults);return}
   const key=x=>JSON.stringify([x.page,x.kind,x.description]),pending=new Map()
   for(const item of after.findings){const k=key(item);if(!pending.has(k))pending.set(k,[]);pending.get(k).push(item)}
   const gone=[],same=[]
   for(const item of before.findings){const row=pending.get(key(item));if(row?.length){row.pop();same.push(item)}else gone.push(item)}
   const introduced=[...pending.values()].flat()
   for(const [label,items] of [['No longer listed',gone],['Still listed',same],['Newly listed',introduced]]){
    const group=el('details','',checkResults);group.open=label!=='Still listed'
    const issues=items.filter(x=>x.kind==='Issue').length
    el('summary',label+' · '+issues+' issue(s) · '+(items.length-issues)+' review note(s)',group)
    if(!items.length)el('p','None.',group)
    for(const item of items)el('p',item.page+' · '+item.kind+' · '+item.description,group)
   }
  }catch(e){checkResults.hidden=false;checkResults.textContent=e.message||'Could not compare accessibility checks.'}
 }
 function layoutCompare150(){
  if(!review?.revision||active!==review.owner||busy||reading)return
  stopLayout150();checkResults.replaceChildren();checkResults.hidden=false;checkResults.setAttribute('aria-label','Measured static layout comparison')
  el('h3','Measured static layout before and after',checkResults)
  el('p','Measures the same page and viewport from exact sent/returned source. Project scripts and local photo metadata are excluded on both sides. Advisory static overflow only, not runtime or device certification.',checkResults)
  const r=review,common=r.before.map(x=>x[0]).filter(path=>/\.html$/i.test(path)&&r.after.some(y=>y[0]===path))
  const page=el('select','',checkResults);page.setAttribute('aria-label','Compare layout page');page.replaceChildren(...common.map(x=>new Option(x,x)))
  const preset=el('select','',checkResults);preset.setAttribute('aria-label','Compare layout viewport')
  const sizes={phone:[390,844],tablet:[768,1024],desktop:[1280,800]};for(const [key,x] of Object.entries(sizes))preset.add(new Option(key+' '+x[0]+' × '+x[1],key))
  const output=el('p','Choose the page and viewport; nothing measured yet.',checkResults);output.setAttribute('aria-live','polite')
  const run=btn('Measure both revisions',async()=>{
   if(!d.open||review!==r||active!==r.owner||busy||reading||!common.includes(page.value))return
   stopLayout150();const controller=new AbortController();layoutAbort150=controller
   const path=page.value,[width,height]=sizes[preset.value],current=()=>d.open&&review===r&&active===r.owner&&layoutAbort150===controller&&!controller.signal.aborted
   output.textContent='Measuring sent and returned static layouts at '+width+' px…';run.disabled=true
   try{
    const before=await NoxApp106.measureStatic150(r.before,path,width,height,controller.signal)
    if(!current())return
    const after=await NoxApp106.measureStatic150(r.after,path,width,height,controller.signal)
    if(!current())return
    output.textContent=path+' · '+width+' px · Sent '+before.overflow+' px horizontal overflow · Returned '+after.overflow+' px horizontal overflow · '+(after.overflow<before.overflow?'Reduced by '+(before.overflow-after.overflow)+' px':after.overflow>before.overflow?'Increased by '+(after.overflow-before.overflow)+' px':'No measured change')
   }catch(e){if(current())output.textContent=e.message||'Measurement unavailable.'}
   finally{if(current()){layoutAbort150=null;run.disabled=false}}
  },checkResults)
  run.disabled=!common.length
  page.onchange=preset.onchange=()=>{stopLayout150();run.disabled=!common.length;output.textContent='Selection changed. Measure both revisions to compare.'}
 }
 picker.onchange=renderFile
 function open(reply,owner,original,working,revision=false){
  if(busy||reading||active!==owner||!owner.includes(reply))return notice('Open the original app conversation first.')
  try{
   const before=NoxApp106.validate(original),after=NoxApp106.validate(working)
   const changes=[]
   for(const [path,v] of before){if(!after.has(path))changes.push({path,kind:'Removed',original:v});else if(after.get(path)!==v)changes.push({path,kind:'Modified',original:v,working:after.get(path),trailing:v.trimEnd()===after.get(path).trimEnd()})}
   for(const [path,v] of after)if(!before.has(path))changes.push({path,kind:'Added',working:v})
   changes.sort((a,b)=>a.path.localeCompare(b.path))
   review={owner,reply,changes,revision,before:revision?[...before]:null,after:revision?[...after]:null};checkButton.hidden=!revision;accessButton.hidden=!revision;layoutButton150.hidden=!revision;stopLayout150();checkResults.hidden=true;checkResults.replaceChildren()
   heading.textContent=revision?'Compare AI revision':'Review project changes';d.setAttribute('aria-label',heading.textContent)
   explanation.textContent=revision?'Compare the exact source embedded in the sent revision request with the original returned project, before any local working edits. Read-only local comparison; nothing is saved, sent or deployed.':'Compare the original generated or imported source with the current working files. Read-only, local comparison; nothing is saved, sent or deployed.'
   if(revision&&working.wrapperRecovered151)explanation.textContent+=' One malformed closing JSON bracket in the model response was normalized; returned source strings are unchanged.'
   if(revision&&working.flatRecovered158)explanation.textContent+=' The model returned a flat alternating filename/source list; exact pairs were regrouped without changing source strings.'
   rawTitle.textContent=revision?'View exact sent and returned file':'View exact original and working file'
   const names=revision?['Sent source','Returned source']:['Original file','Working file']
   names.forEach((label,i)=>{labels[i].textContent=label;areas[i].setAttribute('aria-label',label)})
   const count=kind=>changes.filter(x=>x.kind===kind).length
   status.textContent=count('Added')+' added · '+count('Modified')+' modified · '+count('Removed')+' removed · '+(before.size-count('Modified')-count('Removed'))+' unchanged'
   const whitespace=changes.filter(x=>x.trailing).length;if(whitespace)status.textContent+=' · '+whitespace+' modified only in trailing whitespace'
   picker.replaceChildren()
   for(const [i,item] of changes.entries())picker.add(new Option(item.kind+' · '+item.path,String(i)))
   picker.hidden=!changes.length;picker.value='0';renderFile();d.showModal()
  }catch(e){notice(e.message||'Could not review this project.')}
 }
 d.addEventListener('close',()=>{if(d.open)return;review=null;stopLayout150();checkButton.hidden=true;accessButton.hidden=true;layoutButton150.hidden=true;checkResults.hidden=true;checkResults.replaceChildren();picker.replaceChildren();diff.replaceChildren();note.textContent='';status.textContent='';for(const area of areas)area.value=''})
 new MutationObserver(()=>{if(d.open&&review?.owner!==active)d.close()}).observe(document.getElementById('thread'),{childList:true})
 const css=el('style','',document.head);css.textContent=`
 #appReview120{width:min(920px,94vw);max-width:none;max-height:90dvh;box-sizing:border-box;overflow:auto}
 #appReview120 header{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:0;background:var(--card);z-index:1}
 #appReview120 h2{margin:0;font-size:20px}#appReview120 button,#appReview120 select,#appReview120 summary{min-height:44px;padding:8px;font-size:16px;box-sizing:border-box}
 #appRevisionChecks124{margin:10px 0;padding:10px;border:1px solid var(--line);border-radius:10px;overflow-wrap:anywhere}#appRevisionChecks124 h3{margin:4px 0}#appRevisionChecks124 p{margin:6px 0}#appRevisionChecks124 details{border-top:1px solid var(--line)}
 #appReview120 select{max-width:100%}#appReview120 pre{margin:8px 0;max-height:45dvh;overflow:auto;white-space:pre;line-height:1.4;font:13px monospace}
 #appReview120 pre span{display:block;min-width:max-content}.appDiffAdd120{background:#13834d30}.appDiffDel120{background:#d1434330}
 .appReviewPanes120{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.appReviewPanes120 textarea{width:100%;box-sizing:border-box;min-height:140px;font:16px monospace;white-space:pre}
 @media(max-width:700px){#appReview120[open]{position:fixed;inset:var(--phoneY,0px) 0 auto;width:100%;height:var(--phoneH,100dvh);max-height:none;margin:0;border:0;border-radius:0;padding:calc(12px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom))}.appReviewPanes120{grid-template-columns:1fr}}
 `
 function openRevision(reply,owner){
  if(busy||reading||active!==owner)return notice('Open the original app conversation first.')
  const i=owner.indexOf(reply),prompt=owner[i-1]?.content
  if(i<1||reply.role!=='assistant'||owner[i-1]?.role!=='user'||!NoxApp106.isRevision(prompt))return notice('No validated revision request for this answer.')
  try{
   const baseline=NoxApp106.revisionRequest(prompt).files,returned=NoxApp106.revisionResult(prompt,reply.content)
   open(reply,owner,baseline,returned,true)
  }catch(e){notice(e.message||'Could not compare this revision.')}
 }
 window.NoxAppReview120={open,openRevision}
})()
