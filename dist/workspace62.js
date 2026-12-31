/* Nox Space and plugin directory. Original workspace actions remain the
   source of truth. Catalog status is explicit; unavailable providers cannot
   be installed or used by a cosmetic button. */
;(()=>{
 'use strict'
 const by=id=>document.getElementById(id)
 const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n}
 const button=(label,fn,cls='')=>{const n=el('button',label,cls);n.type='button';n.onclick=fn;return n}
 const space=by('space21'),plugins=by('plugins21')
 const saved={}
 for(const d of [space,plugins]){
  d.classList.add('workspacePage62')
  const legacy=el('div','','legacyWorkspace62')
  // Keep existing direct Close and heading (mobile navigation uses them);
  // preserve original button instances and their actual handlers.
  for(const child of Array.from(d.children))if(!child.matches('h2,button.close'))legacy.append(child)
  d.append(legacy);saved[d.id]=legacy
 }
 const spaceBody=el('div','','workspaceBody62'),catalog=el('div','','workspaceBody62')
 space.append(spaceBody);plugins.append(catalog)
 function closeDay(d){if(d.open)d.close()}
 function action(d,label){
  const original=Array.from(saved[d.id].querySelectorAll('button')).find(b=>b.textContent.trim()===label)
  if(!original)return notice('This tool is not available.')
  original.click()
 }
 function direct(d,fn){return ()=>{closeDay(d);fn()}}
 const scopedKey=ns+'nox.workspace62.welcome'
 let shown=false
 try{shown=localStorage.getItem(scopedKey)==='1'}catch{}
 function spaceWelcome(){
  space.classList.add('spaceWelcome62');spaceBody.replaceChildren()
  const intro=el('section','','spaceIntro62'),stars=el('canvas','','stars62')
  stars.setAttribute('aria-hidden','true')
  const decorations=el('div','','spaceDecor62')
  const samples=[
   ['Nox notes','IDEAS & FIELD NOTES','Workspace', 'coverOrange62'],
   ['Research brief','A clearer perspective','Research','coverWhite62'],
   ['Studio board','Concepts / visual work','Canvas','coverLilac62'],
   ['Blueprint','Design & prototypes','Projects','coverBlue62']
  ]
  for(const [name,subtitle,tag,cls] of samples){
   const card=el('div','','spaceFloat62 '+cls)
   card.append(el('small','NOX SPACE'),el('strong',name),el('p',subtitle),el('span',tag))
   decorations.append(card)
  }
  const center=el('div','','spaceCenter62')
  center.append(el('h1','Welcome to Nox Space'),el('p','Create, organize and collaborate on documents, presentations, projects and files in one place.'))
  const go=button('Continue to Space',()=>{shown=true;if(!temporary)try{localStorage.setItem(scopedKey,'1')}catch{}spaceDashboard()},'spaceContinue62')
  center.append(go)
  intro.append(stars,decorations,center);spaceBody.append(intro)
  function paint(){
   if(!stars.isConnected)return
   const w=Math.max(1,Math.round(intro.clientWidth)),h=Math.max(1,Math.round(intro.clientHeight))
   if(!w||!h)return
   stars.width=w;stars.height=h;const c=stars.getContext('2d');if(!c)return
   c.fillStyle='#050608';c.fillRect(0,0,w,h)
   let seed=6201
   const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
   const count=Math.min(900,Math.round(w*h/1000))
   for(let i=0;i<count;i++){
    const x=random()*w,y=random()*h,r=.3+Math.pow(random(),6)*2.1
    const hue=['#ffffff','#74c5ff','#ffd5a0'][i%3]
    c.globalAlpha=.2+random()*.78;c.fillStyle=hue
    if(r>1.4){c.shadowColor=hue;c.shadowBlur=7}else c.shadowBlur=0
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
   }
   c.globalAlpha=1;c.shadowBlur=0
  }
  requestAnimationFrame(paint)
  const resize=new ResizeObserver(paint);resize.observe(intro)
  space.addEventListener('close',()=>resize.disconnect(),{once:true})
  go.addEventListener('click',()=>resize.disconnect(),{once:true})
 }
 function spaceDashboard(){
  space.classList.remove('spaceWelcome62');spaceBody.replaceChildren()
  const wrap=el('div','','spaceDashboard62'),heading=el('div','','directoryHeader62'),title=el('div')
  title.append(el('h1','Space'),el('p','Your files, projects and creative work'))
  heading.append(title,button('About Space',spaceWelcome,'minimal62'))
  const counts=el('div','','spaceStats62')
  for(const [label,value] of [['Projects',projects.length],['Saved files',scopedShelf74().length],['Chats',chats.length],['Pages',window.NoxPages66?.count()||0]]){
   const tile=el('div','','spaceStat62');tile.append(el('small',label),el('strong',String(value)));counts.append(tile)
  }
  const grid=el('div','','spaceGrid62')
  const boards=[['Projects','Create and organize project folders.'],['Library','Access saved files and text.'],['Ask your files','Search your uploaded documents.'],['Knowledge collections','Manage your local knowledge.'],['Canvas files & revisions','Organize notes and versions.'],['Canvas','Create a scratchpad or website.']]
  for(const [name,desc] of boards){
   const b=button('',()=>action(space,name),'spaceTile62')
   b.setAttribute('aria-label',name)
   b.append(el('span',name.slice(0,1),'spaceTileIcon62'),el('strong',name),el('small',desc));grid.append(b)
  }
  if(window.NoxPages66){
   const pages=button('',direct(space,()=>window.NoxPages66.open()),'spaceTile62')
   pages.setAttribute('aria-label','Pages')
   pages.append(el('span','P','spaceTileIcon62'),el('strong','Pages'),el('small','Create editable notes, plans and child pages.'));grid.prepend(pages)
  }
  const shared=button('Shared project boards',direct(space,()=>window.openProjects51?.()),'primary')
  const recent=el('section','','spaceRecent62');recent.append(el('h2','Recent saved files'))
  if(scopedShelf74().length){
   for(const f of scopedShelf74().slice(0,8)){const row=button('',()=>action(space,'Library'),'spaceFile62');row.append(el('span','▤'),el('span',String(f.name||'Saved file').slice(0,150)));recent.append(row)}
  }else recent.append(el('p','No saved files yet. Add files from Library when you need them.'))
  wrap.append(heading,counts,el('h2','Workspace tools'),grid,shared,recent);spaceBody.append(wrap)
 }
 // Existing connectors expose metadata-only access when configured. Don't
 // imply a connection, write access or provider availability without checking.
 const groups=[
  ['Popular',[
   ['calendar','Google Calendar','Upcoming event titles; OAuth setup required','31','#4285f4','connector'],
   ['gmail','Gmail','Inbox subjects and senders, when configured','M','#ea4335','connector'],
   ['outlookcal','Outlook Calendar','Upcoming event titles; OAuth setup required','O','#0078d4','connector'],
   ['drive','Google Drive','Recent file names, when configured','△','#34a853','connector'],
   ['outlook','Outlook Email','Inbox subject and sender metadata; OAuth setup required','O','#0078d4','connector'],
   ['teams','Microsoft Teams','Joined team names; work/school OAuth setup required','T','#6264a7','connector'],
   ['github','GitHub','Public lookup; public account repository metadata if connected','GH','#20242c','connector'],
   ['githubwrite','GitHub commit and push','Review files, create branches, push and open PRs','GH','#20242c','builtin',()=>window.NoxGit82?.open()],
   ['linkedin','LinkedIn','Connected profile name, when configured','in','#0a66c2','connector']]],
  ['Nox built-in tools',[
   ['web','Website builder','Create and preview websites in chat','W','#ef784f','builtin',()=>window.NoxWork61?.openPanel()],
   ['research','Deep research','Search public sources and draft a brief','R','#7458db','builtin',()=>by('deepResearch').showModal()],
   ['canvas','Canvas','Edit text and preview local HTML','C','#28a3aa','builtin',()=>by('canvas').click()],
   ['data','Data analysis','Local CSV summaries and charts','D','#098b60','builtin',()=>by('analyze').click()],
   ['images','Image studio','Create or edit images using available services','I','#d66d42','builtin',()=>by('imageStudio').showModal()],
   ['files','File search','Find evidence in saved text and PDFs','F','#697b90','builtin',()=>by('rag').click()],
   ['preview','Private previews','Manage current private app previews','P','#567aee','builtin',()=>window.NoxPreview49.list()],
   ['tasks','Scheduled tasks','Local prompts and reminders','S','#c68011','builtin',()=>by('tasksDesk').showModal()]]],
  ['Workspace utilities',[
   ['alltools','All tools','Browse the complete existing Nox tool menu','⋯','#697b90','builtin',()=>action(plugins,'All tools')],
   ['gpts','Explore GPTs','Create or use custom instruction profiles','GPT','#7458db','builtin',()=>action(plugins,'Explore GPTs')],
   ['routing','Model routing','Open the automatic local model routing tool','↔','#567aee','builtin',()=>action(plugins,'Model routing')],
   ['connected','Connected apps','Open existing connector setup and status','↗','#098b60','builtin',()=>action(plugins,'Connected apps')],
   ['oauth','OAuth account connections','Requires the optional local companion','O','#68778a','companion',()=>action(plugins,'OAuth account connections')],
   ['scheduled','Scheduled model prompts','Requires the optional local companion','S','#68778a','companion',()=>action(plugins,'Scheduled model prompts')],
   ['agent','AI agent planner','Requires the optional local companion','A','#68778a','companion',()=>action(plugins,'AI agent planner')]]],
  ['New & noteworthy',[
   ['marketing','Marketing','Campaign calendar, CSV and AI copy briefs','M','#2babc8','builtin',()=>window.NoxCreative84?.campaign()],
   ['airtable','Airtable','Accessible base names via scoped token','A','#f6a800','token'],
   ['creative','Motion clip studio','Local silent photo/title video renderer (not AI video)','✦','#d75e45','builtin',()=>window.NoxCreative84?.motion()],
   ['survey','SurveyMonkey','Survey names via scoped token; account requirements apply','S','#00bf6f','token'],
   ['dropbox','Dropbox','Root file and folder names via scoped token','D','#0061ff','token'],
   ['hubspot','HubSpot','Company names via scoped token','H','#ff7a59','token']]],
 ]
 const favoriteKey=ns+'nox.plugins62.favorites'
 let favorites=[]
 try{let f=JSON.parse(localStorage.getItem(favoriteKey)||'[]');if(Array.isArray(f))favorites=f}catch{}
 let tab='plugins',query='',showMine=false,addOpen=false,states85={},statusEpoch85=0,checking85=false
 const accountTypes85=new Set(['connector','token'])
 const statusKeys85=groups.flatMap(g=>g[1]).filter(p=>accountTypes85.has(p[5])||p[0]==='githubwrite').map(p=>p[0])
 function state85(id){return states85[id]||(checking85?'Checking…':'Not checked')}
 function updateStates85(){for(const e of catalog.querySelectorAll('[data-connection85]')){const value=state85(e.dataset.connection85);e.textContent=value;e.dataset.state=value}const summary=catalog.querySelector('.pluginOverview85 span');if(summary){const values=statusKeys85.map(state85);const unknown=values.filter(x=>['Unavailable','Sign in required','Not checked'].includes(x)).length;summary.textContent=checking85?'Checking account connections…':unknown===values.length?'Connection status unavailable; sign in or refresh.':values.filter(x=>x==='Connected').length+' / '+values.length+' account connections active · '+values.filter(x=>x==='Setup required').length+' need app setup'+(unknown?' · '+unknown+' unverified':'')}}
 async function refreshStatus85(){const epoch=++statusEpoch85;checking85=true;states85={};updateStates85();try{const value=await window.NoxPlugin85?.status();if(epoch===statusEpoch85&&plugins.open)states85=value||{}}catch{states85={}}finally{if(epoch===statusEpoch85){checking85=false;updateStates85()}}}
 function connection(){closeDay(plugins);by('connectedApps').showModal()}
 function favorite(id){favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];if(!temporary)try{localStorage.setItem(favoriteKey,JSON.stringify(favorites))}catch{}renderCatalog()}
 function pluginCard(data){
  const [id,name,desc,logo,color,type,fn]=data,row=el('div','','pluginRow62')
  const icon=el('span',logo,'pluginIcon62');icon.style.background=color
  const body=el('div','','pluginText62');body.append(el('strong',name),el('small',desc))
  const controls=el('div','','pluginActions62'),status=el('small',type==='planned'?'Coming later':(accountTypes85.has(type)||id==='githubwrite')?state85(id):type==='companion'?'Local companion':favorites.includes(id)?'My tools':'Built in','pluginStatus62')
  if(accountTypes85.has(type)||id==='githubwrite'){status.dataset.connection85=id;status.dataset.state=state85(id)}
  controls.append(status)
  if(type==='connector'){
   const b=button('+',()=>{closeDay(plugins);window.NoxConnections85?.open(id)},'pluginAdd62');b.setAttribute('aria-label','Manage '+name);b.title='Open existing connection controls';controls.append(b)
  }else if(type==='token'){
   const b=button('+',direct(plugins,()=>window.NoxTokens83?.open(id)),'pluginAdd62');b.setAttribute('aria-label','Manage '+name);controls.append(b)
  }else if(type==='builtin'){
   const open=button('Open',direct(plugins,fn),'minimal62');open.setAttribute('aria-label','Open '+name);controls.append(open)
   const b=button(favorites.includes(id)?'✓':'+',()=>favorite(id),'pluginAdd62');b.setAttribute('aria-label',(favorites.includes(id)?'Remove ':'Add ')+name+(favorites.includes(id)?' from':' to')+' My tools');controls.append(b)
  }else if(type==='companion'){
   const b=button('Details',direct(plugins,fn),'minimal62');b.setAttribute('aria-label','Details '+name);controls.append(b)
  }else{
   const b=button('+',()=>{},'pluginAdd62');b.disabled=true;b.setAttribute('aria-label',name+' unavailable');controls.append(b)
  }
  row.append(icon,body,controls);return row
 }
 function renderResults(container){
  container.replaceChildren()
  if(tab==='skills'){
   const section=el('section','','pluginSection62');section.append(el('h2','Skills'))
   const list=el('div','','pluginList62')
   for(const a of agents.filter(x=>!query||String(x.name).toLowerCase().includes(query))){
    const row=button(String(a.name||'Custom skill'),direct(plugins,()=>chooseBot(a)),'skillRow62');list.append(row)
   }
   if(!list.childElementCount)list.append(el('p','No custom skills yet. Create one with reusable instructions.'))
   section.append(list,button('Create custom skill',()=>action(plugins,'Explore GPTs'),'primary'));container.append(section)
   return
  }
  const matching=groups.map(([heading,items])=>[heading,items.filter(p=>(!showMine||p[5]==='builtin'&&favorites.includes(p[0]))&&(!query||[p[1],p[2],heading].join(' ').toLowerCase().includes(query)))])
  let count=0
  for(const [heading,items] of matching){
   if(!items.length)continue
   count+=items.length
   const section=el('section','','pluginSection62'),grid=el('div','','pluginList62')
   section.append(el('h2',showMine?'My tools':heading))
   for(const data of items)grid.append(pluginCard(data))
   section.append(grid);container.append(section)
  }
  if(!count)container.append(el('p',showMine?'No tools added yet. Use + beside a built-in tool to add it.':'No matching plugins.','emptyPlugins62'))
 }
 function renderCatalog(){
  catalog.replaceChildren()
  const wrap=el('div','','catalog62'),head=el('div','','directoryHeader62')
  head.append(el('h1','Plugins'))
  const filters=el('div','','pluginFilters62'),search=el('input');search.type='search';search.placeholder=tab==='skills'?'Search skills':'Search plugins';search.value=query;search.setAttribute('aria-label','Search plugins and skills')
  const add=button('Add ⌄',()=>{addOpen=!addOpen;renderCatalog()},'addCatalog62')
  filters.append(search,add);head.append(filters)
  const tabs=el('div','','pluginTabs62')
  for(const name of ['plugins','skills']){
   const b=button(name==='plugins'?'Plugins':'Skills',()=>{tab=name;query='';showMine=false;renderCatalog()})
   b.setAttribute('aria-pressed',String(tab===name));tabs.append(b)
  }
  tabs.append(button(showMine?'Show all':'Manage',()=>{showMine=!showMine;tab='plugins';query='';renderCatalog()},'manage62'),button('Connections',connection,'minimal62'))
  wrap.append(head,tabs)
  if(tab==='plugins'){const overview=el('div','','pluginOverview85');const summary=el('span','Checking account connections…');summary.setAttribute('role','status');overview.append(summary,button('Refresh status',refreshStatus85),button('Connection readiness',direct(plugins,()=>window.NoxPlugin85?.openReadiness())));wrap.append(overview)}
  if(addOpen){
   const options=el('div','','pluginAddMenu62')
   options.append(button('Browse built-in tools',()=>{tab='plugins';query='Nox built-in';showMine=false;addOpen=false;renderCatalog()}),button('Create custom skill',()=>action(plugins,'Explore GPTs')),button('Connect supported app',connection))
   wrap.append(options)
  }
  const results=el('div','','pluginResults62');wrap.append(results);catalog.append(wrap)
  search.oninput=()=>{query=search.value.trim().toLowerCase();renderResults(results)}
  renderResults(results);updateStates85()
 }
 function showPage(d){
  if(busy||reading)return notice('Wait for the current task to finish.')
  closeDay(d===space?plugins:space)
  const side=by('side');document.documentElement.style.setProperty('--workspaceInset62',side.hidden?'0px':side.getBoundingClientRect().width+'px')
  if(mobile()){if(!d.open)d.showModal()}else if(!d.open)d.show()
  by(d===space?'spaceBtn21':'pluginsBtn21').classList.add('activeWorkspace62')
  if(d===space){if(shown)spaceDashboard();else spaceWelcome()}else{tab='plugins';query='';showMine=false;addOpen=false;renderCatalog();refreshStatus85()}
 }
 by('spaceBtn21').onclick=()=>showPage(space)
 by('pluginsBtn21').onclick=()=>showPage(plugins)
 for(const d of [space,plugins])d.addEventListener('close',()=>{if(!d.open)by(d===space?'spaceBtn21':'pluginsBtn21').classList.remove('activeWorkspace62')})
 document.addEventListener('click',e=>{
  if(mobile())return
  const b=e.target.closest('#side button')
  if(!b||['spaceBtn21','pluginsBtn21'].includes(b.id))return
  if(space.open)space.close();if(plugins.open)plugins.close()
 },true)
 matchMedia('(max-width:700px)').addEventListener('change',()=>{closeDay(space);closeDay(plugins)})
})()
