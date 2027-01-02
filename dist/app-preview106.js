/* Local multi-page app viewer. It opens only a bounded copy of the supplied
   project. Never accesses a server, credentials, storage or published site. */
;(()=>{
 'use strict'
 const pathPattern=/^([a-z0-9_-]+\/)*[a-z0-9_-][a-z0-9_.-]*\.(?:html|css|js|json|md|txt|svg|ts|jsx|tsx)$/i
 const el=(tag,text='',parent)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(parent)parent.append(n);return n}
 const d=el('dialog');d.id='appPreview106';d.setAttribute('aria-label','Local app preview')
 d.style.cssText='box-sizing:border-box;width:min(1100px,96vw);height:min(92dvh,900px);max-height:none;max-width:none;margin:auto;padding:12px;overflow:hidden;flex-direction:column;gap:8px;background:var(--panel);color:inherit'
 const header=el('header','',d);header.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap'
 el('h2','Local app preview',header).style.cssText='margin:0;flex:1;font-size:18px'
 const close=el('button','Close app preview',header);close.type='button';close.onclick=()=>d.close()
 const controls=el('div','',d);controls.style.cssText='display:flex;gap:8px;align-items:center;flex-wrap:wrap'
 const back=el('button','Back page',controls);back.type='button'
 const picker=el('select','',controls);picker.setAttribute('aria-label','App preview page');picker.style.maxWidth='min(100%,300px)'
 const reload=el('button','Reload page',controls);reload.type='button'
 const viewport119=el('select','',controls);viewport119.setAttribute('aria-label','App preview viewport')
 const viewports119={fit:null,phone:[390,844],tablet:[768,1024],desktop:[1280,800]}
 for(const [key,label] of [['fit','Fit available space'],['phone','Phone 390 × 844'],['tablet','Tablet 768 × 1024'],['desktop','Desktop 1280 × 800']])viewport119.add(new Option(label,key))
 viewport119.style.cssText='max-width:100%;min-height:44px;font-size:16px';viewport119.onchange=resize119
 const full184=el('button','Full app view',controls);full184.type='button';full184.setAttribute('aria-pressed','false');full184.title='Fill the preview area without reloading the app.'
 const layout147=el('button','Review static layout',controls);layout147.type='button';layout147.title='Switching preview modes reloads the current page and resets temporary state.'
 const layoutReport147=el('p','',d);layoutReport147.setAttribute('aria-live','polite');layoutReport147.id='appLayout147';layoutReport147.hidden=true;layoutReport147.style.cssText='font-size:12px;margin:0;overflow-wrap:anywhere'
 const collected148=el('details','',d);collected148.id='appMeasured148';collected148.hidden=true
 const collectedTitle148=el('summary','Measured layout report · 0 observations',collected148)
 const auditRows148=el('pre','',collected148);auditRows148.style.cssText='max-height:100px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px;margin:4px 0'
 const copyAudit148=el('button','Copy measured layout report',collected148),clearAudit148=el('button','Clear measurements',collected148);copyAudit148.type=clearAudit148.type='button'
 const repairPick149=el('select','',collected148);repairPick149.setAttribute('aria-label','Measured overflow to repair');repairPick149.style.cssText='display:block;max-width:100%;min-height:44px;font-size:16px'
 const repairLayout149=el('button','Review AI layout repair',collected148);repairLayout149.type='button';repairLayout149.style.minHeight='44px'
 const repairLayoutStatus149=el('p','',collected148);repairLayoutStatus149.setAttribute('aria-live','polite');repairLayoutStatus149.style.cssText='font-size:12px;margin:4px 0'
 const tallPick203=el('select','',collected148);tallPick203.setAttribute('aria-label','Tall photo layout to review');tallPick203.style.cssText='display:block;max-width:100%;min-height:44px;font-size:16px';
 const tallRepair203=el('button','Review AI photo layout repair',collected148);tallRepair203.type='button';tallRepair203.style.minHeight='44px';
 const tallStatus203=el('p','',collected148);tallStatus203.setAttribute('aria-live','polite');tallStatus203.style.cssText='font-size:12px;margin:4px 0';
 let previewOrigin149=null
 function reviewable149(){
  const p=previewOrigin149
  return !!p&&active===p.chat&&chats.includes(active)&&active.includes(p.reply)&&!temporary&&!business&&!busy&&!reading&&p.scope===ns&&p.account===(window.noxIdentity52?.account||null)&&JSON.stringify(p.entries)===p.snapshot&&JSON.stringify(photos(p.reply))===p.media&&sourceSafe108(p.entries)
 }
 function renderRepair149(){
  const chosen=repairPick149.value,rows=[...measurements148].filter(([,x])=>x.overflow>0)
  repairPick149.replaceChildren(new Option('Choose measured overflow',''),...rows.map(([k,x])=>new Option(x.path+' · '+x.width+' px viewport · '+x.overflow+' px overflow',k)))
  if(rows.some(([k])=>k===chosen))repairPick149.value=chosen
  repairLayout149.disabled=!repairPick149.value||!reviewable149()
  repairLayoutStatus149.textContent=!rows.length?'No measured overflow to repair.':!reviewable149()?'AI repair needs an unchanged, idle saved app within the source review limit. Open Preview app from its card.':'Choose one measured overflow. Review exact source; no model call until you send.'
 }
 repairPick149.onchange=()=>{repairLayout149.disabled=!repairPick149.value||!reviewable149()}
 repairLayout149.onclick=()=>{
  const p=previewOrigin149,x=measurements148.get(repairPick149.value)
  if(!audit147||!d.open||!x||!x.overflow||!reviewable149()){repairLayoutStatus149.textContent='Source or preview changed. Reopen the project and measure again.';return}
  if(doc||imageRefs35.length){repairLayoutStatus149.textContent='Remove current attachments before a text-only revision.';return}
  const goal='Fix measured horizontal overflow in '+x.path+' at '+x.width+' px viewport ('+x.overflow+' px overflow). Static HTML/CSS observation, not runtime diagnosis. Preserve design, behavior, other widths and local photo paths. Do not invent images, add external resources or clip content just to suppress scrolling.'
  try{edit(p.reply,p.chat,p.entries,goal);d.close()}catch(e){repairLayoutStatus149.textContent=e.message||'Could not review layout repair.'}
 }
 function renderTall203(){
  const chosen=tallPick203.value,rows=[...measurements148].filter(([,x])=>x.tallImages>0)
  tallPick203.replaceChildren(new Option('Choose measured tall photo',''),...rows.map(([k,x])=>new Option(x.path+' · '+x.width+' × '+x.height+' · tallest '+x.tallest+' px',k)))
  if(rows.some(([k])=>k===chosen))tallPick203.value=chosen;
  tallPick203.hidden=tallRepair203.hidden=tallStatus203.hidden=!rows.length;tallPick203.style.display=rows.length?'block':'none';
  tallRepair203.disabled=!tallPick203.value||!reviewable149();
  tallStatus203.textContent=rows.length?'Review if unintended: a wide image taller than the viewport may push key content below the fold. Intentional long-form imagery is not a defect. No model call until you send.':''
 }
 tallPick203.onchange=()=>{tallRepair203.disabled=!tallPick203.value||!reviewable149()}
 tallRepair203.onclick=()=>{
  const p=previewOrigin149,x=measurements148.get(tallPick203.value);
  if(!audit147||!d.open||!x?.tallImages||!reviewable149()){tallStatus203.textContent='Source or preview changed. Reopen the project and measure again.';return}
  if(doc||imageRefs35.length){tallStatus203.textContent='Remove current attachments before a text-only revision.';return}
  const goal='Review tall photo layout in '+x.path+' at '+x.width+' × '+x.height+' px: '+x.tallImages+' wide above-fold photo(s), tallest '+x.tallest+' px. Not a defect if intentional. If unintended, bound hero height/aspect ratio, preserve subject and keep heading/actions reachable. Preserve picture/srcset paths, local photos, behavior and other widths. Do not hide images, clip content, invent assets or add network resources.'
  try{edit(p.reply,p.chat,p.entries,goal);d.close()}catch(e){tallStatus203.textContent=e.message||'Could not review photo layout repair.'}
 }
 // Explain static HTML image sanitization in the current page without exposing remote URLs.
 const photoReadiness190=el('details','',d);photoReadiness190.id='appPhotoReadiness190';photoReadiness190.hidden=true;photoReadiness190.style.cssText='font-size:12px;flex:none';
 const photoTitle190=el('summary','Image readiness',photoReadiness190);
 const photoNote190=el('p','HTML source review only. Local image bytes may still fail to decode; CSS backgrounds and other pages are covered by the project asset check.',photoReadiness190);
 photoNote190.style.cssText='margin:4px 0';
 const photoList190=el('pre','',photoReadiness190);photoList190.style.cssText='max-height:88px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:4px 0';
 const photoReview190=el('button','Close preview & review image assets',photoReadiness190);photoReview190.type='button';
 function canReviewPhotos190(){const p=previewOrigin149;return !!p&&active===p.chat&&chats.includes(active)&&active.includes(p.reply)&&!temporary&&!business&&!busy&&!reading&&p.scope===ns&&p.account===(window.noxIdentity52?.account||null)&&JSON.stringify(p.entries)===p.snapshot&&JSON.stringify(photos(p.reply))===p.media&&typeof window.NoxAppChecks121?.open==='function'}
 photoReview190.onclick=()=>{if(!canReviewPhotos190())return notice('Open the unchanged saved app to review image assets.');const p=previewOrigin149;d.close();NoxAppChecks121.open(p.reply,p.chat,p.entries,true)};
 function clearPhotoReadiness190(){photoReadiness190.hidden=true;photoReadiness190.open=false;photoList190.textContent=''}
 function showPhotoReadiness190(report){
  clearPhotoReadiness190();if(!report?.issues)return;
  photoReadiness190.hidden=false;photoTitle190.textContent='Image readiness · '+report.issues+' HTML source note(s)';
  photoList190.textContent=report.rows.map(x=>'Image #'+x.index+' · '+x.reason).join('\n')+(report.issues>report.rows.length?'\nAdditional notes not listed.':'');
  photoReview190.disabled=!canReviewPhotos190()
 }
 const measurements148=new Map()
 function renderReport148(){
  const rows=[...measurements148.values()]
  collectedTitle148.textContent='Measured layout report · '+rows.length+' observation(s)'
  auditRows148.textContent=rows.map(x=>x.path+' · '+x.preset+' '+x.width+' px · '+x.overflow+' px overflow · '+x.missing+'/'+x.images+' HTML image(s) not loaded'+(x.tallImages?' · '+x.tallImages+' tall above-fold photo(s), tallest '+x.tallest+' px at '+x.height+' px viewport height':'')).join('\n')
  copyAudit148.disabled=clearAudit148.disabled=!rows.length;renderRepair149();renderTall203()
 }
 copyAudit148.onclick=()=>{if(measurements148.size)copy('Static HTML/CSS measurements of the current local preview; project scripts disabled. Not runtime or physical-device certification. Only measured page/viewport combinations are listed.\n'+auditRows148.textContent)}
 clearAudit148.onclick=()=>{measurements148.clear();renderReport148()}
 renderReport148()
 let audit147=false,auditWidth147=0,auditTimer147=0
 layout147.onclick=()=>{audit147=!audit147;full184.disabled=audit147;layout147.textContent=audit147?'Return to interactive preview':'Review static layout';layoutReport147.hidden=!audit147;collected148.hidden=!audit147;show(page,'',false)}
 // Runtime observations remain local and bounded. Never send console output,
 // error messages, stacks, form values, blocked URLs or project data.
 const runtime180=el('details','',d);runtime180.id='appRuntime180';runtime180.hidden=true;
 runtime180.style.cssText='font-size:12px;flex:none';
 const runtimeTitle180=el('summary','Runtime observations',runtime180);
 const runtimeInfo180=el('p','',runtime180);runtimeInfo180.style.cssText='margin:4px 0';
 runtimeInfo180.setAttribute('aria-live','polite');
 const runtimeList180=el('pre','',runtime180);runtimeList180.style.cssText='max-height:94px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;margin:4px 0';
 const runtimeCopy180=el('button','Copy runtime report',runtime180);runtimeCopy180.type='button';
 const runtimePick181=el('select','',runtime180);runtimePick181.setAttribute('aria-label','Runtime event to repair');runtimePick181.style.cssText='display:block;width:100%;max-width:100%;min-height:44px;font-size:16px';
 const runtimeRepair181=el('button','Review AI runtime repair',runtime180);runtimeRepair181.type='button';
 const runtimeRepairStatus181=el('p','',runtime180);runtimeRepairStatus181.setAttribute('aria-live','polite');runtimeRepairStatus181.style.cssText='margin:4px 0';
 const canRepair181=kind=>kind.startsWith('js-')||kind==='promise';
 const observedSize181=row=>row.width&&row.height?row.width+' × '+row.height+' px':'viewport unavailable';
 const runtimeKinds180=Object.freeze({'js-reference':'JavaScript ReferenceError','js-type':'JavaScript TypeError','js-syntax':'JavaScript SyntaxError','js-range':'JavaScript RangeError','js-other':'JavaScript error','promise':'Unhandled promise rejection','network':'Sandbox blocked a network connection','policy':'Sandbox blocked another resource or operation','image':'Image failed to load','resource':'Resource failed to load'});
 let runtimeEvents180=[],runtimeReady180=false,runtimeStopped180=false;
 function updateRuntime180(){
  const n=runtimeEvents180.length;
  runtimeTitle180.textContent='Runtime observations · '+n+(n===24?'+':'')+' event'+(n===1?'':'s')+(runtimeStopped180?' · preview stopped':'');
  runtimeInfo180.textContent=(runtimeStopped180?'Unexpected navigation stopped. ':runtimeReady180?'Page loaded. ':'Waiting for preview load. ')+(n?'Observed events in this page run. ':runtimeReady180?'No events observed in this page run. ':'')+'Reported by the isolated page; categories only, no messages or URLs. Viewport is parent-observed when each event arrives; Preview line refers to generated sandbox HTML. A linked-file hint appears only for an exact generated script position. Not proof of correctness. Reloading or changing page resets this report.';
  runtimeList180.textContent=runtimeEvents180.map((row,i)=>(i+1)+'. '+runtimeKinds180[row.kind]+' · '+observedSize181(row)+(row.source?' · linked '+row.source.path+' line '+row.source.line:'')+(row.line?' · preview line '+row.line:'')).join('\n');
  runtimeCopy180.disabled=!runtimeReady180&&!n&&!runtimeStopped180;
  const picked=runtimePick181.value,eligible=runtimeEvents180.map((row,i)=>({row,i})).filter(x=>canRepair181(x.row.kind));
  runtimePick181.replaceChildren(new Option('Choose a JavaScript event',''),...eligible.map(({row,i})=>new Option((i+1)+'. '+runtimeKinds180[row.kind]+' · '+observedSize181(row),String(i))));
  if(eligible.some(x=>String(x.i)===picked))runtimePick181.value=picked;
  runtimeRepair181.disabled=!runtimePick181.value||!reviewable149();
  runtimeRepairStatus181.textContent=!eligible.length?'No JavaScript exception selected. Sandbox policy/resource observations are not repair requests.':!reviewable149()?'Open an unchanged saved app within the source review limit.':'Choose an event and review exact source. Add the action that reproduced it; no model call until Send.';

 }
 function resetRuntime180(){runtimeEvents180=[];runtimeReady180=false;runtimeStopped180=false;runtime180.open=false;runtime180.hidden=audit147;updateRuntime180()}
 runtimeCopy180.onclick=()=>copy('Local runtime observations · '+page+'\n'+runtimeInfo180.textContent+'\n'+runtimeList180.textContent);
 runtimePick181.onchange=()=>{runtimeRepair181.disabled=!runtimePick181.value||!reviewable149()};
 runtimeRepair181.onclick=()=>{
  const selected=runtimePick181.value,row=selected===''?null:runtimeEvents180[Number(selected)],p=previewOrigin149;
  if(!d.open||audit147||!row||!canRepair181(row.kind)||!reviewable149()){runtimeRepairStatus181.textContent='Source or preview changed. Reopen and reproduce the event.';return}
  if(doc||imageRefs35.length){runtimeRepairStatus181.textContent='Remove current attachments before a text-only revision.';return}
  const goal='Investigate and repair '+runtimeKinds180[row.kind]+' observed in '+page+' at '+observedSize181(row)+(row.source?' (linked '+row.source.path+' line '+row.source.line+')':row.line?' (sandbox preview line '+row.line+', not source line)':'')+'. Reproduce with the user action described below. Inspect the selected source; preserve behavior, layout, photo paths and sandbox/security controls. Do not add external resources or claim a successful repair without testing.';
  try{edit(p.reply,p.chat,p.entries,goal);d.close()}catch(e){runtimeRepairStatus181.textContent=e.message||'Could not review runtime repair.'}
 };

 const status=el('p','',d);status.setAttribute('role','status');status.style.cssText='margin:0;overflow-wrap:anywhere;font-size:12px'
 const host=el('div','',d);host.id='appPreviewHost184';host.style.cssText='flex:1;min-height:0;min-width:0;overflow:hidden;position:relative;background:var(--hover,#7772)'
 // Immersive app view preserves the isolated browsing context and viewport
 // preset; only the surrounding chrome changes. Exit is always available.
 // Keep diagnostics readable without consuming the running app's viewport.
 // The panels scroll independently, and opening one closes the other reports.
 const diagnosticPanels192=[photoReadiness190,runtime180,collected148];
 for(const panel of diagnosticPanels192)panel.addEventListener('toggle',()=>{
  if(!d.open||panel.hidden||!panel.open)return;
  for(const other of diagnosticPanels192)if(other!==panel)other.open=false;
 });
 const exit184=el('button','Exit full view',d);exit184.id='appFullExit184';exit184.type='button';exit184.hidden=true;
 function setFull184(on,focus=true){
  if(on&&(!d.open||audit147||!frame))return;
  d.classList.toggle('fullApp184',on);full184.setAttribute('aria-pressed',String(on));exit184.hidden=!on;
  if(d.open){resize119();if(focus)(on?exit184:full184).focus({preventScroll:true})}
 }
 full184.onclick=()=>setFull184(true);exit184.onclick=()=>setFull184(false);
 d.addEventListener('cancel',e=>{if(d.classList.contains('fullApp184')){e.preventDefault();setFull184(false)}});
 document.body.append(d)
 const css=el('style');css.textContent='#appPreview106[open]{display:flex}@media(max-width:700px){#appPreview106[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;margin:0!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important}}'
 css.textContent+='#appPreview106.fullApp184[open]{position:fixed!important;inset:0!important;width:100vw!important;height:100dvh!important;max-height:none!important;max-width:none!important;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;gap:0!important}#appPreview106.fullApp184[open]>:not(#appPreviewHost184):not(#appFullExit184){display:none!important}#appFullExit184{position:absolute;z-index:4;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));background:#20242b;color:#fff;border:1px solid #ffffff55;min-height:44px;min-width:44px;padding:8px 12px;border-radius:22px;box-shadow:0 2px 12px #0005}#appFullExit184[hidden]{display:none!important}@media(max-width:700px){#appPreview106.fullApp184[open]{inset:var(--phoneY,0px) 0 auto!important;height:var(--phoneH,100dvh)!important}}';
 css.textContent+='#appPreview106>details[open]{max-height:max(88px,min(26dvh,220px));overflow-y:auto;overscroll-behavior:contain;flex:none}#appPreview106>details[open]>summary{position:sticky;top:0;z-index:1;background:var(--panel);padding:4px 0}#appPreview106>details[open] button{min-height:36px}';
 document.head.append(css)
 let files=null,photos140=new Map(),frame=null,page='',history=[],token='',owner=null,lastMove=0,routeTimer109=0,observer119=null,summary119=''
 function validEntries(entries){
  if(!Array.isArray(entries)||!entries.length||entries.length>30)throw Error('Use a bounded application project.')
  let size=0;const map=new Map()
  for(const [path,content] of entries){
   if(typeof path!=='string'||!pathPattern.test(path)||path.includes('..')||typeof content!=='string'||content.length>100000||map.has(path))throw Error('Invalid or oversized project file.')
   size+=content.length;if(size>200000)throw Error('Application exceeds the local preview limit. Download the project ZIP instead.')
   map.set(path,content)
  }
  if(!map.has('index.html'))throw Error('index.html is missing.')
  return map
 }
 // The generated-file contract is shared by chat cards and automatic previews.
 // Reject duplicate JSON members (JSON.parse itself silently keeps the last).
 function portablePaths156(entries){
  const seen=new Set()
  return entries.every(([p])=>{
   if(!NoxBackup.appPath107(p)||seen.has(p.toLowerCase())||/(?:^|\/)(?:node_modules|vendor|dist|build|coverage|__pycache__)(?:\/|$)/i.test(p))return false
   seen.add(p.toLowerCase());return true
  })
 }
 function generatedFiles156(text){
  const raw=String(text||'').trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'')
  if(!raw||raw.length>250000)throw Error('Generated project exceeds the bounded source limit. Your response is kept as text.')
  let data;try{data=JSON.parse(raw)}catch{throw Error('Generated project is not complete valid JSON. Your response is kept as text.')}
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Generated app must be a JSON object of filenames and source strings.')
  const entries=Object.entries(data)
  if(entries.length<2||entries.length>30||entries.some(x=>typeof x[1]!=='string'))throw Error('Generated app needs index.html and 1–29 other text source files.')
  // For a valid flat object of strings, exactly two JSON string tokens per
  // unique member proves no duplicate key was discarded by JSON.parse.
  const strings=raw.match(/"(?:\\.|[^"\\])*"/g)||[]
  if(strings.length!==entries.length*2)throw Error('Generated app has repeated JSON filenames. Your response is kept as text.')
  if(!portablePaths156(entries))throw Error('Generated app has duplicate, unsupported or unsafe relative paths.')
  if(!NoxBackup.appDraft107({files:entries,updated:0}))throw Error('Generated app is missing index.html, exceeds source limits, or contains apparent credentials.')
  return entries
 }
 function resolve(path,raw,map=files){
  if(typeof raw!=='string'||!raw.trim()||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw.trim())||raw.includes('\\')||raw.includes('%'))return null
  try{
   const u=new URL(raw,'https://nox-local.invalid/'+path)
   const name=u.pathname.slice(1)
   if(u.origin!=='https://nox-local.invalid'||u.search||!map?.has(name))return null
   return {path:name,hash:u.hash.slice(1)}
  }catch{return null}
 }
 // Rewrite only simple CSS url() tokens for project-local SVG images. Quoted
 // CSS strings, comments, escaped/compound URLs and external references are left
 // unchanged. The existing opaque sandbox/CSP remains the network boundary.
 function cssAssets139(path,source,map=files,budget={bytes:600000,count:24},raster=new Map()){
  let i=0,at=0,linked=0,out=[];const n=source.length
  const readString=(pos,q)=>{let j=pos+1;for(;j<n;j++){if(source[j]==='\\'){j++;continue}if(source[j]===q)return j+1}return n}
  while(i<n){
   const c=source[i]
   if(c==='/'&&source[i+1]==='*'){const end=source.indexOf('*/',i+2);i=end<0?n:end+2;continue}
   if(c==='"'||c==="'"){i=readString(i,c);continue}
   const start=i
   if(/[uU]/.test(c)&&(!i||!/[a-z0-9_\\-]/i.test(source[i-1]))){
    const match=source.slice(i,i+12).match(/^url\s*\(/i)
    if(match){
     let j=i+match[0].length;while(j<n&&/\s/.test(source[j]))j++
     let raw='',end=-1
     if(source[j]==='"'||source[j]==="'"){
      const q=source[j],after=readString(j,q)
      if(after<=n&&source[after-1]===q){raw=source.slice(j+1,after-1);j=after;while(j<n&&/\s/.test(source[j]))j++;if(source[j]===')')end=j+1}
     }else{
      const close=source.indexOf(')',j);if(close>=0){raw=source.slice(j,close).trim();end=close+1}
     }
     if(end>0){
      i=end
      if(!raw||/[\\()"']/.test(raw)||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw)||raw.includes('%'))continue
      if(budget.count<=0||budget.bytes<=0)continue
      try{
       const u=new URL(raw,'https://nox-local.invalid/'+path),name=u.pathname.slice(1)
       if(u.origin!=='https://nox-local.invalid'||u.search||u.hash)continue
       const payload=raster.has(name)?raster.get(name):/\.svg$/i.test(name)&&map?.has(name)?'data:image/svg+xml,'+encodeURIComponent(map.get(name)).replace(/[!'()*]/g,x=>'%'+x.charCodeAt(0).toString(16).toUpperCase()):''
       if(!payload||payload.length>budget.bytes)continue
       budget.bytes-=payload.length;budget.count--
       out.push(source.slice(at,start),'url("'+payload+'")');at=end;linked++
      }catch{}
      continue
     }
    }
   }
   i++
  }
  out.push(source.slice(at));return {text:out.join(''),linked}
 }
 function photoUrl140(path,raw,raster=photos140){
  if(!raw||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw.trim())||raw.includes('\\')||raw.includes('%'))return null
  try{const u=new URL(raw,'https://nox-local.invalid/'+path);return u.origin==='https://nox-local.invalid'&&!u.hash&&!u.search?raster.get(u.pathname.slice(1))||null:null}catch{return null}
 }
 // Support a bounded subset of ordinary responsive photo sets. Every
 // candidate must resolve to an existing local raster; never pass an external,
 // data-input, query, escaped or complex candidate through to the sandbox.
 function responsivePaths202(raw){
  if(typeof raw!=='string'||!raw.trim()||raw.length>4096)return null;
  const parts=raw.split(',');if(parts.length>8)return null;
  const result=[],used=new Set();let mode='';
  for(const part of parts){
   const m=part.trim().match(/^([a-z0-9_.-]+(?:\/[a-z0-9_.-]+)*|\/[a-z0-9_.-]+(?:\/[a-z0-9_.-]+)*)(?:\s+([1-9]\d{0,3}w|(?:\d+(?:\.\d+)?|\.\d+)x))?$/i);
   if(!m)return null;
   const desc=(m[2]||'1x').toLowerCase(),kind=desc.at(-1),value=Number(desc.slice(0,-1));
   if(!Number.isFinite(value)||kind==='w'&&(value<1||value>4096)||kind==='x'&&(value<.5||value>4)||mode&&mode!==kind||used.has(value))return null;
   mode=kind;used.add(value);result.push({path:m[1],desc})
  }
  return result
 }
 function responsiveSet202(path,raw,rasterMap,budget){
  const candidates=responsivePaths202(raw);if(!candidates)return null;
  const result=[];let chars=0;
  for(const candidate of candidates){
   const url=photoUrl140(path,candidate.path,rasterMap);if(!url||!/^data:image\/(?:png|jpeg|webp);base64,/i.test(url))return null;
   chars+=url.length;result.push(url+' '+candidate.desc)
  }
  if(budget.count+result.length>24||budget.chars+chars>4000000)return null;
  budget.count+=result.length;budget.chars+=chars;return result
 }
 function renderHtml(path,hash,nonce,staticAudit=false,sourceMap=files,rasterMap=photos140){
  const t=document.createElement('template');t.innerHTML=sourceMap.get(path)
  const root=t.content,deferred=[],linkedStyles=new WeakSet(),assetBudget={bytes:600000,count:24},scriptMarkers185=[];let linked=0,skipped=0
  for(const node of root.querySelectorAll('script[src],link[href]')){
   const script=node.tagName==='SCRIPT',target=resolve(path,node.getAttribute(script?'src':'href'),sourceMap)
   const rel=node.getAttribute('rel')||'',type=node.getAttribute('type')||''
   if(!target||target.hash||script&&node.hasAttribute('nomodule')||!(script?/\.js$/i.test(target.path)&&(!type||/^(?:text|application)\/javascript$/i.test(type)):rel.toLowerCase()==='stylesheet'&&/\.css$/i.test(target.path))){node.remove();skipped++;continue}
   const replacement=document.createElement(script?'script':'style')
   let raw=sourceMap.get(target.path)
   if(!script){const assets=cssAssets139(target.path,raw,sourceMap,assetBudget,rasterMap);raw=assets.text;linked+=assets.linked;linkedStyles.add(replacement)}
   replacement.textContent=raw.replace(/<\/(script|style)/gi,'<\\/$1')
   if(script&&!staticAudit&&scriptMarkers185.length<64&&!/sourceURL\s*=/i.test(raw)){const marker=nonce+'-'+scriptMarkers185.length;replacement.setAttribute('data-nox-runtime-source',marker);scriptMarkers185.push({marker,path:target.path})}
   if(!script&&node.getAttribute('media'))replacement.setAttribute('media',node.getAttribute('media'))
   if(script&&(node.hasAttribute('defer')||node.hasAttribute('async'))){deferred.push(replacement);node.remove()}else node.replaceWith(replacement);linked++
  }
  root.append(...deferred)
  for(const style of root.querySelectorAll('style'))if(!linkedStyles.has(style)){const assets=cssAssets139(path,style.textContent,sourceMap,assetBudget,rasterMap);style.textContent=assets.text;linked+=assets.linked}
  for(const node of root.querySelectorAll('[style]')){const assets=cssAssets139(path,node.getAttribute('style'),sourceMap,assetBudget,rasterMap);if(assets.linked){node.setAttribute('style',assets.text);linked+=assets.linked}}
  for(const node of root.querySelectorAll('base,meta[http-equiv],iframe,frame,object,embed,portal,link,script[type=module],audio,video,track')){
   node.remove();skipped++
  }
  const photoReport190={issues:0,rows:[]},responsiveBudget202={chars:0,count:0};let imageIndex190=0;
  function imageNote190(reason){photoReport190.issues++;if(photoReport190.rows.length<40)photoReport190.rows.push({index:imageIndex190,reason})}
  function rewriteResponsive202(node,raw){
   const set=responsiveSet202(path,raw,rasterMap,responsiveBudget202);
   if(!set)return false;
   node.setAttribute('srcset',set.join(', '));linked+=set.length;
   const sizes=node.getAttribute('sizes');if(sizes&&(sizes.length>512||/[<>{}]|url\s*\(/i.test(sizes)))node.removeAttribute('sizes');
   return true
  }
  // Remove non-picture sources and associate each remaining source with its
  // following fallback img. Malformed or unsupported sets are removed entirely.
  for(const source of root.querySelectorAll('source'))if(source.parentElement?.tagName!=='PICTURE'){source.remove();skipped++}
  const seenPictures202=new WeakSet();
  for(const img of root.querySelectorAll('img')){
   imageIndex190++;
   const src=img.getAttribute('src')||'',srcset=img.getAttribute('srcset');
   const picture=img.parentElement?.tagName==='PICTURE'?img.parentElement:null;
   if(picture&&!seenPictures202.has(picture)){
    seenPictures202.add(picture);
    for(const source of [...picture.children].filter(n=>n.tagName==='SOURCE')){
     const type=source.getAttribute('type')||'',media=source.getAttribute('media')||'';
     // Only preceding direct picture sources have normal browser semantics.
     if(!(source.compareDocumentPosition(img)&Node.DOCUMENT_POSITION_FOLLOWING)||type&&!/^image\/(?:png|jpeg|webp)$/i.test(type)||media.length>512||!rewriteResponsive202(source,source.getAttribute('srcset'))){
      source.remove();skipped++;imageNote190('Responsive picture source ignored: only bounded, fully available local raster sets are supported. Fallback is retained.');continue;
     }
     source.removeAttribute('src');
    }
   }
   if(srcset!==null&&!rewriteResponsive202(img,srcset)){
    img.removeAttribute('srcset');skipped++;imageNote190('Responsive srcset ignored: only bounded, fully available local raster sets are supported. Fallback is retained.')
   }
   const local=resolve(path,src,sourceMap),raster=photoUrl140(path,src,rasterMap)
   if(raster){img.setAttribute('src',raster);linked++}
   else if(local&&/\.svg$/i.test(local.path)&&!local.hash){img.setAttribute('src','data:image/svg+xml,'+encodeURIComponent(sourceMap.get(local.path)));linked++}
   else if(!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(src)){
    if(!src.trim())imageNote190('No fallback src; attach or place a local image.')
    else if(/^(?:https?:|\/\/)/i.test(src.trim()))imageNote190('External image URL not loaded by the offline sandbox.')
    else if(local||/^[a-z][a-z0-9+.-]*:/i.test(src.trim())||/[\\%?#]/.test(src))imageNote190('Unsupported image source in the local preview.')
    else imageNote190('Referenced local image is unavailable in this project.')
    if(src)skipped++;img.removeAttribute('src')
   }
  }
  for(const source of root.querySelectorAll('picture>source'))if(!seenPictures202.has(source.parentElement)){source.remove();skipped++}
  for(const a of root.querySelectorAll('a,area')){
   const raw=(a.getAttribute('href')||'').trim()
   a.removeAttribute('target');a.removeAttribute('ping');a.removeAttribute('download')
   a.removeAttribute('data-nox-page');a.removeAttribute('data-nox-anchor')
   if(raw.startsWith('#')){a.setAttribute('href',raw);continue}
   const dest=resolve(path,raw,sourceMap)
   if(dest&&/\.html$/i.test(dest.path)){
    a.setAttribute('href','#');a.dataset.noxPage=dest.path;a.dataset.noxAnchor=dest.hash
   }else{a.removeAttribute('href');a.setAttribute('aria-disabled','true');if(raw)skipped++}
  }
  for(const form of root.querySelectorAll('form')){form.removeAttribute('action');form.removeAttribute('target')}
  if(staticAudit){
   for(const node of root.querySelectorAll('script'))node.remove()
   for(const node of root.querySelectorAll('*'))for(const attr of [...node.attributes])if(/^on/i.test(attr.name)||attr.name==='nonce')node.removeAttribute(attr.name)
  }
  const policy="default-src 'none'; script-src "+(staticAudit?"'nonce-"+nonce+"'":"'unsafe-inline'")+"; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
  const meta='<meta http-equiv="Content-Security-Policy" content="'+policy+'">'
  const bridge=document.createElement('script')
  bridge.textContent=`(()=>{
   const token=${JSON.stringify(nonce)},anchor=${JSON.stringify(hash)}
   const jump=id=>{let value;try{value=decodeURIComponent(id)}catch{return}if(!value){window.scrollTo(0,0);return}document.getElementById(value)?.scrollIntoView({block:'start'})}
   document.addEventListener('click',e=>{
    const a=e.target.closest?.('a,area');if(!a)return;const href=a.getAttribute('href')||''
    if(!href&&!a.dataset.noxPage&&a.getAttribute('aria-disabled')!=='true')return
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.isTrusted)return
    if(a.dataset.noxPage){parent.postMessage({type:'nox-local-route106',token,path:a.dataset.noxPage,hash:a.dataset.noxAnchor||''},'*');return}
    if(href.startsWith('#'))jump(href.slice(1))
   },true)
   document.addEventListener('submit',e=>e.preventDefault(),true)
   let sent=0;
   const post=parent.postMessage.bind(parent),emit=(kind,line=0,column=0,documentPosition=false)=>{
    if(sent>=24)return;sent++;
    post({type:'nox-runtime180',token,kind,line:Number.isSafeInteger(line)&&line>=1&&line<=1000000?line:0,column:Number.isSafeInteger(column)&&column>=1&&column<=1000000?column:0,documentPosition:documentPosition===true},'*')
   };
   window.addEventListener('error',e=>{
    if(e instanceof ErrorEvent){let name;try{name=e.error?.name}catch{};emit(name==='ReferenceError'?'js-reference':name==='TypeError'?'js-type':name==='SyntaxError'?'js-syntax':name==='RangeError'?'js-range':'js-other',e.lineno,e.colno,e.filename===location.href&&e.filename==='about:srcdoc')}
    else if(e.target?.tagName==='IMG')emit('image');else if(e.target!==window)emit('resource')
   },true);
   window.addEventListener('unhandledrejection',()=>emit('promise'));
   document.addEventListener('securitypolicyviolation',e=>emit(e.effectiveDirective==='connect-src'?'network':'policy'));
   window.addEventListener('load',()=>post({type:'nox-runtime180-ready',token},'*'),{once:true});
   if(anchor)document.addEventListener('DOMContentLoaded',()=>jump(anchor),{once:true})
  })()`
  if(staticAudit){
   bridge.setAttribute('nonce',nonce)
   bridge.textContent=`(()=>{
    const token=${JSON.stringify(nonce)};let timer=0
    const measure=()=>{
     const width=window.innerWidth,height=window.innerHeight,scrollWidth=Math.max(document.documentElement.scrollWidth,document.body?.scrollWidth||0),images=[...document.images].filter(x=>x.getClientRects().length>0)
     // Heuristic only: loaded visible wide photos overlapping the first viewport,
     // and taller than 125% of it. Normal deliberate page scrolling is fine.
     const tall=images.filter(x=>x.complete&&x.naturalWidth&&getComputedStyle(x).visibility!=='hidden').map(x=>x.getBoundingClientRect()).filter(r=>r.width>=width*.5&&r.height>height*1.25&&r.top+window.scrollY<height&&r.bottom+window.scrollY>0)
     const tallest=tall.reduce((n,r)=>Math.max(n,Math.min(1000000,Math.ceil(r.height))),0)
     parent.postMessage({type:'nox-static-layout147',token,width,height,overflow:Math.max(0,scrollWidth-width),images:images.length,missing:images.filter(x=>!x.complete||!x.naturalWidth).length,tallImages:tall.length,tallest},'*')
    }
    const schedule=()=>{clearTimeout(timer);timer=setTimeout(measure,120)}
    document.addEventListener('click',e=>e.preventDefault(),true);document.addEventListener('submit',e=>e.preventDefault(),true)
    window.addEventListener('load',schedule);window.addEventListener('resize',schedule)
   })()`
  }
  // token and hash originate from the reviewed bounded project. Escape
  // closing script sequences even when the anchor contains arbitrary text.
  bridge.textContent=bridge.textContent.replace(/<\/script/gi,'<\\/script')
  const html=('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+meta+bridge.outerHTML+'</head><body>'+t.innerHTML+'</body></html>').replace(/\r\n?/g,'\n')
  // Exact classic linked script intervals in generated srcdoc. No filename
  // or raw exception message from the untrusted frame is used for mapping.
  const ranges185=[];
  if(!staticAudit)for(const {marker,path:sourcePath} of scriptMarkers185){
   const tag='<script data-nox-runtime-source="'+marker+'">',at=html.indexOf(tag);
   if(at<0||html.indexOf(tag,at+tag.length)>=0)continue;
   const start=at+tag.length,end=html.indexOf('</script>',start);
   if(end<=start)continue;ranges185.push({path:sourcePath,start,end});
  }
  return {html,linked,skipped,ranges185,photoReport190}
 }
 let sourceLocation185=null;
 function sourcePosition185(line,column,documentPosition){
  if(!documentPosition||!sourceLocation185||!Number.isSafeInteger(line)||!Number.isSafeInteger(column)||line<1||column<1||column>1000000)return null;
  const {html,starts,ranges}=sourceLocation185,base=starts[line-1],next=starts[line]??html.length+1;
  if(base===undefined)return null;const offset=base+column-1;if(offset>=next||offset>=html.length)return null;
  const matches=ranges.filter(r=>offset>=r.start&&offset<r.end);if(matches.length!==1)return null;
  const r=matches[0];return {path:r.path,line:html.slice(r.start,offset).split('\n').length};
 }

 // One bounded, source-only layout measurement for revision comparison.
 // No project scripts or photos; same opaque sandbox and nonce-only bridge.
 function measureStatic150(entries,path,width,height,signal){
  const sourceMap=validEntries(entries)
  if(!sourceMap.has(path)||!/\.html$/i.test(path)||![[390,844],[768,1024],[1280,800]].some(x=>x[0]===width&&x[1]===height))return Promise.reject(Error('Choose a common HTML page and supported viewport.'))
  if(signal?.aborted)return Promise.reject(Error('Measurement cancelled.'))
  return new Promise((resolve,reject)=>{
   const nonce=crypto.randomUUID(),test=el('iframe');test.title='Temporary isolated static layout measurement';test.sandbox='allow-scripts';test.referrerPolicy='no-referrer';test.setAttribute('aria-hidden','true');test.tabIndex=-1
   test.style.cssText='position:fixed;left:-20000px;top:0;pointer-events:none;visibility:hidden;border:0;width:'+width+'px;height:'+height+'px'
   let timer,done=false,loads=0
   function finish(err,value){if(done)return;done=true;clearTimeout(timer);window.removeEventListener('message',receive);signal?.removeEventListener('abort',cancel);test.remove();if(err)reject(Error(err));else resolve(value)}
   function cancel(){finish('Measurement cancelled.')}
   function receive(e){const m=e.data;if(e.source!==test.contentWindow||e.origin!=='null'||m?.type!=='nox-static-layout147'||m.token!==nonce||m.width!==width||!Number.isSafeInteger(m.overflow)||m.overflow<0||m.overflow>1000000)return;finish(null,{width,overflow:m.overflow})}
   window.addEventListener('message',receive);signal?.addEventListener('abort',cancel,{once:true});timer=setTimeout(()=>finish('Static layout measurement unavailable.'),5000)
   test.onload=()=>{if(++loads>1)finish('Unexpected navigation stopped.')}
   try{test.srcdoc=renderHtml(path,'',nonce,true,sourceMap,new Map()).html;document.body.append(test)}catch(e){finish(e.message||'Could not render static source.')}
  })
 }
 // Real browsing-context dimensions: resize without reloading the running app.
 function resize119(){
  if(!d.open||!frame)return
  const available=host.clientWidth,height=host.clientHeight
  if(available<1||height<1)return
  const target=viewports119[viewport119.value]||[available,height],w=target[0],h=target[1]
  const scale=Math.min(1,available/w,height/h)
  frame.style.width=w+'px';frame.style.height=h+'px'
  frame.style.transformOrigin='top left';frame.style.transform='scale('+scale+')'
  frame.style.left=Math.max(0,(available-w*scale)/2)+'px';frame.style.top=Math.max(0,(height-h*scale)/2)+'px'
  if(audit147&&auditWidth147!==w){auditWidth147=w;clearTimeout(auditTimer147);layoutReport147.textContent='Static layout review: project scripts disabled. Measuring '+w+' px…';auditTimer147=setTimeout(()=>{if(audit147&&d.open&&auditWidth147===w)layoutReport147.textContent='Static layout measurement unavailable. Try reloading the page. Project scripts remain disabled.'},4000)}
  status.textContent=summary119+' · '+w+' × '+h+' px'+(scale<0.999?' (scaled to fit)':'')+'. Layout viewport only; not a physical device.'
 }
 function show(path,hash='',push=true){
  if(!d.open||!files?.has(path)||!/\.html$/i.test(path))return
  clearTimeout(routeTimer109);routeTimer109=0;clearTimeout(auditTimer147);auditWidth147=0
  if(push&&page)history.push({path:page});if(history.length>50)history.shift()
  page=path;picker.value=page;back.disabled=!history.length;resetRuntime180()
  token=crypto.randomUUID();const next=el('iframe');next.title='Isolated app page';next.sandbox='allow-scripts';next.referrerPolicy='no-referrer'
  next.style.cssText='position:absolute;display:block;width:100%;height:100%;border:0;background:white'
  const result=renderHtml(path,hash,token,audit147);showPhotoReadiness190(result.photoReport190);let loads=0;sourceLocation185=null;
  if(!audit147&&result.ranges185.length){const starts=[0];for(let i=0;i<result.html.length;i++)if(result.html[i]==='\n')starts.push(i+1);sourceLocation185={html:result.html,starts,ranges:result.ranges185}}
  if(audit147)layoutReport147.textContent='Static layout review: project scripts disabled; navigation blocked. Measuring…'
  next.onload=()=>{if(next!==frame)return;if(++loads>1){host.replaceChildren();frame=null;token='';sourceLocation185=null;clearTimeout(auditTimer147);if(audit147)layoutReport147.textContent='Static layout measurement unavailable after unexpected navigation.';else{runtimeStopped180=true;updateRuntime180()}status.textContent='Unexpected navigation stopped. Choose a local project page to resume.'}}
  next.srcdoc=result.html;frame=next;host.replaceChildren(next)
  summary119=path+' · '+result.linked+' linked local resource(s) · '+result.skipped+' unsupported item(s) removed. Local preview only; no backend or persistent storage. Page changes reset in-memory state.';resize119()
 }
 picker.onchange=()=>show(picker.value)
 back.onclick=()=>{const prev=history.pop();if(prev)show(prev.path,'',false)}
 reload.onclick=()=>show(page,'',false)
 window.addEventListener('message',e=>{
  if(!d.open||!frame||e.source!==frame.contentWindow||e.origin!=='null')return
  const data=e.data
  if(audit147){
   if(!data||data.type!=='nox-static-layout147'||data.token!==token)return
   const nums=[data.width,data.height,data.overflow,data.images,data.missing,data.tallImages,data.tallest]
   if(!nums.every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000)||data.width<1||data.height<1||data.missing>data.images||data.tallImages>data.images-data.missing||(!data.tallImages&&data.tallest)||data.tallImages&&data.tallest<=data.height*1.25)return
   const expected=viewports119[viewport119.value]||[frame.clientWidth,frame.clientHeight];if(Math.abs(data.width-expected[0])>1||Math.abs(data.height-expected[1])>1)return
   const preset=viewport119.value,measurement={path:page,preset,width:data.width,height:data.height,overflow:data.overflow,images:data.images,missing:data.missing,tallImages:data.tallImages,tallest:data.tallest}
   const key=page+'|'+preset
   if(measurements148.has(key)||measurements148.size<120){measurements148.set(key,measurement);renderReport148()}
   clearTimeout(auditTimer147);layoutReport147.textContent='Static layout · '+data.width+' px · '+(data.overflow?data.overflow+' px horizontal overflow':'No horizontal overflow detected')+' · '+data.missing+' of '+data.images+' visible HTML image(s) not loaded.'+(data.tallImages?' Review: '+data.tallImages+' wide above-fold photo(s) taller than 125% of viewport height; tallest '+data.tallest+' px in '+data.height+' px. Intentional tall images may be fine.':'')+' Project scripts disabled; no runtime or device certification.'
   return
  }
  if(data?.token===token&&data.type==='nox-runtime180-ready'){if(!runtimeReady180){runtimeReady180=true;updateRuntime180()}return}
  if(data?.token===token&&data.type==='nox-runtime180'){
   if(runtimeEvents180.length>=24||typeof data.kind!=='string'||!Object.prototype.hasOwnProperty.call(runtimeKinds180,data.kind)||!Number.isSafeInteger(data.line)||data.line<0||data.line>1000000)return
   const width=frame.clientWidth,height=frame.clientHeight;runtimeEvents180.push({kind:data.kind,line:data.line,source:sourcePosition185(data.line,data.column,data.documentPosition===true),width:Number.isSafeInteger(width)&&width>0&&width<=4000?width:0,height:Number.isSafeInteger(height)&&height>0&&height<=4000?height:0});updateRuntime180();return
  }
  if(!data||data.type!=='nox-local-route106'||data.token!==token||typeof data.path!=='string'||!files?.has(data.path)||!/\.html$/i.test(data.path)||typeof data.hash!=='string'||data.hash.length>200)return
  const move=()=>{routeTimer109=0;if(!d.open||!frame||e.source!==frame.contentWindow||data.token!==token)return;lastMove=performance.now();show(data.path,data.hash)}
  const delay=Math.max(0,250-(performance.now()-lastMove))
  if(delay){if(!routeTimer109)routeTimer109=setTimeout(move,delay)}else move()
 })
 d.addEventListener('close',()=>{if(d.open)return;setFull184(false,false);full184.disabled=false;observer119?.disconnect();observer119=null;summary119='';audit147=false;resetRuntime180();runtime180.hidden=true;clearPhotoReadiness190();sourceLocation185=null;clearTimeout(auditTimer147);auditWidth147=0;previewOrigin149=null;measurements148.clear();collected148.hidden=true;collected148.open=false;renderReport148();layoutReport147.hidden=true;layoutReport147.textContent='';clearTimeout(routeTimer109);routeTimer109=0;host.replaceChildren();files=null;photos140=new Map();frame=null;page='';history=[];token='';owner=null})
 if(document.getElementById('thread'))new MutationObserver(()=>{if(d.open&&owner!==active)d.close()}).observe(document.getElementById('thread'),{childList:true})
 function open(entries,skipRepair=false,media=[],reply=null){
  try{validEntries(entries);if(!NoxBackup.appMedia140({files:media,updated:0}))throw Error('Invalid project photos.');if(!skipRepair&&repairCandidates109(entries).length){reviewRepair109(entries,true,media);return}files=validEntries(entries);photos140=new Map(media)}catch(e){notice(e.message);return}
  setFull184(false,false);full184.disabled=false;history=[];page='';lastMove=0;owner=active;previewOrigin149=reply&&active?.includes(reply)?{reply,chat:active,entries,snapshot:JSON.stringify(entries),media:JSON.stringify(media),scope:ns,account:window.noxIdentity52?.account||null}:null;viewport119.value='fit';audit147=false;measurements148.clear();collected148.hidden=true;collected148.open=false;renderReport148();layout147.textContent='Review static layout';layoutReport147.hidden=true;layoutReport147.textContent=''
  picker.replaceChildren();for(const name of files.keys())if(/\.html$/i.test(name))picker.add(new Option(name,name))
  if(!d.open)d.showModal();show('index.html','',false);observer119?.disconnect();observer119=new ResizeObserver(resize119);observer119.observe(host)
 }
 // Keep working copies associated with the exact original reply object.
 const working107=new WeakMap(),workingBaseline204=new WeakMap()
 const copy107=entries=>entries.map(([p,v])=>[p,v])
 function working(reply,original){
  if(!working107.has(reply)){
   const saved=NoxBackup.appDraft107(reply?.appDraft107)?reply.appDraft107.files:original
   working107.set(reply,copy107(saved));workingBaseline204.set(reply,JSON.stringify(saved))
  }
  return working107.get(reply)
 }
 function persist107(reply,owner,entries){
  if(temporary||business||busy||owner!==active||!active.includes(reply)||!chats.includes(active))throw Error('Open a saved personal app chat to save a draft.')
  const key=ns+'nox',before=JSON.stringify(chats)
  if(localStorage.getItem(key)!==before)throw Error('Saved chats changed elsewhere. Download your working ZIP, then reload before saving.')
  const previous=reply.appDraft107
  if(entries===null)delete reply.appDraft107
  else{
   const record={files:copy107(entries),updated:Date.now()}
   if(!NoxBackup.appDraft107(record))throw Error('Use up to 30 valid source files, 100,000 characters each / 200,000 total, without credentials.')
   reply.appDraft107=record
  }
  try{localStorage.setItem(key,JSON.stringify(chats))}
  catch{if(previous===undefined)delete reply.appDraft107;else reply.appDraft107=previous;throw Error('Storage is full. The previous saved draft is unchanged.')}
  if(entries!==null)workingBaseline204.set(reply,JSON.stringify(entries));
 }
 function unsavedWorking204(){
  // Include inactive saved personal chats whose working copy is still in this
  // tab. No source text is exposed; compare only against its saved baseline.
  for(const chat of [active,...chats])for(const reply of chat||[]){
   if(working107.has(reply)&&workingBaseline204.get(reply)!==JSON.stringify(working107.get(reply)))return true
  }
  return false
 }
 function restore107(reply,owner,original){
  if(reply.appDraft107!==undefined)persist107(reply,owner,null)
  const data=working(reply,original);data.splice(0,data.length,...copy107(original));workingBaseline204.set(reply,JSON.stringify(original))
 }
 // Explicit, bounded multi-file AI revision. The source travels only in the
 // reviewed composer draft, and the returned files create a new artifact.
 const revisionPrefix108='/app revise selected project'
 const isRevision=q=>typeof q==='string'&&q.toLowerCase().startsWith(revisionPrefix108)
 const sourceSafe108=entries=>NoxBackup.appDraft107({files:entries,updated:0})&&portablePaths156(entries)&&entries.length>=2&&entries.length<=8&&entries.reduce((n,x)=>n+x[1].length,0)<=4500&&!entries.some(x=>/data:image\//i.test(x[1]))
 function revisionRequest(q){
  if(!isRevision(q))return null
  if(!q.startsWith(revisionPrefix108+'\n')||q.length>7000)throw Error('Invalid app revision brief. Open AI edit from a project card.')
  let value
  try{value=JSON.parse(q.slice(revisionPrefix108.length+1))}catch{throw Error('Invalid app revision JSON. Open AI edit from a project card.')}
  if(!value||Object.keys(value).length!==2||typeof value.change!=='string'||!value.change.trim()||value.change.length>500||NoxBackup.appSecret107(value.change)||!sourceSafe108(value.files))throw Error('Use 2–8 source files, at most 4,500 source characters, without embedded photos or apparent credentials.')
  return value
 }
 function revisionResult(q,text){
  const request=revisionRequest(q)
  if(!request)return null
  let result,recovered151=false,flatRecovered158=false
  const raw=String(text).trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,'')
  try{result=JSON.parse(raw)}catch{
   // Real provider can close the outer array with } rather than ]. Only
   // repair that one structural delimiter; no source-string changes or guesses.
   if(raw.length>250000||!/^\[\s*\[/.test(raw)||!/\]\s*}$/.test(raw))throw Error('Incomplete app revision. No project files changed.')
   try{result=JSON.parse(raw.slice(0,-1)+']');recovered151=true}catch{throw Error('Incomplete app revision. No project files changed.')}
  }
  // A real quality check returned a valid flat alternating filename/source
  // array. Regroup only a fully explicit even structure of the exact length;
  // all normal path, duplicate, credential and size checks still apply.
  if(!recovered151&&Array.isArray(result)&&result.length===request.files.length*2&&result.every(x=>typeof x==='string')){
   const pairs=[]
   for(let i=0;i<result.length;i+=2)pairs.push([result[i],result[i+1]])
   result=pairs;flatRecovered158=true
  }
  if(!NoxBackup.appDraft107({files:result,updated:0})||!portablePaths156(result)||result.length!==request.files.length||result.some(x=>!request.files.some(y=>x[0]===y[0])||/data:image\//i.test(x[1])))throw Error('Revision must return every selected path exactly once, with no new paths or apparent credentials. No project files changed.')
  const map=new Map(result)
  const ordered=request.files.map(([p])=>[p,map.get(p)])
  if(recovered151)Object.defineProperty(ordered,'wrapperRecovered151',{value:true})
  if(flatRecovered158)Object.defineProperty(ordered,'flatRecovered158',{value:true})
  return ordered
 }
 const edit108=el('dialog');edit108.id='appEdit108';edit108.setAttribute('aria-label','AI edit selected app source')
 edit108.style.cssText='width:min(740px,95vw);max-width:none;max-height:90dvh;padding:18px;overflow:auto;box-sizing:border-box'
 el('h2','AI edit selected app source',edit108)
 el('p','Review the exact working files below. Drafting sends nothing. If you press Send, this source and usual chat context go to the selected model provider and may be saved in chat history. The returned project is separate; your original and saved draft are not replaced.',edit108)
 const goal108=el('textarea','',edit108);goal108.rows=3;goal108.maxLength=500;goal108.placeholder='Describe the change across these files';goal108.setAttribute('aria-label','App AI edit request');goal108.style.width='100%'
 const source108=el('pre','',edit108);source108.style.cssText='max-height:35vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px'
 const carryLabel142=el('label','',edit108),carry142=el('input','',carryLabel142);carry142.type='checkbox';carry142.setAttribute('aria-label','Keep project photos in revised app');const carryText142=el('span',' Keep local project photos in the returned app (nothing sent to AI)',carryLabel142);carryLabel142.hidden=true
 const editStatus108=el('p','',edit108);editStatus108.setAttribute('role','status')
 const draft108=el('button','Draft AI app revision',edit108);draft108.type='button'
 const cancel108=el('button','Cancel AI app edit',edit108);cancel108.type='button';cancel108.onclick=()=>edit108.close()
 document.body.append(edit108)
 css.textContent+='@media(max-width:700px){#appEdit108[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;max-height:none!important;margin:0!important;border-radius:0!important}}'
 let selection108=null
 const pendingPhotos142=new WeakMap()
 function finishRevisionPhotos142(query,chat,reply){
  const pending=pendingPhotos142.get(chat);pendingPhotos142.delete(chat)
  if(!pending||temporary||business||chat!==active||!chats.includes(chat)||!chat.includes(pending.sourceReply)||pending.prompt!==query||pending.scope!==ns||pending.account!==(window.noxIdentity52?.account||null))return false
  if(JSON.stringify(photos(pending.sourceReply))!==JSON.stringify(pending.media))return false
  // Only a validated separate revision receives the explicitly opted-in local copy.
  try{if(!revisionResult(query,reply.content)||!NoxBackup.appMedia140({files:pending.media,updated:0}))return false}catch{return false}
  const key=ns+'nox',before=JSON.stringify(chats);if(localStorage.getItem(key)!==before){notice('Source revision kept; local photos were not copied because storage changed.');return false}
  reply.appMedia140={files:pending.media.map(x=>x.slice()),updated:Date.now()}
  try{localStorage.setItem(key,JSON.stringify(chats));return true}catch{delete reply.appMedia140;notice('Source revision saved; photo copy exceeded local storage. Reattach photos if needed.');return false}
 }
 function edit(reply,chat,entries,initialGoal=''){
  if(temporary||business||busy||reading||active!==chat||!active.includes(reply)||!chats.includes(active))throw Error('Open an idle saved personal app chat first.')
  if(!sourceSafe108(entries))throw Error('Use 2–8 source files, at most 4,500 source characters, without embedded photos or apparent credentials.')
  if(typeof initialGoal!=='string'||initialGoal.length>500||NoxBackup.appSecret107(initialGoal))throw Error('Shorten or sanitize the repair brief before drafting.')
  const media=photos(reply);selection108={reply,chat,files:copy107(entries),media}
  carryLabel142.hidden=!media.length;carry142.checked=!!media.length;carryText142.textContent=' Keep '+media.length+' local photo(s) in the returned app. Only source text is sent; this local copy applies to the exact reviewed draft in this browser session.'
  goal108.value=initialGoal;source108.textContent=JSON.stringify(selection108.files,null,2);editStatus108.textContent=entries.length+' selected files · nothing sent'
  edit108.showModal()
 }
 draft108.onclick=()=>{
  const selection=selection108
  if(!selection||temporary||business||busy||reading||active!==selection.chat||!active.includes(selection.reply)||!chats.includes(active))return
  try{
   if(doc||imageRefs35.length)throw Error('Remove current attachments before drafting a text-only app revision. Existing attachments and draft are kept.')
   const prompt=revisionPrefix108+'\n'+JSON.stringify({change:goal108.value.trim(),files:selection.files})
   revisionRequest(prompt)
   if(document.getElementById('q').value.trim()&&!confirm('Replace the unsent chat draft?'))return
   if(!confirm('Place these selected files in the chat draft? Source is shared with the model only when you press Send.'))return
   if(carry142.checked&&selection.media.length){
    if(JSON.stringify(photos(selection.reply))!==JSON.stringify(selection.media))throw Error('Local photos changed. Reopen the edit review.')
    pendingPhotos142.set(selection.chat,{prompt,sourceReply:selection.reply,media:selection.media.map(x=>x.slice()),scope:ns,account:window.noxIdentity52?.account||null})
   }else pendingPhotos142.delete(selection.chat)
   edit108.close();draft(prompt);notice('AI app revision drafted. Review and Send for a separate project version.')
  }catch(e){editStatus108.textContent=e.message}
 }
 edit108.addEventListener('close',()=>{if(!edit108.open){selection108=null;goal108.value='';source108.textContent=''}})
 new MutationObserver(()=>{if(edit108.open&&selection108?.chat!==active)edit108.close()}).observe(document.getElementById('thread'),{childList:true})
 // Some models serialize source strings twice. Suggest a repair only when
 // HTML provides strong evidence, and the whole file is one exact reversible
 // JSON string escape layer. Never replace individual slashes globally.
 function decode109(text){
  if(typeof text!=='string'||text.length>100000||/[\r\n]/.test(text)||(!text.includes('\\n')&&!text.includes('\\"')))return null
  try{
   const decoded=JSON.parse('"'+text+'"')
   return typeof decoded==='string'&&decoded!==text&&JSON.stringify(decoded).slice(1,-1)===text?decoded:null
  }catch{return null}
 }
 function htmlEvidence109(raw,decoded){
  if(!/^\s*(?:<!doctype\s+html\b|<html\b)/i.test(decoded)||!/<\/html\s*>\s*$/i.test(decoded))return false
  // Compact HTML has no line breaks, but repeatedly escaped attribute
  // delimiters are invalid HTML source, not legitimate JS string escapes.
  const attrs=[...raw.matchAll(/\b(id|href|src|lang|class|rel|charset)\s*=\\"([^"\\]{1,180})\\"/gi)]
  if(!attrs.length)return false
  const before=document.createElement('template'),after=document.createElement('template');before.innerHTML=raw;after.innerHTML=decoded
  let confirmed=0
  for(const m of attrs.slice(0,50)){const name=m[1].toLowerCase(),value=m[2];if([...after.content.querySelectorAll('['+name+']')].some(n=>n.getAttribute(name)===value)&&![...before.content.querySelectorAll('['+name+']')].some(n=>n.getAttribute(name)===value))confirmed++;if(confirmed>=2)return true}
  return confirmed>=1&&(raw.match(/>\\n\s*</g)||[]).length>=2
 }
 // Count escape line breaks outside strings and comments. Regex literals,
 // ambiguous slash syntax and templates are excluded conservatively.
 function jsScan109(decoded){
  let quote='',count=0
  for(let i=0;i<decoded.length;i++){
   const c=decoded[i]
   if(quote){if(c==='\\'){i++;continue}if(c===quote)quote='';else if(c==='\n'||c==='\r')return -1;continue}
   if(c==='"'||c==="'"){quote=c;continue}
   if(c==='/')return -1
   if(c==='\x60')return -1
   if(c==='\n'){
    if(/[;{}]\s*$/.test(decoded.slice(Math.max(0,i-8),i))&&/^(?:\s*(?:[A-Za-z_$}\]]|$))/.test(decoded.slice(i+1,i+30)))count++
   }
  }
  return quote?-1:count
 }
 // Detect invalid escaped opening quote delimiters in raw source outside
 // ordinary strings. Do not treat legitimate \" inside a JS string as evidence.
 function escapedDelimiter109(raw,boundary){
  let quote=''
  for(let i=0;i<raw.length;i++){
   const c=raw[i]
   if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue}
   if(c==='/'||c==='\x60')return false
   if(c==='\\'&&raw[i+1]==='"'){
    if(boundary.test(raw.slice(Math.max(0,i-8),i)))return true
    i++;continue
   }
   if(c==='"'||c==="'")quote=c
  }
  return false
 }
 function jsEvidence109(raw,decoded){
  const lines=jsScan109(decoded)
  return lines>=2||lines>=0&&escapedDelimiter109(raw,/[=(:,;{\[]\s*$/)
 }
 function cssScan109(decoded){
  let quote='',count=0
  for(let i=0;i<decoded.length;i++){
   const c=decoded[i]
   if(quote){if(c==='\\'){i++;continue}if(c===quote)quote='';else if(c==='\n'||c==='\r')return -1;continue}
   if(c==='"'||c==="'"){quote=c;continue}
   if(c==='/'&&decoded[i+1]==='*')return -1
   if(c==='\n'&&/}\s*$/.test(decoded.slice(Math.max(0,i-8),i))&&/^\s*[^{}\n]{1,90}\{/.test(decoded.slice(i+1,i+100)))count++
  }
  return quote?-1:count
 }
 function cssEvidence109(raw,decoded){
  const lines=cssScan109(decoded)
  return lines>=2||lines>=0&&escapedDelimiter109(raw,/[:(,]\s*$/)
 }
 function repairCandidates109(entries){
  if(!Array.isArray(entries)||entries.length>30)return []
  const decoded=new Map()
  for(const [path,raw] of entries){
   if(!/\.(?:html|css|js)$/i.test(path))continue
   const value=decode109(raw)
   if(value!==null)decoded.set(path,value)
  }
  const strong=new Set(entries.filter(([p,v])=>/\.html$/i.test(p)&&decoded.has(p)&&htmlEvidence109(v,decoded.get(p))).map(([p])=>p))
  if(!strong.size)return []
  return entries.flatMap(([path,raw],index)=>{
   const value=decoded.get(path)
   if(value===undefined)return []
   const cssEvidence=/\.css$/i.test(path)&&cssEvidence109(raw,value)
   const jsEvidence=/\.js$/i.test(path)&&jsEvidence109(raw,value)
   return strong.has(path)||cssEvidence||jsEvidence?[{path,index,before:raw,after:value}]:[]
  })
 }
 const repair109=el('dialog');repair109.id='appRepair109';repair109.setAttribute('aria-label','Review generated source repair')
 repair109.style.cssText='width:min(850px,95vw);max-width:none;max-height:90dvh;padding:18px;overflow:auto;box-sizing:border-box'
 el('h2','Review generated source repair',repair109)
 el('p','The model appears to have encoded these source files twice. Review the exact reversible changes below. Applying changes only updates your working copy; original response and saved draft stay unchanged until you choose Save project draft.',repair109)
 const repairs109=el('div','',repair109),repairStatus109=el('p','',repair109);repairStatus109.setAttribute('role','status')
 const apply109=el('button','Apply selected repairs',repair109);apply109.type='button'
 const raw109=el('button','Preview unmodified source',repair109);raw109.type='button'
 const cancel109=el('button','Cancel source repair',repair109);cancel109.type='button';cancel109.onclick=()=>repair109.close()
 document.body.append(repair109)
 css.textContent+='@media(max-width:700px){#appRepair109[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;max-height:none!important;margin:0!important;border-radius:0!important}}'
 let selected109=null
 function reviewRepair109(entries,previewAfter=false,media=[]){
  validEntries(entries)
  const candidates=repairCandidates109(entries)
  if(!candidates.length){notice('No high-confidence double-encoding repair was found. Edit source manually.');return}
  selected109={entries,chat:active,candidates,previewAfter,media,before:JSON.stringify(entries),checks:[]}
  repairs109.replaceChildren()
  for(const item of candidates){
   const label=el('label','',repairs109);label.style.cssText='display:flex;align-items:center;gap:8px;margin:12px 0 4px'
   const check=el('input','',label);check.type='checkbox';check.checked=true;label.append(document.createTextNode('Repair '+item.path));selected109.checks.push(check)
   const detail=el('details','',repairs109);el('summary','Compare original and decoded '+item.path,detail)
   el('strong','Before (literal escapes)',detail);const before=el('pre',item.before,detail)
   el('strong','After (one escape layer removed)',detail);const after=el('pre',item.after,detail)
   for(const pre of [before,after])pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:24vh;overflow:auto;font-size:12px'
  }
  repairStatus109.textContent=candidates.length+' possible repairs · nothing changed'
  raw109.hidden=!previewAfter
  repair109.showModal()
 }
 function currentRepair109(){
  const selection=selected109
  if(!selection||selection.chat!==active||selection.before!==JSON.stringify(selection.entries)){repairStatus109.textContent='Project changed. Close this review and reopen it.';return null}
  return selection
 }
 apply109.onclick=()=>{
  const selection=currentRepair109();if(!selection)return
  const chosen=selection.candidates.filter((_,i)=>selection.checks[i].checked)
  if(!chosen.length){repairStatus109.textContent='Select at least one file to repair.';return}
  for(const item of chosen)selection.entries[item.index][1]=item.after
  repair109.close();render();notice(chosen.length+' source repair(s) applied to working files. Original unchanged. Save the project draft to retain changes.')
  if(chosen.length!==selection.candidates.length){notice('Selected repairs applied. Unselected files remain unchanged; inspect them before previewing.');return}
  if(selection.previewAfter)open(selection.entries,true,selection.media)
 }
 raw109.onclick=()=>{const selection=currentRepair109();if(selection){repair109.close();open(selection.entries,true,selection.media)}}
 repair109.addEventListener('close',()=>{if(!repair109.open){selected109=null;repairs109.replaceChildren()}})
 new MutationObserver(()=>{if(repair109.open&&selected109?.chat!==active)repair109.close()}).observe(document.getElementById('thread'),{childList:true})
 // Private, explicit project photo manager. Metadata is not part of reply.content.
 const photoCache140=new WeakMap()
 function photos(reply){const record=reply?.appMedia140;if(!record||typeof record!=="object")return [];if(!photoCache140.has(record))photoCache140.set(record,NoxBackup.appMedia140(record)?record.files.map(x=>x.slice()):[]);return photoCache140.get(record).map(x=>x.slice())}
 async function decodePhoto141(path,bytes){
  if(!NoxBackup.appPhotoPath140(path)||!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>250000)throw Error('Choose PNG, JPEG or static WebP assets no larger than 250 KB.')
  let raw='';for(let i=0;i<bytes.length;i+=4096)raw+=String.fromCharCode(...bytes.subarray(i,i+4096))
  const value='data:image/'+(/\.png$/i.test(path)?'png':/\.webp$/i.test(path)?'webp':'jpeg')+';base64,'+btoa(raw),p=NoxBackup.appPhoto140(path,value)
  if(!p)throw Error('Invalid photo format, dimensions or size.')
  const bitmap=await createImageBitmap(new Blob([p.bytes],{type:p.mime}));const valid=(bitmap.width===p.w&&bitmap.height===p.h)||(bitmap.width===p.h&&bitmap.height===p.w);bitmap.close()
  if(!valid)throw Error('Photo dimensions did not match decoded image.')
  return value
 }
 function photoZip140(reply){return photos(reply).map(([path,value])=>{const p=NoxBackup.appPhoto140(path,value);return [path,new Blob([p.bytes],{type:p.mime})]})}
 const photoDialog=el('dialog');photoDialog.id='appPhotos140';photoDialog.setAttribute('aria-label','Local project photos');photoDialog.style.cssText='width:min(680px,94vw);max-height:90dvh;overflow:auto;box-sizing:border-box'
 el('h2','Local project photos',photoDialog)
 el('p','Choose PNG, JPEG or static WebP photos up to 250 KB each, four files and 500 KB total. Reference the displayed relative path in your HTML or CSS. Photos stay local to this project, included in explicit ZIP exports and chat backups; not sent to the AI model or private preview server. Original bytes retain embedded image metadata.',photoDialog)
 const photoInput=el('input','',photoDialog);photoInput.type='file';photoInput.multiple=true;photoInput.accept='.png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp';photoInput.setAttribute('aria-label','Choose project photos')
 const optimizeLabel153=el('label','',photoDialog);optimizeLabel153.style.cssText='display:block;margin:8px 0';const optimize153=el('input','',optimizeLabel153);optimize153.type='checkbox';optimize153.setAttribute('aria-label','Optimize larger uploaded photos locally');optimizeLabel153.append(document.createTextNode(' Optimize uploads up to 10 MB locally (static WebP copy; original untouched)'))
 const galleryPhoto152=el('button','Choose from saved images',photoDialog);galleryPhoto152.type='button'
 el('p','Saved gallery photos can be copied locally. Larger files are resized if needed and encoded as static WebP to fit the project limit. The gallery original is preserved; save separately to attach the copy.',photoDialog)
 const photoStatus=el('p','',photoDialog);photoStatus.setAttribute('role','status')
 const photoList=el('div','',photoDialog)
 const photoSave=el('button','Save project photos',photoDialog),photoCancel=el('button','Cancel photo changes',photoDialog)
 photoSave.type=photoCancel.type='button';photoCancel.onclick=()=>photoDialog.close();document.body.append(photoDialog)
 css.textContent+='@media(max-width:700px){#appPhotos140[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;max-height:none!important;margin:0!important;padding:16px!important}}'
 let photoSession=null,photoEpoch=0,galleryBusy152=false
 const photoActive=()=>photoDialog.open&&photoSession?.chat===active&&!temporary&&!business&&!busy&&!reading&&chats.includes(active)&&active.includes(photoSession.reply)&&photoSession.scope===ns&&photoSession.account===(window.noxIdentity52?.account||null)
 function photoRender(){
  photoList.replaceChildren();const rows=photoSession?.files||[]
  for(const [path,data] of rows){
   const p=NoxBackup.appPhoto140(path,data),row=el('section','',photoList);row.style.cssText='display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px 0;overflow-wrap:anywhere'
   const img=el('img','',row);img.src=data;img.alt='Local photo preview';img.style.cssText='width:88px;height:64px;object-fit:cover;border-radius:8px'
   el('span',path+' · '+p.w+'×'+p.h+' · '+Math.ceil(p.bytes.length/1024)+' KB',row)
   const cp=el('button','Copy path',row);cp.type='button';cp.onclick=()=>copy(path)
   const remove=el('button','Remove photo',row);remove.type='button';remove.disabled=galleryBusy152;remove.onclick=()=>{if(!photoActive())return;photoEpoch++;photoInput.value='';photoSession.files=photoSession.files.filter(x=>x[0]!==path);photoRender();photoStatus.textContent='Photo removal staged; save to apply.'}
  }
  photoSave.disabled=galleryBusy152||!photoActive()||JSON.stringify(rows)===photoSession?.original;galleryPhoto152.disabled=galleryBusy152||!photoActive()||rows.length>=4;photoInput.disabled=galleryBusy152;optimize153.disabled=galleryBusy152
 }
 function openPhotos140(reply,chat,done){
  if(temporary||business||busy||reading||chat!==active||!chats.includes(chat)||!chat.includes(reply))throw Error('Open an idle saved personal project chat.')
  photoEpoch++;galleryBusy152=false;photoInput.value='';optimize153.checked=false;photoSession={reply,chat,done,files:photos(reply),original:JSON.stringify(photos(reply)),scope:ns,account:window.noxIdentity52?.account||null};photoStatus.textContent='Review local photos. Changes are staged until saved.';photoDialog.showModal();photoRender()
 }
 function galleryPath152(rows,ext){
  const used=new Set(rows.map(x=>x[0].toLowerCase()))
  for(let n=1;n<=5;n++){const path='assets/gallery-photo-'+n+'.'+ext;if(![...used].some(x=>x.startsWith('assets/gallery-photo-'+n+'.')))return path}
  throw Error('Choose a different photo name.')
 }
 async function galleryCopy152(blob,rows,current,base=null,allowOptimize=true){
  if(!(blob instanceof Blob)||!/^image\/(png|jpeg|webp)$/.test(blob.type)||!blob.size||blob.size>10000000)throw Error('Choose PNG, JPEG or static WebP up to 10 MB.')
  const bytes=new Uint8Array(await blob.arrayBuffer());if(!current())return null
  const dims=NoxBackup.photoDimensions152(bytes,blob.type);if(!dims)throw Error('Invalid photo format or oversized image (maximum 8 megapixels).')
  const remaining=Math.min(250000,500000-rows.reduce((n,[p,v])=>n+NoxBackup.appPhoto140(p,v).bytes.length,0))
  if(remaining<=0)throw Error('Project photo storage is full.')
  const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[blob.type]
  const pathFor=ext=>{
   const path=base?'assets/'+base+'.'+ext:galleryPath152(rows,ext)
   if(rows.some(x=>x[0].toLowerCase()===path.toLowerCase()))throw Error('A photo already has this relative path. Remove or rename it first.')
   return path
  }
  if(bytes.length<=remaining){const path=pathFor(ext),value=await decodePhoto141(path,bytes);return current()?{path,value,optimized:false}:null}
  if(!allowOptimize)throw Error('Photo exceeds remaining project limits. Enable local optimization or choose a smaller photo.')
  const bitmap=await createImageBitmap(blob)
  try{
   if(!current())return null
   if(!((bitmap.width===dims.w&&bitmap.height===dims.h)||(bitmap.width===dims.h&&bitmap.height===dims.w)))throw Error('Saved image dimensions did not match decoded image.')
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas unavailable.')
   const path=pathFor('webp')
   for(const edge of [1200,900,650,420]){
    if(!current())return null
    const k=Math.min(1,edge/Math.max(bitmap.width,bitmap.height))
    canvas.width=Math.max(1,Math.round(bitmap.width*k));canvas.height=Math.max(1,Math.round(bitmap.height*k));ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    for(const quality of [.85,.65,.45]){
     const output=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality))
     if(!current())return null
     if(output?.type==='image/webp'&&output.size<=remaining){
      const value=await decodePhoto141(path,new Uint8Array(await output.arrayBuffer()))
      return current()?{path,value,optimized:true}:null
     }
    }
   }
   throw Error('Could not fit an optimized WebP copy in the remaining project limit.')
  }finally{bitmap.close()}
 }
 galleryPhoto152.onclick=()=>{
  if(!photoActive()||galleryBusy152||photoSession.files.length>=4)return
  const s=photoSession,ticket=++photoEpoch,current=()=>photoActive()&&photoSession===s&&photoEpoch===ticket
  const opened=window.NoxImageGallery118?.openProject152(current,async blob=>{
   if(!current())return
   galleryBusy152=true;photoRender();photoStatus.textContent='Preparing local gallery copy…'
   try{
    const result=await galleryCopy152(blob,s.files,current)
    if(!result||!current())return
    const next=[...s.files,[result.path,result.value]]
    if(!NoxBackup.appMedia140({files:next,updated:0}))throw Error('Project photo limits reached.')
    s.files=next;photoStatus.textContent=(result.optimized?'Optimized static WebP copy ready.':'Original-byte gallery copy ready.')+' Gallery original unchanged; save to attach locally.'
   }catch(e){if(current())photoStatus.textContent=e.message||'Could not prepare gallery photo.'}
   finally{if(current()){galleryBusy152=false;photoRender()}}
  })
  if(!opened)photoStatus.textContent='Saved images picker is unavailable. Try again.'
 }
 photoInput.onchange=async()=>{
  if(!photoActive()||galleryBusy152)return
  const selected=Array.from(photoInput.files||[]),s=photoSession,ticket=++photoEpoch,allowOptimize=optimize153.checked,current=()=>photoActive()&&s===photoSession&&ticket===photoEpoch
  if(!selected.length)return
  galleryBusy152=true;photoRender();photoStatus.textContent='Validating selected photos locally…'
  try{
   if(selected.length+s.files.length>4)throw Error('Choose up to four project photos total.')
   const next=s.files.map(x=>x.slice()),seen=new Set(next.map(x=>x[0].toLowerCase()));let optimized=0
   for(const file of selected){
    const ext=file.name.toLowerCase().match(/\.(png|jpe?g|webp)$/)?.[1]
    if(!ext||file.size<1||file.size>(allowOptimize?10000000:250000))throw Error(allowOptimize?'Choose PNG, JPEG or static WebP photos no larger than 10 MB each.':'Choose PNG, JPEG or static WebP photos no larger than 250 KB each, or enable local optimization.')
    const base=file.name.slice(0,-ext.length-1).toLowerCase().replace(/[^a-z0-9_-]+/g,'-').replace(/^[-_]+|[-_]+$/g,'').slice(0,70)||'photo'
    if(allowOptimize){
     // File MIME may be empty on some platforms; extension and header are both validated.
     const mime=ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg'
     const result=await galleryCopy152(file.slice(0,file.size,mime),next,current,base,true)
     if(!result||!current())return
     next.push([result.path,result.value]);if(result.optimized)optimized++
    }else{
     const path='assets/'+base+'.'+ext;if(seen.has(path))throw Error('A photo already has this relative path. Remove or rename it first.')
     const bytes=new Uint8Array(await file.arrayBuffer());if(!current())return
     const value=await decodePhoto141(path,bytes);if(!current())return
     seen.add(path);next.push([path,value])
    }
   }
   if(!NoxBackup.appMedia140({files:next,updated:0}))throw Error('Project photos exceed the 500 KB total limit.')
   if(current()){s.files=next;photoStatus.textContent=optimized?optimized+' optimized static WebP copy/copies ready. Originals unchanged; save to attach locally.':'Photos ready. Save to attach them locally.'}
  }catch(e){if(current())photoStatus.textContent=e.message||'Photo could not be decoded.'}
  finally{if(current()){galleryBusy152=false;photoInput.value='';photoRender()}}
 }
 photoSave.onclick=()=>{
  if(!photoActive()||galleryBusy152)return
  const {reply,files:rows,done}=photoSession,key=ns+'nox',before=JSON.stringify(chats),previous=reply.appMedia140
  try{
   if(localStorage.getItem(key)!==before)throw Error('Saved chats changed elsewhere. Reopen before saving.')
   if(rows.length){const next={files:rows.map(x=>x.slice()),updated:Date.now()};if(!NoxBackup.appMedia140(next))throw Error('Invalid project photos.');reply.appMedia140=next}
   else delete reply.appMedia140
   try{localStorage.setItem(key,JSON.stringify(chats))}catch{if(previous===undefined)delete reply.appMedia140;else reply.appMedia140=previous;throw Error('Storage full. Previous photos unchanged.')}
   photoDialog.close();done?.();notice('Local project photos saved. No upload or AI request was made.')
  }catch(e){photoStatus.textContent=e.message}
 }
 photoDialog.addEventListener('close',()=>{if(!photoDialog.open){photoEpoch++;galleryBusy152=false;photoSession=null;photoInput.value='';photoInput.disabled=false;galleryPhoto152.disabled=false;window.NoxImageGallery118?.closeProject152();photoList.replaceChildren()}})
 new MutationObserver(()=>{if(photoDialog.open&&photoSession?.chat!==active)photoDialog.close()}).observe(document.getElementById('thread'),{childList:true})
 // Exact, reversible placement of a saved local photo into a quoted HTML img src.
 // Source is never reserialized. Skip comments/raw-text blocks, duplicate src and srcset.
 function imageTargets143(entries){
  const results=[]
  for(const [path,source] of entries){
   if(!/\.html$/i.test(path))continue
   let i=0,pictureDepth193=0
   while(i<source.length&&results.length<80){
    const start=source.indexOf('<',i);if(start<0)break
    if(source.startsWith('<!--',start)){const k=source.indexOf('-->',start+4);i=k<0?source.length:k+3;continue}
    const pictureEnd193=source.slice(start).match(/^<\/picture\s*>/i);if(pictureEnd193){pictureDepth193=Math.max(0,pictureDepth193-1);i=start+pictureEnd193[0].length;continue}
    const tag=source.slice(start).match(/^<([a-z][a-z0-9:-]*)\b/i);if(!tag){i=start+1;continue}
    const name=tag[1].toLowerCase();let pos=start+tag[0].length,quote='',end=pos
    for(;end<source.length;end++){const c=source[end];if(quote){if(c===quote)quote='';continue}if(c==='"'||c==="'")quote=c;else if(c==='>')break}
    if(end>=source.length)break
    i=end+1
    if(['script','style','textarea','title','xmp','iframe','noembed','noframes'].includes(name)){
     const closing=new RegExp('</'+name+'(?:\\s|>)','ig');closing.lastIndex=i;const rawEnd=closing.exec(source);i=rawEnd?rawEnd.index+rawEnd[0].length:source.length;continue
    }
    if(name==='picture'){pictureDepth193++;continue}
    if(name!=='img'||pictureDepth193)continue
    let src=null,duplicate=false,srcset=false
    while(pos<end){
     while(pos<end&&/\s|\//.test(source[pos]))pos++
     const a=pos;while(pos<end&&!/[\s=/>]/.test(source[pos]))pos++
     if(pos===a){pos++;continue}
     const attr=source.slice(a,pos).toLowerCase();while(pos<end&&/\s/.test(source[pos]))pos++
     let val=null
     if(source[pos]==='='){
      pos++;while(pos<end&&/\s/.test(source[pos]))pos++
      const q=source[pos];if(q==='"'||q==="'"){const from=++pos;while(pos<end&&source[pos]!==q)pos++;val={from,to:pos,value:source.slice(from,pos)};pos++}
      else{while(pos<end&&!/\s|>/.test(source[pos]))pos++}
     }
     if(attr==='srcset')srcset=true
     if(attr==='src'){if(src!==null)duplicate=true;src=val||false}
    }
    if(src&&!duplicate&&!srcset)results.push({path,start,end:end+1,from:src.from,to:src.to,value:src.value,tag:source.slice(start,end+1)})
   }
  }
  return results
 }
 // Review only single simple URL declarations in standalone stylesheets.
 // Never scan strings/comments, lists, shorthand with extra tokens or CSS escape syntax.
 function cssPhotoTargets144(entries){
  const results=[]
  for(const [path,source] of entries){
   if(!/\.css$/i.test(path))continue
   let i=0,depth=0,parens=0,boundary=false
   while(i<source.length&&results.length<80){
    const c=source[i]
    if(c==='/'&&source[i+1]==='*'){const end=source.indexOf('*/',i+2);i=end<0?source.length:end+2;continue}
    if(c==='"'||c==="'"){const q=c;i++;while(i<source.length){if(source[i]==='\\'){i+=2;continue}if(source[i++]===q)break}boundary=false;continue}
    if(c==='\\'){i+=2;boundary=false;continue}
    if(c==='('){parens++;boundary=false;i++;continue}
    if(c===')'){parens=Math.max(0,parens-1);boundary=false;i++;continue}
    if(parens){i++;continue}
    if(c==='{'){depth++;boundary=true;i++;continue}
    if(c==='}'){depth=Math.max(0,depth-1);boundary=depth>0;i++;continue}
    if(c===';'){boundary=depth>0;i++;continue}
    if(/\s/.test(c)){i++;continue}
    if(boundary&&depth>0){
     const prefix=source.slice(i,i+64).match(/^(?:background-image|background)\s*:\s*url\s*\(\s*/i)
     if(prefix){
      let from=i+prefix[0].length,to=from,end=from
      const q=source[from]
      if(q==='"'||q==="'"){from++;to=source.indexOf(q,from);end=to+1}
      else{while(to<source.length&&!/[\s)]/.test(source[to]))to++;end=to}
      if(to>=from){
       const value=source.slice(from,to)
       while(end<source.length&&/\s/.test(source[end]))end++
       if(source[end]===')'){
        let delim=end+1;while(delim<source.length&&/\s/.test(source[delim]))delim++
        if(value&&!/[\\()"'\x00-\x1f]/.test(value)&&/^[;}]/.test(source[delim]||'')){
         results.push({path,start:i,end:end+1,from,to,value,tag:source.slice(i,end+1),kind:'css'})
         i=end+1;boundary=false;continue
        }
       }
      }
     }
    }
    boundary=false;i++
   }
  }
  return results
 }
 function relativePhoto143(page,asset){
  const a=page.split('/').slice(0,-1),b=asset.split('/')
  while(a.length&&b.length&&a[0]===b[0]){a.shift();b.shift()}
  return '../'.repeat(a.length)+b.join('/')
 }
 const place143=el('dialog');place143.id='appPlacePhoto143';place143.setAttribute('aria-label','Place local photo in source');place143.style.cssText='width:min(730px,94vw);max-height:90dvh;overflow:auto;box-sizing:border-box'
 el('h2','Place local photo in source',place143)
 el('p','Choose a simple quoted HTML image src or a single background-image/background url() in a CSS stylesheet and a saved local photo. Review the exact source change. Responsive picture/srcset sets, complex tags, multiple CSS backgrounds and source strings/comments need manual edits and are not rewritten. Apply updates only the unsaved working copy; save the project draft to retain it.',place143)
 const target143=el('select','',place143);target143.setAttribute('aria-label','Source image to replace')
 const asset143=el('select','',place143);asset143.setAttribute('aria-label','Local photo to place')
 for(const field of [target143,asset143])field.style.cssText='display:block;width:100%;max-width:100%;min-width:0;min-height:44px;font-size:16px;margin:6px 0';
 const thumbnail143=el('img','',place143);thumbnail143.alt='Selected local project photo';thumbnail143.style.cssText='display:block;max-width:180px;max-height:100px;object-fit:contain;margin:8px 0'
 const before143=el('pre','',place143);before143.setAttribute('aria-label','Current image tag')
 const after143=el('pre','',place143);after143.setAttribute('aria-label','Proposed image tag')
 for(const e of [before143,after143])e.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:22vh;overflow:auto'
 const status143=el('p','',place143);status143.setAttribute('role','status')
 const apply143=el('button','Apply photo to working source',place143),cancel143=el('button','Cancel photo placement',place143)
 apply143.type=cancel143.type='button';cancel143.onclick=()=>place143.close();document.body.append(place143)
 css.textContent+='#appPlacePhoto143{overflow-x:hidden;overflow-wrap:anywhere}#appPlacePhoto143 select{box-sizing:border-box}#appPlacePhoto143 button{min-height:44px;max-width:100%}@media(max-width:700px){#appPlacePhoto143[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;padding:calc(14px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom))!important}#appPlacePhoto143 button{display:block;width:100%;margin-top:6px}}';
 let placement143=null
 function updatePlacement143(){
  const p=placement143;if(!p)return
  const target=p.targets[Number(target143.value)],asset=p.media[Number(asset143.value)]
  if(!target||!asset){apply143.disabled=true;return}
  const value=relativePhoto143(target.path,asset[0]);p.choice={target,asset,value}
  before143.setAttribute('aria-label',target.kind==='css'?'Current CSS declaration':'Current image tag');after143.setAttribute('aria-label',target.kind==='css'?'Proposed CSS declaration':'Proposed image tag')
  thumbnail143.src=asset[1];before143.textContent=target.tag;after143.textContent=target.tag.slice(0,target.from-target.start)+value+target.tag.slice(target.to-target.start)
  status143.textContent=target.path+' · '+asset[0]+' · nothing changed';apply143.disabled=value===target.value
 }
 target143.onchange=asset143.onchange=updatePlacement143
 function openPlacement143(reply,chat,entries,preferred191=null){
  if(temporary||business||busy||reading||chat!==active||!chats.includes(chat)||!chat.includes(reply))throw Error('Open an idle saved personal app.')
  const media=photos(reply),targets=[...imageTargets143(entries),...cssPhotoTargets144(entries)].slice(0,80)
  if(!media.length)throw Error('Add and save a local project photo first.')
  if(!targets.length)throw Error('No simple quoted image src or single CSS background URL was found. Add a supported image reference or paste the relative photo path into source.')
  const selected191=preferred191?targets.findIndex(t=>t.path===preferred191.path&&t.from===preferred191.from&&t.to===preferred191.to&&(t.kind||'html')===preferred191.kind):0;
  if(selected191<0)throw Error('This image location changed or is not supported. Review the source again. Nothing changed.')
  placement143={reply,chat,entries,media,targets,before:JSON.stringify(entries)}
  target143.replaceChildren(...targets.map((t,i)=>new Option(t.path+' · '+(t.kind==='css'?'background':'image')+' '+(i+1)+' · '+t.value.slice(0,80),i)))
  target143.value=String(selected191);asset143.replaceChildren(...media.map((a,i)=>new Option(a[0],i)));updatePlacement143();place143.showModal()
 }
 apply143.onclick=()=>{
  const p=placement143,c=p?.choice;if(!c||!place143.open||p.chat!==active||!active.includes(p.reply)||temporary||business||busy||reading)return
  if(JSON.stringify(p.entries)!==p.before||JSON.stringify(photos(p.reply))!==JSON.stringify(p.media)){status143.textContent='Source or local photos changed. Close and review again.';return}
  const row=p.entries.find(x=>x[0]===c.target.path)
  if(!row||row[1].slice(c.target.from,c.target.to)!==c.target.value){status143.textContent='Image target changed. Nothing applied.';return}
  row[1]=row[1].slice(0,c.target.from)+c.value+row[1].slice(c.target.to)
  place143.close();render();notice('Photo path placed in working source. Save the project draft to retain it.')
 }
 place143.addEventListener('close',()=>{if(!place143.open){placement143=null;target143.replaceChildren();asset143.replaceChildren();thumbnail143.removeAttribute('src');before143.textContent=after143.textContent=''}})
 new MutationObserver(()=>{if(place143.open&&placement143?.chat!==active)place143.close()}).observe(document.getElementById('thread'),{childList:true})
 // Browser-only import of a user-selected, bounded static source project.
 const import111=el('dialog');import111.id='appImport111';import111.setAttribute('aria-label','Import local app project')
 import111.style.cssText='width:min(780px,96vw);max-width:none;max-height:90dvh;padding:18px;overflow:auto;box-sizing:border-box'
 el('h2','Import local app project',import111)
 el('p','Choose a small static project with index.html and at least one other source file. Select flat source files, a clean folder, or a small compatible project ZIP. PNG/JPEG/static WebP project photos at safe relative paths are accepted within the local photo size limits. Original bytes retain any embedded image metadata. No other binary assets, hidden files, dependencies, encrypted archives, server execution or credentials. Nothing goes to AI or is deployed when you import. The new local chat can be included in later backups/sync or model context if you explicitly use those workflows; review files and remove secrets first.',import111)
 const name111=el('input','',import111);name111.type='text';name111.maxLength=80;name111.placeholder='Project name (optional)';name111.setAttribute('aria-label','Imported project name');name111.style.width='100%'
 const flat111=el('input','',import111);flat111.type='file';flat111.multiple=true;flat111.setAttribute('aria-label','Choose source files');flat111.accept='.html,.css,.js,.json,.md,.txt,.svg,.ts,.jsx,.tsx'
 const zip111=el('input','',import111);zip111.type='file';zip111.accept='.zip,application/zip';zip111.setAttribute('aria-label','Choose project ZIP')
 const folder111=el('input','',import111);folder111.type='file';folder111.multiple=true;folder111.setAttribute('webkitdirectory','');folder111.setAttribute('aria-label','Choose source folder')
 const flatLabel111=el('label','Choose source files',import111);flatLabel111.append(flat111);flatLabel111.style.cssText='display:block;margin:12px 0'
 const folderLabel111=el('label','Choose source folder',import111);folderLabel111.append(folder111);folderLabel111.style.cssText='display:block;margin:12px 0'
 const zipLabel111=el('label','Choose project ZIP',import111);zipLabel111.append(zip111);zipLabel111.style.cssText='display:block;margin:12px 0'
 const importStatus111=el('p','',import111);importStatus111.setAttribute('role','status')
 const importFiles111=el('div','',import111)
 const importSave111=el('button','Add local project to new chat',import111);importSave111.type='button';importSave111.disabled=true
 const importCancel111=el('button','Cancel project import',import111);importCancel111.type='button';importCancel111.onclick=()=>import111.close()
 document.body.append(import111)
 css.textContent+='@media(max-width:700px){#appImport111[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;max-height:none!important;margin:0!important;border-radius:0!important}}'
 let importOwner111=null,importData111=null,importMedia141=[],importGeneration111=0
 function resetImport111(status){
  importGeneration111++;importData111=null;importMedia141=[];importSave111.disabled=true;importFiles111.replaceChildren();importStatus111.textContent=status
 }
 function importOpen111(){
  if(temporary||business||busy||reading){notice('Open an idle regular personal chat to import a project.');return}
  importOwner111=active;name111.value='';flat111.value='';folder111.value='';zip111.value=''
  resetImport111('Select files, a folder or a ZIP. Nothing has been read or saved.')
  if(!import111.open)import111.showModal()
 }
 async function readImport111(input,isFolder){
  const selected=Array.from(input.files||[])
  if(!selected.length)return
  resetImport111('Checking selected source paths…')
  const generation=importGeneration111,still=()=>import111.open&&importOwner111===active&&generation===importGeneration111
  try{
   if(selected.length<2||selected.length>34)throw Error('Select 2–30 source files, including index.html, plus up to four photos.')
   let root=''
   if(isFolder){
    const first=selected[0].webkitRelativePath||''
    root=first.split('/')[0]
    if(!root||!first.includes('/')||selected.some(f=>!f.webkitRelativePath?.startsWith(root+'/')))throw Error('Choose one source folder.')
   }
   const seen=new Set(),paths=[];let bytes=0,photoBytes=0,photoCount=0,sourceCount=0
   // Check every path and byte size before reading any file content.
   for(const f of selected){
    const path=isFolder?f.webkitRelativePath.slice(root.length+1):f.name
    if(!(NoxBackup.appPath107(path)||isFolder&&NoxBackup.appPhotoPath140(path))||seen.has(path.toLowerCase())||/(?:^|\/)(?:node_modules|vendor|dist|build|coverage|__pycache__)(?:\/|$)/i.test(path))throw Error('Unsupported, duplicate or unsafe path: '+path+'. Choose a clean source folder; excluded files are not read.')
    const photo=NoxBackup.appPhotoPath140(path)
    if(photo&&(++photoCount>4||(photoBytes+=f.size)>500000)||!photo&&++sourceCount>30)throw Error('Photo or source file count/size limit exceeded (four photos / 500 KB, thirty source files).')
    if(f.size>(photo?250000:400000)||(bytes+=f.size)>1300000)throw Error('Selected source files exceed the local import size limit.')
    seen.add(path.toLowerCase());paths.push(path)
   }
   if(!paths.includes('index.html')||sourceCount<2)throw Error('The selected root needs index.html and another source file.')
   importStatus111.textContent='Reading selected UTF-8 source and local photos…'
   const entries=[],media=[];let size=0
   for(let i=0;i<selected.length;i++){
    const raw=new Uint8Array(await selected[i].arrayBuffer());if(!still())return
    if(NoxBackup.appPhotoPath140(paths[i])){media.push([paths[i],await decodePhoto141(paths[i],raw)]);if(!still())return;continue}
    const value=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(raw)
    if(!still())return
    if(value.includes('\0')||value.length>100000||(size+=value.length)>200000||NoxBackup.appSecret107(value))throw Error('Unsupported, oversized or apparent credential content in '+paths[i]+'. No files were imported.')
    entries.push([paths[i],value])
   }
   if(entries.length<2||!NoxBackup.appDraft107({files:entries,updated:0})||!NoxBackup.appMedia140({files:media,updated:0}))throw Error('Invalid local project source or photo limits.')
   if(!still())return
   showImport111(entries,root,media)
  }catch(e){if(still()){resetImport111(e.message||'Unable to read selected UTF-8 files.');flat111.value='';folder111.value='';zip111.value=''}}
 }
 function showImport111(entries,root='',media=[]){
  entries.sort(([a],[b])=>a==='index.html'?-1:b==='index.html'?1:a.localeCompare(b))
  importData111=entries;importMedia141=media
  if(!name111.value&&root)name111.value=root.slice(0,80)
  for(const [path,value] of entries){
   const detail=el('details','',importFiles111)
   el('summary',path+' · '+value.length+' characters',detail)
   const pre=el('pre',value,detail);pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;max-height:25vh;overflow:auto;font-size:12px'
  }
  for(const [path,value] of media){const detail=el('details','',importFiles111),p=NoxBackup.appPhoto140(path,value);el('summary',path+' · '+Math.ceil(p.bytes.length/1024)+' KB photo',detail);const img=el('img','',detail);img.alt='Selected local project photo';img.src=value;img.style.cssText='max-width:180px;max-height:120px;object-fit:contain'}
  importStatus111.textContent=entries.length+' source files ready to review · '+(media.length?media.length+' local photo(s) · ':'')+entries.reduce((n,x)=>n+x[1].length,0)+' characters · no files saved or sent'
  importSave111.disabled=false
 }
 const crcTable112=Array.from({length:256},(_,v)=>{for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0);return v})
 function crc112(bytes){let n=-1;for(const byte of bytes)n=(n>>>8)^crcTable112[(n^byte)&255];return (~n)>>>0}
 const utf112=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)
 const validPath112=path=>(NoxBackup.appPath107(path)||NoxBackup.appPhotoPath140(path))&&!/(?:^|\/)(?:node_modules|vendor|dist|build|coverage|__pycache__)(?:\/|$)/i.test(path)
 async function inflate112(bytes,limit,still){
  if(typeof DecompressionStream!=='function')throw Error('Compressed ZIP is unsupported here. Export a stored ZIP or choose a source folder.')
  let stream
  try{stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))}catch{throw Error('Compressed ZIP is unsupported here. Export a stored ZIP or choose a source folder.')}
  const reader=stream.getReader(),out=new Uint8Array(limit);let size=0
  try{while(true){const {value,done}=await reader.read();if(done)break;if(!still()||size+value.length>limit){await reader.cancel();throw Error('Archive entry exceeded declared size or selection changed.')}out.set(value,size);size+=value.length}}
  finally{reader.releaseLock()}
  if(size!==limit)throw Error('Archive entry size did not match its header.')
  return out
 }
 async function parseZip112(file,still){
  if(file.size>1500000||file.size<22)throw Error('Choose a ZIP between 22 bytes and 1.5 MB.')
  const bytes=new Uint8Array(await file.arrayBuffer());if(!still())throw Error('Selection changed.')
  const v=new DataView(bytes.buffer),u16=n=>v.getUint16(n,true),u32=n=>v.getUint32(n,true)
  let end=-1
  for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===bytes.length){end=i;break}
  if(end<0)throw Error('Invalid ZIP directory.')
  const total=u16(end+10),centralSize=u32(end+12),central=u32(end+16)
  if(u16(end+4)||u16(end+6)||u16(end+8)!==total||total<2||total>64||central+centralSize!==end)throw Error('ZIP must be a small single-disk archive (2–64 records).')
  const records=[];let pos=central,sum=0
  // Validate every central and local header, every path and declared size
  // before decompressing any file. No files are written to a filesystem.
  for(let i=0;i<total;i++){
   if(pos+46>end||u32(pos)!==0x02014b50)throw Error('Invalid ZIP central record.')
   const flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),compressed=u32(pos+20),size=u32(pos+24),nameLen=u16(pos+28),extra=u16(pos+30),comment=u16(pos+32),disk=u16(pos+34),attr=u32(pos+38),offset=u32(pos+42)
   const next=pos+46+nameLen+extra+comment
   if(next>end||!nameLen||nameLen>500||disk||flags&~0x800||![0,8].includes(method)||size>400000||(sum+=size)>1300000||compressed>1500000)throw Error('Unsupported ZIP flags, compression, record size or file count.')
   const name=utf112(bytes.subarray(pos+46,pos+46+nameLen)),dir=name.endsWith('/')
   const parts=(dir?name.slice(0,-1):name).split('/')
   const mode=(attr>>>16)&0xf000
   if(parts.some(x=>!x||x==='.'||x==='..'||x.startsWith('.')||/[\\:\x00-\x1f\x7f]/.test(x))||mode&&mode!==(dir?0x4000:0x8000)||dir&&(size||crc||compressed>16)||method===0&&size!==compressed)throw Error('Unsafe ZIP path or non-regular archive entry.')
   if(offset+30>central||u32(offset)!==0x04034b50)throw Error('Invalid ZIP local record.')
   const localLen=u16(offset+26),localExtra=u16(offset+28),data=offset+30+localLen+localExtra,dataEnd=data+compressed
   if(dataEnd>central||u16(offset+6)!==flags||u16(offset+8)!==method||u32(offset+14)!==crc||u32(offset+18)!==compressed||u32(offset+22)!==size||utf112(bytes.subarray(offset+30,offset+30+localLen))!==name)throw Error('ZIP local and central headers do not agree.')
   records.push({name,dir,offset,data,dataEnd,compressed,size,method,crc});pos=next
  }
  if(pos!==end)throw Error('ZIP directory has unexpected records.')
  const ordered=records.slice().sort((a,b)=>a.offset-b.offset)
  if(ordered.some((x,i)=>i&&x.offset<ordered[i-1].dataEnd))throw Error('Overlapping ZIP entries.')
  const sources=records.filter(x=>!x.dir)
  if(sources.length<2||sources.length>34)throw Error('Select 2–30 source files and up to four photos in the ZIP.')
  let root=''
  if(!sources.some(x=>x.name==='index.html')){
   const first=sources[0].name.split('/')[0]
   if(first&&sources.every(x=>x.name.startsWith(first+'/'))&&sources.some(x=>x.name===first+'/index.html'))root=first
  }
  const seen=new Set(),paths=[];let photoCount=0,photoBytes=0,sourceCount=0
  for(const x of sources){
   const path=root?x.name.slice(root.length+1):x.name
   if(!validPath112(path)||seen.has(path.toLowerCase()))throw Error('Unsupported or duplicate ZIP source path: '+path)
   const photo=NoxBackup.appPhotoPath140(path)
   if(photo&&(x.size>250000||++photoCount>4||(photoBytes+=x.size)>500000)||!photo&&++sourceCount>30)throw Error('ZIP photo or source file count/size limit exceeded (four photos / 500 KB, 250 KB each, thirty source files).')
   seen.add(path.toLowerCase());paths.push(path)
  }
  if(!paths.includes('index.html')||sourceCount<2)throw Error('The archive root needs index.html and another source file.')
  for(const x of records.filter(x=>x.dir&&x.method===8)){const empty=await inflate112(bytes.subarray(x.data,x.dataEnd),0,still);if(empty.length)throw Error('Invalid ZIP directory data.')}
  const entries=[],media=[];let chars=0
  for(let i=0;i<sources.length;i++){
   if(!still())throw Error('Selection changed.')
   const x=sources[i],packed=bytes.subarray(x.data,x.dataEnd),unpacked=x.method===0?packed:await inflate112(packed,x.size,still)
   if(unpacked.length!==x.size||crc112(unpacked)!==x.crc)throw Error('ZIP integrity check failed for '+paths[i]+'. No files imported.')
   if(NoxBackup.appPhotoPath140(paths[i])){media.push([paths[i],await decodePhoto141(paths[i],unpacked)]);if(!still())throw Error('Selection changed.');continue}
   const value=utf112(unpacked)
   if(value.includes('\0')||value.length>100000||(chars+=value.length)>200000||NoxBackup.appSecret107(value))throw Error('Unsupported, oversized or apparent credential content in '+paths[i]+'. No files imported.')
   entries.push([paths[i],value])
  }
  if(entries.length<2||!NoxBackup.appDraft107({files:entries,updated:0})||!NoxBackup.appMedia140({files:media,updated:0}))throw Error('Invalid app project or photo limits in ZIP.')
  return {entries,media,root:root||file.name.replace(/\.zip$/i,'')}
 }
 async function readZip112(){
  const file=zip111.files?.[0];if(!file)return
  resetImport111('Validating ZIP paths, sizes and source integrity locally…')
  const generation=importGeneration111,still=()=>import111.open&&importOwner111===active&&generation===importGeneration111
  try{const result=await parseZip112(file,still);if(still())showImport111(result.entries,result.root,result.media)}
  catch(e){if(still()){resetImport111(e.message||'Invalid or unsupported ZIP.');zip111.value=''}}
 }
 flat111.onchange=()=>{folder111.value='';zip111.value='';readImport111(flat111,false)}
 folder111.onchange=()=>{flat111.value='';zip111.value='';readImport111(folder111,true)}
 zip111.onchange=()=>{flat111.value='';folder111.value='';readZip112()}
 importSave111.onclick=()=>{
  if(!importData111||importOwner111!==active||temporary||business||busy||reading)return
  if(!allowSwitch50())return
  if(!stashDraft67()){importStatus111.textContent='Could not save the current chat draft. Copy it before importing.';return}
  const old=localStorage.getItem(ns+'nox'),before=JSON.stringify(chats)
  if(old!==before&&!(old===null&&!chats.length)){importStatus111.textContent='Saved chats changed elsewhere. Reload before importing.';return}
  const name=name111.value.trim()||'Local app project'
  const conversation=[{role:'user',content:'/app import local project: '+name,title:'Imported · '+name,chatId:crypto.randomUUID(),project:''},{role:'assistant',content:JSON.stringify(Object.fromEntries(importData111)),source:'Imported local source · no AI',...(importMedia141.length?{appMedia140:{files:importMedia141.map(x=>x.slice()),updated:Date.now()}}:{})}]
  const next=[conversation,...chats]
  try{localStorage.setItem(ns+'nox',JSON.stringify(next))}catch{importStatus111.textContent='Browser storage is full. No project was imported.';return}
  chats=next
  import111.close()
  const priorGroup=group,priorArchived=archived;group='';archived=false
  if(!openChat(conversation,false)){group=priorGroup;archived=priorArchived;render();notice('Project imported. Find it in your chat history.');return}
  notice('Local app imported. Preview, edit or download it. No AI request was sent.')
 }
 import111.addEventListener('close',()=>{if(!import111.open){resetImport111('');importOwner111=null;flat111.value='';folder111.value='';zip111.value='';name111.value=''}})
 new MutationObserver(()=>{if(import111.open&&importOwner111!==active)import111.close()}).observe(document.getElementById('thread'),{childList:true})
 window.NoxApp106={unsavedWorking204,responsivePaths202,generatedFiles156,measureStatic150,photos,photoZip140,openPhotos140,openPlacement143,imageTargets143,cssPhotoTargets144,finishRevisionPhotos142,cssAssets139,open,working,persist107,restore107,validate:validEntries,edit,isRevision,revisionRequest,revisionResult,repairCandidates109,reviewRepair109,importOpen111}
})()
