function setupTransfer(){
 const B=NoxBackup,space=business?'Business':'Personal',dialog=$('transfer')
 let pending=[],candidate=null
 const say=t=>$('transferNote').textContent=t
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
 function reset(){
 candidate=null;pending=[];$('backupInput').value='';$('transferList').replaceChildren()
 $('spaceLabel').textContent=space+' · This browser only'
 B.keys.forEach((k,i)=>{
 if(!business&&k==='company')return
 let row=add('label','',$('transferList')),c=add('input','',row);c.type='checkbox';c.value=k;c.checked=true;c.style.width='auto';c.onchange=preview
 add('span',B.labels[i],row)
 })
 preview();say('Saved Space pages, child links, revision history and Trash can be exported here. Temporary chats, model files and unsaved drafts stay out.')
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
 candidate=null;preview()
 try{
 if(f.size>32000000)throw Error('Backup exceeds 32 MB.')
 let raw=await f.text();if(f!==$('backupInput').files[0])return
 candidate=B.validate(JSON.parse(raw),space);preview()
 }catch(e){say(e instanceof SyntaxError?'Unreadable JSON. No changes made.':e.message)}
 }
 $('mergeData').onclick=()=>{
 if(!candidate||!pending.some(e=>e.added))return
 try{
 B.commit(localStorage,pending)
 chats=JSON.parse(localStorage[ns+'nox']||'[]');projects=JSON.parse(localStorage[ns+'projects']||'[]')
 agents=JSON.parse(localStorage[ns+'noxBots']||'[]');shelf=JSON.parse(localStorage[ns+'noxShelf']||'[]')
 if(business)company=JSON.parse(localStorage['biz.company']||'{}')
 if(active.length&&!temporary)active=chats.find(c=>JSON.stringify(c)===JSON.stringify(active))||active
 buttons();render();reset();say('Import complete. Your existing data was kept.')
 }catch(e){say(e.message);$('mergeData').disabled=true}
 }
 dialog.onclose=()=>{candidate=null;pending=[];$('backupInput').value=''}
 if(location.hash==='#backup')show()
}
