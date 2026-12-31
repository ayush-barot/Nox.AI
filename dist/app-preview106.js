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
 const status=el('p','',d);status.setAttribute('role','status');status.style.cssText='margin:0;overflow-wrap:anywhere;font-size:12px'
 const host=el('div','',d);host.style.cssText='flex:1;min-height:0;overflow:hidden;background:white'
 document.body.append(d)
 const css=el('style');css.textContent='#appPreview106[open]{display:flex}@media(max-width:700px){#appPreview106[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;margin:0!important;max-width:none!important;max-height:none!important;border:0!important;border-radius:0!important}}'
 document.head.append(css)
 let files=null,frame=null,page='',history=[],token='',owner=null,lastMove=0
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
 function resolve(path,raw){
  if(typeof raw!=='string'||!raw.trim()||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(raw.trim())||raw.includes('\\')||raw.includes('%'))return null
  try{
   const u=new URL(raw,'https://nox-local.invalid/'+path)
   const name=u.pathname.slice(1)
   if(u.origin!=='https://nox-local.invalid'||u.search||!files?.has(name))return null
   return {path:name,hash:u.hash.slice(1)}
  }catch{return null}
 }
 function renderHtml(path,hash,nonce){
  const t=document.createElement('template');t.innerHTML=files.get(path)
  const root=t.content,deferred=[];let linked=0,skipped=0
  for(const node of root.querySelectorAll('script[src],link[href]')){
   const script=node.tagName==='SCRIPT',target=resolve(path,node.getAttribute(script?'src':'href'))
   const rel=node.getAttribute('rel')||'',type=node.getAttribute('type')||''
   if(!target||target.hash||script&&node.hasAttribute('nomodule')||!(script?/\.js$/i.test(target.path)&&(!type||/^(?:text|application)\/javascript$/i.test(type)):rel.toLowerCase()==='stylesheet'&&/\.css$/i.test(target.path))){node.remove();skipped++;continue}
   const replacement=document.createElement(script?'script':'style')
   replacement.textContent=files.get(target.path).replace(/<\/(script|style)/gi,'<\\/$1')
   if(!script&&node.getAttribute('media'))replacement.setAttribute('media',node.getAttribute('media'))
   if(script&&(node.hasAttribute('defer')||node.hasAttribute('async'))){deferred.push(replacement);node.remove()}else node.replaceWith(replacement);linked++
  }
  root.append(...deferred)
  for(const node of root.querySelectorAll('base,meta[http-equiv],iframe,frame,object,embed,portal,link,script[type=module],audio,video,source,track')){
   node.remove();skipped++
  }
  for(const img of root.querySelectorAll('img')){
   const src=img.getAttribute('src')||'';img.removeAttribute('srcset')
   const local=resolve(path,src)
   if(local&&/\.svg$/i.test(local.path)&&!local.hash){img.setAttribute('src','data:image/svg+xml,'+encodeURIComponent(files.get(local.path)));linked++}
   else if(!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(src)){if(src)skipped++;img.removeAttribute('src')}
  }
  for(const a of root.querySelectorAll('a,area')){
   const raw=(a.getAttribute('href')||'').trim()
   a.removeAttribute('target');a.removeAttribute('ping');a.removeAttribute('download')
   a.removeAttribute('data-nox-page');a.removeAttribute('data-nox-anchor')
   if(raw.startsWith('#')){a.setAttribute('href',raw);continue}
   const dest=resolve(path,raw)
   if(dest&&/\.html$/i.test(dest.path)){
    a.setAttribute('href','#');a.dataset.noxPage=dest.path;a.dataset.noxAnchor=dest.hash
   }else{a.removeAttribute('href');a.setAttribute('aria-disabled','true');if(raw)skipped++}
  }
  for(const form of root.querySelectorAll('form')){form.removeAttribute('action');form.removeAttribute('target')}
  const policy="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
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
   if(anchor)document.addEventListener('DOMContentLoaded',()=>jump(anchor),{once:true})
  })()`
  // token and hash originate from the reviewed bounded project. Escape
  // closing script sequences even when the anchor contains arbitrary text.
  bridge.textContent=bridge.textContent.replace(/<\/script/gi,'<\\/script')
  const html='<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+meta+bridge.outerHTML+'</head><body>'+t.innerHTML+'</body></html>'
  return {html,linked,skipped}
 }
 function show(path,hash='',push=true){
  if(!d.open||!files?.has(path)||!/\.html$/i.test(path))return
  if(push&&page)history.push({path:page});if(history.length>50)history.shift()
  page=path;picker.value=page;back.disabled=!history.length
  token=crypto.randomUUID();const next=el('iframe');next.title='Isolated app page';next.sandbox='allow-scripts';next.referrerPolicy='no-referrer'
  next.style.cssText='display:block;width:100%;height:100%;border:0;background:white'
  const result=renderHtml(path,hash,token);let loads=0
  next.onload=()=>{if(next!==frame)return;if(++loads>1){host.replaceChildren();frame=null;token='';status.textContent='Unexpected navigation stopped. Choose a local project page to resume.'}}
  next.srcdoc=result.html;frame=next;host.replaceChildren(next)
  status.textContent=path+' · '+result.linked+' linked local resource(s) · '+result.skipped+' unsupported item(s) removed. Local preview only; no backend or persistent storage. Page changes reset in-memory state.'
 }
 picker.onchange=()=>show(picker.value)
 back.onclick=()=>{const prev=history.pop();if(prev)show(prev.path,'',false)}
 reload.onclick=()=>show(page,'',false)
 window.addEventListener('message',e=>{
  if(!d.open||!frame||e.source!==frame.contentWindow||e.origin!=='null')return
  const data=e.data
  if(!data||data.type!=='nox-local-route106'||data.token!==token||typeof data.path!=='string'||!files?.has(data.path)||!/\.html$/i.test(data.path)||typeof data.hash!=='string'||data.hash.length>200)return
  const now=performance.now();if(now-lastMove<250)return;lastMove=now
  show(data.path,data.hash)
 })
 d.addEventListener('close',()=>{if(d.open)return;host.replaceChildren();files=null;frame=null;page='';history=[];token='';owner=null})
 if(document.getElementById('thread'))new MutationObserver(()=>{if(d.open&&owner!==active)d.close()}).observe(document.getElementById('thread'),{childList:true})
 function open(entries){
  try{files=validEntries(entries)}catch(e){notice(e.message);return}
  history=[];page='';lastMove=0;owner=active
  picker.replaceChildren();for(const name of files.keys())if(/\.html$/i.test(name))picker.add(new Option(name,name))
  if(!d.open)d.showModal();show('index.html','',false)
 }
 // Keep working copies associated with the exact original reply object.
 const working107=new WeakMap()
 const copy107=entries=>entries.map(([p,v])=>[p,v])
 function working(reply,original){
  if(!working107.has(reply)){
   const saved=NoxBackup.appDraft107(reply?.appDraft107)?reply.appDraft107.files:original
   working107.set(reply,copy107(saved))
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
 }
 function restore107(reply,owner,original){
  if(reply.appDraft107!==undefined)persist107(reply,owner,null)
  const data=working(reply,original);data.splice(0,data.length,...copy107(original))
 }
 window.NoxApp106={open,working,persist107,restore107,validate:validEntries}
})()
