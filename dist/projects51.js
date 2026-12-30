// The board is independent of local project folders. No automatic chat uploads.
;(()=>{
 const dialog=add('dialog','',document.body)
 dialog.id='projects51'
 dialog.style.cssText='width:min(94vw,700px);max-height:88dvh;overflow:auto;padding:20px;border-radius:20px'
 const close=add('button','Close',dialog);close.style.float='right'
 add('h2','Shared projects',dialog)
 const note=add('p','',dialog);note.setAttribute('role','status')
 const box=add('div','',dialog)
 let project=null,code='',running=false,epoch=0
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
 const input=(label,multi=false)=>{
  const field=add(multi?'textarea':'input','',box)
  field.setAttribute('aria-label',label);field.placeholder=label;field.autocomplete='off'
  field.style.cssText='box-sizing:border-box;width:100%;margin:8px 0;padding:12px;border:1px solid #8887;border-radius:12px;color:inherit;background:transparent'
  if(multi){field.rows=4;field.maxLength=12000}
  return field
 }
 function reset(){epoch++;code='';running=false;project=null;box.replaceChildren();note.textContent=''}
 close.onclick=()=>dialog.close()
 dialog.onclose=reset
 window.addEventListener('nox:local47',()=>dialog.close())
 async function run(op,data={}){
  if(!cloudAccess||!cloudHost||temporary){home();note.textContent='Sign in to Nox Cloud from a regular chat first.';return}
  const serial=epoch
  note.textContent='Connecting…'
  const body={op,code,revision:project?.revision,...data}
  const r=await fetch('/api/projects',{method:'POST',headers:{'content-type':'application/json','x-nox-project':'51'},body:JSON.stringify(body),signal:AbortSignal.timeout(25000)})
  const p=await r.json().catch(()=>({error:'Invalid project response.'}))
  if(serial!==epoch||!dialog.open)return
  if([401,403,404,410].includes(r.status)){
   home()
   note.textContent=p.error||'This board is unavailable. Check your access.'
   return
  }
  if(!r.ok)throw Error(p.error||'Could not update this project.')
  if(p.removed){home();return}
  code=p.code||body.code
  project=p
  render()
 }
 function home(){
  reset()
  add('p','Create a private board for notes, tasks and selected chat text. Access expires after 90 days. Every participant must sign in to Nox Cloud. Keep your personal code safe. Anyone signed in with that code gets its permissions.',box)
  const name=input('Project name');name.maxLength=80
  button('Create board',()=>run('create',{name:name.value}))
  const key=input('Your project code');key.type='password'
  button('Open board',()=>run('read',{code:key.value.trim()}))
 }
 function render(){
  const draft=box.querySelector('textarea')?.value||''
  box.replaceChildren()
  note.textContent=project.name+' · '+project.role+' · revision '+project.revision+' · expires '+new Date(project.exp).toLocaleDateString()
  button('Refresh',()=>run('read'))
  button('Leave board',home)
  if(project.role==='owner'){
   const details=add('details','',box)
   add('summary','Owner code and members',details)
   add('p','Save this owner code before closing. It cannot be recovered. Share only individual invite codes.',details)
   const reveal=(parent,v)=>{
    const x=add('input','',parent);x.value=v;x.readOnly=true;x.style.width='100%';x.setAttribute('aria-label','Private code');x.onclick=()=>x.select()
    button('Copy code',async()=>{await navigator.clipboard.writeText(v);note.textContent='Code copied. Keep it private.'},parent)
   }
   reveal(details,code)
   if(project.code||project.invite)details.open=true
   if(project.invite){add('p','New invite · copy before refreshing',details);reveal(details,project.invite)}
   const label=input('Member name');details.append(label);label.maxLength=48
   const roles=add('select','',details);roles.setAttribute('aria-label','Member role')
   roles.add(new Option('Viewer','viewer'));roles.add(new Option('Editor','editor'))
   button('Create invite',()=>run('invite',{label:label.value,role:roles.value}),details)
   for(const m of project.members.filter(m=>m.role!=='owner')){
    const row=add('p',m.label+' · '+m.role+' ',details)
    button('Revoke',()=>confirm('Revoke access for '+m.label+'?')&&run('revoke',{member:m.id}),row)
   }
   button('Delete board',()=>confirm('Delete this board for everyone permanently?')&&run('delete'),details)
  }
  if(project.role!=='viewer'){
   const text=input('Write a note or task',true);text.value=draft
   const submit=async kind=>{const value=text.value;text.disabled=true;try{await run('add',{text:value,kind});if(dialog.open&&box.querySelector('textarea'))box.querySelector('textarea').value=''}finally{text.disabled=false}}
   button('Post note',()=>submit('note'))
   button('Add task',()=>submit('task'))
   if(active.length&&!temporary)button('Preview chat text',()=>{
    const value=chatText23(active)
    if(value.length>12000)throw Error('Select a shorter excerpt and paste it into the note.')
    if(!text.value||confirm('Replace your note draft with the current conversation text?'))text.value=value
   })
  }
  for(const v of [...project.items].reverse()){
   const item=add('section','',box)
   item.style.cssText='display:block;position:static;padding:12px 0;border-bottom:1px solid #8884'
   add('small',v.author+' · '+new Date(v.time).toLocaleString(),item)
   const line=add('p',v.text,item);line.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere'
   if(v.kind==='task'){
    if(v.done)line.style.textDecoration='line-through'
    if(project.role!=='viewer')button(v.done?'Reopen':'Mark done',()=>run('toggle',{item:v.id}),item)
    else add('small',v.done?'Done':'Open',item)
   }
  }
 }
 window.openProjects51=()=>{
  if(temporary)return notice('Leave temporary chat first.')
  home();dialog.showModal()
 }
})()
