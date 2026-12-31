/* Browse saved, account-scoped images. No provider request, deletion or raw DB enumeration. */
;(()=>{
 const by=id=>document.getElementById(id),uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
 const make=(tag,text='',parent)=>{const el=document.createElement(tag);el.textContent=text;parent?.append(el);return el}
 const button=(name,fn,parent)=>{const b=make('button',name,parent);b.type='button';b.onclick=fn;return b}
 const D=make('dialog','',document.body);D.id='imageGallery118';D.setAttribute('aria-label','Saved images')
 const head=make('header','',D),heading=make('h2','Saved images',head)
 button('Close',()=>D.close(),head)
 const desc=make('p','Browse images from saved chats in this workspace. Only images available on this browser can be opened or downloaded.',D)
 const controls=make('div','',D);controls.className='galleryControls118'
 const search=make('input','',controls);search.type='search';search.placeholder='Search chat or project';search.setAttribute('aria-label','Search saved images')
 const filter=make('select','',controls);filter.setAttribute('aria-label','Image source')
 for(const [v,label] of [['','All sources'],['Generated','Generated'],['Reference','Reference'],['Website','Website photos']])filter.add(new Option(label,v))
 const create=button('Create an image',()=>{
  if(busy||reading||temporary||attaching||zipping)return
  if(by('q').value.trim()||doc||imageRefs35.length){status.textContent='Your current draft or attachments are still open. Send or clear them first.';return}
  D.close();if(mobile())sidebar(true);draft('Create an image of ')
 },D);create.className='primary'
 const selectBar=make('div','',D);selectBar.className='gallerySelection118'
 const toggleSelect=button('Select images',()=>{selectionMode=!selectionMode;render()},selectBar)
 toggleSelect.setAttribute('aria-pressed','false')
 const zipButton=button('Download selected (.zip)',downloadSelection,selectBar);zipButton.hidden=true
 const attachButton=button('Attach selected as references',attachSelection,selectBar);attachButton.hidden=true
 const selectionText=make('small','',selectBar);selectionText.setAttribute('aria-live','polite');selectionText.hidden=true
 const status=make('p','',D);status.setAttribute('role','status')
 const recovery=make('section','',D);recovery.className='galleryRecovery118';recovery.hidden=true
 const recoveryText=make('p','',recovery)
 button('Open Backup & restore',()=>{
  if(busy||reading||temporary||attaching||zipping)return
  D.close();by('transferButton').click()
 },recovery)
 const grid=make('div','',D);grid.className='galleryGrid118'
 const pager=make('nav','',D);pager.setAttribute('aria-label','Image gallery pages')
 const previous=button('Previous',()=>{page--;render()},pager),next=button('Next',()=>{page++;render()},pager)
 let urls=[],page=0,revision=0,selectionMode=false,zipping=false,attaching=false,unavailable=0
 const selected=new Map()
 const purge=()=>{for(const u of urls)URL.revokeObjectURL(u);urls=[]}
 D.addEventListener('close',()=>{if(!D.open){revision++;purge();grid.replaceChildren();selected.clear();selectionMode=false}})
 const visual=make('dialog','',document.body);visual.id='imageGalleryView118';visual.setAttribute('aria-label','Saved image preview')
 const visualHead=make('header','',visual),visualTitle=make('h2','Image',visualHead)
 button('Close preview',()=>visual.close(),visualHead)
 const full=make('img','',visual);full.alt='Saved image preview';let fullURL=''
 visual.addEventListener('close',()=>{if(visual.open)return;if(fullURL)URL.revokeObjectURL(fullURL);fullURL='';full.removeAttribute('src')})
 function view(blob,item){if(fullURL)URL.revokeObjectURL(fullURL);fullURL=URL.createObjectURL(blob);visualTitle.textContent=item.kind+' image';full.src=fullURL;visual.showModal()}
 function collect(){
  const map=new Map(),priority={Generated:3,Website:2,Reference:1}
  const add=(id,kind,chat,prompt)=>{
   if(typeof id!=='string'||!uuid.test(id))return
   const info=meta(chat),title=String(info.title||info.content||'Saved chat').slice(0,150),project=String(info.project||'').slice(0,100)
   // Distinguish several generated/edit results within the same chat.
   const caption=String(prompt||title).replace(/^\/image\s+/i,'').trim().slice(0,240)||title
   const old=map.get(id)
   if(!old||priority[kind]>priority[old.kind])map.set(id,{id,kind,chat,title,caption,project,archived:!!info.archived})
  }
  for(const chat of chats)for(let i=chat.length-1;i>=0;i--){
   const m=chat[i],prompt=m.role==='user'?m.content:chat[i-1]?.role==='user'?chat[i-1].content:meta(chat).content
   for(const id of Array.isArray(m.imageIds)?m.imageIds:[])add(id,'Generated',chat,prompt)
   add(m.imageId,'Generated',chat,prompt)
   for(const id of Array.isArray(m.imageRefs)?m.imageRefs:[])add(id,'Reference',chat,prompt)
   for(const id of NoxSite75.ids(m))add(id,'Website',chat,prompt)
  }
  return [...map.values()]
 }
 function updateSelection(){
  toggleSelect.setAttribute('aria-pressed',String(selectionMode))
  toggleSelect.textContent=selectionMode?'Cancel selection':'Select images'
  zipButton.hidden=attachButton.hidden=selectionText.hidden=!selectionMode
  const locked=zipping||attaching
  toggleSelect.disabled=locked
  for(const checkbox of grid.querySelectorAll('.galleryPick118 input'))checkbox.disabled=locked
  zipButton.disabled=locked||selected.size===0
  attachButton.disabled=locked||!!referenceProblem([...selected.values()])
  attachButton.textContent=attaching?'Preparing references…':'Attach selected ('+selected.size+') as references'
  zipButton.textContent=zipping?'Preparing ZIP…':'Download selected ('+selected.size+') ZIP'
  selectionText.textContent=selectionMode?selected.size+' selected on this page · '+(referenceProblem([...selected.values()])||'Attachments stay in your draft until you send.')+' Changing search, source or page clears selection.':''
 }
 async function downloadSelection(){
  if(!selectionMode||!selected.size||zipping||attaching||!D.open)return
  const ticket=revision,items=[...selected.values()].slice(0,12)
  zipping=true;updateSelection()
  try{
   const maxMB=mobile()?32:64,files=[];let total=0
   for(const [i,item] of items.entries()){
    const blob=await imageGet32(item.id)
    if(ticket!==revision||!D.open)return
    const ext={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/gif':'gif'}[blob?.type]
    if(!(blob instanceof Blob)||!ext)throw Error('A selected image is no longer available. No ZIP was downloaded.')
    total+=blob.size
    if(total>maxMB*1024*1024)throw Error('Selected images exceed the '+maxMB+' MB export limit. Select fewer images.')
    // Names contain no chat text, prompts, account IDs or original file names.
    files.push([String(i+1).padStart(2,'0')+'-'+item.kind.toLowerCase()+'.'+ext,blob])
   }
   const result=await archive40(files)
   if(ticket!==revision||!D.open)return
   save40('Nox-saved-images.zip',result,'application/zip')
   status.textContent=items.length+' selected images exported locally. Originals unchanged.'
  }catch(e){if(ticket===revision&&D.open)status.textContent=e.message||'Could not prepare image ZIP.'}
  finally{zipping=false;updateSelection()}
 }
 // Keep selected references local and append all-or-nothing; never send to a model.
 function referenceProblem(items){
  if(!items.length)return 'Select images to attach (up to four).'
  if(busy||reading||temporary)return 'Use a regular idle chat to attach references.'
  if(doc)return 'Remove the attached document before adding images.'
  if(items.some(item=>imageRefs35.some(r=>r.id===item.id)))return 'An image is already attached; deselect it.'
  if(items.length+imageRefs35.length>4)return 'Your draft supports up to four reference images total.'
  return ''
 }
 async function attachSelection(){
  if(!selectionMode||attaching||zipping||!D.open)return
  const ticket=revision,items=[...selected.values()],problem=referenceProblem(items)
  if(problem){status.textContent=problem;return}
  const chat=active,workspace=business,project=group,refs=imageRefs35.slice()
  const unchanged=()=>ticket===revision&&D.open&&active===chat&&business===workspace&&group===project&&
   imageRefs35.length===refs.length&&refs.every((r,i)=>imageRefs35[i]===r)&&!referenceProblem(items)
  attaching=true;updateSelection()
  try{
   const additions=[]
   for(const item of items){
    const blob=await imageGet32(item.id)
    if(!unchanged())return
    if(!(blob instanceof Blob)||!/^image\/(png|jpeg|gif|webp)$/.test(blob.type)||!blob.size||blob.size>10000000)
     throw Error('A selected image is unavailable or exceeds 10 MB. No images were attached.')
    const bitmap=await createImageBitmap(blob)
    try{if(bitmap.width*bitmap.height>40000000)throw Error('A selected image exceeds 40 megapixels. No images were attached.')}finally{bitmap.close()}
    if(!unchanged())return
    additions.push({id:item.id,blob,name:item.kind+' image'})
   }
   if(!unchanged())return
   imageRefs35.push(...additions);updateRefs35()
   D.close();if(mobile())sidebar(true);$('q').focus();notice(additions.length+' saved images attached. Your draft is unchanged; send only when ready.')
  }catch(e){if(ticket===revision&&D.open)status.textContent=e.message||'Could not prepare references. No images were attached.'}
  finally{attaching=false;updateSelection()}
 }
 function attach(blob,item){
  if(busy||reading||temporary||attaching||zipping)return
  if(doc){status.textContent='A document is already attached. Remove it before attaching an image.';return}
  if(imageRefs35.some(r=>r.id===item.id)){status.textContent='This image is already attached to your current draft.';return}
  if(imageRefs35.length>=4){status.textContent='Your draft already has four reference images. Remove one first.';return}
  imageRefs35.push({id:item.id,blob,name:item.kind+' image'});updateRefs35()
  D.close();if(mobile())sidebar(true);$('q').focus();notice('Saved image attached. Send only when ready.')
 }
 function adjust(blob){
  if(busy||reading||temporary||attaching||zipping)return
  if(doc||imageRefs35.length){status.textContent='Keep your existing attachments safe: remove them before opening Adjust photo.';return}
  D.close();edit36(blob)
 }
 function openChatFor(item){
  if(attaching||zipping)return
  if(!chats.includes(item.chat)){status.textContent='This chat is no longer saved. Refresh the gallery.';return}
  if(active!==item.chat){
   if(!allowSwitch50())return
   if(!openChat(item.chat))return
   group=meta(item.chat).project||'';archived=!!meta(item.chat).archived;buttons()
  }
  D.close();if(mobile())sidebar(true)
 }
 async function render(){
  const ticket=++revision;purge();grid.replaceChildren();selected.clear();unavailable=0;recovery.hidden=true;updateSelection()
  const q=search.value.trim().toLowerCase(),kind=filter.value,found=collect().filter(x=>(!kind||x.kind===kind)&&(!q||(x.title+' '+x.caption+' '+x.project+' '+x.kind).toLowerCase().includes(q)))
  const size=12,last=Math.max(0,Math.ceil(found.length/size)-1);page=Math.max(0,Math.min(last,page))
  previous.disabled=page===0;next.disabled=page===last
  status.textContent=found.length?found.length+' saved image'+(found.length===1?'':'s')+' · Page '+(page+1)+' of '+(last+1):'No saved images match this view. Create an image or attach a photo in a saved chat.'
  const work=[]
  for(const item of found.slice(page*size,page*size+size)){
   const card=make('section','',grid);card.className='galleryCard118'
   const place=make('div','Loading image…',card);place.className='galleryPhoto118'
   const label=make('strong',item.kind,card);const caption=make('p',item.caption,card);caption.className='galleryTitle118';caption.title=item.caption;make('small',(item.project||'General')+(item.archived?' · Archived':''),card)
   const bar=make('div','',card);bar.className='galleryActions118';button('Open chat',()=>openChatFor(item),bar)
   work.push({item,place,bar,card})
  }
  function missing(){
   if(ticket!==revision||!D.open)return
   unavailable++;recovery.hidden=false
   recoveryText.textContent=unavailable+' image'+(unavailable===1?'':'s')+' on this page unavailable here. Cloud sync transfers chat history, not original photo files. On your previous device, export chats with images; on this device, restore missing originals from that ZIP. Existing files, including unreadable ones, are not overwritten.'
  }
  // Three concurrent reads, bounded page. A changed filter closes old object URLs.
  for(let i=0;i<work.length;i+=3){
   await Promise.all(work.slice(i,i+3).map(async({item,place,bar,card})=>{
    let blob
    try{blob=await imageGet32(item.id)}catch{}
    if(ticket!==revision||!D.open)return
    if(!(blob instanceof Blob)||!/^image\/(png|jpeg|gif|webp)$/.test(blob.type)){place.textContent='Image unavailable on this device';missing();return}
    const u=URL.createObjectURL(blob);urls.push(u)
    place.replaceChildren();const thumb=button('',()=>view(blob,item),place);thumb.setAttribute('aria-label','View '+item.kind.toLowerCase()+' image')
    const img=make('img','',thumb);img.alt=item.kind+' image';img.loading='lazy';img.src=u
    img.onerror=()=>{if(ticket===revision){thumb.remove();place.textContent='Image could not be decoded';missing()}}
    if(selectionMode){
     const selectLabel=make('label','',card);selectLabel.className='galleryPick118'
     const check=make('input','',selectLabel);check.type='checkbox';check.disabled=attaching||zipping;check.setAttribute('aria-label','Select '+item.kind.toLowerCase()+' image: '+item.caption)
     selectLabel.append(document.createTextNode(' Select'))
     check.onchange=()=>{if(ticket!==revision||!D.open||attaching||zipping)return;if(check.checked)selected.set(item.id,item);else selected.delete(item.id);updateSelection()}
    }
    button('Download',()=>downloadImage35(blob,item.id),bar)
    button('Adjust copy',()=>adjust(blob),bar)
    button('Use as reference',()=>attach(blob,item),bar)
   }))
  }
 }
 function open(){
  if(busy||reading)return notice('Finish the current task first.')
  if(temporary)return notice('Leave temporary chat to browse saved images.')
  for(const id of ['lib','imageStudio'])if(by(id)?.open)by(id).close()
  search.value='';filter.value='';page=0;selectionMode=false
  if(!D.open)D.showModal();render()
 }
 search.oninput=filter.onchange=()=>{page=0;render()}
 const launch=button('Saved images',open);launch.id='savedImages118';launch.className='item';by('library').after(launch)
 button('Saved images',open,by('lib'))
 if(by('imageStudio'))button('Saved images',open,by('imageStudio'))
 const style=make('style','',document.head);style.textContent=`
 #imageGallery118,#imageGalleryView118{width:min(900px,94vw);max-height:90dvh;box-sizing:border-box;overflow:auto}
 #imageGallery118 header,#imageGalleryView118 header{position:sticky;top:0;background:var(--card);z-index:2;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:5px 0}
 #imageGallery118 h2,#imageGalleryView118 h2{margin:0;font-size:22px}#imageGallery118 button,#imageGalleryView118 button{min-height:44px;border-radius:10px}
 .galleryControls118{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:8px;margin:8px 0}.galleryControls118 input,.galleryControls118 select{width:100%;min-width:0;min-height:44px;font-size:16px;box-sizing:border-box}
 .galleryRecovery118{border:1px solid var(--line);border-radius:12px;padding:10px;margin:8px 0;background:var(--panel)}.galleryRecovery118 p{margin:0 0 6px;line-height:1.4}.galleryRecovery118 button{border:1px solid var(--line);padding:6px 12px}
 .galleryGrid118{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.galleryCard118{border:1px solid var(--line);border-radius:14px;padding:9px;min-width:0;background:var(--panel)}
 .galleryPhoto118{aspect-ratio:1.25;display:flex;align-items:center;justify-content:center;text-align:center;background:var(--hover);border-radius:9px;overflow:hidden;padding:5px;box-sizing:border-box;color:var(--muted)}
 .galleryPhoto118>button{padding:0;width:100%;height:100%;display:block}.galleryPhoto118 img{width:100%;height:100%;object-fit:contain;display:block}
 .galleryCard118 strong,.galleryCard118 small{display:block;margin:5px 0}.galleryTitle118{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;margin:4px 0;line-height:1.35;min-height:2.7em}
 .gallerySelection118{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.gallerySelection118 button{border:1px solid var(--line);padding:7px 12px}.gallerySelection118 button[aria-pressed=true]{background:var(--hover)}.gallerySelection118 small{flex-basis:100%;color:var(--muted)}.galleryPick118{min-height:44px;display:flex;align-items:center;gap:6px;padding:4px 8px;margin-top:5px;border:1px solid var(--line);border-radius:9px}.galleryPick118 input{width:20px;height:20px;accent-color:#1670b8}
 .galleryActions118{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:8px}.galleryActions118 button{border:1px solid var(--line);padding:4px;font-size:12px;white-space:normal}
 #imageGallery118 nav{display:flex;justify-content:space-between;margin-top:12px}#imageGalleryView118 img{max-height:75dvh;max-width:100%;object-fit:contain;display:block;margin:auto}
 @media(max-width:700px){#imageGallery118[open],#imageGalleryView118[open]{position:fixed;inset:var(--phoneY,0px) 0 auto;width:100%;max-width:none;height:var(--phoneH,100dvh);max-height:none;margin:0;border:0;border-radius:0;padding:calc(12px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom))}.galleryGrid118{grid-template-columns:repeat(2,minmax(0,1fr))}.galleryCard118{padding:7px}.galleryActions118 button{font-size:12px;min-height:44px}}
 `
 window.NoxImageGallery118={open}
})()
