/* Real, explicitly generated or user-supplied photos for isolated HTML previews.
   No arbitrary remote-image fetching. Assets remain in the signed-in local image store. */
;(()=>{
 const max=6,by=id=>document.getElementById(id)
 // Template contents are inert, including untrusted external image and frame URLs.
 const doc=code=>{const t=document.createElement('template');t.innerHTML=code;return t}
 const usable=s=>/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(s||'')
 function candidates(document){
  return [...document.querySelectorAll('img')].map((node,index)=>({node,index,description:(node.getAttribute('data-nox-photo')||node.getAttribute('alt')||'Website illustration').trim(),aspect:['landscape','portrait','square','wide','tall'].includes(node.dataset.noxAspect)?node.dataset.noxAspect:'landscape'})).filter(({node})=>node.hasAttribute('data-nox-photo')||!usable(node.getAttribute('src')))
 }
 function slots(code){return candidates(doc(code).content).slice(0,max).map(({index,description,aspect})=>({index,description,aspect}))}
 const slotCount=code=>candidates(doc(code).content).length
 // Keep the reference even when its bytes are absent on this device, e.g.
 // after a chat backup restore. Do not silently replace it with a new image.
 async function readPhoto99(item){
  if(!item)return {state:'missing'}
  if(typeof item.id!=='string'||! /^[a-f0-9-]{36}$/i.test(item.id))return {state:'unavailable'}
  try{
   const blob=await imageGet32(item.id)
   if(!(blob instanceof Blob)||blob.type!=='image/jpeg'||blob.size<4||blob.size>1500000)return {state:'unavailable'}
   const bytes=new Uint8Array(await blob.slice(0,3).arrayBuffer())
   if(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)return {state:'unavailable'}
   return {state:'ready',blob}
  }catch{return {state:'unknown'}}
 }
 async function photoState(item){return (await readPhoto99(item)).state}
 const placeholder=aspect=>{
  const [w,h]=aspect==='wide'?[1280,720]:aspect==='tall'?[720,1280]:aspect==='portrait'?[768,1024]:aspect==='square'?[800,800]:[1024,768]
  return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'"><defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#c8b7a0"/><stop offset="1" stop-color="#5c5146"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" text-anchor="middle" fill="#fff" font-family="sans-serif" font-size="24">Photo placeholder</text></svg>')
 }
 async function inline(code,assets={}){
  const d=doc(code),all=candidates(d.content);let ready=0
  // The preview and exported HTML use the same self-contained asset bytes.
  for(const {node,index,description,aspect} of all){
   node.removeAttribute('srcset')
   node.closest('picture')?.querySelectorAll('source').forEach(n=>n.remove())
   let value=''
   const {state,blob}=await readPhoto99(assets[index])
   if(state==='ready')try{
    value=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(blob)})
   }catch{}
   if(value)ready++;node.setAttribute('src',value||placeholder(aspect))
   if(!node.hasAttribute('alt'))node.alt=description
   if(!node.hasAttribute('width')&&!node.style.width)node.style.width='100%'
   if(!node.style.objectFit)node.style.objectFit='cover'
   if(!node.hasAttribute('height')&&!node.style.height&&!node.style.aspectRatio)node.style.aspectRatio=aspect==='wide'?'16 / 9':aspect==='tall'?'9 / 16':aspect==='portrait'?'3 / 4':aspect==='square'?'1 / 1':'4 / 3'
  }
  // A bounded adapter for explicit mobile menu markup, or one unambiguous
  // generated hamburger/mobile-nav pair. Do not alter other custom controls.
  const toggles=[...d.content.querySelectorAll('[data-nox-menu-toggle],.hamburger[aria-label]')]
  const panels=[...d.content.querySelectorAll('[data-nox-menu-panel],.mobile-nav')]
  if(toggles.length===1&&panels.length===1&&!panels[0].contains(toggles[0])){
   const toggle=toggles[0],panel=panels[0]
   toggle.dataset.noxMenuToggle='';panel.dataset.noxMenuPanel='';toggle.setAttribute('aria-expanded','false');panel.hidden=true
   if(toggle.tagName!=='BUTTON'){toggle.setAttribute('role','button');toggle.setAttribute('tabindex','0')}
   const style=document.createElement('style');style.textContent='[data-nox-menu-panel][hidden]{display:none!important}[data-nox-menu-toggle]{cursor:pointer}';d.content.append(style)
   const enhancement=document.createElement('script')
   enhancement.textContent=`(()=>{
    const t=document.querySelector('[data-nox-menu-toggle]'),p=document.querySelector('[data-nox-menu-panel]');
    if(!t||!p)return;
    function set(open){p.hidden=!open;t.setAttribute('aria-expanded',String(open))}
    set(false);
    document.addEventListener('click',e=>{
     if(t.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();set(p.hidden);return}
     if(!p.hidden&&(!p.contains(e.target)||e.target.closest?.('a[href]')))set(false)
    },true);
    document.addEventListener('keydown',e=>{
     if(e.key==='Escape'&&!p.hidden){set(false);t.focus();return}
     if(t.tagName!=='BUTTON'&&(e.key==='Enter'||e.key===' ')&&t===e.target){e.preventDefault();e.stopImmediatePropagation();set(p.hidden)}
    },true)
   })();`
   d.content.append(enhancement)
  }
  return {html:'<!doctype html><html><head><meta charset="utf-8"></head><body>'+d.innerHTML+'</body></html',ready,total:all.length}
 }
 // Export a portable site folder without contacting external hosts. Keep
 // inline code intact (externalizing scripts can change their load order).
 async function projectFiles(code,assets={}){
  const rendered=await inline(code,assets),t=doc(rendered.html),files=[],seen=new Map()
  let size=0
  for(const node of t.content.querySelectorAll('img[src]')){
   const uri=node.getAttribute('src'),match=/^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(uri)
   if(!match)continue
   if(!seen.has(uri)){
    if(seen.size>=48||match[2].length>4000000)throw Error('Too many or too-large embedded photos for project ZIP. Use Download HTML instead.')
    let raw;try{raw=atob(match[2])}catch{throw Error('Invalid embedded image. Replace it or use Download HTML.')}
    size+=raw.length;if(size>16000000)throw Error('Project photos exceed 16 MB. Use Download HTML instead.')
    const type=match[1].toLowerCase(),path='assets/photo-'+String(files.length+1).padStart(2,'0')+'.'+(type==='jpeg'?'jpg':type)
    const bytes=Uint8Array.from(raw,x=>x.charCodeAt(0))
    seen.set(uri,path);files.push([path,new Blob([bytes],{type:'image/'+type})])
   }
   node.setAttribute('src',seen.get(uri))
  }
  const heading=t.content.querySelector('title'),title=document.createElement('title')
  title.textContent=heading?.textContent||'Nox website'
  t.content.querySelectorAll('title,meta[charset],meta[name="viewport" i]').forEach(n=>n.remove())
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+title.outerHTML+'</head><body>'+t.innerHTML+'</body></html>'
  if(new TextEncoder().encode(html).length>4000000)throw Error('Website source is too large for project ZIP. Use Download HTML instead.')
  return {html,files}
 }
 async function projectZip(code,assets={}){
  const {html,files}=await projectFiles(code,assets)
  const readme=['NOX WEBSITE PROJECT','', 'Extract the ZIP and keep index.html alongside the assets folder.', 'Open index.html, or serve this folder with a local static HTTP server.', 'There are '+files.length+' separate embedded raster photo asset(s). Inline styles and scripts remain in index.html to preserve their original load order.', 'Photos without a saved asset may still show placeholders.', 'Review generated HTML and JavaScript before running or publishing. The downloaded site is not sandboxed by Nox. External scripts, forms, links or APIs in the generated code may require network access. No hosting or backend is included.'].join('\n')
  return {archive:await archive40([['index.html',html],['README.txt',readme],...files]),count:files.length}
 }
 async function jpeg(blob){
  if(!(blob instanceof Blob)||!['image/jpeg','image/png','image/webp'].includes(blob.type)||!blob.size||blob.size>12000000)throw Error('Use a JPG, PNG or WebP photo up to 12 MB.')
  const c=await bitmap35(blob,1200);const out=await blob35(c,'image/jpeg',.86)
  if(out.size>1500000)throw Error('Photo is too large; choose a smaller photo.')
  return out
 }
 function photoPromptBudget183(description,aspect){
  const raw=typeof description==='string'?description.trim():'';
  const framing=aspect==='wide'?'Wide 16:9 editorial framing with important details safely inside the central area. ':aspect==='tall'?'Vertical 9:16 editorial framing, subject centered with breathing room. ':'';
  const lead='Photorealistic editorial commercial photography for a premium website. ',tail='. '+framing+'Natural light, authentic textures, intentional composition, realistic proportions, high-quality professional photo. No text, logos, watermark, borders, mockup or UI.';
  const limit=2048-lead.length-tail.length;
  if(!raw)return {raw,limit,error:'Describe the photo first. Nothing was sent.'};
  if(/[\uD800-\uDFFF]/u.test(raw))return {raw,limit,error:'Incomplete Unicode in the photo description. Edit it before generating. Nothing was sent.'};
  if(raw.length>limit)return {raw,limit,error:'Photo description is too long: '+raw.length+' / '+limit+' UTF-16 units. Shorten it by '+(raw.length-limit)+'; nothing was sent.'};
  return {raw,limit,prompt:lead+raw+tail};
 }
 async function generate(description,aspect,signal,batchContext={}){
  const prepared=photoPromptBudget183(description,aspect);if(prepared.error)throw Error(prepared.error)
  if(!cloudAccess||!cloudConsent||!cloudEligible()||temporary||business)throw Error('Sign in to a regular Cloud AI chat to create photos.')
  const prompt=prepared.prompt
  const context={surface:'website',operation:'website-photo',aspect,references:0,requested:1,index:1,attempts:0,...batchContext};let reason='network-or-interrupted';
  try{const r=await requestImage167({prompt,aspect,references:[]},signal,n=>notice('Image provider busy · retrying once in '+n+' seconds.'),()=>context.attempts++)
  window.NoxUsage65?.record('Website photo','HTTP '+r.status,'Cloudflare')
  if(!r.ok){const v=await r.json().catch(()=>({})),e=photoFailure172(r,v,context);if(e.retryAfter)e.message+=' Wait about '+e.retryAfter+' seconds before retrying.';throw e}
  reason='invalid-output';return await jpeg(await r.blob())}catch(e){if(!e.photoDiagnostic)e.photoDiagnostic=photoDiagnostic172(context,{reason});if(!signal?.aborted)rememberPhotoFailure189(e.photoDiagnostic);throw e}

 }
 function missingLinks(d){
  const ids=new Set([...d.querySelectorAll('[id]')].map(x=>x.id))
  return [...d.querySelectorAll('a[href]')].filter(a=>{
   const href=a.getAttribute('href');if(!href.startsWith('#')||href==='#')return false
   try{return !ids.has(decodeURIComponent(href.slice(1)))}catch{return true}
  })
 }
 function repairNavigation(code){
  // Only exact, literal anchor strings in recognized navigation regions.
  // If serialization differs from source, or the same string occurs outside
  // those nodes (including script/comment text), leave it for manual editing.
  const d=doc(code).content,missing=missingLinks(d),groups=new Map()
  for(const a of missing){
   if(!a.closest('nav,[role="navigation"],.mobile-nav,[data-nox-menu-panel]'))continue
   const literal=a.outerHTML,old=groups.get(literal)||{count:0,label:a.textContent.trim().slice(0,80)||a.getAttribute('href')}
   old.count++;groups.set(literal,old)
  }
  let repaired=code,removed=0,labels=[]
  for(const [literal,g] of groups){
   if(code.split(literal).length-1!==g.count)continue
   repaired=repaired.split(literal).join('');removed+=g.count;labels.push(g.label+' ('+g.count+')')
  }
  return {code:repaired,removed,remaining:missing.length-removed,labels}
 }
 function audit(code){
  const d=doc(code).content,issues=[],missing=missingLinks(d),idList=[...d.querySelectorAll('[id]')].map(x=>x.id),ids=new Set(idList)
  if(missing.length)issues.push(missing.length+' internal navigation link(s) have no matching section: '+[...new Set(missing.map(a=>a.textContent.trim().slice(0,40)||a.getAttribute('href')))].slice(0,6).join(', '))
  if(idList.length!==ids.size)issues.push('Duplicate IDs can break links and accessibility: '+[...ids].filter(id=>idList.indexOf(id)!==idList.lastIndexOf(id)).slice(0,6).join(', '))
  const headings=d.querySelectorAll('h1').length;if(headings!==1)issues.push('Use one clear main heading (found '+headings+').')
  const missingAlt=[...d.querySelectorAll('img')].filter(x=>!x.hasAttribute('alt')).length;if(missingAlt)issues.push(missingAlt+' image(s) lack alternative text.')
  const named=x=>x.textContent.trim()||x.getAttribute('aria-label')?.trim()||x.getAttribute('title')?.trim()||x.querySelector('img[alt]:not([alt=""])')||x.getAttribute('aria-labelledby')?.split(/\s+/).some(id=>ids.has(id))
  const unnamed=[...d.querySelectorAll('button')].filter(x=>!named(x)).length;if(unnamed)issues.push(unnamed+' button(s) need an accessible name.')
  return issues
 }
 function ids(message){return [...Object.values(message?.sitePhotos75||{}),...Object.values(message?.siteDraft90?.photos||{})].map(x=>x?.id).filter(x=>typeof x==='string'&&/^[a-f0-9-]{36}$/i.test(x))}
 window.NoxSite75={slots,slotCount,photoState,inline,projectFiles,projectZip,jpeg,generate,photoPromptBudget183,ids,audit,repairNavigation,max}
})()
