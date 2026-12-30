/* Honest device-local usage counters and scope filters. No prompt content or provider keys. */
;(()=>{
 const by=id=>document.getElementById(id), key=ns+'usage65'
 const kinds=['Local chat','Cloud chat','Image generation','Vision']
 const providers=['Cloud','Groq','Gemini','OpenRouter','Cloudflare','mini','qwen','']
 const day=86400000
 function read(){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?v.filter(x=>Number.isFinite(x.at)&&x.at>=Date.now()-7*day&&kinds.includes(x.kind)&&typeof x.status==='string'&&providers.includes(x.provider)).slice(-500):[]}catch{return []}}
 function record(kind,status,provider){
  if(temporary||!kinds.includes(kind))return
  if(!providers.includes(provider))provider='Cloud'
  try{const rows=read();rows.push({at:Date.now(),kind,status:String(status).slice(0,30),provider});localStorage.setItem(key,JSON.stringify(rows.slice(-500)))}catch{}
 }
 const make=(tag,text='',parent)=>{const e=document.createElement(tag);e.textContent=text;if(parent)parent.append(e);return e}
 const button=(name,fn,parent)=>{const b=make('button',name,parent);b.type='button';b.onclick=fn;return b}
 const box=make('dialog','','');box.id='usageDialog65';box.setAttribute('aria-label','Usage and limits')
 const close=button('Close',()=>box.close(),box);close.className='close'
 make('h2','Usage & limits',box)
 const body=make('div','',box)
 document.body.append(box)
 const control=button('Usage & limits',()=>{by('account').close();renderUsage();box.showModal()},by('account'));control.id='usage65';control.className='item'
 function renderUsage(){
  body.replaceChildren()
  make('p','Device activity only. These are Nox request attempts, not provider billing, tokens or your remaining allowance.',body).className='note65'
  const rows=read(),recent=rows.filter(x=>x.at>=Date.now()-day)
  const summary=make('div','',body);summary.className='usageStats65';
  for(const [value,label] of [[recent.length,'Last 24 hours'],[rows.length,'Last 7 days']]){const card=make('div','',summary);make('strong',String(value),card);make('span',label,card)}
  for(const k of kinds){const n=rows.filter(x=>x.kind===k).length;const row=make('div','',body);row.className='usageRow65';make('span',k,row);make('strong',String(n),row)}
  make('h3','Provider availability',body)
  make('p',cloudAccess?'Cloud account session active. Server/provider rate limits can still apply.':'Cloud session not active. Local AI may be available.',body)
  make('p','Exact free-tier quota, token limits and reset times are controlled by configured providers and are not exposed to Nox. There is no paid fallback configured.',body).className='note65'
  make('h3','Recent attempts',body)
  if(!rows.length)make('p','No recorded attempts on this device yet.',body)
  for(const r of rows.slice(-8).reverse()){const item=make('div','',body);item.className='usageRow65';make('span',r.kind+' · '+r.provider+' · '+r.status,item);make('small',new Date(r.at).toLocaleString(),item)}
  button('Clear device usage history',()=>{if(confirm('Clear these local counters? Your conversations and provider usage are not affected.')){try{localStorage.removeItem(key)}catch{}renderUsage()}},body)
 }
 const style=make('style');style.textContent=`
 .usageStats65{display:flex;gap:8px;margin:12px 0}.usageStats65 div{flex:1;background:var(--panel);border-radius:14px;padding:13px}.usageStats65 strong,.usageStats65 span{display:block}.usageStats65 strong{font-size:24px}.usageStats65 span,.note65{font-size:12px;color:var(--muted)}.usageRow65{display:flex;justify-content:space-between;gap:8px;padding:10px 2px;border-bottom:1px solid var(--line);font-size:13px}.usageRow65 small{font-size:11px;text-align:right;color:var(--muted)}
 #filters65{display:flex;flex-wrap:wrap;gap:4px;margin:5px 0 10px}#filters65 button{width:auto;min-height:30px;border:1px solid var(--line);padding:5px 8px;font-size:12px}#filters65 button[aria-pressed="true"]{background:var(--hover);font-weight:700}
 @media(max-width:700px){#filters65 button{min-height:40px}#usageDialog65[open]{position:fixed;inset:var(--phoneY,0px) 0 auto;width:100%;max-width:none;height:var(--phoneH,100dvh);max-height:none;margin:0;border:0;border-radius:0;overflow:auto;padding:calc(15px + env(safe-area-inset-top)) 16px 24px}}
 `;document.head.append(style)
 const filters=make('div');filters.id='filters65';filters.setAttribute('aria-label','Search filters');by('searchRow').after(filters)
 function search(){
  filters.hidden=by('searchRow').hidden
  for(const b of filters.children)b.setAttribute('aria-pressed',String(b.textContent===searchKind65))
 }
 for(const f of ['All','Chats','Projects','Files','Images','Archived','Pinned'])button(f,()=>{searchKind65=f;search();refreshRows23()},filters)
 new MutationObserver(search).observe(by('searchRow'),{attributes:true,attributeFilter:['hidden']})
 search()
 window.NoxUsage65={record,search}
})()
