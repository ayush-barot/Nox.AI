function setupTransfer(){
 const B=NoxBackup,space=business?'Business':'Personal',dialog=$('transfer')
 let pending=[],candidate=null,archive=null,archiveTicket=0,restoring=false
 const say=t=>$('transferNote').textContent=t
 const zipInput=add('input','',dialog);Object.assign(zipInput,{type:'file',hidden:true,accept:'.zip,application/zip'})
 const zipChoose=add('button','Preview Nox chats ZIP',dialog);zipChoose.type='button';zipChoose.onclick=()=>zipInput.click()
 const zipNote=add('p','',dialog);zipNote.setAttribute('aria-live','polite');zipNote.hidden=true
 const zipRestore=add('button','Restore missing ZIP photos',dialog);zipRestore.type='button';zipRestore.hidden=true
 const workspace=()=>!temporary&&!busy&&!reading&&(business?'Business':'Personal')===space
 function zipState(){
  zipNote.hidden=zipRestore.hidden=!archive
  zipRestore.disabled=restoring||!archive||!workspace()
  if(archive){
   const refs=NoxBackupZip116.ids(chats),match=archive.images.filter(x=>refs.has(x.id)).length
   zipNote.textContent=archive.images.length+' photo files in ZIP · '+match+' linked to existing chats. Merge new chat data above before restoring its photos. Existing photo files are never overwritten.'
   zipRestore.disabled=zipRestore.disabled||!match
  }
 }
 function clearZip(){archiveTicket++;archive=null;zipInput.value='';zipState()}
 zipInput.onchange=async()=>{
  const f=zipInput.files[0];if(!f)return
  const ticket=++archiveTicket;archive=null;candidate=null;$('backupInput').value='';preview();zipState()
  say('Reading your Nox ZIP locally…')
  try{
   const parsed=await NoxBackupZip116.read(f,space,mobile())
   if(ticket!==archiveTicket||!dialog.open||!workspace())return
   archive=parsed;candidate=parsed.backup;preview();zipState()
  }catch(e){if(ticket===archiveTicket&&dialog.open)say(e.message||'Invalid ZIP. Nothing was imported.')}
 }
 zipRestore.onclick=async()=>{
  if(!archive||restoring||!workspace()||!dialog.open)return
  const current=archive,ticket=archiveTicket,before=localStorage.getItem(ns+'nox'),refs=NoxBackupZip116.ids(chats),files=current.images.filter(x=>refs.has(x.id))
  const unchanged=()=>ticket===archiveTicket&&archive===current&&dialog.open&&workspace()&&localStorage.getItem(ns+'nox')===before
  restoring=true;zipState();let restored=0,skipped=0
  try{
   for(const {id,blob} of files){
    if(!unchanged())break
    try{
     if(await imageGet32(id)){skipped++;continue}
     const bitmap=await createImageBitmap(blob),pixels=bitmap.width*bitmap.height;bitmap.close()
     if(!pixels||pixels>40000000){skipped++;continue}
     if(!unchanged())break
     const db=await imageDb32()
     try{
      if(!unchanged())break
      await new Promise((ok,fail)=>{const tx=db.transaction('images','readwrite');tx.oncomplete=ok;tx.onabort=fail;tx.onerror=()=>{};tx.objectStore('images').add(blob,id)})
      restored++
     }finally{db.close()}
    }catch{skipped++}
   }
   if(ticket===archiveTicket&&dialog.open)say(restored+' ZIP photos restored · '+skipped+' skipped or unreadable.'+(restored+skipped<files.length?' Restore stopped after workspace changes; reopen the ZIP to continue.':' Reopen the chat or gallery.'))
  }finally{restoring=false;zipState()}
 }
 function selected(){return [...$('transferList').querySelectorAll('input:checked')].map(x=>x.value)}
 function preview(){
 pending=[];$('mergeData').disabled=true;$('importInfo').replaceChildren()
 if(!candidate)return
 try{
 pending=B.plan(localStorage,space,candidate,selected())
 for(let e of pending)add('div',e.label+' · '+e.added+' new · '+e.skipped+' skipped',$('importInfo'))
 $('mergeData').disabled=!pending.some(e=>e.added)
 say($('mergeData').disabled?'Nothing new in the selected categories.':'Review the counts before merging. Existing settings take priority.')
 }catch(e){say(e.message)}
 }
 function reset(keepArchive=false){
 if(!keepArchive)clearZip()
 candidate=null;pending=[];$('backupInput').value='';$('transferList').replaceChildren()
 $('spaceLabel').textContent=space+' · This browser only'
 B.keys.forEach((k,i)=>{
 if(!business&&k==='company')return
 let row=add('label','',$('transferList')),c=add('input','',row);c.type='checkbox';c.value=k;c.checked=true;c.style.width='auto';c.onchange=preview
 add('span',B.labels[i],row)
 })
 preview();zipState();say('Saved Space pages, child links, revision history and Trash can be exported here. Temporary chats, model files and unsaved drafts stay out.')
 }
 function show(){
 if(busy||reading)return notice('Finish the current task before backup.')
 reset();dialog.showModal()
 }
 $('transferButton').onclick=show;$('transferSide').onclick=show
 $('downloadData').onclick=()=>{
 try{
 let b=B.capture(localStorage,space,selected()),url=URL.createObjectURL(new Blob([JSON.stringify(b)],{type:'application/json'}))
 let a=document.createElement('a');a.href=url;a.download='Nox-'+space+'-'+b.created.slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 say('Download requested. Keep this unencrypted JSON private.')
 }catch(e){say(e.message)}
 }
 $('chooseBackup').onclick=()=>$('backupInput').click()
 $('backupInput').onchange=async()=>{
 let f=$('backupInput').files[0];if(!f)return
 clearZip();candidate=null;preview()
 try{
 if(f.size>32000000)throw Error('Backup exceeds 32 MB.')
 let raw=await f.text();if(f!==$('backupInput').files[0])return
 candidate=B.validate(JSON.parse(raw),space);preview()
 }catch(e){say(e instanceof SyntaxError?'Unreadable JSON. No changes made.':e.message)}
 }
 $('mergeData').onclick=()=>{
 if(restoring||!workspace()||!candidate||!pending.some(e=>e.added))return
 try{
 B.commit(localStorage,pending)
 chats=JSON.parse(localStorage[ns+'nox']||'[]');projects=JSON.parse(localStorage[ns+'projects']||'[]')
 agents=JSON.parse(localStorage[ns+'noxBots']||'[]');shelf=JSON.parse(localStorage[ns+'noxShelf']||'[]')
 if(business)company=JSON.parse(localStorage['biz.company']||'{}')
 if(active.length&&!temporary)active=chats.find(c=>JSON.stringify(c)===JSON.stringify(active))||active
 buttons();render();reset(!!archive);say(archive?'Import complete. Restore missing ZIP photos below; existing files are kept.':'Import complete. Your existing data was kept.')
 }catch(e){say(e.message);$('mergeData').disabled=true}
 }
 // A close event is asynchronous. A fast reopen already reset state for the new session.
 dialog.onclose=()=>{if(dialog.open)return;candidate=null;pending=[];$('backupInput').value='';clearZip()}
 if(location.hash==='#backup')show()
}
