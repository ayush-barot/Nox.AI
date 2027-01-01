/* Loaded after the existing Nox UI. Local-only unless an explicit research/connector action is selected. */
(()=>{
const A=NoxAdvanced,space=business?'Business':'Personal',key=k=>ns+'v11.'+k;
const load=(k)=>{try{return JSON.parse(localStorage.getItem(key(k))||'[]')}catch{return []}},save=(k,v)=>{if(temporary)throw Error('Temporary chat: changes are not saved.');localStorage.setItem(key(k),JSON.stringify(v))};
const text=(id,v)=>$(id).textContent=v,button=(id,fn)=>$(id).onclick=async()=>{try{await fn()}catch(e){notice(e.message);let d=$(id).closest('dialog');if(d){let p=d.querySelector('[data-result]');if(p)p.textContent=e.message}}};
function dl(name,data,type='text/plain'){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function dialog(id,title,body){let d=document.createElement('dialog');d.id=id;d.innerHTML='<button class="close" type="button">Close</button><h2>'+title+'</h2>'+body;d.querySelector('.close').onclick=()=>d.close();document.body.append(d);return d}
function open(id){if(busy||reading)return notice('Finish the current chat first.');if(temporary&&['noxKnowledge','serverDesk','scheduledJobs'].includes(id))return notice('Exit temporary chat before opening saved data or accounts.');if($(id).open)return;$(id).showModal()}
const d=dialog('noxKnowledge','Persistent knowledge','<p>Local IndexedDB. Saved extracted text and keyword indexes stay on this device and in this project or general workspace. Use the separate knowledge backup below; extracted documents are unencrypted.</p><button id="pkSave">Save current attachments</button><button id="pkRefresh">Refresh</button><button id="pkMulti">Attach selected sets</button><button id="pkExport">Export knowledge</button><label>Preview import <input id="pkImport" type="file" accept=".json,application/json"></label><div id="pkList"></div><p data-result id="pkStatus"></p>');
let knowledgeSets=[],knowledgeEpoch74=0;d.addEventListener('close',()=>{knowledgeEpoch74++;knowledgeSets=[];$('pkList').replaceChildren()});async function refresh(){const scope=project74(),epoch=++knowledgeEpoch74;let list=await A.list(space,scope);if(!d.open||epoch!==knowledgeEpoch74||scope!==project74())return;knowledgeSets=list;$('pkList').replaceChildren();add('p',scopeName74()+' · Only this scope’s saved knowledge is shown.',$('pkList'));if(!list.length)add('p','No persistent documents.',$('pkList'));for(let r of list){let row=add('div','',$('pkList'));let pick=document.createElement('input');pick.type='checkbox';pick.style.width='auto';pick.dataset.knowledge=r.id;pick.setAttribute('aria-label','Select '+r.name);row.append(pick);add('p',r.name+' · '+r.pages.length+' sections · '+r.created.slice(0,10),row);action(row,'Attach',()=>{if(scope!==project74())return notice('Open knowledge for this project first.');attachPages(r.pages);if(r.index?.rows&&r.index.postings instanceof Map)indexRag=r.index;d.close();notice('Persistent index attached')});action(row,'Delete',async()=>{try{if(confirm('Delete this stored document set?')){await A.remove(space,r.id,project74());await refresh()}}catch(e){text('pkStatus',e.message)}})} }
button('pkSave',async()=>{if(temporary||!doc||excerptOnly||!pages.length)throw Error('Attach original files in a saved chat first.');if(!confirm('Save extracted document text and keyword index within the current project or general workspace on this device?'))return;await A.save(space,pages,NoxRAG.build(pages),project74());text('pkStatus','Saved locally.');await refresh()});button('pkRefresh',refresh);button('pkExport',async()=>{if(temporary)throw Error('Exit temporary chat first');if(!confirm('Export unencrypted extracted documents from '+space+'?'))return;let backup=A.knowledgeExport(space,await A.list(space,project74()),project74());dl('Nox-knowledge-'+space+'.json',JSON.stringify(backup),'application/json')});$('pkImport').onchange=async()=>{let file=$('pkImport').files[0];try{if(temporary||!file)return;if(file.size>12000000)throw Error('Knowledge backup exceeds 12 MB');let data=A.validateKnowledge(JSON.parse(await file.text()),space,project74());if(!d.open||file!==$('pkImport').files[0])return;let fresh=A.planKnowledge(data,space,await A.list(space,project74()),project74());if(!confirm('Import '+fresh.length+' new document set(s) into '+space+'? Existing sets are preserved.'))return;let count=await A.importKnowledge(data,space,NoxRAG.build,project74());text('pkStatus',count+' document set(s) imported and reindexed.');await refresh()}catch(e){text('pkStatus',e.message)}finally{$('pkImport').value=''}};button('pkMulti',()=>{let ids=[...$('pkList').querySelectorAll('input:checked')].map(x=>x.dataset.knowledge);let selected=A.combineSets(knowledgeSets,ids,space,project74());if(doc&&!confirm('Replace current attached evidence with selected sets?'))return;attachPages(selected);indexRag=NoxRAG.build(selected);d.close();notice('Selected document sets attached and reindexed.')});tool('Persistent knowledge','files',()=>{if(temporary)return notice('Exit temporary chat before opening saved knowledge.');open('noxKnowledge');refresh().catch(e=>text('pkStatus',e.message))});
const rd=dialog('deepResearch','Research workspace','<p>Search Wikipedia, Crossref and OpenAlex together. Only the topic is sent to these public services. Abstracts and excerpts are retrieved, not verified findings; metadata-only results are labelled.</p><input id="drTopic" placeholder="Research topic" maxlength="350"><label>Minimum known publication year (optional) <input id="drYear" type="number" min="1000" max="9999" placeholder="e.g. 2020"></label><p>Sources without a known year are retained and labelled.</p><button id="drRun">Search sources</button><button id="drStop">Cancel</button><button id="drAll">Select all</button><button id="drExcerpts">Select excerpts only</button><button id="drDownload">Download digest</button><button id="drUse">Attach evidence</button><button id="drBrief40">Draft cited report in chat</button><p id="drSelection" aria-live="polite"></p><p id="drBudget163" aria-live="polite"></p><div id="drList"></div><p id="drStatus" data-result role="status"></p>');let rc,items=[],errors=[],topic='',researchEpoch161=0,researchScope161=null;
const researchInput161=()=>({topic:$('drTopic').value.trim(),year:$('drYear').value,space:ns,account:window.noxIdentity52?.account||null,project:project74()||''})
const researchMatches161=scope=>!!scope&&JSON.stringify(scope)===JSON.stringify(researchInput161())
function researchControls161(n){$('drRun').disabled=!!rc;$('drStop').disabled=!rc;for(const id of ['drAll','drExcerpts'])$(id).disabled=!!rc||!items.length||!researchMatches161(researchScope161);for(const id of ['drDownload','drUse','drBrief40'])$(id).disabled=!!rc||!n||!researchMatches161(researchScope161)}
function selection40(){const selected=items.filter((v,i)=>$('drList').children[i]?.querySelector('input')?.checked);text('drSelection',selected.length+' selected · '+selected.filter(v=>v.body).length+' with retrieved excerpts');researchControls161(selected.length);let summary=''
 if(selected.length&&!rc&&researchMatches161(researchScope161)){
  try{const plan=A.briefPlan(topic,selected);summary='Draft size: '+plan.prompt.length+' / 5900 characters · '+(plan.truncated?plan.truncated+' excerpt(s) shortened for the report. Full excerpts stay in the digest.':'All retrieved excerpts fit the report.')
   let idx=0;items.forEach((v,i)=>{const row=$('drList').children[i],tag=row?.querySelector('.researchBudget163');if(!tag)return;if(row.querySelector('input').checked){const n=idx++;tag.textContent=v.body?'Report excerpt: '+plan.excerptLengths[n]+' of '+plan.originalLengths[n]+' characters':'Report: metadata only'}else tag.textContent='Not selected for report'})
  }catch(e){summary=e.message;$('drBrief40').disabled=true;for(const tag of $('drList').querySelectorAll('.researchBudget163'))tag.textContent=''}
 }else for(const tag of $('drList').querySelectorAll('.researchBudget163'))tag.textContent=''
 text('drBudget163',summary);return selected}
function renderSources40(){
 $('drList').replaceChildren()
 for(const item of items){
  let row=add('div','',$('drList')),pick=add('input','',row);pick.type='checkbox';pick.style.width='auto';pick.checked=true;pick.setAttribute('aria-label','Include '+item.name);pick.onchange=selection40
  let a=add('a',item.name,row);a.href=item.url;a.target='_blank';a.rel='noopener'
  add('p',item.provider+' · '+(item.year||'Publication year unknown')+' · '+(item.body?'Retrieved excerpt':'Metadata only'),row);add('p',item.body||'No excerpt available; cannot establish findings.',row);add('p','',row).className='researchBudget163'
 }
 selection40()
}
button('drRun',async()=>{
 if(rc)return;let nextTopic=$('drTopic').value.trim();if(!nextTopic||nextTopic.length>350)throw Error('Enter a public topic up to 350 characters')
 let minYear=Number($('drYear').value)||0;if(minYear&&(!Number.isInteger(minYear)||minYear<1000||minYear>9999))throw Error('Invalid year')
 if(!confirm(/^\/agent\s/i.test($('q').value)?'Send this topic to Wikipedia, Crossref and OpenAlex and automatically submit the evidence to cloud chat for a cited report?':'Send this topic to Wikipedia, Crossref and OpenAlex?'))return
 topic=nextTopic;items=[];errors=[];researchScope161=researchInput161();const scope=researchScope161,epoch=++researchEpoch161
 let c=rc=new AbortController(),timer=setTimeout(()=>c.abort('timeout'),22000),q=encodeURIComponent(topic)
 renderSources40();text('drStatus','Searching…')
 const get=async url=>{let r=await fetch(url,{signal:c.signal,credentials:'omit'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
 const jobs=[
 ['Wikipedia',get('https://en.wikipedia.org/w/api.php?origin=*&action=query&format=json&generator=search&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&gsrsearch='+q).then(j=>Object.values(j.query?.pages||{}).map(p=>({name:p.title,url:'https://en.wikipedia.org/?curid='+p.pageid,body:p.extract||''})))],
 ['Crossref',get('https://api.crossref.org/works?rows=6&query.bibliographic='+q).then(j=>(j.message?.items||[]).filter(p=>p.DOI&&p.title?.length).map(p=>({name:p.title[0],url:'https://doi.org/'+encodeURI(p.DOI),year:p.issued?.['date-parts']?.[0]?.[0],body:(p.abstract||'').replace(/<[^>]*>/g,' ')})))],
 ['OpenAlex',get('https://api.openalex.org/works?per_page=6&search='+q).then(j=>(j.results||[]).filter(p=>p.doi&&p.title).map(p=>({name:p.title,url:p.doi,year:p.publication_year,body:A.openAlexAbstract(p.abstract_inverted_index)})))]
 ]
 try{
  const results=await Promise.all(jobs.map(async([provider,p])=>{try{return {provider,rows:(await p).map(v=>({...v,provider}))}}catch(e){return {provider,error:c.signal.aborted?'cancelled or timed out':'unavailable'}}}))
  if(!rd.open||epoch!==researchEpoch161||rc!==c||!researchMatches161(scope))return
  errors=results.filter(r=>r.error).map(r=>r.provider+': '+r.error)
  items=A.cleanSources(results.flatMap(r=>r.rows||[]),minYear);rc=null;renderSources40()
  text('drStatus',items.length+' sources · '+items.filter(v=>v.body).length+' with excerpts'+(errors.length?' · '+errors.join('; '):''))
 }finally{clearTimeout(timer);if(rc===c){rc=null;selection40()}}
})
function invalidateResearch161(message){
 researchEpoch161++;rc?.abort();rc=null;items=[];errors=[];topic='';researchScope161=null;renderSources40();text('drStatus',message)
}
for(const id of ['drTopic','drYear'])$(id).addEventListener('input',()=>{if(rc||researchScope161)invalidateResearch161('Search topic or year changed. Search again before using sources.')})
button('drStop',()=>{if(rc)invalidateResearch161('Search cancelled. No sources selected.')})
rd.querySelector('.close').onclick=()=>{if(rc)invalidateResearch161('Search cancelled.');rd.close()}
rd.addEventListener('cancel',()=>{if(rc)invalidateResearch161('Search cancelled.')})
rd.addEventListener('close',()=>{if(!rd.open&&rc)invalidateResearch161('Search cancelled.')})
new MutationObserver(()=>{if(rd.open&&researchScope161&&!researchMatches161(researchScope161))invalidateResearch161('Workspace or search changed. Search again.')}).observe(rd,{attributes:true,attributeFilter:['open']})
researchControls161(0)
function chosen40(){if(rc)throw Error('Wait for search completion');if(!researchMatches161(researchScope161))throw Error('Search the current topic and year before using sources.');return selection40()}
for(const [id,only] of [['drAll',false],['drExcerpts',true]])button(id,()=>{if(rc||!researchMatches161(researchScope161))return;items.forEach((v,i)=>$('drList').children[i].querySelector('input').checked=!only||!!v.body);selection40()})
button('drBrief40',()=>{
 const picked=chosen40()
 if(doc||imageRefs35.length||temporary||busy)throw Error('Use an idle regular chat without attachments.')
 const prompt=A.brief(topic,picked)
 if($('q').value&&!/^\/(?:research|agent)\b/i.test($('q').value)&&!confirm('Replace your current draft with the report request?'))return
 rd.close();draft(prompt);notice('Review the selected public excerpts before sending to chat.')
})
button('drDownload',()=>{const items=chosen40();if(!items.length)throw Error('Select at least one source first');dl('Nox-research.md',A.report(topic,items,errors))});button('drUse',()=>{const items=chosen40();if(!items.length)throw Error('Select a source first');if(rc||busy||reading)throw Error('Wait for search completion');if(doc&&!confirm('Replace attached evidence?'))return;attachPages(items.map(v=>({name:v.name,text:v.url+'\n'+v.name+'\n'+(v.body?'Retrieved excerpt: '+v.body:'Metadata only; no excerpt available.')})));citations=items;rd.close();draft('Summarize evidence on '+topic+'; distinguish source claims and gaps.')});tool('Deep research workspace','globe',()=>open('deepResearch'));
const cd=dialog('canvasFiles','Canvas files','<p>Named local files, up to five revisions each. HTML preview stays sandboxed in Canvas.</p><input id="cfName" placeholder="File name"><textarea id="cfText" rows="12" spellcheck="false"></textarea><button id="cfNew">New</button><button id="cfSave">Save revision</button><button id="cfDownload">Download</button><button id="cfOpen">Open in Canvas</button><div id="cfList"></div><pre id="cfDiff" data-result></pre>');let selected=null;
function cshow(){let fs=temporary?[]:load('canvasFiles');$('cfList').replaceChildren();for(let f of fs){let row=add('div','',$('cfList'));action(row,f.name,()=>{selected=f.id;$('cfName').value=f.name;$('cfText').value=f.text;text('cfDiff','')});if(f.history.length){action(row,'Diff previous',()=>text('cfDiff',A.diff(f.history[0].text,f.text)));action(row,'Restore previous',()=>{selected=f.id;$('cfName').value=f.name;$('cfText').value=f.history[0].text;text('cfDiff','Review and save to restore as a new revision.')})}action(row,'Delete',()=>{if(confirm('Delete Canvas file and revisions?')){save('canvasFiles',load('canvasFiles').filter(x=>x.id!==f.id));selected=null;cshow()}})}}
button('cfNew',()=>{selected=null;$('cfName').value='';$('cfText').value='';text('cfDiff','')});button('cfSave',()=>{let fs=A.canvasSave(load('canvasFiles'),selected,$('cfName').value,$('cfText').value);save('canvasFiles',fs);selected=fs.at(-1).id;cshow();text('cfDiff','Saved locally')});button('cfDownload',()=>dl($('cfName').value||'canvas.txt',$('cfText').value));button('cfOpen',()=>{cd.close();canvasOpen($('cfText').value)});tool('Canvas files & revisions','pen',()=>{if(temporary){selected=null;$('cfName').value='';$('cfText').value=''}cshow();open('canvasFiles')});
const td=dialog('tasksDesk','Tasks & prompt queue','<p>Local reminders are checked while Nox is open. Missed reminders appear on reopening; repeating tasks advance after you mark an occurrence done. Nothing runs automatically or sends notifications while the app is closed.</p><label>Task or prompt <textarea id="taskTitle" maxlength="6000" rows="3" placeholder="Task or agent prompt"></textarea></label><label>Date and time (current device timezone) <input id="taskAt" type="datetime-local"></label><label>Repeat <select id="taskRepeat"><option value="once">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option></select></label><button id="taskAdd">Schedule</button><button id="taskCancelEdit" hidden>Cancel edit</button><label>Show <select id="taskFilter"><option value="all">All</option><option value="due">Due</option><option value="upcoming">Upcoming</option><option value="paused">Paused</option><option value="done">Done</option></select></label><div id="taskList"></div><p id="taskStatus" data-result role="status"></p>');
let editingTask78=null,announced=new Set()
function localInput78(at){const d=new Date(at),pad=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())}
function resetTask78(){editingTask78=null;$('taskTitle').value='';$('taskAt').value='';$('taskRepeat').value='once';$('taskAdd').textContent='Schedule';$('taskCancelEdit').hidden=true}
function taskState78(t){return t.done?'Done':t.paused?'Paused':t.at<=Date.now()?'Due':'Upcoming'}
function mutateTask78(t,fn){const rows=load('tasks'),latest=rows.find(v=>v.id===t.id);if(!latest||JSON.stringify(latest)!==JSON.stringify(t)){text('taskStatus','Task changed. Reloaded the list.');taskShow();return false}save('tasks',rows.map(v=>v.id===t.id?fn(v):v));taskShow();return true}
function taskShow(){
 let tasks=temporary?[]:load('tasks'),filter=$('taskFilter').value,parent=$('taskList');parent.replaceChildren()
 add('p',tasks.filter(t=>taskState78(t)==='Due').length+' due · '+tasks.filter(t=>taskState78(t)==='Upcoming').length+' upcoming · '+tasks.filter(t=>t.paused&&!t.done).length+' paused',parent)
 const visible=tasks.filter(t=>filter==='all'||taskState78(t).toLowerCase()===filter).sort((a,b)=>a.at-b.at)
 if(!visible.length)add('p','No tasks in this view.',parent)
 for(let t of visible){
  let row=add('div','',parent);row.className='taskRow78'
  add('strong',t.title,row);add('p',taskState78(t)+' · '+new Date(t.at).toLocaleString()+' · '+({daily:'Daily',weekly:'Weekly'}[t.repeat]||'Once'),row)
  action(row,'Open prompt',()=>{if($('q').value.trim()&&!confirm('Replace your current draft with this task prompt?'))return;td.close();draft(t.title)})
  action(row,'Edit',()=>{editingTask78=t;$('taskTitle').value=t.title;$('taskAt').value=localInput78(t.at);$('taskRepeat').value=t.repeat||'once';$('taskAdd').textContent='Save changes';$('taskCancelEdit').hidden=false;$('taskTitle').focus();$('taskTitle').scrollIntoView({block:'nearest'})})
  if(t.done)action(row,'Reopen',()=>mutateTask78(t,x=>({...x,done:false,paused:false})))
  else{
   action(row,t.paused?'Resume':'Pause',()=>{if(mutateTask78(t,x=>({...x,paused:!x.paused}))){announced.delete(A.taskOccurrence(t));checkDue()}})
   if(!t.paused)action(row,t.repeat&&t.repeat!=='once'?'Complete occurrence':'Mark done',()=>{if(mutateTask78(t,x=>A.completeTask(x)))text('taskStatus',t.repeat&&t.repeat!=='once'?'Occurrence completed. Next reminder scheduled.':'Task completed.')})
  }
  action(row,'Delete',()=>{if(confirm('Delete this local reminder?')){save('tasks',load('tasks').filter(x=>x.id!==t.id));if(editingTask78?.id===t.id)resetTask78();taskShow()}})
 }
}
button('taskCancelEdit',resetTask78);$('taskFilter').onchange=taskShow
button('taskAdd',()=>{
 const title=$('taskTitle').value.trim(),input=$('taskAt').value,at=new Date(input).getTime(),repeat=$('taskRepeat').value
 if(!title||title.length>6000||!Number.isFinite(at)||!['once','daily','weekly'].includes(repeat))throw Error('Enter a task and valid date/time.')
 if(localInput78(at)!==input)throw Error('This local time is not available; choose another time.')
 const date=new Date(at),rows=load('tasks'),old=editingTask78
 const next={title,at,repeat,hour:date.getHours(),minute:date.getMinutes()}
 if(old){if(!mutateTask78(old,x=>({...x,...next,done:false})))return;announced.delete(A.taskOccurrence(old))}
 else{if(rows.length>=100)throw Error('Maximum 100 tasks');save('tasks',[...rows,{...next,id:A.uid(),done:false,paused:false}])}
 resetTask78();taskShow();text('taskStatus',old?'Task updated locally.':'Task scheduled locally.');checkDue()
})
td.addEventListener('close',()=>{resetTask78();$('taskList').replaceChildren()})
tool('Tasks & prompt queue','book',()=>{taskShow();open('tasksDesk')})
function checkDue(){if(temporary||busy||reading)return;const rows=load('tasks'),live=new Set(rows.map(A.taskOccurrence));announced=new Set([...announced].filter(k=>live.has(k)));const due=A.due(rows).filter(t=>!announced.has(A.taskOccurrence(t)));if(due.length){due.forEach(t=>announced.add(A.taskOccurrence(t)));notice(due.length+' scheduled task(s) due. Open Tasks & prompt queue.');if(td.open)taskShow()}}
setInterval(checkDue,15000);setTimeout(checkDue,1000);
const id=dialog('imageStudio','Camera & photo adjustments','<p>Local image editing and optional local AI provider. No uploads to external services by default.</p><input id="imFile" type="file" accept="image/png,image/jpeg,image/webp"><label>Brightness <input id="imBright" type="range" min="25" max="175" value="100"></label><label><input id="imGray" type="checkbox" style="width:auto"> Grayscale</label><button id="imCamera">Start camera preview</button><button id="imCapture">Capture frame</button><button id="imCamStop">Stop camera</button><video id="imVideo" autoplay muted playsinline hidden style="max-width:100%;max-height:30vh"></video><button id="imRotate">Rotate 90°</button><button id="imFlip">Flip</button><button id="imDownload">Save PNG</button><button id="imChat40">Attach to chat</button><canvas id="imCanvas" style="max-width:100%;max-height:40vh"></canvas><hr><textarea id="imPrompt" placeholder="Describe an image, edit or visual question"></textarea><label>AI size <select id="imSize"><option>512</option><option>768</option></select></label><label>Negative prompt <input id="imNegative" maxlength="1000"></label><label>Seed (-1 random) <input id="imSeed" type="number" min="-1" max="4294967295" value="-1"></label><label>Steps <input id="imSteps" type="number" min="10" max="35" value="20"></label><label>Edit strength <input id="imStrength" type="range" min="0.1" max="0.9" step="0.05" value="0.55"></label><button id="imGenerate">AI generate</button><button id="imEdit">AI edit</button><button id="imVision">Ask about image</button><p id="imStatus" data-result></p>');let bitmap=null,rot=0,flip=false;function draw(){if(!bitmap)return;let c=$('imCanvas'),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),w=Math.round(bitmap.width*scale),h=Math.round(bitmap.height*scale);c.width=rot%2?h:w;c.height=rot%2?w:h;let ctx=c.getContext('2d');ctx.translate(c.width/2,c.height/2);ctx.rotate(rot*Math.PI/2);ctx.scale(flip?-1:1,1);ctx.filter='brightness('+$('imBright').value+'%) '+($('imGray').checked?'grayscale(1)':'grayscale(0)');ctx.drawImage(bitmap,-w/2,-h/2,w,h)}$('imFile').onchange=async()=>{try{let f=$('imFile').files[0];if(!f)return;if(f.size>10000000)throw Error('Maximum 10 MB');bitmap?.close();bitmap=await createImageBitmap(f);rot=0;flip=false;draw()}catch(e){text('imStatus',e.message)}};$('imBright').oninput=$('imGray').onchange=draw;button('imRotate',()=>{rot=(rot+1)%4;draw()});button('imFlip',()=>{flip=!flip;draw()});button('imChat40',async()=>{
 if(!bitmap)throw Error('Choose a photo or capture a frame first.')
 if((doc||imageRefs35.length)&&!confirm('Replace the current attachment?'))return
 const file=new File([await blob35($('imCanvas'))],'camera.png',{type:'image/png'})
 if(!id.open)return
 id.close();await attachImages35([file])
});button('imDownload',()=>{if(!bitmap)throw Error('Open an image first');let a=document.createElement('a');a.href=$('imCanvas').toDataURL('image/png');a.download='Nox-image.png';a.click()});let camera=null,cameraEpoch=0;function cameraStop(){cameraEpoch++;camera?.getTracks().forEach(t=>t.stop());camera=null;$('imVideo').srcObject=null;$('imVideo').hidden=true}button('imCamera',async()=>{if(!navigator.mediaDevices?.getUserMedia)throw Error('Camera requires a supported secure origin.');if(!confirm('Enable local camera preview? Frames are not sent unless you explicitly ask the configured model.'))return;cameraStop();let epoch=cameraEpoch,stream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});if(epoch!==cameraEpoch||!id.open){stream.getTracks().forEach(t=>t.stop());return}camera=stream;$('imVideo').srcObject=camera;$('imVideo').hidden=false});button('imCapture',async()=>{let v=$('imVideo');if(!camera||!v.videoWidth)throw Error('Start camera preview first');bitmap?.close();bitmap=await createImageBitmap(v);rot=0;flip=false;draw();text('imStatus','Captured frame. Attach to chat and use /vision to ask a question.');});button('imCamStop',cameraStop);id.addEventListener('close',cameraStop);window.addEventListener('pagehide',cameraStop);tool('Camera & photo adjustments','grid',()=>open('imageStudio'));
async function api(path,body,signal){let r=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:signal||AbortSignal.timeout(180000)});let out;try{out=await r.json()}catch{throw Error('Optional Nox server is not running. See START-HERE.md.')}if(!r.ok){const e=Error(out.error||'Request failed');e.status=r.status;throw e}return out}
for(let [bid,kind] of [['imGenerate','generate'],['imEdit','edit'],['imVision','vision']])button(bid,async()=>{if(! $('imPrompt').value.trim())throw Error('Enter a prompt');if(kind!=='generate'&&!bitmap)throw Error('Open an image first');if(!confirm('Use configured local model service? The prompt and selected image will be sent to your Nox server.'))return;$(bid).disabled=true;text('imStatus','Running configured model…');try{let r=await api('image',{kind,prompt:$('imPrompt').value,size:Number($('imSize').value),steps:Number($('imSteps').value),negative_prompt:$('imNegative').value,seed:Number($('imSeed').value),strength:Number($('imStrength').value),image:kind==='generate'?null:$('imCanvas').toDataURL('image/png').split(',')[1]});if(r.answer)text('imStatus',r.answer);else{let blob=await (await fetch('data:image/png;base64,'+r.image)).blob();bitmap?.close();bitmap=await createImageBitmap(blob);rot=0;flip=false;$('imBright').value=100;$('imGray').checked=false;draw();text('imStatus','Generated by configured provider.')}}finally{$(bid).disabled=false}});
const sd=dialog('serverDesk','Local models, account & team','<p>Optional self-hosted Nox server only. Versioned manual snapshot sync. Account snapshots are explicitly uploaded; team notes are deliberately shared with current team members. A revision check prevents accidental overwrites. Do not use a public HTTP deployment. Browser-local chats are not account-scoped; use separate browser profiles for different people.</p><input id="svUser" placeholder="Account name"><input id="svPass" type="password" placeholder="Password (12+ characters)"><button id="svRegister">Register</button><button id="svLogin">Sign in</button><button id="svLogout">Sign out</button><hr><textarea id="svReason" placeholder="Ask a stronger local model"></textarea><label>Output budget <select id="svDepth"><option value="standard">Standard</option><option value="extended">Extended</option></select></label><button id="svAsk">Run local reasoning</button><hr><button id="svPush">Review & upload workspace backup</button><button id="svPull">Download & review account snapshot</button><hr><input id="svTeam" placeholder="Team name or ID"><input id="svInvite" placeholder="Invite code"><button id="svCreate">Create team</button><button id="svCode">Create invite</button><button id="svJoin">Join</button><button id="svList">List my teams</button><input id="svMember" placeholder="Member account name"><button id="svRemove">Remove member (owner)</button><label for="svNote">Team shared note</label><textarea id="svNote" placeholder="Read a team note before editing" maxlength="200000" disabled></textarea><p id="svNoteRevision" role="status">Read the team note first.</p><label><input id="svFollowTeam" type="checkbox" disabled> Follow changes while this editor is open</label><p id="svFollowStatus" role="status">Optional local refresh. Unsaved drafts are never replaced.</p><pre id="svNoteLatest" hidden></pre><button id="svReviewLatest" hidden>Review latest side by side</button><button id="svUseLatest" hidden>Load latest (replace draft)</button><button id="svKeepDraft" hidden>Keep draft against latest revision</button><button id="svMembers">List team members</button><button id="svRead">Read team note</button><button id="svWrite" disabled>Save team note</button><pre id="svStatus" data-result></pre>');
for(let [b,p] of [['svRegister','register'],['svLogin','login'],['svLogout','logout']])button(b,async()=>{if(!canLeaveNote127())return;reviewedSnapshot=null;resetTeamNote127();for(const id of ['svRegister','svLogin','svLogout','svRead','svWrite'])$(id).disabled=true;try{let r=await api(p,{user:$('svUser').value,password:$('svPass').value});text('svStatus',r.message)}finally{$('svPass').value='';for(const id of ['svRegister','svLogin','svLogout','svRead'])$(id).disabled=false;}});button('svAsk',async()=>{let prompt=$('svReason').value.trim();if(!prompt)throw Error('Enter a prompt');if(!confirm('Send this prompt to your configured local model?'))return;text('svStatus','Working…');let r=await api('reason',{prompt,depth:$('svDepth').value});text('svStatus',r.answer)});let reviewedSnapshot=null;

