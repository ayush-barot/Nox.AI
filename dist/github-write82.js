/* User-approved GitHub writes. Token and selected files are never sent to chat/model. */
;(()=>{
 const el=(tag,text='',parent)=>{const e=document.createElement(tag);e.textContent=text;if(parent)parent.append(e);return e}
 const d=el('dialog');d.id='githubWrite82';d.setAttribute('aria-label','GitHub commit and push')
 const header=el('header','',d);el('h2','GitHub commit and push',header)
 function button(parent,label,fn){const b=el('button',label,parent);b.type='button';b.onclick=fn;return b}
 const closeButton=button(header,'Close',()=>{if(!busy82)d.close()})
 el('p','Write only to a repository you select using a fine-grained GitHub token with Contents read/write. Review the exact text changes and branch head before pushing. No force push, hidden files, secrets, or deletions. Nox never sends the token or source files to an AI model.',d)
 const setup=el('section','',d);setup.className='gitCard82'
 const repo=el('input','',setup);repo.placeholder='owner/repository';repo.setAttribute('aria-label','Target GitHub repository')
 const token=el('input','',setup);token.type='password';token.autocomplete='off';token.spellcheck=false;token.placeholder='Fine-grained token (github_pat_…)';token.setAttribute('aria-label','GitHub fine-grained token')
 const link=el('a','Create a fine-grained token in GitHub',setup);link.href='https://github.com/settings/personal-access-tokens/new';link.target='_blank';link.rel='noopener noreferrer'
 el('p','Select only the intended repository and grant Contents read/write. Nox keeps an encrypted browser-local session for at most 30 minutes. The token is never saved in browser storage or shown to the model.',setup)
 const connect=button(setup,'Connect selected repository',()=>connect82())
 const current=el('p','',d);current.setAttribute('role','status')
 const disconnect=button(d,'Disconnect local GitHub write session',()=>disconnect82());disconnect.hidden=true
 const editor=el('section','',d);editor.hidden=true;editor.className='gitCard82'
 const target=el('input','',editor);target.placeholder='Existing branch e.g. main';target.setAttribute('aria-label','Branch name')
 const message=el('input','',editor);message.placeholder='Commit message';message.setAttribute('aria-label','Commit message');message.maxLength=240
 const filesBox=el('div','',editor),rows=[]
 const addFile=button(editor,'Add text file',()=>{if(rows.length<4)appendFile82()});addFile.type='button'
 const reviewButton=button(editor,'Review changes',()=>review82())
 const reviewBox=el('section','',d);reviewBox.hidden=true;reviewBox.className='gitCard82'
 const status=el('p','',d);status.setAttribute('role','status')
 document.body.append(d)
 let session82=null,lease82=null,busy82=false,epoch82=0
 function clearReview(){lease82=null;reviewBox.hidden=true;reviewBox.replaceChildren()}
 function appendFile82(path='',content=''){
  const row=el('div','',filesBox);row.className='gitFile82'
  const name=el('input','',row);name.placeholder='Relative path e.g. index.html';name.value=path;name.setAttribute('aria-label','File path')
  const text=el('textarea','',row);text.rows=7;text.maxLength=150000;text.value=content;text.spellcheck=false;text.setAttribute('aria-label','File content')
  const record={row,name,text};rows.push(record)
  name.oninput=text.oninput=clearReview
  button(row,'Remove file',()=>{if(busy82)return;rows.splice(rows.indexOf(record),1);row.remove();clearReview();if(!rows.length)appendFile82();addFile.disabled=rows.length>=4})
  addFile.disabled=rows.length>=4
 }
 target.oninput=message.oninput=clearReview
 async function api(b){
  const r=await fetch('/api/github-write',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','x-nox-github-write':'82'},body:JSON.stringify(b),signal:AbortSignal.timeout(65000)})
  let v;try{v=await r.json()}catch{throw Error('GitHub write endpoint unavailable.')}
  if(!r.ok)throw Error(v.error||'GitHub request failed.')
  return v
 }
 function lock(value){busy82=value;for(const b of [connect,disconnect,reviewButton,addFile,closeButton])b.disabled=value||(b===addFile&&rows.length>=4);for(const x of [repo,token,target,message,...rows.flatMap(r=>[r.name,r.text])])x.disabled=value}
 function showSession(v){
  session82=v.connected?v:null
  setup.hidden=!!session82;editor.hidden=!session82;disconnect.hidden=!session82
  current.textContent=session82?session82.login+' · '+session82.repo+' · expires '+new Date(session82.expiresAt).toLocaleTimeString():'Not connected. Connect a selected repository to start.'
  if(session82&&!target.value)target.value=session82.defaultBranch||''
 }
 async function refresh82(){
  const epoch=++epoch82;try{const v=await api({op:'status'});if(d.open&&epoch===epoch82)showSession(v)}catch(e){if(d.open&&epoch===epoch82)status.textContent=e.message}
 }
 async function connect82(){
  if(busy82)return
  const secret=token.value.trim(),name=repo.value.trim()
  if(!name||!secret)return status.textContent='Enter the repository and fine-grained token.'
  if(!confirm('Authorize this temporary GitHub connection for '+name+'? No changes are made until you review and confirm a push.'))return
  token.value='';lock(true);status.textContent='Checking repository access…';const epoch=epoch82
  try{const v=await api({op:'connect',repo:name,token:secret});if(d.open&&epoch===epoch82){showSession(v);status.textContent='Connected. GitHub still enforces token permissions and branch protection on push.'}}catch(e){if(d.open&&epoch===epoch82)status.textContent=e.message}finally{token.value='';lock(false)}
 }
 async function disconnect82(){
  if(busy82||!confirm('Disconnect the temporary GitHub session? To revoke the token, use GitHub settings.'))return
  lock(true);clearReview()
  try{await api({op:'disconnect'});showSession({connected:false});status.textContent='Disconnected locally. Token revocation is managed in GitHub.'}catch(e){status.textContent=e.message}finally{lock(false)}
 }
 function request82(){return {branch:target.value.trim(),message:message.value.trim(),files:rows.map(r=>({path:r.name.value.trim(),content:r.text.value}))}}
 async function review82(){
  if(busy82||!session82)return
  clearReview();lock(true);status.textContent='Reading selected files and current branch head…';const epoch=epoch82
  const data=request82()
  try{
   const v=await api({op:'review',...data});if(!d.open||epoch!==epoch82)return
   lease82={review:v.review,data,expected:v.expected,repo:v.repo,branch:v.branch,expiresAt:v.expiresAt}
   reviewBox.hidden=false;el('h3','Review before push',reviewBox);el('p',v.repo+' · '+v.branch+' · expected HEAD '+v.expected.slice(0,12),reviewBox)
   el('p',data.message,reviewBox)
   for(const f of v.files){
    const detail=el('details','',reviewBox);detail.open=v.files.length===1;el('summary',f.kind+' · '+f.path,detail)
    el('h4','Before (current branch)',detail);el('pre',f.previous===null?'New file':f.previous,detail)
    el('h4','After (your proposed text)',detail);el('pre',data.files.find(x=>x.path===f.path).content,detail)
   }
   const agree=el('label','',reviewBox),check=el('input','',agree);check.type='checkbox';check.setAttribute('aria-label','I reviewed these exact files and branch');el('span','I reviewed these exact file contents and branch.',agree)
   const push=button(reviewBox,'Commit & push',()=>push82(check,push));push.disabled=true;check.onchange=()=>push.disabled=!check.checked
   reviewBox.scrollIntoView({block:'start'});status.textContent='Review expires in five minutes.'
  }catch(e){if(d.open&&epoch===epoch82)status.textContent=e.message}finally{lock(false)}
 }
 async function push82(check,push){
  if(busy82||!check.checked||!lease82)return
  const lease=lease82
  if(!confirm('Commit and push these reviewed files to '+lease.repo+' on '+lease.branch+'? This modifies that existing branch without force push; GitHub may trigger its configured workflows.'))return
  lock(true);push.disabled=true;status.textContent='Creating commit and updating the reviewed branch…'
  try{
   const v=await api({op:'commit',...lease.data,review:lease.review,confirm:true})
   if(!v.pushed)throw Error('Push was not confirmed. Check the branch.')
   clearReview();status.replaceChildren();el('strong','Pushed '+v.sha.slice(0,8)+' · '+v.repo+' · '+v.branch+' ',status)
   const a=el('a','View GitHub commit',status);a.href=v.url;a.target='_blank';a.rel='noopener noreferrer'
  }catch(e){clearReview();status.textContent=e.message+' Review again before attempting another push.'}finally{lock(false)}
 }
 d.addEventListener('cancel',e=>{if(busy82)e.preventDefault()})
 d.addEventListener('close',()=>{epoch82++;token.value='';clearReview();status.textContent='';repo.value='';target.value='';message.value='';filesBox.replaceChildren();rows.length=0;appendFile82()})
 appendFile82()
 async function open82(item){
  if(temporary||business||busy||reading)return notice('Open an idle regular chat to use GitHub commit and push.')
  if(d.open)return
  d.showModal();await refresh82()
  if(!item?.code||!d.open)return
  try{
   const rendered=await NoxSite75.inline(item.code,item.reply?.sitePhotos75)
   if(!d.open)return
   if(new TextEncoder().encode(rendered.html).length>150000){status.textContent='Website HTML with embedded photos exceeds the upload limit. Download it and prepare smaller text files first.';return}
   filesBox.replaceChildren();rows.length=0;appendFile82('index.html',rendered.html);message.value='Update website';status.textContent='Website HTML staged for your review; nothing pushed.'
  }catch(e){status.textContent='Could not stage this website. Paste text files manually.'}
 }
 window.NoxGit82={open:open82}
})()
