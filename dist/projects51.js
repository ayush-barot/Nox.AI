// The board is independent of local project folders. No automatic chat uploads.
;(()=>{
 const dialog=add('dialog','',document.body)
 dialog.id='projects51'
 dialog.style.cssText='width:min(94vw,700px);max-height:88dvh;overflow:auto;padding:20px;border-radius:20px'
 const close=add('button','Close',dialog);close.style.float='right'
 add('h2','Shared projects',dialog)
 const note=add('p','',dialog);note.setAttribute('role','status')
 const box=add('div','',dialog)
 let project=null,code='',running=false,epoch=0,request=null,postDraft='',editDraft=null,historyView=null,accountBinding=null
 let follow=false,followTimer=null,followController=null,followGeneration=0,followMessage='',remoteRevision=null
 const FOLLOW_MS=30000
 const button=(title,fn,parent=box)=>{
  const b=add('button',title,parent)
  b.onclick=async()=>{
   if(running)return
   const id=epoch
   try{running=true;cancelPoll();b.disabled=true;note.textContent='';await fn()}
   catch(e){if(id===epoch)note.textContent=e.message}
   finally{if(id===epoch){running=false;b.disabled=false;schedulePoll()}}
  }
  return b
 }
 const input=(label,multi=false,parent=box)=>{
  const field=add(multi?'textarea':'input','',parent)
  field.setAttribute('aria-label',label);field.placeholder=label;field.autocomplete='off'
  field.style.cssText='box-sizing:border-box;width:100%;margin:8px 0;padding:12px;border:1px solid #8887;border-radius:12px;color:inherit;background:transparent'
  if(multi){field.rows=4;field.maxLength=12000}
  return field
 }
 const changed=()=>!!(postDraft.trim()||(editDraft&&editDraft.text!==editDraft.base))
 const leave=()=>!changed()||confirm('Discard the unsaved project draft?')
 function reset(){epoch++;stopFollow('Follow updates is off.',true);request?.abort();request=null;code='';running=false;project=null;postDraft='';editDraft=null;historyView=null;accountBinding=null;box.replaceChildren();note.textContent=''}
 close.onclick=()=>{if(leave())dialog.close()}
 dialog.addEventListener('cancel',e=>{if(!leave())e.preventDefault()})
 dialog.onclose=()=>{if(!dialog.open)reset()}
 window.addEventListener('nox:local47',()=>{reset();dialog.close()})
 function editedItem(){return editDraft&&project?.items.find(v=>v.id===editDraft.id&&v.kind==='note')}
 async function run(op,data={}){
  if(!cloudAccess||!cloudHost||temporary){home();note.textContent='Sign in to Nox Cloud from a regular chat first.';return false}
  if(accountBinding!==null&&window.noxIdentity52?.account!==accountBinding){home();note.textContent='Account changed. Reopen the board.';return false}
  const serial=epoch,controller=request=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000)
  note.textContent='Connecting…'
  const body={op,code,revision:project?.revision,...(accountBinding?{accountBinding}:{}),...data}
  let r,p
  try{
   r=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json','x-nox-project':'51'},body:JSON.stringify(body),signal:controller.signal})
   p=await r.json().catch(()=>({error:'Invalid project response.'}))
  }finally{clearTimeout(timeout);if(request===controller)request=null}
  if(serial!==epoch||!dialog.open)return false
  if(p.code==='account_changed'||(accountBinding!==null&&window.noxIdentity52?.account!==accountBinding)){home();note.textContent='Account changed. Reopen the board.';return false}
  if([401,403,404,410].includes(r.status)){
   home()
   note.textContent=p.error||'This board is unavailable. Check your access.'
   return false
  }
  if(r.status===409&&p.code==='claim_required'&&op==='read'){
   if(confirm('Claim this invitation for your verified Nox account? Once claimed, another account cannot use the code.'))return run('claim',{code:body.code,confirm:true})
   note.textContent='Invitation not claimed.';return false
  }
  if(r.status===409&&op==='restore'&&historyView){historyView.stale=true;render();note.textContent='Project changed. Reload note history before restoring.';return false}
  if(r.status===409&&op==='edit'&&editDraft){
   editDraft.conflict=true;editDraft.reviewed=false;render()
   note.textContent='Project changed. Your edit is still here. Review the latest revision before saving.'
   return false
  }
  if(!r.ok)throw Error(p.error||'Could not update this project.')
  if(op==='history'){if(!Array.isArray(p.versions)||!p.current||p.item!==data.item||!Number.isSafeInteger(p.revision))throw Error('Invalid note history.');historyView={...p,selected:null};render();return true}
  if(p.removed){home();note.textContent=p.cleanup==='scheduled'?'Board removed. An empty cleanup marker will expire automatically.':p.cleanup==='pending'?'Board removed. Physical cleanup of the empty marker is pending.':'Board deleted.';return true}
  code=p.code||body.code
  project=p
  if(remoteRevision!==null&&project.revision>=remoteRevision)remoteRevision=null
  if(follow)followMessage='Following latest revision '+project.revision+' · checks every 30 seconds.'
  if(op==='add')postDraft=''
  if(op==='restore')historyView=null
  if(op==='edit')editDraft=null
  else if(editDraft){
   const item=editedItem()
   if(!item||project.role==='viewer'){editDraft=null}
   else if(project.revision!==editDraft.revision){editDraft.conflict=true;editDraft.reviewed=true}
   else if(op==='read'&&editDraft.conflict)editDraft.reviewed=true
  }
  render();schedulePoll()
  if(op==='edit')note.textContent='Note saved · revision '+project.revision
  if(op==='restore')note.textContent='Version restored as new revision '+project.revision
  return true
 }
 function cancelPoll(){
  followGeneration++;clearTimeout(followTimer);followTimer=null
  followController?.abort();followController=null
 }
 function stopFollow(message='Follow updates is off.',clearRevision=false){
  cancelPoll();follow=false;if(clearRevision)remoteRevision=null;followMessage=message
 }
 function updateFollow(){
  const field=box.querySelector('#followBoard131'),status=box.querySelector('#followStatus131'),review=box.querySelector('#followReview131')
  if(field)field.checked=follow
  if(status)status.textContent=followMessage||'Follow updates is off.'
  if(review)review.hidden=remoteRevision===null||!project||remoteRevision<=project.revision
  if(editDraft?.conflict){const save=box.querySelector('#saveBoardEdit129');if(save)save.disabled=true}
  if(historyView&&remoteRevision!==null&&remoteRevision>historyView.revision){const restore=box.querySelector('#restoreHistory132');if(restore)restore.disabled=true;const status=box.querySelector('#historyStatus132');if(status)status.textContent='New board revision available. Reload history before restoring.'}
 }
 function schedulePoll(delay=FOLLOW_MS){
  clearTimeout(followTimer);followTimer=null
  if(!follow||!project||!dialog.open||running||followController||document.hidden)return
  const generation=followGeneration
  followTimer=setTimeout(()=>poll(generation),delay)
 }
 function ownerControlsOpen(){return !!box.querySelector('details[open]')}
 function typing(){return !!document.activeElement?.matches('input:not([type=checkbox]),textarea,select')&&box.contains(document.activeElement)}
 async function poll(generation){
  if(generation!==followGeneration||!follow||!project||!dialog.open||running||followController||document.hidden)return
  if(!cloudAccess||!cloudHost||temporary||accountBinding!==window.noxIdentity52?.account&&accountBinding!==null){home();note.textContent='Account or workspace changed. Reopen the board.';return}
  const serial=epoch,starting=project,controller=followController=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000)
  const active=()=>serial===epoch&&generation===followGeneration&&follow&&dialog.open&&project===starting&&!running&&!document.hidden
  async function read(op){
   const r=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json','x-nox-project':'51'},body:JSON.stringify({op,code,...(accountBinding?{accountBinding}:{})}),signal:controller.signal})
   const p=await r.json().catch(()=>({error:'Invalid project response.'}))
   if(!active())return null
   if(p.code==='account_changed'||[401,403,404,410].includes(r.status)||accountBinding!==null&&window.noxIdentity52?.account!==accountBinding){home();note.textContent=p.error||'Project access ended. Reopen the board.';return null}
   if(!r.ok)throw Error(p.error||'Could not check project.')
   return p
  }
  try{
   const status=await read('status');if(!status||!active())return
   if(!Number.isSafeInteger(status.revision)||status.revision<project.revision)throw Error('Invalid project revision')
   if(status.revision>project.revision){
    remoteRevision=status.revision
    followMessage='Revision '+remoteRevision+' available. Review latest; unsaved drafts stay here.'
    if(editDraft){editDraft.conflict=true;editDraft.reviewed=false}
    updateFollow()
    if(!changed()&&!editDraft&&!historyView&&!typing()&&!ownerControlsOpen()&&!project.invite){
     const latest=await read('read')
     if(!latest||!active())return
     if(!Number.isSafeInteger(latest.revision)||latest.revision<remoteRevision||!Array.isArray(latest.items))throw Error('Project changed while checking.')
     // User may have started typing while the read was in flight. Keep their view intact.
     if(!changed()&&!editDraft&&!historyView&&!typing()&&!ownerControlsOpen()&&!project.invite){
      project=latest;remoteRevision=null;followMessage='Following latest revision '+project.revision+' · checks every 30 seconds.';render()
     }
    }
   }else{followMessage='Following latest revision '+project.revision+' · checks every 30 seconds.';updateFollow()}
  }catch(e){if(active()){stopFollow('Follow paused: connection unavailable. Refresh or turn follow on again.');updateFollow()}}
  finally{clearTimeout(timeout);if(followController===controller)followController=null;if(serial===epoch&&generation===followGeneration)schedulePoll()}
 }
 document.addEventListener('visibilitychange',()=>{cancelPoll();if(follow&&!document.hidden)schedulePoll(0)})
 function followPanel(){
  const section=add('section','',box);section.style.cssText='border:1px solid #8884;border-radius:12px;padding:10px;margin:8px 0'
  const label=add('label','',section),field=add('input','',label);field.id='followBoard131';field.type='checkbox';field.checked=follow;field.setAttribute('aria-label','Follow shared project changes')
  add('span',' Follow changes while open and visible (every 30 seconds)',label)
  const status=add('p',followMessage||'Follow updates is off.',section);status.id='followStatus131';status.setAttribute('aria-live','polite')
  const review=button('Review latest board',()=>run('read'),section);review.id='followReview131';review.hidden=remoteRevision===null||remoteRevision<=project.revision
  field.onchange=()=>{if(field.checked){follow=true;followMessage='Checking for updates…';updateFollow();schedulePoll(0)}else{stopFollow('Follow paused.');updateFollow()}}
 }
 function home(){
  reset();accountBinding=window.noxIdentity52?.account||null
  add('p','Create a private board for notes, tasks and selected chat text. Access expires after 90 days. Every participant must sign in to Nox Cloud. Account-bound boards require both the code and the verified account that claimed it. Older code-only boards work as before.',box)
  const name=input('Project name');name.maxLength=80
  const boundLabel=add('label','',box),bound=add('input','',boundLabel);bound.type='checkbox';bound.checked=/^[a-f0-9]{64}$/.test(accountBinding||'');bound.disabled=!bound.checked;bound.setAttribute('aria-label','Bind access to verified account');add('span',' Bind access to verified account (recommended)',boundLabel)
  if(bound.disabled)add('p','Verified sign-in is required for account-bound boards.',box)
  button('Create board',()=>run('create',{name:name.value,accountBound:bound.checked}))
  const key=input('Your project code');key.type='password'
  button('Open board',()=>run('read',{code:key.value.trim()}))
 }
 function editPanel(){
  const item=editedItem();if(!item)return
  const panel=add('section','',box);panel.id='boardEdit129'
  panel.style.cssText='border:1px solid #8886;border-radius:14px;padding:12px;margin:12px 0;overflow-wrap:anywhere'
  add('h3','Edit shared note',panel)
  add('p','Editing from board revision '+editDraft.revision+'. Saves are explicit and checked against the latest board version. Owners and editors can review limited previously saved note text.',panel)
  const field=input('Your note draft',true,panel);field.value=editDraft.text
  field.oninput=()=>{if(editDraft)editDraft.text=field.value}
  if(editDraft.conflict){
   add('p','Your draft has not been overwritten.',panel)
   if(!editDraft.reviewed)button('Review latest revision',()=>run('read'),panel)
   else{
    add('h4','Latest saved note · revision '+project.revision,panel)
    const latest=add('p',item.text,panel);latest.id='boardLatest129';latest.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
    button('Use latest note',()=>{
     if(confirm('Replace your unsaved note draft with the latest saved note?')){
      editDraft={id:item.id,text:item.text,base:item.text,revision:project.revision,conflict:false};render()
     }
    },panel)
    button('Keep my draft',()=>{
     if(confirm('Keep your draft against the reviewed revision? Nothing is saved yet.')){
      editDraft={...editDraft,base:item.text,revision:project.revision,conflict:false,reviewed:false};render()
     }
    },panel)
   }
  }
  const save=button('Save note edit',async()=>{field.disabled=true;try{await run('edit',{item:editDraft.id,text:editDraft.text,revision:editDraft.revision})}finally{field.disabled=false}},panel)
  save.id='saveBoardEdit129';save.disabled=editDraft.conflict
  button('Cancel edit',()=>{if(editDraft.text===editDraft.base||confirm('Discard this unsaved edit?')){editDraft=null;render()}},panel)
 }
 function historyPanel(){
  if(!historyView)return
  const panel=add('section','',box);panel.id='boardHistory132';panel.style.cssText='border:1px solid #8886;border-radius:14px;padding:12px;margin:12px 0;overflow-wrap:anywhere'
  add('h3','Note version history',panel)
  add('p','Up to five prior saved versions, subject to board storage limits. Owners and editors can review these versions.',panel)
  const status=add('p','',panel);status.id='historyStatus132'
  const stale=historyView.stale||project.revision>historyView.revision||remoteRevision!==null&&remoteRevision>historyView.revision
  status.textContent=stale?'New board revision available. Reload history before restoring.':'Reviewed at board revision '+historyView.revision
  add('h4','Current saved note',panel)
  const current=add('p',historyView.current.text,panel);current.id='historyCurrent132';current.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
  button('Reload history',()=>run('history',{item:historyView.item}),panel)
  button('Close history',()=>{historyView=null;render()},panel)
  if(!historyView.versions.length){add('p','No earlier versions saved yet.',panel);return}
  for(const v of historyView.versions)button('Revision '+v.revision+' · '+v.by,()=>{historyView.selected=v.id;render()},panel)
  const selected=historyView.versions.find(v=>v.id===historyView.selected)
  if(!selected)return
  add('h4','Selected prior version · revision '+selected.revision,panel)
  const prior=add('p',selected.text,panel);prior.id='historyPrior132';prior.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
  const restore=button('Restore as new revision',async()=>{
   if(editDraft&&editDraft.text!==editDraft.base)throw Error('Save or cancel your unsaved note edit before restoring.')
   if(historyView.stale||project.revision>historyView.revision||remoteRevision!==null&&remoteRevision>historyView.revision)throw Error('Reload history before restoring.')
   if(confirm('Restore the selected prior text as a new revision? Current text will be kept in version history when space permits.'))await run('restore',{item:historyView.item,version:selected.id,revision:historyView.revision,confirm:true})
  },panel);restore.id='restoreHistory132';restore.disabled=stale||!!(editDraft&&editDraft.text!==editDraft.base)
 }
 function render(){
  box.replaceChildren()
  note.textContent=project.name+' · '+project.role+' · revision '+project.revision+' · expires '+new Date(project.exp).toLocaleDateString()+(project.accessMode==='account-v1'?' · Account-bound access':'')
  button('Refresh',()=>run('read'))
  button('Leave board',()=>{if(leave())home()})
  followPanel()
  if(project.role==='owner'){
   const details=add('details','',box)
   add('summary','Owner code and members',details)
   add('p',project.accessMode==='account-v1'?'Save the owner code before closing. Only your verified account can use it. Invite codes bind to the first verified account that claims them.':'Save this owner code before closing. It cannot be recovered. Share only individual invite codes.',details)
   const reveal=(parent,v)=>{
    const x=add('input','',parent);x.value=v;x.readOnly=true;x.style.width='100%';x.setAttribute('aria-label','Private code');x.onclick=()=>x.select()
    button('Copy code',async()=>{await navigator.clipboard.writeText(v);note.textContent='Code copied. Keep it private.'},parent)
   }
   reveal(details,code)
   if(project.code||project.invite)details.open=true
   if(project.invite){add('p','New invite · copy before refreshing',details);reveal(details,project.invite)}
   const label=input('Member name',false,details);label.maxLength=48
   const roles=add('select','',details);roles.setAttribute('aria-label','Member role')
   roles.add(new Option('Viewer','viewer'));roles.add(new Option('Editor','editor'))
   button('Create invite',()=>run('invite',{label:label.value,role:roles.value}),details)
   for(const m of project.members.filter(m=>m.role!=='owner')){
    const row=add('p',m.label+' · '+m.role+(project.accessMode==='account-v1'?(m.claimed?' · Claimed':' · Awaiting claim'):'')+' ',details)
    button('Revoke',()=>confirm('Revoke access for '+m.label+'?')&&run('revoke',{member:m.id}),row)
   }
   button('Delete board',()=>confirm('Delete this board for everyone permanently?')&&run('delete'),details)
  }
  if(project.role!=='viewer'){
   const text=input('Write a note or task',true);text.value=postDraft;text.oninput=()=>{postDraft=text.value}
   const submit=async kind=>{text.disabled=true;try{await run('add',{text:text.value,kind})}finally{text.disabled=false}}
   button('Post note',()=>submit('note'))
   button('Add task',()=>submit('task'))
   if(active.length&&!temporary)button('Preview chat text',()=>{
    const value=chatText23(active)
    if(value.length>12000)throw Error('Select a shorter excerpt and paste it into the note.')
    if(!text.value||confirm('Replace your note draft with the current conversation text?')){postDraft=value;text.value=value}
   })
   if(editDraft)editPanel()
   if(historyView)historyPanel()
  }
  for(const v of [...project.items].reverse()){
   const item=add('section','',box)
   item.style.cssText='display:block;position:static;padding:12px 0;border-bottom:1px solid #8884'
   add('small',v.author+' · '+new Date(v.time).toLocaleString(),item)
   if(v.editedBy&&v.editedAt)add('small',' · Edited by '+v.editedBy+' '+new Date(v.editedAt).toLocaleString(),item)
   if(Number.isSafeInteger(v.restoredFrom))add('small',' · Restored from revision '+v.restoredFrom,item)
   const line=add('p',v.text,item);line.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
   if(v.kind==='note'&&project.role!=='viewer'){
    button('Version history',()=>run('history',{item:v.id}),item)
    button('Edit note',()=>{
     if(editDraft&&editDraft.text!==editDraft.base&&!confirm('Discard your current unsaved edit?'))return
     editDraft={id:v.id,text:v.text,base:v.text,revision:project.revision,conflict:remoteRevision!==null&&remoteRevision>project.revision,reviewed:false};render();box.querySelector('#boardEdit129 textarea')?.focus()
    },item)
   }
   if(v.kind==='task'){
    if(v.done)line.style.textDecoration='line-through'
    if(project.role!=='viewer')button(v.done?'Reopen':'Mark done',()=>run('toggle',{item:v.id}),item)
    else add('small',v.done?'Done':'Open',item)
   }
  }
 }
 window.openProjects51=()=>{
  if(temporary)return notice('Leave temporary chat first.')
  if(dialog.open)return
  home();dialog.showModal()
 }
})()