button('svPush',async()=>{if(temporary)throw Error('Temporary chat cannot sync');let status=await api('sync/status',{space});if(status.revision!==0&&(!reviewedSnapshot||reviewedSnapshot.user!==status.user||reviewedSnapshot.revision!==status.revision))throw Error('Download and review the current server snapshot first. Merge desired records via Backup & restore.');let snapshot=NoxBackup.capture(localStorage,space,NoxBackup.keys.filter(k=>business||k!=='company'));if(!confirm('Upload saved '+space+' workspace to '+status.user+'? This replaces server revision '+status.revision+'. Review your data before continuing.'))return;let r=await api('sync/compare-push',{space,user:status.user,revision:status.revision,snapshot});reviewedSnapshot=null;text('svStatus',r.message+' Revision '+r.revision)});
button('svPull',async()=>{if(temporary)throw Error('Exit temporary chat first');let r=await api('sync/pull',{space});NoxBackup.validate(r.snapshot,space);dl('Nox-'+space+'-r'+r.revision+'.json',JSON.stringify(r.snapshot),'application/json');reviewedSnapshot={user:r.user,revision:r.revision};text('svStatus','Downloaded revision '+r.revision+' for '+r.user+'. Use Backup & restore to preview and merge. Upload replaces the server snapshot only if this revision is still current.')});
let teamNote127=null,latestNote127=null,noteEpoch127=0,noteBusy127=false,selectedTeam127='',teamTimer128=null,followEpoch128=0,pollController128=null;
const teamStatus127=v=>text('svNoteRevision',v);
const noteDirty127=()=>!$('svNote').disabled&&$('svNote').value!==(teamNote127?.note||'');
function canLeaveNote127(){return !noteDirty127()||confirm('Discard this unsaved shared note draft?')}
sd.querySelector('.close').onclick=()=>{if(canLeaveNote127())sd.close()};
sd.addEventListener('cancel',e=>{if(!canLeaveNote127())e.preventDefault()});
function resetTeamNote127(){
 noteEpoch127++;stopFollow128();teamNote127=latestNote127=null;noteBusy127=false;
 $('svNote').value='';$('svFollowTeam').disabled=true;$('svNote').disabled=true;$('svWrite').disabled=true;$('svRead').disabled=false;
 $('svNoteLatest').hidden=true;$('svNoteLatest').textContent='';
 for(const id of ['svReviewLatest','svUseLatest','svKeepDraft'])$(id).hidden=true;
 teamStatus127('Read the team note first.');
}
function currentNote127(r){
 teamNote127=r;selectedTeam127=r.team;latestNote127=null;$('svFollowTeam').disabled=false;$('svNote').disabled=false;$('svWrite').disabled=false;
 $('svNote').value=r.note;$('svNoteLatest').hidden=true;$('svNoteLatest').textContent='';
 for(const id of ['svReviewLatest','svUseLatest','svKeepDraft'])$(id).hidden=true;
 teamStatus127('Revision '+r.revision+(r.updated_by?' · Last saved by '+r.updated_by:'')+' · Shared with team members.');
}
$('svTeam').addEventListener('input',()=>{if(teamNote127||noteBusy127||noteDirty127()){if(!canLeaveNote127()){$('svTeam').value=selectedTeam127;return}resetTeamNote127()}selectedTeam127=$('svTeam').value});
sd.addEventListener('close',()=>{if(!sd.open)resetTeamNote127()});
async function runNote127(fn){
 if(temporary||!sd.open)throw Error('Open a saved workspace first.');
 if(noteBusy127)return;
 noteBusy127=true;const epoch=noteEpoch127,team=$('svTeam').value;followEpoch128++;clearTimeout(teamTimer128);pollController128?.abort();pollController128=null;
 const active=()=>sd.open&&epoch===noteEpoch127&&$('svTeam').value===team&&!temporary;
 $('svRead').disabled=$('svWrite').disabled=true;
 try{await fn(team,active)}finally{if(active()){noteBusy127=false;$('svRead').disabled=false;$('svWrite').disabled=!teamNote127||!!latestNote127;scheduleFollow128(followEpoch128)}}
}
function stopFollow128(message='Optional local refresh. Unsaved drafts are never replaced.'){
 followEpoch128++;clearTimeout(teamTimer128);teamTimer128=null;pollController128?.abort();pollController128=null;$('svFollowTeam').checked=false;text('svFollowStatus',message);
}
function scheduleFollow128(epoch,delay=4000){
 clearTimeout(teamTimer128);
 if(epoch!==followEpoch128||!$('svFollowTeam').checked||!sd.open||!teamNote127)return;
 teamTimer128=setTimeout(()=>pollTeam128(epoch),delay);
}
async function pollTeam128(epoch){
 if(epoch!==followEpoch128||!$('svFollowTeam').checked||!sd.open||!teamNote127)return;
 if(document.hidden||noteBusy127||temporary||pollController128){scheduleFollow128(epoch);return}
 const controller=pollController128=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
 const base=teamNote127,team=base.team,session=noteEpoch127;
 const active=()=>sd.open&&$('svFollowTeam').checked&&epoch===followEpoch128&&session===noteEpoch127&&teamNote127===base&&$('svTeam').value===team&&!temporary;
 try{
   const status=await api('team/status',{team},controller.signal);
   if(!active())return;
   if(status.user!==base.user||status.team!==team){resetTeamNote127();text('svFollowStatus','Account changed. Read the team note again.');return}
   if(!Number.isSafeInteger(status.revision)||status.revision<base.revision)throw Error('Invalid revision');
   const known=latestNote127?.revision||base.revision;
   if(status.revision>known){
     const r=await readNote127(team,controller.signal);
     if(!active())return;
     if(r.user!==base.user){resetTeamNote127();text('svFollowStatus','Account changed. Read the team note again.');return}
     if(r.revision>known){
       if(noteDirty127()||latestNote127){compareNote127(r);$('svWrite').disabled=true;}
       else currentNote127(r);
     }
   }
   text('svFollowStatus','Following team changes · Revision '+(latestNote127?.revision||teamNote127.revision));
 }catch(e){
   if(!active())return;
   if(e.status===401||e.status===403){stopFollow128('Team access ended. Copy your draft before closing.');teamNote127=null;$('svWrite').disabled=true;$('svFollowTeam').disabled=true;return}
   stopFollow128('Could not check team changes. Turn follow on again to retry.');return;
 }finally{clearTimeout(timeout);if(pollController128===controller)pollController128=null;scheduleFollow128(epoch)}
}
$('svFollowTeam').onchange=()=>{if(!$('svFollowTeam').checked){stopFollow128('Live refresh paused.');return}
 if(!teamNote127||temporary||!sd.open){stopFollow128();return}
 const epoch=++followEpoch128;text('svFollowStatus','Checking for team changes…');scheduleFollow128(epoch,0)
};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&$('svFollowTeam').checked)scheduleFollow128(followEpoch128,0)});
async function readNote127(team,signal){const r=await api('team/read',{team},signal);if(r.team!==team||typeof r.user!=='string'||typeof r.note!=='string'||!Number.isSafeInteger(r.revision))throw Error('Update the optional companion server before editing shared notes.');return r}
function compareNote127(r){latestNote127=r;$('svNoteLatest').textContent='Latest revision '+r.revision+' by '+(r.updated_by||'team member')+':\n'+r.note;$('svNoteLatest').hidden=false;$('svReviewLatest').hidden=false;$('svUseLatest').hidden=false;$('svKeepDraft').hidden=false;teamStatus127('New revision available. Your draft is unchanged. Review before saving.')}
button('svRead',()=>runNote127(async(team,active)=>{
 if(teamNote127&&$('svNote').value!==teamNote127.note&&!confirm('Read latest version for comparison? Your unsaved draft will be kept.'))return;
 const r=await readNote127(team);if(!active())return;
 if(teamNote127&&r.user===teamNote127.user&&$('svNote').value!==teamNote127.note){if(r.revision!==teamNote127.revision)compareNote127(r);else teamStatus127('No newer revision. Your draft is unchanged.')}
 else currentNote127(r);
}));
button('svWrite',()=>runNote127(async(team,active)=>{
 if(!teamNote127||teamNote127.team!==team||latestNote127)throw Error('Read or review the latest team note first.');
 const base=teamNote127,note=$('svNote').value;
 if(!confirm('Share this note with team members as revision '+(base.revision+1)+'?'))return;
 try{const r=await api('team/write',{team,user:base.user,revision:base.revision,note});
   if(!active())return;
   if(r.team!==team||r.user!==base.user||r.revision!==base.revision+1)throw Error('Save result could not be verified. Read latest before retrying.');
   teamNote127={...base,note,revision:r.revision,updated_by:r.updated_by};
   teamStatus127('Saved revision '+r.revision+' · '+r.updated_by);text('svStatus','Team note saved.');
 }catch(e){
   if(!active())return;
   const draft=$('svNote').value;
   try{const r=await readNote127(team);if(!active())return;
     if(r.user!==base.user){resetTeamNote127();throw Error('Account changed. Read the team note again.')}
     $('svNote').value=draft;if(r.revision!==base.revision){compareNote127(r);return}
   }catch(readErr){if(active()){teamNote127=null;stopFollow128('Follow paused. Read the note again.');$('svFollowTeam').disabled=true;$('svNote').disabled=false;teamStatus127('Access or connection changed. Save disabled. Copy your draft before closing.')}}
   throw e;
 }
}));
button('svReviewLatest',()=>{if(latestNote127)$('svNoteLatest').scrollIntoView({block:'nearest'})});
button('svUseLatest',()=>{if(latestNote127&&confirm('Replace your unsaved draft with the latest shared revision?'))currentNote127(latestNote127)});
button('svKeepDraft',()=>{if(latestNote127&&teamNote127&&confirm('You have reviewed the latest revision. Keep your current draft and save only when ready?')){const draft=$('svNote').value;currentNote127(latestNote127);$('svNote').value=draft;teamStatus127('Draft kept against revision '+teamNote127.revision+'. Review and save explicitly.')}});
for(let [b,p] of [['svCreate','create'],['svCode','invite'],['svJoin','join'],['svList','list'],['svMembers','members'],['svRemove','remove']])button(b,async()=>{
 if(temporary)throw Error('Exit temporary chat first');
 if(p==='remove'&&!confirm('Remove this member from the team?'))return;
 if((p==='create'||p==='join')&&!canLeaveNote127())return;
 const epoch=noteEpoch127,team=$('svTeam').value;
 let r=await api('team/'+p,{team,invite:$('svInvite').value,member:$('svMember').value});
 if(!sd.open||epoch!==noteEpoch127||team!==$('svTeam').value)return;text('svStatus',JSON.stringify(r,null,2));
 if(p==='create'||p==='join'){resetTeamNote127();$('svTeam').value=r.id;selectedTeam127=r.id;}
});tool('Local models, sync & teams','grid',()=>open('serverDesk'));
// Connected-app read-only public GitHub metadata, no credentials or private repo access.
const gd=dialog('connectedApps','Connected apps','<p>Public GitHub repository lookup. Only the repository name is sent to GitHub. Private OAuth integrations are not configured.</p><input id="ghRepo" placeholder="owner/repository"><button id="ghRun">Look up public repository</button><button id="ghUse">Insert metadata into chat</button><pre id="ghResult" data-result></pre>');let gh='';button('ghRun',async()=>{let repo=$('ghRepo').value.trim();if(!/^[\w.-]+\/[\w.-]+$/.test(repo))throw Error('Use owner/repository');if(!confirm('Send repository name to GitHub public API?'))return;let r=await fetch('https://api.github.com/repos/'+repo,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('GitHub HTTP '+r.status);let v=await r.json();gh=JSON.stringify({name:v.full_name,description:v.description,url:v.html_url,stars:v.stargazers_count,language:v.language,updated:v.updated_at},null,2);text('ghResult',gh)});button('ghUse',()=>{if(!gh)throw Error('Look up a repository first');gd.close();draft('Analyze this public repository metadata:\n'+gh)});tool('Connected apps','globe',()=>open('connectedApps'));
// Public repository browser, pinned to a single commit for stable source links.
const repoUI=add('section','',gd);repoUI.id='repo73Browser'
add('h3','Browse public source code',repoUI)
add('p','Choose a public repository above, inspect files at one commit, then select up to four text excerpts. No token, private access, execution or edits.',repoUI)
const repoButton=(label,id,fn)=>{const b=add('button',label,repoUI);b.id=id;b.type='button';button(id,fn);return b}
let repo73=null,sha73='',folder73='',selected73=[],view73=null,controller73=null
const repoStatus=add('p','',repoUI);repoStatus.id='repo73Status';repoStatus.setAttribute('role','status')
const repoRows=add('div','',repoUI);repoRows.id='repo73Rows'
const repoPreview=add('pre','',repoUI);repoPreview.id='repo73Preview'
const repoSelection=add('div','',repoUI);repoSelection.id='repo73Selection'
const repoQuestion=add('textarea','',repoUI);repoQuestion.id='repo73Question';repoQuestion.placeholder='What should Nox analyze?';repoQuestion.maxLength=500
function selections73(){
 repoSelection.replaceChildren();add('p',selected73.length+' / 4 selected files',repoSelection)
 for(const f of selected73){const row=add('div','',repoSelection);add('span',f.path,row);action(row,'Remove',()=>{selected73=selected73.filter(v=>v.path!==f.path);selections73()})}
}
async function run73(fn){
 if(controller73)return;const c=controller73=new AbortController(),timer=setTimeout(()=>c.abort(),20000)
 const get=async suffix=>{const r=await fetch('https://api.github.com/repos/'+repo73+suffix,{signal:c.signal,credentials:'omit',headers:{Accept:'application/vnd.github+json'}});if(!r.ok)throw Error('GitHub HTTP '+r.status+(r.status===403||r.status===429?' · public API rate limit or access restriction':''));return r.json()}
 try{await fn(get,c.signal)}catch(e){if(gd.open)repoStatus.textContent=c.signal.aborted?'Request cancelled or timed out.':e.message}finally{clearTimeout(timer);controller73=null}
}
async function directory73(p='',provided){
 if(!sha73)throw Error('Browse a repository first.')
 const load=async(get,signal)=>{
  view73=null;repoPreview.replaceChildren();repoStatus.textContent='Loading directory…';const data=await get('/contents'+(p?'/'+NoxRepo73.path(p):'')+'?ref='+sha73)
  signal.throwIfAborted();if(!gd.open)return
  folder73=p;view73=null;repoPreview.replaceChildren();repoRows.replaceChildren()
  const entries=NoxRepo73.entries(data)
  if(p)action(repoRows,'↑ Parent directory',()=>directory73(p.split('/').slice(0,-1).join('/')))
  for(const f of entries.slice(0,200)){
   const b=action(repoRows,(f.type==='dir'?'Folder · ':'File · ')+f.name,()=>f.type==='dir'?directory73(f.path):read73(f));
   if(f.type==='file'&&f.size>NoxRepo73.maxBytes)b.disabled=true
  }
  repoStatus.textContent=repo73+' @ '+sha73.slice(0,8)+' / '+(p||'root')+' · '+Math.min(entries.length,200)+' listed'+(entries.length>200?' (first 200)':'')
 }
 if(provided)return load(...provided);return run73(load)
}
async function read73(f){
 if(!sha73||f.type!=='file')return
 await run73(async(get,signal)=>{
  view73=null;repoPreview.replaceChildren();repoStatus.textContent='Reading '+f.path+'…';let data=await get('/contents/'+NoxRepo73.path(f.path)+'?ref='+sha73);signal.throwIfAborted();if(!gd.open)return
  let value=NoxRepo73.file(data,f.path);view73={path:f.path,text:value};repoPreview.textContent=value.slice(0,12000)+(value.length>12000?'\n[Preview truncated]':'')
  repoStatus.replaceChildren();add('span','Public file · ',repoStatus);const link=add('a',f.path,repoStatus);link.href=NoxRepo73.permalink(repo73,sha73,f.path);link.target='_blank';link.rel='noopener noreferrer';repoPreview.scrollIntoView({block:'nearest'})
 })
}
repoButton('Browse repository','repo73Open',async()=>{
 if(controller73)return
 const name=NoxRepo73.repository($('ghRepo').value)
 if(!confirm('Read public repository '+name+' from GitHub? No private credentials are used.'))return
 repo73=name;sha73='';folder73='';selected73=[];view73=null;repoPreview.replaceChildren();repoRows.replaceChildren();selections73()
 await run73(async(get,signal)=>{
  repoStatus.textContent='Resolving current public revision…'
  const info=await get('');if(info.private!==false||typeof info.default_branch!=='string')throw Error('Only public repositories are supported.')
  const revision=await get('/commits/'+encodeURIComponent(info.default_branch));if(!NoxRepo73.validSHA(revision.sha))throw Error('No readable revision.')
  signal.throwIfAborted();sha73=revision.sha;await directory73('',[get,signal])
 })
})
repoButton('Cancel request','repo73Stop',()=>controller73?.abort())
repoButton('Add current file to analysis','repo73Add',()=>{
 if(!view73)throw Error('Open a text file first.')
 if(selected73.some(v=>v.path===view73.path))return
 if(selected73.length>=4)throw Error('Select no more than four files.')
 selected73.push(view73);selections73()
})
repoButton('Draft source analysis in chat','repo73Draft',()=>{
 if(temporary||busy||reading||doc||imageRefs35.length)throw Error('Use an idle regular chat without attachments.')
 const request=NoxRepo73.draft(repo73,sha73,selected73,repoQuestion.value)
 if($('q').value&&!confirm('Replace your current draft with the selected excerpts?'))return
 gd.close();draft(request);notice('Review public source excerpts before sending. Only the selected excerpts will be sent to the model.')
})
gd.addEventListener('close',()=>{controller73?.abort();repo73=null;sha73='';view73=null;selected73=[];repoRows.replaceChildren();repoPreview.replaceChildren();repoStatus.replaceChildren();repoQuestion.value='';selections73()})
selections73()
for(const id of ['repo73Open','repo73Stop'])repoUI.insertBefore($(id),repoStatus)
for(const id of ['repo73Selection','repo73Question','repo73Draft'])repoUI.insertBefore($(id),repoRows)
const jd=dialog('scheduledJobs','Scheduled model prompts','<p>Runs on the optional local companion only while its server and configured Ollama model are running, even if this browser tab is closed. No external actions. Missed recurring slots are skipped. Failures stop the series; only the latest result is retained. Pause and edit queued jobs before they start.</p><textarea id="jobPrompt" placeholder="Prompt to run later"></textarea><label>Run at (local device time) <input id="jobAt" type="datetime-local"></label><label>Repeat <select id="jobInterval"><option value="0">Once</option><option value="3600">Hourly</option><option value="86400">Daily (24 hours)</option><option value="604800">Weekly (7 days)</option></select></label><label>Remaining runs (repeat only) <input id="jobCount" type="number" min="1" max="30" value="3"></label><button id="jobCreate">Schedule prompt</button><button id="jobCancelEdit" hidden>Cancel edit</button><button id="jobRefresh">Refresh jobs</button><div id="jobList"></div><p id="jobStatus" data-result role="status"></p>');
let editJob79=null,jobEpoch79=0
function clearJob79(){editJob79=null;$('jobPrompt').value='';$('jobAt').value='';$('jobInterval').value='0';$('jobCount').value='3';$('jobCount').max='30';$('jobCreate').textContent='Schedule prompt';$('jobCancelEdit').hidden=true}
async function jobChange79(j,op,extra={}){try{const a=await api('account/status',{});if(!jd.open)return;await api('jobs/'+op,{space,id:j.id,user:a.user,revision:j.revision,...extra});await jobShow()}catch(e){await jobShow().catch(()=>{});if(jd.open)text('jobStatus',e.message)}}
async function jobShow(){
 const turn=++jobEpoch79;let r=await api('jobs/list',{space});if(!jd.open||turn!==jobEpoch79)return
 $('jobList').replaceChildren();if(!r.jobs.length)add('p','No scheduled prompts.',$('jobList'))
 for(let j of r.jobs){
  let row=add('div','',$('jobList'));row.className='taskRow78';add('p',new Date(j.due*1000).toLocaleString()+' · '+j.state+' · '+j.runs+' attempted, '+j.remaining+' remaining',row);add('p',j.prompt,row)
  if(j.result){add('small','Last attempt result',row);add('pre',j.result,row)}
  if(['queued','paused'].includes(j.state)){
   if(Number.isInteger(j.revision)){
    action(row,'Edit schedule',()=>{editJob79=j;$('jobPrompt').value=j.prompt;$('jobAt').value=localInput78(j.due*1000);$('jobInterval').value=String(j.interval_seconds||0);$('jobCount').value=j.remaining;$('jobCount').max=String(30-j.runs);$('jobCreate').textContent='Save changes';$('jobCancelEdit').hidden=false;$('jobPrompt').focus()})
    if(j.state==='queued')action(row,'Pause job',()=>jobChange79(j,'pause'))
    else action(row,'Resume job',()=>{const due=Math.max(j.due,Math.floor(Date.now()/1000)+10);if(confirm('Resume this local model job at '+new Date(due*1000).toLocaleString()+'? It can run while the companion server is open.'))return jobChange79(j,'resume',{due})})
   }else add('small','Update the local companion to enable schedule editing and pause/resume.',row)
   action(row,'Cancel job',async()=>{if(confirm('Cancel the remaining runs of this job?'))await jobChange79(j,'cancel')})
  }else if(j.state!=='running')action(row,'Delete result',async()=>{if(confirm('Delete this saved prompt and result?'))await jobChange79(j,'delete')})
 }
 text('jobStatus','Updated '+new Date().toLocaleTimeString())
}
button('jobCancelEdit',clearJob79);button('jobRefresh',jobShow)
button('jobCreate',async()=>{
 if(temporary)throw Error('Exit temporary chat first')
 const prompt=$('jobPrompt').value.trim(),due=Math.floor(new Date($('jobAt').value).getTime()/1000),edit=editJob79
 if(!prompt||!Number.isFinite(due))throw Error('Enter prompt and date/time')
 if(edit&&due<Date.now()/1000)throw Error('Choose a future run time for the edited schedule.')
 let a=await api('account/status',{});if(!a.reason_configured&&!edit)throw Error('Configure NOX_REASON_MODEL before scheduling.')
 let interval_seconds=Number($('jobInterval').value),count=interval_seconds?Number($('jobCount').value):1
 if(!Number.isInteger(count)||count<1||count>30-(edit?.runs||0))throw Error('Maximum 30 total attempted and remaining runs.')
 if(!confirm((edit?'Update':'Save')+' this prompt in local account '+a.user+' for '+count+' remaining model run(s)?'))return
 if(edit)await api('jobs/edit',{space,id:edit.id,revision:edit.revision,user:a.user,prompt,due,interval_seconds,count})
 else await api('jobs/create',{space,prompt,due,user:a.user,interval_seconds,count})
 clearJob79();await jobShow()
});tool('Scheduled model prompts','book',()=>{open('scheduledJobs');if(jd.open)jobShow().catch(e=>text('jobStatus',e.message))});jd.addEventListener('close',()=>{jobEpoch79++;$('jobList').replaceChildren();clearJob79();text('jobStatus','')});
})();
