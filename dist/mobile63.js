/* Mobile navigation: uses local account-scoped preferences and original feature routes. */
;(()=>{
 const by=id=>document.getElementById(id), mq=matchMedia('(max-width:700px)')
 const paths={
 Home:'M3 10.5 12 3l9 7.5V21h-6v-7H9v7H3z',
 Dot:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-3 8h.01m6 0h.01M9 15q3 2 6 0',
 More:'M7 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm10 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM7 13a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm10 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
 Projects:'M3 6h7l2 2h9v13H3z', Space:'M3 3h18v18H3zM3 9h18M9 9v12',
 Plugins:'M8 3v5M16 3v5M5 8h14v4a7 7 0 0 1-7 7v3', Library:'M4 3h4v18H4zM10 3h4v18h-4zM16 4l4-1 4 17-4 1z',
 Canvas:'M4 3h16v18H4zM8 9h8m-8 4h6m-6 4h4', Models:'M12 3l9 5v8l-9 5-9-5V8zM3 8l9 5 9-5m-9 5v8',
 Images:'M3 4h18v16H3zM3 16l6-6 4 4 3-3 5 5M16 8h.01',
 Settings:'M12 3v3m0 12v3M3 12h3m12 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
 Search:'M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12 6 6',
 Scheduled:'M4 6h16v15H4zM8 3v6m8-6v6M4 11h16',
 Research:'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 0v16M3 11h16',
 Sites:'M3 5h18v14H3zM3 9h18m-10 4-3 2 3 2m2-4 3 2-3 2'
 }
 const tools=[
 ['Projects','projects','Your project folders and chats'],['Space','spaceBtn21','Files, workspaces and projects'],
 ['Plugins','pluginsBtn21','Discover tools and skills'],['Library','library','Saved files and excerpts'],
 ['Canvas','canvas','Edit text and HTML'],['Models','refresh','Manage available models'],['Images',null,'Create an image in chat'],
 ['Search','searchToggle','Find chats, projects and files'],['Scheduled',null,'Tasks and reminders'],
 ['Research',null,'Explore research tools'],['Sites',null,'Private app previews'],['Settings','settings','Account and preferences']
 ]
 const available=new Set(tools.map(t=>t[0])),key=ns+'mobileTabs63',layoutKey=ns+'mobileLayout63'
 let pins=['Projects'],classic=false
 try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(saved))pins=[...new Set(saved.filter(v=>available.has(v)))].slice(0,2);classic=localStorage.getItem(layoutKey)==='classic'}catch{}
 function persist(){try{localStorage.setItem(key,JSON.stringify(pins));localStorage.setItem(layoutKey,classic?'classic':'modern')}catch{notice('Could not save navigation preferences.')}}
 const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls||'';if(text)n.textContent=text;return n}
 const svg=name=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');const p=document.createElementNS(s.namespaceURI,'path');p.setAttribute('d',paths[name]||paths.More);p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.75');p.setAttribute('stroke-linejoin','round');p.setAttribute('stroke-linecap','round');s.append(p);return s}
 const button=(name,fn,cls='')=>{const b=el('button',cls);b.type='button';b.onclick=fn;b.setAttribute('aria-label',name);return b}
 const style=el('style');style.textContent=`
 #tabbar63,#more63,#modern63{display:none}
 @media(max-width:700px){
 #tabbar63:not([hidden]){display:flex;flex:none;order:9;width:100%;align-items:center;justify-content:space-around;padding:5px 5px 2px;margin:0!important;min-height:55px;gap:4px;border-top:1px solid var(--line);background:var(--panel);z-index:2}
 #tabbar63 button{display:flex;min-width:44px;min-height:44px;flex:1;max-width:100px;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:13px;padding:3px 2px;color:var(--muted);font:600 11px system-ui}
 #tabbar63 button[aria-current="page"]{color:inherit;background:var(--hover)} #tabbar63 button:focus-visible,#more63 button:focus-visible{outline:2px solid #0a99ee;outline-offset:2px}
 #tabbar63 svg,#more63 svg{width:22px;height:22px;flex:none}
 html.phoneTyping #tabbar63{display:none!important}
 body:has(#side:not([hidden])) #tabbar63{display:none!important}
 #more63[open]{display:flex;flex-direction:column;inset:var(--phoneY,0) 0 auto;position:fixed;box-sizing:border-box;width:100vw;height:var(--phoneH,100dvh);max-width:none;max-height:none;border:none;border-radius:0;margin:0;padding:calc(8px + env(safe-area-inset-top)) 16px calc(14px + env(safe-area-inset-bottom));background:var(--panel);color:inherit;overflow:auto}
 .moreHead63{display:flex;align-items:center;justify-content:space-between;gap:10px;position:sticky;top:0;background:inherit;z-index:1;min-height:50px}
 .moreHead63 h2{margin:0;font-size:22px}.moreHead63 button{min-height:44px;min-width:44px}
 .moreGrid63{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
 .moreTile63{display:flex;flex-direction:column;min-width:0;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px}
 .moreTile63 button.open63{display:flex;align-items:flex-start;flex-direction:column;text-align:left;gap:7px;min-height:80px;white-space:normal;width:100%;padding:3px}
 .moreTile63 strong{font-size:15px}.moreTile63 small{color:var(--muted);line-height:1.3;font-size:12px}.moreTile63 .pin63{margin-top:auto;min-height:44px;border-top:1px solid var(--line);border-radius:0;color:inherit;font-size:12px}
 #more63 .note63{font-size:12px;color:var(--muted);margin:10px 0}#classic63,#modern63{display:block;min-height:44px;margin:10px 0}
 body:has(#tabbar63:not([hidden])) #jump56{margin-bottom:57px}html:has(#q:focus) #jump56{margin-bottom:0!important}
 }
 @media(prefers-reduced-motion:reduce){#tabbar63 *,#more63 *{animation:none!important;transition:none!important}}
 `;document.head.append(style)
 const nav=el('nav');nav.id='tabbar63';nav.setAttribute('aria-label','Mobile navigation');nav.hidden=true;document.querySelector('main').append(nav)
 const sheet=el('dialog');sheet.id='more63';sheet.setAttribute('aria-label','More');document.body.append(sheet)
 const head=el('div','moreHead63'),h=el('h2','','More'),close=button('Close More',()=>sheet.close());close.textContent='Close';head.append(h,close)
 const intro=el('p','note63','Choose a tool or pin up to two to your bottom bar. Hold a tab to unpin it.');const grid=el('div','moreGrid63')
 const classicButton=button('Switch to classic navigation',()=>{classic=!classic;persist();render();sheet.close()});classicButton.id='classic63'
 sheet.append(head,intro,grid,classicButton)
 const restore=button('Switch to modern mobile navigation',()=>{classic=false;persist();sidebar(true);render()});restore.id='modern63';restore.textContent='Use modern mobile navigation';by('more21').after(restore)
 function toggle(name){
  if(pins.includes(name))pins=pins.filter(x=>x!==name)
  else if(pins.length>=2){intro.replaceChildren(document.createTextNode('Replace a pinned shortcut with '+name+': '));for(const old of pins){const replace=button('Replace '+old+' with '+name,()=>{pins=pins.map(p=>p===old?name:p);persist();render();tiles()});replace.textContent=old;intro.append(replace)}const cancel=button('Cancel replacement',tiles);cancel.textContent='Cancel';intro.append(cancel);return}
  else pins.push(name)
  persist();render();tiles()
 }
 function open(name){
  if(sheet.open)sheet.close()
  if(name==='Home'){
   if(dot25){if(!allowSwitch50())return;const chat=chats.find(c=>!meta(c).dot25&&!meta(c).archived);openChat(chat||[])}else sidebar(true)
   return
  }
  if(name==='Dot'){by('dot20').click();return}
  if(name==='More'){tiles();sheet.showModal();close.focus();return}
  const t=tools.find(t=>t[0]===name);if(!t)return
  if(name==='Search'){sidebar(false);by('searchToggle').click();return}
  if(t[1]){by(t[1])?.click();return}
  if(name==='Images'){if(!busy&&!reading){sidebar(true);const q=by('q');if(q.value.trim()){notice('Send or clear your existing draft first.');return}draft('Create an image of ') }return}
  const label={Scheduled:'Scheduled',Research:'Deep research',Sites:'Sites'}[name]
  by('more21').click();const target=[...by('moreMobile59').querySelectorAll('button')].find(b=>b.textContent.trim()===label);if(target)target.click()
 }
 function tiles(){
  grid.replaceChildren();intro.textContent='Choose a tool or pin up to two to your bottom bar. Hold a tab to unpin it.';classicButton.textContent=classic?'Use modern mobile navigation':'Use classic sidebar only'
  for(const [name,,desc] of tools){const tile=el('div','moreTile63'),b=button(name,()=>open(name),'open63');b.append(svg(name),el('strong','',name),el('small','',desc));const pin=button((pins.includes(name)?'Unpin ':'Pin ')+name,()=>toggle(name),'pin63');pin.textContent=pins.includes(name)?'Unpin':'Pin to tab bar';tile.append(b,pin);grid.append(tile)}
 }
 function render(){
  nav.hidden=!mq.matches||classic||business;restore.hidden=!mq.matches||!classic
  if(!mq.matches||classic)return
  nav.replaceChildren()
  for(const name of ['Home','Dot',...pins,'More']){
   const b=button(name,()=>open(name));b.append(svg(name),el('span','',name));if(name==='Home'&&!dot25||name==='Dot'&&dot25)b.setAttribute('aria-current','page')
   let timeout,held=false
   if(pins.includes(name)){
    b.oncontextmenu=e=>{e.preventDefault();toggle(name)}
    b.onpointerdown=()=>{held=false;timeout=setTimeout(()=>{held=true;toggle(name)},650)}
    b.onpointerup=b.onpointercancel=b.onpointerleave=()=>clearTimeout(timeout)
    b.onclick=()=>{if(!held)open(name)}
   }
   nav.append(b)
  }
 }
 mq.addEventListener('change',()=>{if(!mq.matches&&sheet.open)sheet.close();render()})
 new MutationObserver(render).observe(document.querySelector('main'),{attributes:true,attributeFilter:['class']})
 render()
})()
