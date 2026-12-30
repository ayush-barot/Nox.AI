/* Saved-chat branch lineage. Comparisons are device-local, never sent to AI. */
;(()=>{
 const by=id=>document.getElementById(id),phone=()=>matchMedia('(max-width:700px)').matches
 const make=(tag,text='',parent)=>{const n=document.createElement(tag);n.textContent=text;if(parent)parent.append(n);return n}
 const btn=(text,fn,parent)=>{const b=make('button',text,parent);b.type='button';b.onclick=fn;return b}
 const title=c=>String(meta(c).title||meta(c).content||'Untitled').slice(0,100)
 const find=id=>id?chats.find(c=>meta(c).chatId===id):null
 const parent=c=>find(meta(c).branchFrom70)
 const children=c=>meta(c).chatId?chats.filter(v=>v!==c&&meta(v).branchFrom70===meta(c).chatId):[]
 const same=(a,b)=>a.role===b.role&&a.content===b.content
 function comparison(a,b){
  let common=0
  while(common<Math.min(a.length,b.length)&&same(a[common],b[common]))common++
  return {common,firstOnly:a.length-common,secondOnly:b.length-common}
 }
 const box=make('dialog');box.id='branches70';box.setAttribute('aria-label','Compare chat branches');document.body.append(box)
 const head=make('header','',box);make('h2','Compare chat branches',head);btn('Close',()=>box.close(),head)
 const body=make('div','',box)
 function navigate(c){
  if(!chats.includes(c)||temporary){box.close();notice('This saved conversation is not available in this workspace.');return}
  if(active===c){box.close();return}
  if(!allowSwitch50())return
  box.close();group=meta(c).project||'';archived=!!meta(c).archived;buttons();openChat(c)
 }
 function lastReply(c){return [...c].reverse().find(v=>v.role==='assistant')?.content||''}
 function clip(text){return text.length>8000?text.slice(0,8000)+'\n[Preview truncated at 8,000 characters]':text||'No assistant reply yet.'}
 function showCompare(a,b){
  if(temporary||!chats.includes(a)||!chats.includes(b)||!(parent(a)===b||parent(b)===a))return notice('The linked branch is no longer available.')
  body.replaceChildren()
  const baseline=parent(a)===b?b:a,branch=baseline===a?b:a,stats=comparison(baseline,branch)
  make('p','Local text comparison only. Attachments and embedded images are not compared. No model request or external data transfer.',body).className='branchNote70'
  const counts=make('div','',body);counts.className='branchStats70'
  for(const [label,value] of [['Shared text-prefix messages',stats.common],['Original remaining',stats.firstOnly],['Branch remaining',stats.secondOnly]]){
   const card=make('div','',counts);make('strong',String(value),card);make('small',label,card)
  }
  const grid=make('div','',body);grid.className='branchCompare70'
  for(const [label,c] of [['Original',baseline],['Branch',branch]]){
   const pane=make('section','',grid);make('h3',label,pane);make('p',title(c),pane);make('small',c.length+' saved messages · latest assistant reply',pane)
   const pre=make('pre',clip(lastReply(c)),pane);pre.setAttribute('aria-label',label+' latest reply')
   btn('Open '+label.toLowerCase(),()=>navigate(c),pane)
  }
  btn('Download comparison',()=>{
   const text=['Nox local branch comparison','Shared text prefix: '+stats.common+' messages','Original: '+title(baseline),clip(lastReply(baseline)),'Branch: '+title(branch),clip(lastReply(branch))].join('\n\n')
   const u=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'})),link=make('a');link.href=u;link.download='Nox-branch-comparison.txt';link.click();setTimeout(()=>URL.revokeObjectURL(u),30000)
  },body)
  if(!box.open)box.showModal()
 }
 function render(){
  by('branchBanner70')?.remove()
  if(temporary||!active.length||!chats.includes(active))return
  const a=active,original=parent(a),related=children(a),hasOrigin=!!meta(a).branchFrom70
  if(!hasOrigin&&!related.length)return
  const banner=make('div','',by('thread'));banner.id='branchBanner70';banner.setAttribute('role','region');banner.setAttribute('aria-label','Conversation branches')
  make('strong','Conversation branches',banner)
  if(hasOrigin){
   make('p',original?'Branched from '+title(original):'Original conversation is no longer on this device.',banner)
   if(original){const controls=make('div','',banner);controls.className='branchButtons70';btn('Open original',()=>navigate(original),controls);btn('Compare original and branch',()=>showCompare(a,original),controls)}
  }
  if(related.length){
   make('p',related.length+' linked '+(related.length===1?'branch':'branches'),banner)
   for(const c of related){const row=make('div','',banner);row.className='branchRow70';make('span',title(c),row);btn('Open branch',()=>navigate(c),row);btn('Compare',()=>showCompare(a,c),row)}
  }
 }
 const style=make('style')
 style.textContent=`
 #branchBanner70{margin:12px 0 6px;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel);font-size:13px;max-width:100%}
 #branchBanner70 p{margin:6px 0;overflow-wrap:anywhere} .branchButtons70,.branchRow70{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
 .branchRow70{padding:8px 0;border-top:1px solid var(--line)}.branchRow70 span{flex:1;min-width:100px;overflow-wrap:anywhere}.branchRow70 button,.branchButtons70 button{min-height:40px;border:1px solid var(--line);border-radius:10px;font-size:12px}
 #branches70{max-width:min(94vw,980px);width:95%;max-height:88dvh;overflow:auto}#branches70 header{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:0}#branches70 header h2{margin:0;font-size:19px}
 .branchNote70{font-size:12px;color:var(--muted)}.branchStats70{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:12px 0}.branchStats70>div{padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}.branchStats70 strong,.branchStats70 small{display:block}.branchStats70 strong{font-size:20px}.branchStats70 small{font-size:11px;color:var(--muted)}
 .branchCompare70{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.branchCompare70 section{padding:12px;border:1px solid var(--line);border-radius:12px;min-width:0}.branchCompare70 h3{margin:0}.branchCompare70 p{overflow-wrap:anywhere}.branchCompare70 pre{font:13px/1.5 system-ui;white-space:pre-wrap;overflow-wrap:anywhere;max-height:38vh;overflow:auto;padding:8px;background:var(--panel);border-radius:8px}
 @media(max-width:700px){#branches70[open]{position:fixed;inset:var(--phoneY,0px) 0 auto;width:100%;height:var(--phoneH,100dvh);max-width:none;max-height:none;margin:0;border:0;border-radius:0;overflow:auto;padding:calc(15px + env(safe-area-inset-top)) 16px 24px}.branchCompare70{grid-template-columns:1fr}.branchCompare70 pre{max-height:30vh}}
 `;document.head.append(style)
 window.NoxBranches70={render,comparison}
 render()
})()
