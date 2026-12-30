(()=>{
 const user=window.noxIdentity52
 if(!user)return
 const id=user.account
 const browser=window.localStorage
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
