// The board is independent of local project folders. No automatic chat uploads.
;(()=>{
 const dialog=add('dialog','',document.body)
 dialog.id='projects51'
 dialog.style.cssText='width:min(94vw,700px);max-height:88dvh;overflow:auto;padding:20px;border-radius:20px'
 const close=add('button','Close',dialog);close.style.float='right'
 add('h2','Shared projects',dialog)
 const note=add('p','',dialog);note.setAttribute('role','status')
 const box=add('div','',dialog)
 let project=null,code='',running=false,epoch=0,request=null,postDraft='',editDraft=null,accountBinding=null
 const button=(title,fn,parent=box)=>{
  const b=add('button',title,parent)
  b.onclick=async()=>{
   if(running)return
   const id=epoch
   try{running=true;b.disabled=true;note.textContent='';await fn()}
   catch(e){if(id===epoch)note.textContent=e.message}
   finally{if(id===epoch){running=false;b.disabled=false}}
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
 function reset(){epoch++;request?.abort();request=null;code='';running=false;project=null;postDraft='';editDraft=null;accountBinding=null;box.replaceChildren();note.textContent=''}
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
  if(r.status===409&&op==='edit'&&editDraft){
   editDraft.conflict=true;editDraft.reviewed=false;render()
   note.textContent='Project changed. Your edit is still here. Review the latest revision before saving.'
   return false
  }
  if(!r.ok)throw Error(p.error||'Could not update this project.')
  if(p.removed){home();return true}
  code=p.code||body.code
  project=p
  if(op==='add')postDraft=''
  if(op==='edit')editDraft=null
  else if(editDraft){
   const item=editedItem()
   if(!item||project.role==='viewer'){editDraft=null}
   else if(project.revision!==editDraft.revision){editDraft.conflict=true;editDraft.reviewed=true}
   else if(op==='read'&&editDraft.conflict)editDraft.reviewed=true
  }
  render()
  if(op==='edit')note.textContent='Note saved · revision '+project.revision
  return true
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
  add('p','Editing from board revision '+editDraft.revision+'. Saves are explicit and checked against the latest board version.',panel)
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
  save.disabled=editDraft.conflict
  button('Cancel edit',()=>{if(editDraft.text===editDraft.base||confirm('Discard this unsaved edit?')){editDraft=null;render()}},panel)
 }
 function render(){
  box.replaceChildren()
  note.textContent=project.name+' · '+project.role+' · revision '+project.revision+' · expires '+new Date(project.exp).toLocaleDateString()+(project.accessMode==='account-v1'?' · Account-bound access':'')
  button('Refresh',()=>run('read'))
  button('Leave board',()=>{if(leave())home()})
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
  }
  for(const v of [...project.items].reverse()){
   const item=add('section','',box)
   item.style.cssText='display:block;position:static;padding:12px 0;border-bottom:1px solid #8884'
   add('small',v.author+' · '+new Date(v.time).toLocaleString(),item)
   if(v.editedBy&&v.editedAt)add('small',' · Edited by '+v.editedBy+' '+new Date(v.editedAt).toLocaleString(),item)
   const line=add('p',v.text,item);line.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
   if(v.kind==='note'&&project.role!=='viewer'){
    button('Edit note',()=>{
     if(editDraft&&editDraft.text!==editDraft.base&&!confirm('Discard your current unsaved edit?'))return
     editDraft={id:v.id,text:v.text,base:v.text,revision:project.revision,conflict:false};render();box.querySelector('#boardEdit129 textarea')?.focus()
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
