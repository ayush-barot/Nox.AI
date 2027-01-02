/* Device-local privacy overview. Reads an explicit allowlist, never contents,
   credentials, other accounts, provider tokens, or browser-wide quota. */
;(()=>{
 const by=id=>document.getElementById(id)
 const make=(tag,text='',parent)=>{const e=document.createElement(tag);e.textContent=text;if(parent)parent.append(e);return e}
 const button=(name,fn,parent)=>{const b=make('button',name,parent);b.type='button';b.onclick=fn;return b}
 const size=text=>new TextEncoder().encode(text).length
 const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KiB':(n/1048576).toFixed(2)+' MiB'
 function summarize(store,key,name,kind='json'){
  try{
   const value=store.getItem(key)
   if(value===null)return {name,count:0,bytes:0}
   if(kind==='text')return {name,count:value.length?1:0,bytes:size(value)}
   const parsed=JSON.parse(value)
   if(kind==='object'&&parsed&&typeof parsed==='object'&&!Array.isArray(parsed))return {name,count:Object.keys(parsed).length?1:0,bytes:size(value)}
   if(!Array.isArray(parsed))return {name,count:null,bytes:size(value),status:'Unreadable'}
   return {name,count:parsed.length,bytes:size(value)}
  }catch{return {name,count:null,bytes:0,status:'Unavailable'}}
 }
 function draftEntries(){
  // Only regular draft slots of this tab and workspace. Temporary text is never in this map.
  return Object.keys(sessionStorage).filter(k=>k.startsWith(draftPrefix67))
 }
 function collect(){
  const categories=NoxBackup.keys.filter(k=>business||k!=='company').map(k=>summarize(localStorage,ns+k,NoxBackup.labels[NoxBackup.keys.indexOf(k)],['profile','canvas'].includes(k)?'text':k==='company'?'object':'json'))
  let drafts={name:'Text drafts in this tab',count:0,bytes:0}
  try{for(const key of draftEntries()){const text=sessionStorage.getItem(key);if(text){drafts.count++;drafts.bytes+=size(text)}}}catch{drafts={name:drafts.name,count:null,bytes:0,status:'Unavailable'}}
  const usage=summarize(localStorage,ns+'usage65','Local usage history'),performance=summarize(localStorage,ns+'performance71','Local timing history')
  let memoryRecall=false;try{memoryRecall=localStorage.getItem(ns+'recall41')==='yes'}catch{}
  return {format:'nox-local-privacy-report',version:1,workspace:business?'Business':'Personal',generatedAt:new Date().toISOString(),
   categories,drafts,usage,performance,backupBytes:categories.reduce((n,r)=>n+r.bytes,0),cloudSession:!!cloudAccess,
   cloudChatEligible:!!(cloudEligible()&&cloudAccess&&cloudConsent),cloudImageConsent:!!refreshImageConsent116(),memoryRecall,temporaryChat:!!temporary}
 }
 const box=make('dialog');box.id='privacyDialog69';box.setAttribute('aria-label','Local data overview')
 const close=button('Close',()=>box.close(),box);close.className='close';make('h2','Local data overview',box)
 const content=make('div','',box);document.body.append(box)
 const control=button('Local data overview',()=>open(),by('account'));control.id='privacy69';control.className='item'
 function open(){if(busy||reading)return notice('Finish the current task before reviewing local data.');if(by('account').open)by('account').close();render();box.showModal()}
 function download(report){
  const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'})
  const link=make('a'),url=URL.createObjectURL(blob);link.href=url;link.download='Nox-local-data-report.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 function clearDrafts(){
  if(busy||reading)return notice('Finish the current task before clearing drafts.')
  if(!confirm('Clear all unsent regular chat text in this tab and workspace, including the current regular draft? Saved chats, attachments, pages and other devices are not changed.'))return
  try{
   if(!temporary){by('q').value='';by('q').oninput();remember()}
   for(const key of draftEntries())sessionStorage.removeItem(key)
   render('Regular drafts cleared in this tab.')
  }catch{render('Could not fully clear local drafts. Review the counts before retrying.')}
 }
 function render(message=''){
  const report=collect();content.replaceChildren()
  make('p',''+report.workspace+' workspace · this browser account only. No content is displayed or included in the report.',content).className='note69'
  const summary=make('div','',content);summary.className='summary69'
  const label=make('div','',summary);make('small','Backup categories · stored text',label);make('strong',fmt(report.backupBytes),label)
  const second=make('div','',summary);make('small','Unsaved text drafts · this tab',second);make('strong',report.drafts.count===null?'Unavailable':String(report.drafts.count),second)
  make('p','Byte counts are UTF-8 text estimates, not browser quota. Images, original uploads, model downloads, session keys and other accounts are excluded.',content).className='note69'
  make('h3','Saved data',content)
  for(const item of [...report.categories,report.drafts,report.usage,report.performance]){
   const row=make('div','',content);row.className='row69';make('span',item.name,row);make('strong',item.status||item.count+' · '+fmt(item.bytes),row)
  }
  make('h3','Cloud and privacy',content)
  make('p',report.cloudSession?'Cloud AI session connected.':'No active cloud AI session.',content)
  make('p',report.temporaryChat?'Temporary chat: regular chat history and draft saving are excluded.':report.cloudChatEligible?'Current chat is eligible for cloud text requests.':'Current chat is not eligible for ordinary cloud text requests.',content)
  make('p','Using cloud AI, images, web research or connected apps can send the needed inputs to their respective providers. Local AI may download model files. Encrypted sync is a separate opt-in setting.',content).className='note69'
  make('p','Remembered Cloudflare image generation and editing permission: '+(report.cloudImageConsent?'on':'off')+'.',content)
  make('p','Permission applies to this browser account only. Revoking blocks further cloud image requests without deleting existing images or local edits. Explicit one-off website photo confirmations and vision consent are separate.',content).className='note69'
  make('p','Matching saved-memory sharing: '+(report.memoryRecall?'enabled by your preference (only when applicable)':'off')+'.',content)
  const lastPhoto=readLastPhotoFailure189();
  if(lastPhoto){make('h3','Last image failure',content);make('p','Available for 24 hours in this browser account only; expired details clear the next time you open this panel. No prompt, photo or account identity is included. Nothing is sent automatically.',content).className='note69';renderPhotoDiagnostic172(content,lastPhoto);button('Clear last image failure',()=>render(clearLastPhotoFailure189()?'Last image failure cleared.':'Could not clear image failure.'),content)}
  const actions=make('div','',content);actions.className='actions69'
  button('Refresh counts',()=>render(),actions)
  button('Download metadata report',()=>download(collect()),actions)
  button('Open Backup & restore',()=>{box.close();by('transferButton').click()},actions)
  button('Manage saved memories',()=>{box.close();by('prefs').click()},actions)
  if(report.cloudImageConsent)button('Revoke cloud image permission',()=>{if(busy||reading){render('Finish the current task before revoking.');return}if(setImageConsent116(false)){imageNoticeText35('');render('Cloud image permission revoked. Existing images unchanged.')}else render('Could not revoke image permission. Review current status and try again.')},actions)
  button('Clear regular drafts in this tab',clearDrafts,actions)
  const status=make('p',message,content);status.setAttribute('role','status')
 }
 const style=make('style')
 style.textContent=`
 .summary69{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0}.summary69 div{padding:12px;background:var(--panel);border:1px solid var(--line);border-radius:12px}.summary69 small,.summary69 strong{display:block}.summary69 strong{font-size:22px}.summary69 small,.note69{color:var(--muted);font-size:12px}.row69{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line);padding:9px 0;font-size:13px}.row69 strong{text-align:right;white-space:nowrap}.actions69{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:12px}.actions69 button{min-height:44px;border:1px solid var(--line);border-radius:11px}.actions69 button:last-child{grid-column:1/-1}
 #privacyDialog69{max-width:min(94vw,620px);max-height:88dvh;overflow:auto}
 @media(max-width:700px){#privacyDialog69[open]{position:fixed;inset:var(--phoneY,0px) 0 auto;width:100%;max-width:none;height:var(--phoneH,100dvh);max-height:none;margin:0;border:0;border-radius:0;overflow:auto;padding:calc(15px + env(safe-area-inset-top)) 16px 24px}}
 `;document.head.append(style)
 window.NoxPrivacy69={collect,open}
})()
