const NoxBackup=(()=>{
 const keys=['nox','projects','noxBots','noxShelf','profile','canvas','company','memories','v11.canvasFiles','v11.tasks','space.pages66']
 const labels=['Chats','Projects','Custom assistants','Library entries','Memory','Canvas','Company profile','Saved memories','Canvas files & revisions','Local reminders','Space pages & revisions']
 const str=x=>typeof x==='string',obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 function requireValid(ok){if(!ok)throw Error('Invalid Nox backup. Nothing was imported.')}
 const list=(x,f)=>Array.isArray(x)&&x.every(f)
 const bot=x=>obj(x)&&str(x.name)&&str(x.rules)
 const page=x=>obj(x)&&str(x.name)&&str(x.text)&&(x.page==null||Number.isInteger(x.page))
 const scoped=x=>x.project==null||str(x.project)
 const file=x=>obj(x)&&scoped(x)&&str(x.name)&&(x.pages?list(x.pages,page):str(x.text))
 const link=x=>obj(x)&&str(x.name)&&str(x.url)&&/^https:\/\//i.test(x.url)
 const sitePhotos=x=>obj(x)&&Object.keys(x).length<=6&&Object.entries(x).every(([k,v])=>/^\d{1,4}$/.test(k)&&obj(v)&&str(v.id)&&/^[a-f0-9-]{36}$/i.test(v.id)&&['AI-generated','Upload'].includes(v.source))
 const siteDraft=x=>obj(x)&&str(x.code)&&x.code.length>0&&x.code.length<=100000&&sitePhotos(x.photos)&&Number.isSafeInteger(x.updated)&&x.updated>=0
 // Saved app drafts are bounded plain-text source, never executable on import.
 const appPath107=p=>str(p)&&p.length<=180&&/^([a-z0-9_-]+\/)*[a-z0-9_-][a-z0-9_.-]*\.(?:html|css|js|json|md|txt|svg|ts|jsx|tsx)$/i.test(p)&&!p.includes('..')
 const appSecret107=s=>/github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bsk-[A-Za-z0-9_-]{25,}|\bAKIA[A-Z0-9]{16}\b/i.test(s)
 function appDraft107(x){
  if(!obj(x)||!Array.isArray(x.files)||!x.files.length||x.files.length>30||!Number.isSafeInteger(x.updated)||x.updated<0)return false
  let size=0;const seen=new Set()
  for(const pair of x.files){
   if(!Array.isArray(pair)||pair.length!==2||!appPath107(pair[0])||seen.has(pair[0])||!str(pair[1])||pair[1].length>100000||appSecret107(pair[1]))return false
   seen.add(pair[0]);size+=pair[1].length
  }
  return seen.has('index.html')&&size<=200000
 }
 const msg=(x,i)=>obj(x)&&x.role===(i%2?'assistant':'user')&&str(x.content)&&
 ['project','title','source'].every(k=>x[k]==null||str(x[k]))&&
 (x.sitePhotos75==null||sitePhotos(x.sitePhotos75))&&
 (x.siteDraft90==null||(x.role==='assistant'&&siteDraft(x.siteDraft90)))&&
 (x.appDraft107==null||(x.role==='assistant'&&appDraft107(x.appDraft107)))&&
 (x.branchFrom70==null||str(x.branchFrom70)&&x.branchFrom70.length>0&&x.branchFrom70.length<=120)&&
 (x.branchAt70==null||Number.isSafeInteger(x.branchAt70)&&x.branchAt70>=1)&&(x.bot==null||bot(x.bot))&&(x.sources==null||list(x.sources,link))&&
 (x.refs==null||(obj(x.refs)&&str(x.refs.name)&&(x.refs.rows?list(x.refs.rows,page):str(x.refs.text))))
 const pageTitle66=v=>str(v)&&v.trim().length>0&&v.length<=140
 const pageText66=v=>str(v)&&v.length<=60000
 const time66=v=>Number.isSafeInteger(v)&&v>=0
 function pages66(rows){
 if(!list(rows,p=>obj(p)&&str(p.id)&&p.id.length>0&&p.id.length<=120&&
 (p.parent===null||str(p.parent)&&p.parent.length>0&&p.parent.length<=120)&&
 pageTitle66(p.title)&&pageText66(p.content)&&typeof p.trash==='boolean'&&typeof p.favorite==='boolean'&&time66(p.updated)&&
 list(p.versions,v=>obj(v)&&pageTitle66(v.title)&&pageText66(v.content)&&time66(v.updated))&&p.versions.length<=5)||rows.length>80)return false
 const map=new Map(rows.map(p=>[p.id,p]))
 if(map.size!==rows.length)return false
 for(const p of rows){
  if(!p.trash&&p.parent!==null&&(!map.has(p.parent)||map.get(p.parent).trash))return false
  const visited=new Set([p.id]);let cursor=p
  while(cursor.parent!==null&&map.has(cursor.parent)){
   if(visited.has(cursor.parent))return false
   visited.add(cursor.parent);cursor=map.get(cursor.parent)
  }
 }
 return true
 }
 const validators=[x=>list(x,c=>c.length>0&&c.length%2===0&&list(c,msg)),x=>list(x,str),x=>list(x,bot),x=>list(x,file),str,str,x=>obj(x)&&['name','services','rate'].every(k=>x[k]==null||str(x[k])),x=>list(x,m=>obj(m)&&scoped(m)&&str(m.id)&&str(m.text)&&m.text.length<=400&&str(m.source)&&str(m.created)&&(m.enabled==null||typeof m.enabled==='boolean')),x=>list(x,f=>obj(f)&&str(f.id)&&str(f.name)&&f.name.length<=100&&str(f.text)&&f.text.length<=200000&&list(f.history,h=>obj(h)&&str(h.text)&&h.text.length<=200000&&str(h.time))&&f.history.length<=5)&&x.length<=30,x=>list(x,t=>obj(t)&&str(t.id)&&str(t.title)&&t.title.length<=6000&&Number.isFinite(t.at)&&typeof t.done==='boolean'&&(t.paused==null||typeof t.paused==='boolean')&&(t.repeat==null||['once','daily','weekly'].includes(t.repeat))&&(t.hour==null||Number.isInteger(t.hour)&&t.hour>=0&&t.hour<24)&&(t.minute==null||Number.isInteger(t.minute)&&t.minute>=0&&t.minute<60))&&x.length<=100,pages66]
 function validate(b,space){
 requireValid(obj(b)&&b.format==='nox-workspace'&&b.version===1&&obj(b.data))
 if(b.space!==space)throw Error('Wrong workspace. Switch between Personal and Business before importing.')
 requireValid(Object.keys(b.data).length>0)
 for(let [k,v] of Object.entries(b.data)){
 let i=keys.indexOf(k);requireValid(i>=0&&(i!==6||space==='Business')&&validators[i](v))
 }
 return b
 }
 const prefix=s=>s==='Business'?'biz.':''
 const decode=(k,v)=>['profile','canvas'].includes(k)?v:JSON.parse(v)
 const encode=(k,v)=>['profile','canvas'].includes(k)?v:JSON.stringify(v)
 function capture(storage,space,selection){
 let data={}
 for(let k of selection){
 let v=storage.getItem(prefix(space)+k)
 if(v!==null)data[k]=decode(k,v)
 }
 if(!Object.keys(data).length)throw Error('No saved data in these categories yet.')
 return validate({format:'nox-workspace',version:1,space,created:new Date().toISOString(),data},space)
 }
 function plan(storage,space,b,selection){
 validate(b,space)
 let entries=[]
 for(let [k,v] of Object.entries(b.data)){
 if(!selection.includes(k))continue
 let key=prefix(space)+k,old=storage.getItem(key),next,added=0,skipped=0
 if(Array.isArray(v)){
 let merged=old===null?[]:JSON.parse(old)
 requireValid(validators[keys.indexOf(k)](merged))
 const identity=item=>['memories','v11.canvasFiles','v11.tasks','space.pages66'].includes(k)?item.id:JSON.stringify(item)
 const seen=new Set(merged.map(identity))
 for(let item of v){
 let tag=identity(item)
 if(seen.has(tag)){
  if(k==='space.pages66'&&JSON.stringify(merged.find(p=>p.id===tag))!==JSON.stringify(item))
   throw Error('Space page conflict. An existing page with the same ID has different content or history. No changes were imported; preserve both backups before resolving.')
  skipped++;continue
 }
 seen.add(tag);merged.push(item);added++
 }
 requireValid(validators[keys.indexOf(k)](merged));next=JSON.stringify(merged)
 }else{
 if(old!==null&&old!==''&&old!=='{}'){skipped++;next=old}
 else{next=encode(k,v);added=+(old!==next)}
 }
 entries.push({key,old,next,added,skipped,label:labels[keys.indexOf(k)]})
 }
 return entries
 }
 function commit(storage,entries){
 if(entries.some(e=>storage.getItem(e.key)!==e.old))throw Error('Data changed in another tab. Preview the import again.')
 let done=[]
 try{for(let e of entries)if(e.added){storage.setItem(e.key,e.next);done.push(e)}}
 catch(e){
 for(let v of done.reverse())if(v.old===null)storage.removeItem(v.key);else storage.setItem(v.key,v.old)
 throw Error('Storage write failed. Import rolled back. Check available browser space.')
 }
 }
 return {keys,labels,capture,validate,plan,commit,appDraft107,appPath107,appSecret107}
})()
if(typeof module!=='undefined')module.exports=NoxBackup
