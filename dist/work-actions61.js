/* Bounded work actions: generate artifacts with the current engine, preview
   locally, and open only the existing user-requested tools. No external
   deployment, account access, payments or arbitrary tool execution. */
;(()=>{
 'use strict'
 const by=id=>document.getElementById(id)
 const make=(tag,text='',cls='')=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e}
 const normalized=q=>String(q||'').trim().toLowerCase()
 function classify(q,previous){
  let s=normalized(q)
  if(!s)return ''
  if(/^\/page\s+/.test(s)||/^(?:please\s+)?(?:create|make|draft|write|build)\s+(?:a\s+|an\s+|new\s+)?(?:nox\s+)?space page\b/.test(s))return 'page'
  if(/^\/(?:app)\b/.test(s))return 'app'
  if(/^\/(?:build|website)\s+/.test(s))return 'site'
  if(/^(?:how (?:to|do|does|can)|why|what (?:is|are|does)|explain|tell me how)\b|\b(?:kaise banaye|kaise banau|tutorial|sirf code|only (?:give |show )?(?:the )?code)\b/.test(s))return ''
  // Ignore a forbidden action rather than treating it as a revision request.
  s=s.replace(/\b(?:do not|don't|dont|never|no need to|without)\s+(?:create|build|make|generate|design|develop|implement|code|change|update|modify|fix|add|remove|replace|improve)\b[^,.!?;]*?(?=[,.!?;]|\b(?:but|instead)\b|$)/g,' ')
     .replace(/\b(?:website|site|page|design|layout|background)\s+(?:ko\s+)?(?:mat|nahi|nhi)\s+(?:badlo|change|modify|update|banao|bana(?:o|na)?)\b[^.!?;]*/g,' ')
     .trim()
  if(!s)return ''
  // Inspect the first requested object, not merely the presence of "website".
  // A request to make an alternative tagline for a website is a text task;
  // a request to make a website with a tagline is a site task.
  const requestedObject=s.match(/\b(?:write|draft|make|create|generate|suggest|give(?: me)?|build|develop|design)\b([^.!?;]{0,100})/)?.[1]?.match(/\b(tagline|slogan|headline|caption|description|copy|website|site|web app|page|header|footer|background|layout|button|hero)\b/)?.[1]
  if(['tagline','slogan','headline','caption','description','copy'].includes(requestedObject)&&
     !/\b(?:and|then|also)\s+(?:change|update|modify|fix|add|remove|replace|improve|build|create|make|design)\b[^.!?;]{0,60}\b(?:website|site|web app|page|header|footer|background|layout|button|hero)\b/.test(s))return ''
  const create=/\b(?:build|create|make|generate|design|develop|implement|code|bana(?:o|do|na|ni|de)?|banake|banakar)\b|\b(?:bana\s*(?:do|kr|kar)|bana\s*ke|krdo|kardo)\b/
  const artifact=/\b(?:web\s*(?:site|app)|website|landing\s*page|portfolio(?:\s+site)?|storefront|web\s*dashboard|dashboard|browser\s*game|html\s*app|interactive\s*app|prototype)\b/
  if(create.test(s)&&artifact.test(s)&&!/\b(?:ideas? for|suggestions? for|ideas? of|how to|kaise|features? list)\b/.test(s)){
   if(/\bmulti[- ]?file\b/.test(s))return 'app'
   return 'site'
  }
  // Revise the immediately preceding generated website when the user
  // explicitly asks to change its UI, not on unrelated chat questions.
  if(previous?.role==='assistant'&&!previous.interrupted&&/\b(?:change|update|modify|fix|add|remove|replace|improve|make|badlo|hatao|lagao|krdo|kardo)\b/.test(s)&&/\b(?:it|this|design|layout|colour|color|background|header|footer|button|animation|website|site|page|responsive|font|hero|navbar|theme|isme|isko|usme|waha)\b/.test(s)&&html(previous.content))return 'site'
  return ''
 }
 function guide(q){
  const kind=classify(q,active.at(-1))
  if(kind==='page')return 'Draft the requested Space document now. Output a concise first-line title followed by complete editable Markdown content. Do not output HTML, file bytes or instructions to create the page. The app saves the result as a local Space page.'
  if(kind==='app')return Nox41.guide('/app '+q)
  if(kind!=='site')return ''
  return 'Create the requested usable browser website now, not instructions or a plan. Return exactly one complete fenced html document starting with <!doctype html> and ending with </html>, with viewport meta, responsive inline CSS and working inline JavaScript where needed. No external libraries, network, secrets, sign-ins, remote assets or real payments; use safe demo data. Include appropriate interactions. Keep the whole page under 11,000 characters and make it polished but compact. Nox will open this HTML inside a restricted private preview, not deploy it. Do not add prose outside the code block.'
 }
 // Accept only complete documents; incomplete code is kept as text.
 function html(text){
  const s=String(text||'')
  if(s.length>100000)return null
  const start=s.search(/(?:^|\n)[ \t]*<(?:!doctype\s+html|html\b)/i)
  if(start<0)return null
  const doc=s.slice(start).trimStart(),end=doc.search(/<\/html\s*>/i)
  if(end<0)return null
  const complete=doc.slice(0,doc.indexOf('>',end)+1)
  if(!/<body(?:\s|>)/i.test(complete)||!/<\/body\s*>/i.test(complete)||!/<html(?:\s|>)/i.test(complete))return null
  const template=document.createElement('template');template.innerHTML=complete
  const title=template.content.querySelector('title')?.textContent?.trim().slice(0,100)||'Website preview'
  return {kind:'html',title,code:complete}
 }
 function app(text){
  if(typeof text!=='string'||text.length>200000)return null
  try{
   const object=JSON.parse(text.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,'').replace(/\s*\x60\x60\x60$/,''))
   if(!object||Array.isArray(object)||typeof object['index.html']!=='string')return null
   const entries=Object.entries(object)
   if(entries.length>30||entries.some(([p,v])=>typeof v!=='string'||!/^([a-z0-9_-]+\/)*[a-z0-9_-][a-z0-9_.-]*\.(?:html|css|js|json|md|txt|svg|ts|jsx|tsx)$/i.test(p)||p.includes('..')))return null
   const t=document.createElement('template');t.innerHTML=object['index.html']
   for(const node of t.content.querySelectorAll('script[src],link[href]')){
    const path=(node.getAttribute('src')||node.getAttribute('href')||'').replace(/^\.\//,'')
    const value=Object.hasOwn(object,path)?object[path]:null
    if(value===null||node.tagName==='SCRIPT'&&!/\.js$/i.test(path)||node.tagName==='LINK'&&!/\.css$/i.test(path)){node.remove();continue}
    const replacement=document.createElement(node.tagName==='SCRIPT'?'script':'style')
    replacement.textContent=value.replace(/<\/(script|style)/gi,'<\\/$1')
    if(node.type==='module')replacement.type='module'
    node.replaceWith(replacement)
   }
   const template='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+t.innerHTML+'</body></html>'
   // App files can contain a complete page or fragment. Do not expose a backend
   // in this local preview; the existing explicit private deploy remains separate.
   const result=html(template)
   if(result)result.title='Web app preview'
   return result
  }catch{return null}
 }
 function findArtifact(q,reply,allowAny=false){
  if(!reply||reply.role!=='assistant'||reply.interrupted)return null
  const pos=active.indexOf(reply),kind=classify(q,pos>=2?active[pos-2]:undefined)
  if(kind==='app'||Nox41.intent(q)==='app'){const a=app(reply.content);if(a)return a}
  if(kind==='site'||allowAny){const a=html(reply.content);if(a)return a}
  const docKind=Nox41.intent(q)
  if(['pdf','docx','xlsx','pptx'].includes(docKind))return {kind:'document',title:({pdf:'PDF document',docx:'Word document',xlsx:'Spreadsheet',pptx:'Presentation'})[docKind],query:q,reply}
  return null
 }
 function openPanel(){const item=latest();if(item)open(item);else hub()}
 function latest(){
  for(let i=active.length-1;i>=1;i--)if(active[i].role==='assistant'){
   const item=findArtifact(active[i-1]?.content||'',active[i],true)
   if(item)return item
  }
  return null
 }
 const surface=make('dialog');surface.id='workSurface61';surface.setAttribute('aria-labelledby','workTitle61')
 const top=make('header'),title=make('h2','Work preview'),controls=make('div','','workControls61')
 title.id='workTitle61'
 function button(label,handler,parent=controls){
  const b=make('button',label);b.type='button';b.onclick=handler;parent.append(b);return b
 }
 const previewButton=button('Preview',()=>showPreview()),codeButton=button('Code',()=>showCode()),downloadButton=button('Download HTML',()=>{if(current?.code)save40('Nox-website.html',current.code,'text/html;charset=utf-8')})
 const close=button('Close',()=>surface.close());close.setAttribute('aria-label','Close work preview')
 top.append(title,controls);const status=make('p','','workStatus61');status.setAttribute('role','status')
 const host=make('div','','workBody61');surface.append(top,status,host);document.body.append(surface)
 let current=null,owner=null,loadCount=0,frameGeneration=0
 function setStatus(t){status.textContent=t}
 function reset(){frameGeneration++;loadCount=0;host.replaceChildren()}
 function safeHtml(code){
  const t=document.createElement('template');t.innerHTML=code
  t.content.querySelectorAll('base,meta[http-equiv],iframe,frame,object,embed,portal,script[src],link[href]').forEach(e=>e.remove())
  for(const a of t.content.querySelectorAll('a[href],area[href]')){
   const href=(a.getAttribute('href')||'').trim()
   if(!href.startsWith('#')){a.removeAttribute('href');a.setAttribute('aria-disabled','true')}
   a.removeAttribute('target');a.removeAttribute('ping')
  }
  for(const form of t.content.querySelectorAll('form')){form.removeAttribute('action');form.removeAttribute('target')}
  // The isolated page has no storage or app session access and cannot send
  // requests, submit forms, embed frames, or open popups. Only inline code,
  // inline CSS and local data/blob images are allowed.
  const policy=t.content.ownerDocument.createElement('meta')
  policy.httpEquiv='Content-Security-Policy'
  policy.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"
  t.content.prepend(policy)
  return '<!doctype html>'+t.innerHTML
 }
 function showPreview(){
  if(!current)return
  reset()
  previewButton.setAttribute('aria-pressed','true');codeButton.setAttribute('aria-pressed','false')
  if(current.kind==='document'){
   try{
    if(!Nox41.attach(host,current.query,current.reply)){host.append(make('p','The document format was not valid. Regenerate it before downloading.'));setStatus('Document incomplete.');return}
    setStatus('Document draft · choose the existing download button to save it.')
   }catch{setStatus('Document could not be prepared. Retry the request.')}
   return
  }
  const frame=make('iframe');frame.title='Isolated website preview';frame.sandbox='allow-scripts';frame.referrerPolicy='no-referrer'
  const run=frameGeneration
  frame.onload=()=>{
   if(run!==frameGeneration)return
   if(++loadCount>1){reset();setStatus('Navigation was stopped. Reopen Preview to restart.');return}
   setStatus('Local interactive preview · not published')
  }
  frame.srcdoc=safeHtml(current.code)
  setStatus('Preparing isolated preview…');host.append(frame)
 }
 function showCode(){
  if(!current?.code)return
  reset();previewButton.setAttribute('aria-pressed','false');codeButton.setAttribute('aria-pressed','true')
  const pre=make('pre'),code=make('code',current.code);pre.append(code);host.append(pre);setStatus('Source code · download to edit outside Nox')
 }
 function open(item){
  current=item;owner=active;title.textContent=item.title||'Work preview'
  controls.hidden=false;previewButton.hidden=codeButton.hidden=downloadButton.hidden=item.kind!=='html'
  close.hidden=false
  if(surface.open)surface.close()
  // close events are asynchronous; show the new content only after cleanup.
  if(mobile())surface.showModal()
  else{surface.show();document.body.classList.add('workPreview61')}
  showPreview()
 }
 function hub(){
  current=null;owner=active;reset();title.textContent='Nox work panel'
  previewButton.hidden=codeButton.hidden=downloadButton.hidden=true
  setStatus('Choose a task, or ask Nox to build something in chat.')
  const entries=[
   ['Create a website','Build a responsive website for ',null],
   ['Create a document','Create a PDF report about ',null],
   ['Deep research','Deep research about ',null],
   ['Create / edit an image','Create an image of ',null],
   ['Analyze data',null,()=>by('attach').click()],
   ['Open library',null,()=>by('library').click()],
   ['Open Space pages',null,()=>window.NoxPages66?.open()],
   ['Private app previews',null,()=>window.NoxPreview49.list()]
  ]
  for(const [name,prompt,fn] of entries){
   const b=button(name,()=>{surface.close();if(fn)fn();else if(!by('q').value.trim())draft(prompt);else{by('q').focus();notice('Your draft is preserved.')}},host)
   b.className='workHub61'
  }
  if(!surface.open){if(mobile())surface.showModal();else{surface.show();document.body.classList.add('workPreview61')}}
 }
 surface.addEventListener('close',()=>{if(surface.open)return;reset();document.body.classList.remove('workPreview61');current=null;owner=null})
 const update=matchMedia('(max-width:700px)')
 update.addEventListener('change',()=>{if(surface.open)surface.close()})
 new MutationObserver(()=>{if(surface.open&&owner!==active)surface.close()}).observe(by('thread'),{childList:true})
 function card(row,q,reply){
  const pos=active.indexOf(reply),kind=classify(q,pos>=2?active[pos-2]:undefined)
  if(!['site','app'].includes(kind))return false
  // Preserve the existing multi-file project ZIP/deploy card.
  if(kind==='app')return false
  const item=findArtifact(q,reply)
  if(!item||item.kind!=='html')return false
  const card=make('div','','workCard61');card.append(make('strong','Website ready'),make('p',item.title),make('small','Interactive private preview. Not published.'))
  button('Open preview',()=>open(item),card)
  button('Download HTML',()=>save40('Nox-website.html',item.code,'text/html;charset=utf-8'),card)
  row.append(card);return true
 }
 function afterReply(q,reply){
  const k=classify(q,active.at(-3)),docKind=Nox41.intent(q)
  if(k==='page'){
   const conversation=active
   requestAnimationFrame(()=>{if(active===conversation&&active.at(-1)===reply&&!busy&&!reading&&!reply.interrupted&&!temporary&&!document.querySelector('dialog[open]')){if(window.NoxPages66?.createFromReply(reply.content)){notice('Space page saved locally.');}else notice('Page could not be saved. Your response is preserved.')}});return
  }
  if(!k&&!['pdf','docx','xlsx','pptx'].includes(docKind))return
  const item=findArtifact(q,reply)
  if(!item){if(k)notice('A complete preview was not generated. Your answer is kept; use Retry or ask for a complete HTML document.');return}
  const conversation=active
  requestAnimationFrame(()=>{if(active===conversation&&active.at(-1)===reply&&!busy&&!reading&&!document.querySelector('dialog[open]:not(#workSurface61)'))try{open(item)}catch{notice('Preview is available in the answer.')}})
 }
 function consume(){by('q').value='';by('q').oninput();remember()}
 function command(q){
  const s=normalized(q)
  if(temporary&&classify(q)==='page'){notice('Leave temporary chat before saving a Space page. Draft retained.');return true}
  if(/^(?:\/preview|\/panel)$/.test(s)||/\b(?:open|show|kholo|khol do|open karo|open krdo|dikhao|open kr)\b/.test(s)&&/\b(?:side\s*panel|work\s*panel|preview)\b/.test(s)&&!classify(q)&&!/\b(?:deploy|publish|payment|checkout|external|github|vercel)\b/.test(s)){
   const item=latest()
   if(item)open(item);else hub()
   consume();return true
  }
  // Never silently activate a camera, microphone, external connection or job.
  // Explicit commands only open their existing controls.
  if(/^(?:open|show|kholo|khol do)\s+(?:my\s+)?(?:space pages|library|canvas|model manager|settings|voice chat|video analysis|camera|background jobs|private app previews|shared projects)\s*[.!]?$/i.test(s)){
   const key=s.match(/(?:space pages|library|canvas|model manager|settings|voice chat|video analysis|camera|background jobs|private app previews|shared projects)/)[0]
   const handlers={'space pages':()=>window.NoxPages66?.open(),'library':()=>by('library').click(),'canvas':()=>by('canvas').click(),'model manager':()=>by('refresh').click(),'settings':()=>by('settings').click(),'voice chat':()=>openVoice(),'video analysis':()=>Nox41.shortcuts('/video'),'camera':()=>Nox41.shortcuts('/camera'),'background jobs':()=>Nox41.shortcuts('/jobs'),'private app previews':()=>Nox41.shortcuts('/previews'),'shared projects':()=>window.openProjects51?.()}
   if((temporary||business)&&['video analysis','camera','background jobs','private app previews','shared projects'].includes(key)){notice('Open a regular chat to use this tool.');return true}
   consume();handlers[key]();return true
  }
  if(doc&&!by('stats').hidden&&/\b(?:analy[sz]e|analyse|explore|show)\b/.test(s)&&/\b(?:csv|spreadsheet|data|dashboard)\b/.test(s)&&!classify(q)){
   by('stats').click();consume();return true
  }
  return false
 }
 // A research command supplies a public topic exactly as typed. Existing
 // research logic/provider consent decides availability and source selection.
 async function research(q){
  const match=String(q).trim().match(/^(?:deep research(?: on| about)?|research karo|research(?: on| about)?)\s+(.+)$/i)
  if(!match||temporary||business||dot25||doc||imageRefs35.length||!cloudEligible()||!cloudAccess||!cloudConsent)return false
  const topic=match[1].trim();if(!topic||topic.length>350)return false
  const request='/agent '+topic
  by('q').value=request;by('q').oninput();remember()
  return await Nox41.agent(request)
 }
 window.NoxWork61={classify,guide,html,findArtifact,card,afterReply,command,research,latest,openPanel}
 if(!busy&&active.some(m=>m.role==='user'&&classify(m.content)))render()
})()
