/* Deliberate, local quotation from a reply into the editable composer. */
;(()=>{
 const by=id=>document.getElementById(id),thread=by('thread'),q=by('q')
 const make=(tag,text='',parent)=>{const e=document.createElement(tag);e.textContent=text;parent?.append(e);return e}
 const button=(name,fn,parent)=>{const b=make('button',name,parent);b.type='button';b.onclick=fn;return b}
 const chip=make('div','',q.form);chip.id='quoteSelection118';chip.hidden=true
 const choose=button('Ask about selected text',()=>insert(selected),chip)
 const dismiss=button('Dismiss selection',()=>{selected=null;chip.hidden=true;window.getSelection()?.removeAllRanges()},chip)
 q.form.insertBefore(chip,q)
 const D=make('dialog','',document.body);D.id='quoteExcerpt118';D.setAttribute('aria-label','Quote an answer excerpt')
 const head=make('header','',D);make('h2','Quote an excerpt',head);button('Close',()=>D.close(),head)
 make('p','Select the exact part of this answer to ask about. It will be added to your draft, not sent automatically.',D)
 const area=make('textarea','',D);area.readOnly=true;area.rows=9;area.setAttribute('aria-label','Answer text to quote')
 const status=make('p','',D);status.setAttribute('role','status')
 const addSelected=button('Quote selected text',()=>{if(owner)insert({...owner,text:area.value.slice(area.selectionStart,area.selectionEnd)})},D)
 const addAll=button('Quote entire answer',()=>{if(owner)insert({...owner,text:area.value})},D)
 let selected=null,owner=null
 function valid(c){return !!c&&active===c.chat&&active[c.index]===c.message&&c.message?.role==='assistant'&&!busy&&!reading}
 function insert(c){
  if(!valid(c)){notice('The reply is no longer open. Your draft was kept.');return}
  const text=String(c.text||'').trim()
  if(!text||text.length>2000){
   const msg='Select between 1 and 2,000 characters. Your draft was kept.'
   if(D.open)status.textContent=msg;else notice(msg)
   return
  }
  const prefix='Selected excerpt from a previous answer (quoted context only):\n'
  const quote=prefix+text.split(/\r?\n/).map(line=>'> '+line).join('\n')
  const value=q.value?q.value+'\n\n'+quote:quote+'\n\n'
  if(value.length>q.maxLength){
   const msg='The excerpt plus your draft exceeds 6,000 characters. Shorten the selection or draft.'
   if(D.open)status.textContent=msg;else notice(msg)
   return
  }
  if(D.open)D.close()
  chip.hidden=true;selected=null;window.getSelection()?.removeAllRanges()
  draft(value);q.setSelectionRange(value.length,value.length);notice('Excerpt added. Review your draft before sending.')
 }
 function open(message,index){
  const c={chat:active,message,index}
  if(!valid(c)||typeof message.content!=='string'||!message.content.trim())return
  owner=c;area.value=message.content;area.setSelectionRange(0,0);status.textContent='Select text, or quote the whole answer if it fits.'
  addAll.disabled=area.value.trim().length>2000
  D.showModal();area.focus();area.setSelectionRange(0,0)
 }
 D.addEventListener('close',()=>{if(!D.open){area.value='';owner=null;status.textContent=''}})
 function element(node){return node?.nodeType===Node.ELEMENT_NODE?node:node?.parentElement}
 function selection(){
  if(D.open||busy||reading||document.querySelector('dialog[open]')){selected=null;chip.hidden=true;return}
  const s=window.getSelection()
  if(!s||s.isCollapsed||s.rangeCount!==1){selected=null;chip.hidden=true;return}
  const r=s.getRangeAt(0),a=element(r.startContainer),b=element(r.endContainer)
  const first=a?.closest('.answer44,pre'),last=b?.closest('.answer44,pre')
  const row=a?.closest('[data-turn]'),other=b?.closest('[data-turn]')
  if(!first||!last||!row||row!==other||!thread.contains(row)||first.closest('[data-turn]')!==row||last.closest('[data-turn]')!==row){selected=null;chip.hidden=true;return}
  // Do not quote buttons, other controls, generated artifact cards, or unrelated UI.
  if([...row.querySelectorAll('button,nav,summary,input,textarea')].some(el=>r.intersectsNode(el))){selected=null;chip.hidden=true;return}
  const index=Number(row.dataset.turn),text=s.toString().trim(),c={chat:active,message:active[index],index,text}
  if(!valid(c)||!text||text.length>2000){selected=null;chip.hidden=true;return}
  selected=c;chip.hidden=false
 }
 document.addEventListener('selectionchange',selection)
 // Prevent focus from collapsing the native selection before the explicit click.
 choose.addEventListener('pointerdown',e=>e.preventDefault())
 dismiss.addEventListener('pointerdown',e=>e.preventDefault())
 new MutationObserver(()=>{if(selected){selected=null;chip.hidden=true}}).observe(thread,{childList:true})
 const style=make('style','',document.head);style.textContent=`
 #quoteSelection118:not([hidden]){display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 4px;margin:3px 0;border-bottom:1px solid var(--line)}
 #quoteSelection118 button{min-height:44px;font-size:13px;border:1px solid var(--line);padding:6px 10px;border-radius:10px}#quoteSelection118[hidden]{display:none!important}
 #quoteExcerpt118{width:min(640px,94vw);max-height:90dvh;box-sizing:border-box;overflow:auto}#quoteExcerpt118 header{display:flex;align-items:center;justify-content:space-between;gap:8px}
 #quoteExcerpt118 textarea{width:100%;font-size:16px;box-sizing:border-box;min-height:160px;resize:vertical}#quoteExcerpt118 button{min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:10px;margin:4px}
 @media(max-width:700px){#quoteExcerpt118[open]{position:fixed;inset:var(--phoneY,0px) 0 auto;width:100%;height:var(--phoneH,100dvh);max-width:none;max-height:none;margin:0;border:0;border-radius:0;padding:calc(12px + env(safe-area-inset-top)) 12px calc(14px + env(safe-area-inset-bottom))}}
 `
 window.NoxQuote118={open}
})()
