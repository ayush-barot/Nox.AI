/* Nox model presets: route to existing engines and tools, not fabricated model weights. */
;(()=>{
 'use strict'
 const by=id=>document.getElementById(id)
 const profiles={
  auto:{title:'Adaptive',summary:'Automatically balance everyday chat and deeper work.',tags:['Automatic routing','Flexible response length','Shared tools'],route:'auto',tools:['workpanel','website','write','research','file','image','gallery']},
  storm:{title:'Advanced work',summary:'Complex coding, research, creative workflows and professional deliverables.',tags:['Deep routing','Code & apps','Research & documents','Multimedia tools'],route:'deep',tools:['workpanel','website','research','code','preview','importapp','document','csv','image','gallery','video','voice','jobs','file']},
  hammer:{title:'Quick everyday chat',summary:'Fast questions, translations and short summaries.',tags:['Fast routing','Short tasks','Low local memory use'],route:'fast',tools:['quick','translate','summary','file']},
  iron:{title:'Engineering & development',summary:'Implementation, debugging and tests with runnable previews.',tags:['Deep routing','Code review','App testing'],route:'deep',tools:['website','code','debug','preview','importapp','canvas','python','file']},
  strange:{title:'Reasoning & research',summary:'Compare options, analyze evidence and verify assumptions.',tags:['Deep routing','Research','Evidence & analysis'],route:'deep',tools:['research','compare','file','csv','document','python']},
  cap:{title:'Planning & productivity',summary:'Turn goals into steps, drafts and scheduled tasks.',tags:['Adaptive cloud routing','Planning','Tasks & projects'],route:'auto',tools:['plan','tasks','jobs','projects','document']},
  widow:{title:'Brief & focused',summary:'Distill text into concise answers, rewrites and key points.',tags:['Fast routing','Concise replies','Summaries'],route:'fast',tools:['summary','rewrite','translate','file']},
  hawk:{title:'File evidence',summary:'Find matching passages in attached text and PDFs without generative chat.',tags:['Local document search','Source excerpts','No chat-model download'],route:'none',tools:['file','knowledge','library']}
 }
 const routes={auto:['auto','fast','deep'],storm:['deep','fast'],hammer:['fast'],iron:['deep','fast'],strange:['deep','fast'],cap:['auto','fast','deep'],widow:['fast'],hawk:['none']}
 const preferenceKey=ns+'nox.profileRoute60'
 let prefs={}
 try{const saved=JSON.parse(sessionStorage.getItem(preferenceKey)||'{}');if(saved&&typeof saved==='object')prefs=saved}catch{}
 function route(id){return routes[id]?.includes(prefs[id])?prefs[id]:(profiles[id]||profiles.auto).route}
 function deep(id,query,complex=false){
  const selected=route(id)
  return selected==='deep'||selected==='auto'&&(complex||deep40(String(query||'')))
 }
 function engine(id,query,warm){
  // Named profiles keep their documented local model; Default can select either.
  if(id==='auto'){const selected=route(id);if(selected==='fast')return 'mini';if(selected==='deep')return 'qwen'}
  return null
 }
 function rememberRoute(id,value){
  if(!routes[id]?.includes(value))return
  prefs[id]=value
  if(!temporary)try{sessionStorage.setItem(preferenceKey,JSON.stringify(prefs))}catch{}
  by('model').value=engine24(mode24,by('q').value,ready?loadedModel:'')
  label24();render()
 }
 function click(id){
  const target=by(id)
  if(!target||target.disabled){notice('This tool is not available in the current workspace.');return}
  target.click()
 }
 function accountTool(label){
  const target=Array.from(by('account').children).find(b=>b.tagName==='BUTTON'&&b.textContent.trim()===label)
  if(!target||target.hidden||target.disabled){notice('This tool is not available in the current workspace.');return}
  target.click()
 }
 function start(text){
  const q=by('q')
  if(q.value.trim()){q.focus();notice('Your draft is preserved. Add the requested task to it.');return}
  draft(text)
 }
 const tools={
  workpanel:['Open work panel','Open the latest artifact or work launcher directly.',()=>window.NoxWork61?.openPanel()],
  website:['Build a website','Describe what to build. A complete result opens automatically in the preview.',()=>start('Build a responsive interactive website for ')],
  quick:['Quick question','Open a fresh prompt, without changing your current chat.',()=>start('Answer briefly: ')],
  write:['Write or edit','Prepare a writing request.',()=>start('Help me write: ')],
  translate:['Translate','Prepare a translation request.',()=>start('Translate the following text into English: ')],
  summary:['Summarize','Ask for key points.',()=>start('Summarize the following in three short bullets: ')],
  rewrite:['Rewrite','Polish text while preserving the meaning.',()=>start('Rewrite this clearly and concisely: ')],
  code:['Build or code','Draft implementation and testing requirements.',()=>start('Build this feature. Include working code, edge cases and a test: ')],
  debug:['Debug & review','Prepare a reproducible debugging request.',()=>start('Investigate this bug. Explain the root cause, minimal fix and regression test: ')],
  compare:['Compare & reason','Ask for evidence, assumptions and trade-offs.',()=>start('Compare these options, check assumptions, and recommend one: ')],
  plan:['Plan a project','Prepare a prioritized action plan.',()=>start('Create an actionable plan with milestones and verification steps for: ')],
  document:['Create a document','Prepare PDF, DOCX, XLSX or PPTX requests in chat.',()=>start('Create a PDF report about: ')],
  research:['Deep research','Open the existing sourced research workspace.',()=>by('deepResearch').showModal()],
  file:['Attach files','Use the existing file picker; files remain subject to workspace limits.',()=>click('attach')],
  knowledge:['Ask your files','Find matching text passages.',()=>click('rag')],
  library:['Library','Open locally saved text and files.',()=>click('library')],
  csv:['Analyze data','Attach a CSV and use the existing data analysis flow.',()=>click('attach')],
  preview:['App previews','Open the existing private preview manager.',()=>window.NoxPreview49?.list()],
  importapp:['Import local app project','Open the reviewed ZIP, folder or source-file import; run and edit locally. Nothing is sent to AI or deployed.',()=>window.NoxApp106?.importOpen111()],
  site:['Website builder','Open the existing local HTML builder.',()=>by('v18Builder').showModal()],
  canvas:['Canvas','Open the existing scratchpad and HTML preview.',()=>click('canvas')],
  python:['Run Python','Open the browser runner; code runs only when you choose Run.',()=>openPy()],
  image:['Create / edit images','Prepare an image prompt; generation depends on the configured image provider.',()=>{window.selectImage45?.();by('q').focus();}],
  gallery:['Saved images','Search, adjust, reuse or download saved local image results without automatically sending to AI.',()=>window.NoxImageGallery118?.open()],
  video:['Analyze video','Open video inspection; this is not native video generation.',()=>accountTool('Analyze video file')],
  voice:['Voice chat','Open voice controls; no microphone starts automatically.',()=>openVoice()],
  jobs:['Background jobs','Open bounded existing job workflows; not multi-day autonomous work.',()=>accountTool('Background jobs')],
  tasks:['Scheduled prompts','Open locally managed tasks and reminders.',()=>by('tasksDesk').showModal()],
  projects:['Shared projects','Open board tools; connected storage and sign-in required.',()=>window.openProjects51?.()]
 }
 // Existing model picker and all shared tools remain usable.
 const sheet=document.createElement('dialog');sheet.id='profile60';sheet.setAttribute('aria-labelledby','profileTitle60')
 const header=document.createElement('header'),close=document.createElement('button'),heading=document.createElement('h2')
 close.type='button';close.textContent='×';close.setAttribute('aria-label','Close model features');close.onclick=()=>sheet.close()
 heading.id='profileTitle60';heading.textContent='Model features';header.append(heading,close);sheet.append(header)
 const content=document.createElement('div');content.className='profileContent60';sheet.append(content);document.body.append(sheet)
 const link=document.createElement('button');link.type='button';link.id='profileButton60';link.textContent='Model features & tools';link.onclick=()=>{speed24.hidePopover();render();sheet.showModal();close.focus({preventScroll:true})}
 by('manage50').before(link)
 const hint=document.createElement('small');hint.id='profileHint60';link.before(hint)
 const oldLabel=label24
 label24=function(){oldLabel();updatePicker()}
 function updatePicker(){
  for(const row of picker24.querySelectorAll('button[data-id]')){
   const p=profiles[row.dataset.id]
   if(!p)continue
   const small=row.querySelector('small')
   if(small)small.textContent=p.title+' · '+p.tags[0]
  }
  const p=profiles[mode24[0]]||profiles.auto;hint.textContent=p.title+' · '+p.tags[0]
 }
 function element(tag,text,cls){
  const el=document.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el
 }
 function render(){
  content.replaceChildren()
  const id=mode24[0],p=profiles[id]||profiles.auto
  const intro=element('section','','hero60')
  intro.append(element('small','NOX MODEL PRESET'),element('h3',mode24[1]),element('strong',p.title,'role60'),element('p',p.summary))
  const tags=element('div','','tags60');for(const t of p.tags)tags.append(element('span',t))
  intro.append(tags);content.append(intro)
  if(route(id)!=='none'){
   const label=element('label','Cloud response route','route60'),select=element('select')
   select.setAttribute('aria-label','Cloud response route')
   for(const v of routes[id]){
    select.append(new Option({auto:'Automatic',fast:'Fast',deep:'Deep'}[v],v))
   }
   select.value=route(id);select.disabled=routes[id].length===1||temporary
   select.onchange=()=>rememberRoute(id,select.value)
   label.append(select);content.append(label)
  }
  const engineLabel=id==='hawk'?'Local file retrieval only. No generative model.'
   :id==='auto'?'Local: automatic SmolLM2 or Qwen selection. Cloud: existing configured providers.'
   :'Local: '+(mode24[2]==='qwen'?'Qwen 2.5':'SmolLM2 360M')+'. Cloud: existing configured providers.'
  content.append(element('p',engineLabel+' Presets are Nox workflows, not separate trained models. Cloud routing uses available providers and may fall back.','muted60'))
  content.append(element('h3','Recommended tools'))
  const list=element('div','','actions60')
  for(const key of p.tools){
   const [label,desc,work]=tools[key]
   const b=element('button');b.type='button';b.dataset.tool60=key
   b.append(element('strong',label),element('small',desc),element('span','›'))
   const unavailable=(['image','jobs'].includes(key)&&(temporary||business||!!doc))||(key==='research'&&(temporary||business||dot25))||(key==='video'&&(temporary||business))||(key==='gallery'&&temporary)||(key==='importapp'&&(temporary||business))
   b.disabled=unavailable
   if(unavailable)b.querySelector('small').textContent='Unavailable in this chat or workspace.'
   b.onclick=()=>{sheet.close();if(!busy&&!reading&&!preparing)work()}
   list.append(b)
  }
  content.append(list,element('p','These tools are shortcuts. All shared tools remain available from the + menu. Nothing runs until you choose it.','muted60'))
 }
 const quickMenu=by('quick45'),plus=by('plus')
 const featured={
  auto:['website','write','research','gallery'],storm:['website','document','research','workpanel','importapp','gallery'],
  hammer:['quick','translate','summary'],iron:['website','debug','preview','importapp'],
  strange:['research','compare','csv'],cap:['plan','tasks','projects'],widow:['summary','rewrite','translate'],
  hawk:['file','knowledge','library']
 }
 if(quickMenu&&plus){
  const favorites=element('section','','modelActions62')
  quickMenu.prepend(favorites)
  const priorPlus=plus.onclick
  plus.onclick=function(e){
   if(busy||reading)return
   favorites.replaceChildren(element('small','Recommended for '+mode24[1]))
   for(const key of featured[mode24[0]]||featured.auto){
    const [label,desc,work]=tools[key],b=element('button',label)
    b.type='button';b.dataset.recommended62=key;b.title=desc
    const unavailable=(key==='research'&&(temporary||business||dot25))||(key==='projects'&&(temporary||business))||(key==='gallery'&&temporary)||(key==='importapp'&&(temporary||business))
    b.disabled=unavailable;b.onclick=()=>{quickMenu.close();if(!busy&&!reading&&!preparing)work()}
    favorites.append(b)
   }
   return priorPlus?.call(plus,e)
  }
 }
 function capabilities(id){
  const p=profiles[id]||profiles.auto
  const available=(featured[id]||featured.auto).map(k=>tools[k][0]).join(', ')
  return 'Current Nox preset: '+p.title+'. Recommended workflows: '+available+'. These are existing app tools, not separate AI weights. '
 }
 window.NoxModeProfiles60={route,deep,engine,capabilities}
 updatePicker()
})()
