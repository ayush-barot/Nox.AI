(()=>{
 const user=window.noxIdentity52
 if(!user)return
 const id=user.account
 const browser=window.localStorage
 // Older image storage was shared by the origin. Freeze a one-time, local
 // ownership index from existing saved references BEFORE any new imports.
 // Shared or unreferenced IDs, and the old unowned background, are never claimed.
 const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
 const accountPattern=/^[a-f0-9]{64}$/
 const migrationKey='nox.image.legacyOwners110'
 const knownAccount=id==='legacy'||accountPattern.test(id)
 let oldOwners=Object.create(null)
 if(knownAccount)try{
  let saved=browser.getItem(migrationKey)
  if(saved===null){
   const owners=Object.create(null)
   function claim(imageId,owner){
    if(typeof imageId!=='string'||!uuid.test(imageId))return
    if(Object.hasOwn(owners,imageId)){if(owners[imageId]!==owner)owners[imageId]=null}
    else owners[imageId]=owner
   }
   for(const key of Object.keys(browser)){
    const match=/^account52:([a-f0-9]{64}):(?:biz\.)?nox$/.exec(key)
    const owner=match?.[1]||(['nox','biz.nox'].includes(key)?'legacy':null)
    if(!owner)continue
    // Do not silently ignore corrupt history when assigning legacy ownership.
    const chats=JSON.parse(browser.getItem(key))
    if(!Array.isArray(chats))throw Error('Legacy reference index unavailable')
    for(const chat of chats){
     if(!Array.isArray(chat))throw Error('Legacy reference index unavailable')
     for(const message of chat){
      claim(message?.imageId,owner)
      for(const list of [message?.imageRefs,message?.imageIds])if(Array.isArray(list))for(const imageId of list)claim(imageId,owner)
      for(const photos of [message?.sitePhotos75,message?.siteDraft90?.photos])if(photos&&typeof photos==='object')for(const photo of Object.values(photos))claim(photo?.id,owner)
     }
    }
   }
   saved=JSON.stringify(owners)
   browser.setItem(migrationKey,saved)
   // Fail closed unless the snapshot was durably written.
   if(browser.getItem(migrationKey)!==saved)throw Error('Legacy reference index unavailable')
  }
  const parsed=JSON.parse(saved)
  if(parsed&&typeof parsed==='object'&&!Array.isArray(parsed))oldOwners=parsed
 }catch{/* Keep old bytes untouched, never guess their owner. */}
 Object.defineProperty(window,'noxLegacyImageAllowed110',{value:imageId=>knownAccount&&typeof imageId==='string'&&uuid.test(imageId)&&Object.hasOwn(oldOwners,imageId)&&oldOwners[imageId]===id})
 // Scope all legacy property-style writes as well as Storage methods.
 function scope(storage){
  const prefix='account52:'+id+':'
  const keys=()=>Object.keys(storage).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length))
  const methods={
   getItem:k=>storage.getItem(prefix+k),setItem:(k,v)=>storage.setItem(prefix+k,v),
   removeItem:k=>storage.removeItem(prefix+k),clear:()=>keys().forEach(k=>storage.removeItem(prefix+k)),
   key:i=>keys()[i]??null
  }
  return new Proxy(Object.create(null),{
   get(_,k){if(typeof k!=='string')return undefined
    if(k==='length')return keys().length
    return Object.hasOwn(methods,k)?methods[k]:storage.getItem(prefix+k)??undefined},
   set(_,k,v){methods.setItem(k,v);return true},
   deleteProperty(_,k){methods.removeItem(k);return true},
   ownKeys:keys,has:(_,k)=>Object.hasOwn(methods,k)||keys().includes(k),
   getOwnPropertyDescriptor(_,k){if(keys().includes(k))return {configurable:true,enumerable:true,writable:true,value:methods.getItem(k)}}
  })
 }
 if(id!=='legacy'){
  if(!/^[a-f0-9]{64}$/.test(id))return location.replace('/')
  for(const key of ['localStorage','sessionStorage'])Object.defineProperty(window,key,{value:scope(window[key]),configurable:true})
 }
 const lock=()=>{document.documentElement.style.visibility='hidden';location.replace('/')}
 window.addEventListener('storage',e=>{if(e.key==='nox.active52'&&e.newValue!==id)lock()})
 window.addEventListener('pageshow',e=>{if(e.persisted)lock()})
 window.noxLogout52=async()=>{
  const r=await fetch('/api/auth/sign-out',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})
  if(!r.ok&&id!=='legacy')throw Error('Sign-out failed')
  const end=await fetch('/api/chat',{method:'POST',headers:{'x-nox-session-action':'logout'}})
  if(!end.ok)throw Error('Sign-out failed')
  browser.setItem('nox.active52','signed-out')
  lock()
 }
})()
