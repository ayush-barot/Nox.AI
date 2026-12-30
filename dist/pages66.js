/* A real local Space Pages workspace. Changes never go to external providers unless
   the user explicitly copies content into a chat. Collaboration is not implied. */
;(()=>{
 const key=ns+'space.pages66',maxPages=80,maxText=60000
 const by=id=>document.getElementById(id),phone=()=>matchMedia('(max-width:700px)').matches
 const node=(tag,txt='',cls='')=>{const e=document.createElement(tag);e.textContent=txt;e.className=cls;return e}
 const btn=(txt,fn,cls='')=>{const e=node('button',txt,cls);e.type='button';e.onclick=fn;return e}
 const templates={
  'Blank page':'',
  'Project plan':'# Objective\n\n# Milestones\n- [ ] First milestone\n\n# Open questions\n',
  'Meeting notes':'# Attendees\n\n# Decisions\n\n# Action items\n- [ ] Follow up\n',
  'Research brief':'# Question\n\n# Findings\n\n# Sources\n\n# Next steps\n'
 }
 let id=null,original=null,filter='All',query='',preview=false
 const sheet=node('dialog');sheet.id='pages66';sheet.setAttribute('aria-label','Space pages')
 const toolbar=node('header','','pageHead66'),back=btn('Back to Space',()=>goBack()),title=node('h2','Pages'),exit=btn('Close Pages',()=>close())
 toolbar.append(back,title,exit)
 const status=node('p','','pageStatus66');status.setAttribute('role','status')
 const body=node('div','','pageBody66');sheet.append(toolbar,status,body);document.body.append(sheet)
 function load(){try{const data=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(data)?data.filter(p=>p&&typeof p.id==='string'&&typeof p.title==='string'&&typeof p.content==='string'):[]}catch{return []}}
 function write(rows){if(temporary){status.textContent='Leave temporary chat before saving pages.';return false}try{localStorage.setItem(key,JSON.stringify(rows));return true}catch{status.textContent='Device storage is full. Download the current draft and free storage before retrying.';return false}}
 function current(){return load().find(p=>p.id===id)}
 function ancestor(rows,p,target){let cursor=p,seen=new Set();while(cursor?.parent&&!seen.has(cursor.id)){seen.add(cursor.id);if(cursor.parent===target)return true;cursor=rows.find(r=>r.id===cursor.parent)}return false}
 function entry(p,name=''){const row=node('div','','localPageRow66'),open=btn('',()=>edit(p.id),'pageOpen66');open.append(node('strong',(name?name+' / ':'')+p.title),node('small',new Date(p.updated).toLocaleString()+' · '+(p.content.length||0)+' characters'));row.append(open)
  if(p.trash)row.append(btn('Restore',()=>{const rows=load(),v=rows.find(r=>r.id===p.id);if(v){v.trash=false;if(v.parent&&!rows.some(x=>x.id===v.parent&&!x.trash))v.parent=null;v.updated=Date.now();if(write(rows))list()}}))
  else{const pin=btn(p.favorite?'★':'☆',()=>{const rows=load(),v=rows.find(r=>r.id===p.id);if(v){v.favorite=!v.favorite;if(write(rows))list()}});pin.setAttribute('aria-label',(p.favorite?'Unfavorite ':'Favorite ')+p.title);row.append(pin)}
  return row
 }
 function list(){
  id=null;original=null;preview=false;title.textContent='Pages';status.textContent='Saved in this account’s local browser workspace. Not shared or synchronized. Use Backup & restore to transfer saved pages with their history.'
  body.replaceChildren()
  const header=node('div','','listTop66'),search=node('input');search.type='search';search.placeholder='Search page titles or text';search.value=query;search.setAttribute('aria-label','Search Space pages')
  const select=node('select');select.setAttribute('aria-label','Page template');for(const k of Object.keys(templates)){const o=node('option',k);o.value=k;select.append(o)}
  const create=btn('New page',()=>newPage(null,select.value),'primary');header.append(search,select,create);body.append(header)
  const tabs=node('div','','pageTabs66');for(const f of ['All','Favorites','Your items','Trash']){const b=btn(f,()=>{filter=f;list()});b.setAttribute('aria-pressed',String(filter===f));tabs.append(b)}body.append(tabs)
  const results=node('div','','pageList66');body.append(results)
  function paint(){
   results.replaceChildren();const rows=load(),q=query.toLowerCase()
   const found=rows.filter(p=>filter==='Trash'?p.trash:!p.trash&&(filter!=='Favorites'||p.favorite)).filter(p=>!q||[p.title,p.content].join(' ').toLowerCase().includes(q)).sort((a,b)=>b.updated-a.updated)
   for(const p of found){const parent=rows.find(x=>x.id===p.parent);results.append(entry(p,parent?.title||''))}
   if(!found.length)results.append(node('p',filter==='Trash'?'Trash is empty.':'No matching pages. Create a page to get started.'))
  }
  search.oninput=()=>{query=search.value.trim();paint()};paint()
 }
 function newPage(parent,template='Blank page'){
  if(temporary)return status.textContent='Leave temporary chat before creating a page.'
  const rows=load();if(rows.length>=maxPages)return status.textContent='Page limit reached. Export and permanently remove old pages first.'
  const page={id:crypto.randomUUID(),parent,title:'Untitled page',content:templates[template]||'',favorite:false,trash:false,updated:Date.now(),versions:[]}
  rows.push(page);if(write(rows)){edit(page.id);by('pageTitle66').focus();by('pageTitle66').select()}
 }
 function dirty(){return id&&original&&by('pageTitle66')&&([by('pageTitle66').value.trim(),by('pageText66').value,by('pageParent66').value||null].join('\u0000')!==[original.title,original.content,original.parent||null].join('\u0000'))}
 function canLeave(){return !dirty()||confirm('Discard unsaved edits to this page? Saved versions will remain.')}
 function download(name,content){const u=URL.createObjectURL(new Blob([content],{type:'text/markdown;charset=utf-8'}));const a=node('a');a.href=u;a.download=(name.replace(/[^-\p{L}\p{N} _]/gu,'').slice(0,70)||'Nox-page')+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(u),2500)}
 function safePreview(text,target){target.replaceChildren();for(const line of text.split('\n')){const m=line.match(/^(#{1,3})\s+(.*)$/);const li=line.match(/^[-*]\s+(.*)$/);target.append(node(m?'h'+m[1].length:li?'p':'p',m?m[2]:li?'• '+li[1]:line||' '))}}
 function edit(pageId){
  const rows=load(),p=rows.find(x=>x.id===pageId);if(!p||p.trash){list();return}
  id=p.id;original=structuredClone(p);title.textContent='Edit page';status.textContent='Local draft · Save to keep changes.';body.replaceChildren()
  const top=node('div','','editorBar66'),name=node('input');name.id='pageTitle66';name.maxLength=140;name.value=p.title;name.setAttribute('aria-label','Page title')
  const parent=node('select');parent.id='pageParent66';parent.setAttribute('aria-label','Parent page');const root=node('option','No parent');root.value='';parent.append(root)
  for(const other of rows.filter(o=>!o.trash&&o.id!==p.id&&!ancestor(rows,o,p.id))){const option=node('option',other.title);option.value=other.id;parent.append(option)}parent.value=p.parent||''
  const save=btn('Save',saveEdit,'primary');top.append(name,parent,save);body.append(top)
  const actions=node('div','','editorActions66'),textarea=node('textarea');textarea.id='pageText66';textarea.value=p.content;textarea.maxLength=maxText;textarea.setAttribute('aria-label','Page content')
  function wrap(before,after=''){const a=textarea.selectionStart,b=textarea.selectionEnd;textarea.setRangeText(before+textarea.value.slice(a,b)+after,a,b,'end');textarea.dispatchEvent(new Event('input'));textarea.focus()}
  for(const [label,a,b] of [['Heading','# '],['Bold','**','**'],['List','- '],['Checkbox','- [ ] '],['Code','```\n','\n```']])actions.append(btn(label,()=>wrap(a,b||'')))
  const view=node('div','','safePreview66');view.hidden=true;const toggle=btn('Preview',()=>{preview=!preview;view.hidden=!preview;textarea.hidden=preview;toggle.textContent=preview?'Edit text':'Preview';if(preview)safePreview(textarea.value,view)})
  actions.append(toggle);body.append(actions,textarea,view)
  for(const x of [name,parent,textarea])x.addEventListener('input',()=>{status.textContent=dirty()?'Unsaved changes':'Saved local page'})
  const foot=node('div','','editorFoot66')
  foot.append(btn('All pages',()=>{if(canLeave())list()}),btn('New child page',()=>{if(canLeave())newPage(p.id)}),btn('Export Markdown',()=>download(name.value,textarea.value)),btn('Use in chat',()=>{
   if(textarea.value.length>8000){status.textContent='This page is too long for one chat draft. Export it or use shorter sections.';return}
   if(by('q').value.trim()&&!confirm('Replace the current chat draft with this page?'))return
   if(!canLeave())return
   sheet.close();sidebar(true);draft('Help me improve this Space page. Keep its facts and structure:\n\n'+name.value+'\n'+textarea.value)
  }),btn('Move to Trash',()=>{
   const all=load();if(all.some(x=>!x.trash&&x.parent===p.id)){status.textContent='Move or trash child pages before trashing the parent.';return}
   if(!confirm('Move this saved page to Trash? Unsaved edits will not be kept.'))return
   const item=all.find(x=>x.id===p.id);if(item){item.trash=true;item.updated=Date.now();if(write(all))list()}
  }))
  body.append(foot)
  const children=rows.filter(x=>!x.trash&&x.parent===p.id)
  if(children.length){body.append(node('h3','Child pages'));for(const child of children)body.append(btn(child.title,()=>{if(canLeave())edit(child.id)}))}
  if(p.versions?.length){const history=node('details');history.append(node('summary','Version history'));for(const v of p.versions.slice().reverse()){const b=btn('Restore '+new Date(v.updated).toLocaleString(),()=>{if(!confirm('Load this version into the current editor? Save to keep it.'))return;name.value=v.title;textarea.value=v.content;status.textContent='Restored version as unsaved draft.';if(preview)safePreview(textarea.value,view)});history.append(b)}body.append(history)}
  function saveEdit(){
   if(!name.value.trim())return status.textContent='Give this page a title.'
   if(name.value.trim().length>140||textarea.value.length>maxText)return status.textContent='Page exceeds its title or text limit. Keep a copy using Export Markdown, then shorten before saving.'
   const all=load(),v=all.find(x=>x.id===p.id);if(!v||v.trash||v.updated!==original.updated)return status.textContent='This page changed in another tab. Export your edits and reopen the saved page.'
   if(parent.value){const parentPage=all.find(x=>x.id===parent.value&&!x.trash);if(!parentPage||parentPage.id===v.id||ancestor(all,parentPage,v.id))return status.textContent='Choose a valid parent page.'}
   if(!dirty())return status.textContent='Already saved.'
   v.versions=[...(v.versions||[]),{title:v.title,content:v.content,updated:v.updated}].slice(-5)
   Object.assign(v,{title:name.value.trim(),parent:parent.value||null,content:textarea.value,updated:Math.max(Date.now(),v.updated+1)})
   if(write(all)){preview=false;edit(v.id);status.textContent='Saved · Version history updated.'}
  }
 }
 function close(){if(canLeave()){sheet.close();id=null;original=null}}
 function goBack(){if(canLeave()){sheet.close();id=null;original=null;by('spaceBtn21').click()}}
 sheet.addEventListener('cancel',e=>{e.preventDefault();goBack()})
 // Explicit permanent deletion is available only in Trash after a separate confirmation.
 const trashControls=new MutationObserver(()=>{if(id!==null||filter!=='Trash'||body.querySelector('#removeTrash66'))return;const b=btn('Permanently delete trashed pages',()=>{if(confirm('Permanently delete all pages currently in Trash? This cannot be undone.')){if(write(load().filter(p=>!p.trash)))list()}});b.id='removeTrash66';body.append(b)})
 trashControls.observe(body,{childList:true})
 const style=node('style');style.textContent=`
 #pages66[open]{position:fixed;inset:0 auto auto var(--workspaceInset62,0px);margin:0;border:0;border-radius:0;width:calc(100vw - var(--workspaceInset62,0px));max-width:none;height:100dvh;max-height:none;background:var(--panel);display:flex;flex-direction:column;overflow:auto;padding:14px max(18px,calc((100% - 900px)/2)) 30px;color:inherit}
 .pageHead66{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0;position:sticky;top:0;background:var(--panel);z-index:2}.pageHead66 h2{margin:0;font-size:21px}.pageHead66 button{min-height:44px}.pageStatus66{color:var(--muted);font-size:13px;min-height:20px}.pageBody66{width:100%;max-width:880px;margin:0 auto}
 .listTop66,.editorBar66,.pageTabs66,.editorActions66,.editorFoot66{display:flex;align-items:center;flex-wrap:wrap;gap:7px;margin:8px 0 14px}.listTop66 input,.editorBar66 input{flex:1;min-width:130px}.pageTabs66 button,.editorActions66 button{border:1px solid var(--line);border-radius:10px}.pageTabs66 button[aria-pressed=true]{background:var(--hover);font-weight:700}.localPageRow66{display:flex;gap:8px;align-items:center;justify-content:space-between;border-bottom:1px solid var(--line);padding:5px 0}.pageOpen66{display:flex;flex:1;min-width:0;align-items:flex-start;flex-direction:column;text-align:left;gap:3px}.pageOpen66 strong{overflow-wrap:anywhere}.pageOpen66 small{color:var(--muted)}#pageText66{width:100%;min-height:38vh;font:16px/1.55 system-ui;resize:vertical;background:var(--card);border:1px solid var(--line)}.safePreview66{white-space:pre-wrap;padding:16px;background:var(--card);min-height:38vh;overflow-wrap:anywhere;border-radius:12px}.safePreview66 h1{text-align:left}.editorFoot66 button{border:1px solid var(--line)}#pages66 details button{display:block}
 @media(max-width:700px){#pages66[open]{width:100vw;inset:var(--phoneY,0) 0 auto;height:var(--phoneH,100dvh);padding:calc(8px + env(safe-area-inset-top)) 14px calc(20px + env(safe-area-inset-bottom))}.pageHead66 h2{font-size:19px}.editorBar66 input{flex-basis:100%}.pageBody66 button{min-height:42px}.editorBar66 select{flex:1}.listTop66 input{flex-basis:100%}}
 `;document.head.append(style)
 function createFromReply(text){
  if(temporary||typeof text!=='string'||!text.trim()||text.length>maxText)return false
  const rows=load();if(rows.length>=maxPages)return false
  const title=text.trim().split('\n')[0].replace(/^#+\s*/,'').slice(0,140)||'Nox page'
  const page={id:crypto.randomUUID(),parent:null,title,content:text,favorite:false,trash:false,updated:Date.now(),versions:[]}
  rows.push(page);if(!write(rows))return false
  edit(page.id);if(!sheet.open){if(phone())sheet.showModal();else sheet.show()}return true
 }
 window.NoxPages66={createFromReply,count:()=>load().filter(p=>!p.trash).length,open:()=>{if(temporary)return notice('Leave temporary chat to manage pages.');filter='All';query='';list();if(!sheet.open){if(phone())sheet.showModal();else sheet.show()}}}
})()
