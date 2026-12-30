;(()=>{
 const cfg={
  airtable:['Airtable','schema.bases:read','Accessible base names and selected table/field schema only. Select only intended bases when creating your token.','https://airtable.com/create/tokens'],
  dropbox:['Dropbox','files.metadata.read','Read-only file and folder names in selected folders. Use an app-folder token if possible.','https://www.dropbox.com/developers/apps'],
  hubspot:['HubSpot','crm.objects.companies.read','Company names, selected domain, industry, city and country only. Create a private app with only this scope.','https://developers.hubspot.com/docs/guides/apps/private-apps/overview'],
  survey:['SurveyMonkey','surveys_read','Survey names and selected question headings/types only; no responses. Draft tokens may expire; production private apps may require a paid plan. Do not upgrade unless you choose to.','https://developer.surveymonkey.com/']
 }
 const make=(tag,text,parent)=>{const e=document.createElement(tag);e.textContent=text;if(parent)parent.append(e);return e}
 const d=make('dialog','',document.body);d.id='tokens83';d.setAttribute('aria-label','Account plugins')
 const head=make('header','',d);make('h2','Account plugins',head)
 const button=(text,parent,fn)=>{const b=make('button',text,parent);b.type='button';b.onclick=fn;return b}
 const close=button('Close',head,()=>{if(!locked)d.close()})
 make('p','Connect only an account you control. Access tokens stay in an encrypted 30-minute Nox session; tokens never reach the AI model. Metadata can be selected for a draft only if you choose. The app uses only the listed read endpoints. No sending, editing or deletion.',d)
 const list=make('div','',d),status=make('p','',d);status.setAttribute('role','status')
 let locked=false,epoch=0,target=null
 async function call(b){const r=await fetch('/api/connector-tokens',{method:'POST',headers:{'content-type':'application/json','x-nox-connector':'83'},body:JSON.stringify(b),signal:AbortSignal.timeout(20000)});const v=await r.json();if(!r.ok)throw Error(v.error||'Provider unavailable.');return v}
 const disabledBefore=new WeakMap()
 function lock(v){locked=v;for(const e of d.querySelectorAll('button,input')){
  if(v){disabledBefore.set(e,e.disabled);e.disabled=true}
  else if(disabledBefore.has(e)){e.disabled=disabledBefore.get(e);disabledBefore.delete(e)}
 }}
 async function run(fn){if(locked)return;lock(true);try{await fn()}catch(e){status.textContent=e.message}finally{lock(false)}}
 async function browse91(output,id,name,selection=null){
  const result=await call(selection?{op:'inspect',provider:id,selection,confirm:true}:{op:'browse',provider:id})
  output.replaceChildren();make('h4',result.title||'Read-only metadata',output)
  if(result.limited)make('p','Showing a bounded subset; more metadata may exist in the provider.',output)
  if(selection)button('Back to root',output,()=>run(()=>browse91(output,id,name)))
  if(Array.isArray(result.choices)){
   for(const entry of result.choices){
    const row=make('div','',output);make('p',entry.kind+' · '+entry.name,row)
    if(entry.selection)button(({airtable:'Inspect schema: ',dropbox:'Open folder: ',hubspot:'Inspect company: ',survey:'Inspect questions: '}[id])+entry.name,row,()=>run(async()=>{
     if(!confirm('Read selected metadata for '+entry.name+'? No file contents, Airtable records, contact records or survey responses are requested.'))return
     await browse91(output,id,name,entry.selection)
    }))
   }
   window.NoxPlugin85?.render(output,name+' / '+result.title,result.choices.map(e=>e.kind+' · '+e.name),d)
  }else if(Array.isArray(result.items))window.NoxPlugin85?.render(output,name+' / '+result.title,result.items,d)
 }
 async function refresh(){
  const my=++epoch;status.textContent='Checking sessions…';list.replaceChildren()
  const v=await call({op:'status'});if(!d.open||my!==epoch)return
  status.textContent=''
  for(const [id,[name,scope,desc,url]] of Object.entries(cfg)){
   if(target&&id!==target)continue
   const c=v.providers[id],row=make('section','',list);row.className='gitCard82'
   make('h3',name+' · '+(c?.connected?'Connected':'Not connected'),row);make('p',desc,row);make('p','Token scope required: '+scope+'. Nox validates access, not the token’s full granted scope.',row)
   const a=make('a','Open official token setup',row);a.href=url;a.target='_blank';a.rel='noopener noreferrer'
   if(c?.connected){
    make('p','Session expires '+new Date(c.expiresAt).toLocaleTimeString(),row)
    const output=make('div','',row)
    button('View metadata',row,()=>run(async()=>{output.replaceChildren();const result=await call({op:'list',provider:id});make('p','Read-only names',output);window.NoxPlugin85?.render(output,name,result.items,d)}))
    button(({airtable:'Browse base schemas',dropbox:'Browse folders',hubspot:'Browse companies',survey:'Browse surveys'})[id],row,()=>run(()=>browse91(output,id,name)))
    button('Disconnect local session',row,()=>run(async()=>{if(!confirm('Disconnect '+name+' from Nox? Revoke the token in the provider’s settings separately.'))return;await call({op:'disconnect',provider:id});await refresh()}))
   }else{
    const token=make('input','',row);token.type='password';token.autocomplete='off';token.setAttribute('aria-label',name+' access token');token.placeholder='Paste scoped access token inside Nox'
    button('Connect '+name,row,()=>run(async()=>{const t=token.value.trim();if(!t)return; if(!confirm('Connect '+name+' using this token? Nox makes one metadata request to verify permission and discards results until you choose View metadata.'))return;token.value='';await call({op:'connect',provider:id,token:t,confirm:true});await refresh()}))
   }
  }
  if(target)button('View all account plugins',list,()=>{target=null;refresh().catch(e=>status.textContent=e.message)})
 }
 d.addEventListener('cancel',e=>{if(locked)e.preventDefault()})
 d.addEventListener('close',()=>{epoch++;list.replaceChildren();status.textContent='';target=null})
 window.NoxTokens83={open(id=null){if(temporary||business||busy||reading)return notice('Open a regular idle chat to connect account plugins.');if(d.open)return;target=Object.hasOwn(cfg,id)?id:null;d.showModal();refresh().catch(e=>status.textContent=e.message)}}
})()
