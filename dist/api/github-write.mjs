/* Explicit Git Data API writes with repository-bound, short-lived encrypted
 * fine-grained PAT session, exact review lease, and non-force ref update. */
import {createHash,randomBytes} from 'node:crypto'
import {authenticated,owner47,seal47,unseal47} from './chat.mjs'

const headers={'cache-control':'no-store','x-content-type-options':'nosniff'}
const reply=(body,status=200,extra={})=>Response.json(body,{status,headers:{...headers,...extra}})
const key=()=>process.env.NOX_SESSION_SECRET||process.env.BLOB_READ_WRITE_TOKEN||''
const cookie='__Host-nox_gitwrite82'
const setCookie=(value,seconds)=>cookie+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+seconds
const getCookie=req=>(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)
const sha=s=>typeof s==='string'&&/^[a-f0-9]{40}$/i.test(s)
const hash=s=>createHash('sha256').update(s).digest('hex')
const blobHash=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')
const fail=(message,status=400)=>Object.assign(Error(message),{status})
const owner=req=>owner47(req)
const repository=s=>{
 if(typeof s!=='string'||!/^[-a-zA-Z0-9_]{1,39}\/[a-zA-Z0-9_.-]{1,100}$/.test(s)||/\/\.{1,2}$/.test(s))throw fail('Use owner/repository.')
 return s
}
const branch=s=>{
 if(typeof s!=='string'||s.length>128||secretLike197(s)||!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(s)||s.includes('..')||s.includes('//')||s.endsWith('/')||s.endsWith('.')||s.split('/').some(v=>v.startsWith('.')||v.endsWith('.lock')))throw fail('Choose a valid branch name.')
 return s
}
const path=(s,binary=false)=>{
 if(typeof s!=='string'||s.length>220||!s||s.startsWith('/')||s.includes('\\')||!/^[A-Za-z0-9_. /-]+$/.test(s)||s.split('/').some(v=>!v||v==='.'||v==='..'||v.startsWith('.')||v.trim()!==v))throw fail('Use a safe relative file path; hidden paths are excluded.')
 if(secretLike197(s))throw fail('Potential credential in file path. Rename it before continuing.')
 if(/(?:^|\/)(?:credentials|secrets?|id_rsa|id_ed25519)(?:[._/-]|$)|\.(?:pem|key|p12|pfx|kdbx)$/i.test(s))throw fail('Secret and key paths are not supported.')
 if(binary){if(!/\.(?:jpe?g|png|webp|gif)$/i.test(s))throw fail('Choose a supported raster image path.');return s}
 if(!/\.(?:html?|css|js|mjs|cjs|tsx?|jsx|md|txt|json|py|java|sql|svg|ya?ml|toml|xml|csv)$/i.test(s))throw fail('Choose a supported text source file.')
 return s
}
const imageBytes=(name,content)=>{
 if(typeof content!=='string'||!content.length||content.length>800000||!/^[A-Za-z0-9+/]+={0,2}$/.test(content))throw fail('Image must be canonical base64, up to 600 KB.')
 const bytes=Buffer.from(content,'base64')
 if(bytes.length>600000||bytes.toString('base64')!==content)throw fail('Invalid or oversized image.')
 const ext=name.split('.').at(-1).toLowerCase()
 const valid=ext==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):ext==='jpg'||ext==='jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:ext==='gif'?['GIF87a','GIF89a'].includes(bytes.subarray(0,6).toString()):ext==='webp'?bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP':false
 if(!valid||secretLike197(bytes.toString('latin1')))throw fail('Image signature does not match the path, or potential secret detected.')
 return bytes
}
const fileBytes=f=>f.encoding==='base64'?imageBytes(f.path,f.content):Buffer.from(f.content)
const encodePath=s=>s.split('/').map(encodeURIComponent).join('/')
function payload(b){
 const target=branch(b.branch),source=b.newBranch===true?branch(b.baseBranch):null,message=typeof b.message==='string'?b.message.trim():''
 if(source===target)throw fail('New branch must differ from its base.')
 if(!message||message.length>240||/[\u0000-\u001f]/.test(message)||secretLike197(message))throw fail('Use a commit message of 1–240 characters on one line, without credentials.')
 if(!Array.isArray(b.files)||!b.files.length||b.files.length>4)throw fail('Select one to four source or raster image files.')
 const files=b.files.map(f=>{
  const binary=f?.encoding==='base64',name=path(f?.path,binary),content=f?.content
  if(binary){imageBytes(name,content);return {path:name,content,encoding:'base64'}}
  if(f?.encoding!==undefined)throw fail('Unsupported file encoding.')
  if(typeof content!=='string'||!content.length||content.includes('\0')||Buffer.byteLength(content)>150000)throw fail('Each text file must be 1–150 KB. Empty files and deletions are not supported.')
  if(secretLike197(content))throw fail('Potential access token or private key detected; remove it before continuing.')
  return {path:name,content}
 }).sort((a,b)=>a.path.localeCompare(b.path))
 if(new Set(files.map(x=>x.path)).size!==files.length||Buffer.byteLength(JSON.stringify(files.filter(f=>!f.encoding)))>260000||Buffer.byteLength(JSON.stringify(files))>2300000)throw fail('Use unique files within the 260 KB text and 2.3 MB serialized project limits.')
 for(let i=0;i<files.length;i++)for(let j=i+1;j<files.length;j++)if(files[j].path.startsWith(files[i].path+'/'))throw fail('File paths conflict.')
 return {branch:target,source,message,files}
}
async function readBody(req){
 const max=2400000;if(Number(req.headers.get('content-length'))>max)throw fail('Request too large.',413)
 const reader=req.body?.getReader();if(!reader)throw fail('Expected JSON.')
 let n=0,buf='';const decoder=new TextDecoder()
 try{while(true){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>max){await reader.cancel();throw fail('Request too large.',413)}buf+=decoder.decode(value,{stream:true})}buf+=decoder.decode();return JSON.parse(buf)}catch(e){if(e.status)throw e;throw fail('Invalid JSON.') }finally{reader.releaseLock()}
}
const secretPattern=/github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----|\bsk-[A-Za-z0-9_-]{25,}|\bgsk_[A-Za-z0-9_-]{30,}|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\bAIza[A-Za-z0-9_-]{35}\b|\bxox[baprs]-[A-Za-z0-9-]{20,}|\bhf_[A-Za-z0-9]{25,}|\bxai-[A-Za-z0-9_-]{25,}/i
const secretLike197=s=>{if(typeof s!=='string')return false;if(secretPattern.test(s))return true;return [...s.matchAll(/\b(?:OPENAI_API_KEY|GROQ_API_KEY|GEMINI_API_KEY|GOOGLE_API_KEY|CLOUDFLARE_API_TOKEN|OPENROUTER_API_KEY|AWS_SECRET_ACCESS_KEY|VERCEL_TOKEN|SUPABASE_SERVICE_ROLE_KEY|NOX_SESSION_SECRET|BLOB_READ_WRITE_TOKEN)\b["\x27]?\s*[:=]\s*["\x27]([A-Za-z0-9._~+/=-]{16,512})["\x27]/gi)].some(m=>!/^(?:your[_-]|replace[_-]|example[_-]|placeholder|dummy[_-]|fixture[_-])/i.test(m[1]))}
function api(token,base='https://api.github.com'){
 return async (url,method='GET',data,allow404=false)=>{
  const r=await fetch(base+url,{method,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json','User-Agent':'Nox GitHub workspace'},...(data?{body:JSON.stringify(data)}:{}),redirect:'error',signal:AbortSignal.timeout(12000)})
  if(allow404&&r.status===404)return null
  if(!r.ok)throw fail(r.status===401?'GitHub token invalid or expired.':r.status===403||r.status===404?'GitHub denied access. Check selected repository, required permissions or branch protection.':r.status===409||r.status===422?'GitHub rejected this operation. Refresh and review.':r.status===429?'GitHub rate limit reached. Try later.':'GitHub API unavailable (HTTP '+r.status+').',r.status===401?401:r.status===403||r.status===404?403:r.status===409||r.status===422?409:r.status===429?429:502)
  return r.json()
 }
}
async function head(get,repo,b,missing=false){
 const r=await get('/repos/'+repo+'/git/ref/heads/'+encodePath(b),'GET',undefined,missing)
 if(r===null&&missing)return null
 if(!r||r.ref!=='refs/heads/'+b||!sha(r.object?.sha)||r.object?.type!=='commit')throw fail('Branch is unavailable.',409)
 return r.object.sha
}
async function plan(get,repo,p){
 if(p.source&&await head(get,repo,p.branch,true)!==null)throw fail('New branch already exists. Choose another name.',409)
 const expected=await head(get,repo,p.source||p.branch),commit=await get('/repos/'+repo+'/git/commits/'+expected)
 if(!sha(commit?.tree?.sha))throw fail('Cannot read parent tree.',409)
 const tree=await get('/repos/'+repo+'/git/trees/'+commit.tree.sha+'?recursive=1')
 if(tree?.truncated||!Array.isArray(tree?.tree))throw fail('Repository tree too large to safely review in this version.',409)
 const map=new Map(tree.tree.map(x=>[x.path,x]))
 const files=[]
 for(const f of p.files){
  const old=map.get(f.path)
  if(old&&(old.type!=='blob'||!['100644','100755'].includes(old.mode)||!sha(old.sha)))throw fail('Existing target is not a regular file: '+f.path,409)
  const segments=f.path.split('/')
  for(let i=1;i<segments.length;i++){const parent=map.get(segments.slice(0,i).join('/'));if(parent&&parent.type!=='tree')throw fail('Parent path is not a regular directory: '+f.path,409)}
  let previous=null
  const binary=f.encoding==='base64',limit=binary?600000:150000
  if(old){
   if(old.size>limit)throw fail('Existing file exceeds the review limit: '+f.path,409)
   const blob=await get('/repos/'+repo+'/git/blobs/'+old.sha)
   if(blob?.encoding!=='base64'||typeof blob.content!=='string')throw fail('Cannot review existing text: '+f.path,409)
   const bytes=Buffer.from(blob.content,'base64')
   if(blobHash(bytes)!==old.sha||bytes.length>limit)throw fail('Existing file failed integrity or size check: '+f.path,409)
   if(binary){previous=bytes.toString('base64');try{imageBytes(f.path,previous)}catch{throw fail('Existing image does not match supported raster signature: '+f.path,409)}}
   else{
   if(bytes.includes(0))throw fail('Existing file is binary: '+f.path,409)
   try{previous=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw fail('Existing file is not UTF-8 text: '+f.path,409)}
   if(secretLike197(previous))throw fail('Existing file may contain secrets. Use GitHub directly to review it.',409)
   }
  }
  if(previous===f.content)continue
  files.push({path:f.path,kind:old?'Replace':'Add',previous,...(binary?{encoding:'base64',newSHA:blobHash(fileBytes(f)),oldSHA:old?.sha||null,bytes:fileBytes(f).length}:{}),mode:old?.mode||'100644',oldSHA:old?.sha||null})
 }
 if(!files.length)throw fail('No file changes to commit.')
 return {expected,tree:commit.tree.sha,files}
}
function prPayload(b){
 const headBranch=branch(b.headBranch),baseBranch=branch(b.baseBranch),title=typeof b.title==='string'?b.title.trim():'',body=typeof b.body==='string'?b.body.trim():''
 if(headBranch===baseBranch)throw fail('Choose distinct source and destination branches.')
 if(!title||title.length>200||/[\u0000-\u001f]/.test(title)||body.length>6000||body.includes('\0')||secretLike197(title+'\n'+body))throw fail('Use a title of 1–200 characters and body up to 6000 characters, without secrets.')
 return {headBranch,baseBranch,title,body,draft:b.draft===true}
}
async function comparePR(get,repo,p){
 const [baseSHA,headSHA]=await Promise.all([head(get,repo,p.baseBranch),head(get,repo,p.headBranch)])
 const comparison=await get('/repos/'+repo+'/compare/'+baseSHA+'...'+headSHA)
 if(!['ahead','diverged'].includes(comparison?.status)||!Number.isInteger(comparison.ahead_by)||comparison.ahead_by<1||!Array.isArray(comparison.files)||!comparison.files.length)throw fail('No proposed changes to open a pull request for.',409)
 if(comparison.files.length>=300||comparison.ahead_by>100)throw fail('Comparison too large for this review. Use GitHub directly.',409)
 const files=comparison.files.map(f=>({path:String(f.filename).slice(0,240),status:String(f.status).slice(0,24),additions:Number(f.additions)||0,deletions:Number(f.deletions)||0}))
 return {baseSHA,headSHA,ahead:comparison.ahead_by,behind:Number(comparison.behind_by)||0,files}
}
export default {async fetch(req){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('x-nox-github-write')!=='82'||!(req.headers.get('content-type')||'').startsWith('application/json'))return reply({error:'Invalid request.'},403)
 if(!authenticated(req))return reply({error:'Sign in to Nox first.'},401)
 const secret=key();if(secret.length<32)return reply({error:'Secure GitHub session storage is not configured.'},503)
 const session=unseal47(secret,'gitwrite82/'+owner(req),getCookie(req))
 let b;try{b=await readBody(req)}catch(e){return reply({error:e.message},e.status||400)}
 try{
  if(b?.op==='status')return reply({available:true,connected:!!session,...(session?{repo:session.repo,login:session.login,expiresAt:session.exp,defaultBranch:session.defaultBranch}:{})})
  if(b?.op==='disconnect')return reply({connected:false,providerRevoked:false},200,{'set-cookie':setCookie('',0)})
  if(b?.op==='connect'){
   const repo=repository(b.repo),token=b.token
   if(typeof token!=='string'||!/^github_pat_[A-Za-z0-9_]{30,240}$/.test(token))throw fail('Use a fine-grained GitHub personal access token (not a classic token).')
   const get=api(token),info=await get('/repos/'+repo),account=await get('/user')
   if(info.full_name?.toLowerCase()!==repo.toLowerCase()||info.archived||info.disabled||info.permissions?.push!==true||typeof account.login!=='string')throw fail('Choose a writable, active repository with Contents read/write permission.',403)
   const value={token,connection:randomBytes(16).toString('hex'),repo:info.full_name,login:account.login,defaultBranch:branch(info.default_branch),exp:Date.now()+1800000}
   const sealed=seal47(secret,'gitwrite82/'+owner(req),value)
   return reply({connected:true,repo:value.repo,login:value.login,defaultBranch:value.defaultBranch,expiresAt:value.exp},200,{'set-cookie':setCookie(sealed,1800)})
  }
  if(!session)return reply({error:'Connect GitHub write session first.'},401)
  const get=api(session.token)
  if(b.op==='verify'){
   if(b.confirm!==true)throw fail('Confirm the repository permission check.')
   // Verify only repository metadata and advertised push permission, not a write.
   const repo=repository(session.repo),info=await get('/repos/'+repo)
   if(info.full_name?.toLowerCase()!==repo.toLowerCase()||info.archived||info.disabled||info.permissions?.push!==true)throw fail('Repository permission unavailable or push permission not reported. Reconnect before reviewing a write.',403)
   return reply({verified:true})
  }
  if(b.op==='browseFiles'||b.op==='readFile'){
   const scope='gitfiles95/'+owner(req)
   if(b.confirm!==true)throw fail('Confirm the intended repository and source branch.')
   const selected=branch(b.branch)
   if(b.op==='browseFiles'){
    const filter=typeof b.filter==='string'?b.filter.trim().toLowerCase():''
    if(filter.length>120||/[\u0000-\u001f]/.test(filter)||secretLike197(filter))throw fail('Use a short path filter.')
    const expected=await head(get,session.repo,selected),commit=await get('/repos/'+session.repo+'/git/commits/'+expected)
    if(!sha(commit?.tree?.sha))throw fail('Cannot read branch tree.',409)
    const tree=await get('/repos/'+session.repo+'/git/trees/'+commit.tree.sha+'?recursive=1')
    if(tree?.truncated||!Array.isArray(tree?.tree))throw fail('Repository tree too large. Use GitHub directly.',409)
    const files=tree.tree.filter(f=>{
     if(f?.type!=='blob'||!['100644','100755'].includes(f.mode)||!sha(f.sha)||!Number.isSafeInteger(f.size)||f.size<1||f.size>150000)return false
     try{path(f.path);return f.path.toLowerCase().includes(filter)}catch{return false}
    }).sort((a,b)=>a.path.localeCompare(b.path))
    const exp=Math.min(session.exp,Date.now()+300000)
    return reply({repo:session.repo,branch:selected,expected,limited:files.length>60,files:files.slice(0,60).map(f=>({path:f.path,size:f.size,selection:seal47(secret,scope,{connection:session.connection,repo:session.repo,branch:selected,expected,path:f.path,sha:f.sha,size:f.size,exp})}))})
   }
   const selectedFile=typeof b.selection==='string'&&b.selection.length<=2000?unseal47(secret,scope,b.selection):null
   if(!selectedFile||selectedFile.connection!==session.connection||selectedFile.repo!==session.repo||selectedFile.branch!==selected)throw fail('File selection expired or changed. Browse again.',409)
   if(await head(get,session.repo,selected)!==selectedFile.expected)throw fail('Branch has changed. Browse again before reading files.',409)
   const filename=path(selectedFile.path),blob=await get('/repos/'+session.repo+'/git/blobs/'+selectedFile.sha)
   if(blob?.encoding!=='base64'||typeof blob.content!=='string')throw fail('Cannot read selected file.',409)
   const bytes=Buffer.from(blob.content,'base64')
   if(blobHash(bytes)!==selectedFile.sha||bytes.length!==selectedFile.size||bytes.length>150000||bytes.includes(0))throw fail('Selected source is binary, too large or failed verification.',409)
   let content;try{content=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes)}catch{throw fail('Selected source is not UTF-8 text.',409)}
   if(secretLike197(content))throw fail('Selected file may contain a secret. Inspect it directly in GitHub.',409)
   return reply({path:filename,content,sha:selectedFile.sha,expected:selectedFile.expected})
  }
  if(b.op==='reviewPR'||b.op==='createPR'){
   const p=prPayload(b),scope='gitpr86/'+owner(req)
   if(b.op==='reviewPR'){
    const diff=await comparePR(get,session.repo,p),lease={connection:session.connection,repo:session.repo,hash:hash(JSON.stringify(p)),baseSHA:diff.baseSHA,headSHA:diff.headSHA,exp:Date.now()+5*60000}
    return reply({repo:session.repo,...diff,review:seal47(secret,scope,lease),expiresAt:lease.exp,comparisonURL:'https://github.com/'+session.repo+'/compare/'+diff.baseSHA+'...'+diff.headSHA})
   }
   const lease=unseal47(secret,scope,b.review)
   if(!lease||lease.connection!==session.connection||lease.repo!==session.repo||lease.hash!==hash(JSON.stringify(p))||b.confirm!==true)throw fail('Pull request review expired or changed. Review again.',409)
   const [baseSHA,headSHA]=await Promise.all([head(get,session.repo,p.baseBranch),head(get,session.repo,p.headBranch)])
   if(baseSHA!==lease.baseSHA||headSHA!==lease.headSHA)throw fail('A branch changed after review. No pull request created; review again.',409)
   const q=new URLSearchParams({state:'open',head:session.repo.split('/')[0]+':'+p.headBranch,base:p.baseBranch,per_page:'1'})
   const existing=await get('/repos/'+session.repo+'/pulls?'+q)
   if(!Array.isArray(existing))throw fail('Cannot verify existing pull requests.',502)
   if(existing.length)throw fail('An open pull request already exists for these branches.',409)
   if(await head(get,session.repo,p.baseBranch)!==baseSHA||await head(get,session.repo,p.headBranch)!==headSHA)throw fail('A branch changed during verification. No pull request created; review again.',409)
   const result=await get('/repos/'+session.repo+'/pulls','POST',{title:p.title,body:p.body,head:p.headBranch,base:p.baseBranch,draft:p.draft})
   if(!Number.isSafeInteger(result?.number)||result.number<1)throw fail('GitHub did not confirm the pull request. Check GitHub before retrying.',502)
   return reply({created:true,number:result.number,repo:session.repo,url:'https://github.com/'+session.repo+'/pull/'+result.number,exactHeads:result.head?.sha===headSHA&&result.base?.sha===baseSHA})
  }
  const p=payload(b)
  if(b.op==='review'){
   const details=await plan(get,session.repo,p),lease={connection:session.connection,repo:session.repo,branch:p.branch,source:p.source,expected:details.expected,tree:details.tree,payloadHash:hash(JSON.stringify(p)),files:details.files.map(({path,mode,oldSHA})=>({path,mode,oldSHA})),exp:Date.now()+5*60000}
   return reply({repo:session.repo,branch:p.branch,source:p.source,expected:details.expected,files:details.files.map(({path,kind,previous,encoding,newSHA,oldSHA,bytes})=>({path,kind,previous,...(encoding?{encoding,newSHA,oldSHA,bytes}:{})})),review:seal47(secret,'gitreview82/'+owner(req),lease),expiresAt:lease.exp})
  }
  if(b.op!=='commit')throw fail('Unknown operation.')
  const review=unseal47(secret,'gitreview82/'+owner(req),b.review)
  if(!review||review.connection!==session.connection||review.repo!==session.repo||review.branch!==p.branch||review.payloadHash!==hash(JSON.stringify(p))||b.confirm!==true)throw fail('Review expired or changed. Review the exact files again.',409)
  if(await head(get,session.repo,p.source||p.branch)!==review.expected||(p.source&&await head(get,session.repo,p.branch,true)!==null))throw fail('Branch has changed since review. Nothing was pushed; review again.',409)
  const changes=[]
  for(const f of p.files){
   const accepted=review.files.find(v=>v.path===f.path);if(!accepted)continue
   const bytes=fileBytes(f),blob=await get('/repos/'+session.repo+'/git/blobs','POST',{content:bytes.toString('base64'),encoding:'base64'})
   if(blob.sha!==blobHash(bytes))throw fail('GitHub did not confirm the exact file content.',502)
   changes.push({path:f.path,mode:accepted.mode,type:'blob',sha:blob.sha})
  }
  const tree=await get('/repos/'+session.repo+'/git/trees','POST',{base_tree:review.tree,tree:changes})
  if(!sha(tree.sha))throw fail('GitHub did not return a tree SHA.',502)
  const commit=await get('/repos/'+session.repo+'/git/commits','POST',{message:p.message,tree:tree.sha,parents:[review.expected]})
  if(!sha(commit.sha))throw fail('GitHub did not return a commit SHA.',502)
  if(await head(get,session.repo,p.source||p.branch)!==review.expected||(p.source&&await head(get,session.repo,p.branch,true)!==null))throw fail('Branch changed during commit preparation. No branch update was made.',409)
  const updated=p.source?await get('/repos/'+session.repo+'/git/refs','POST',{ref:'refs/heads/'+p.branch,sha:commit.sha}):await get('/repos/'+session.repo+'/git/refs/heads/'+encodePath(p.branch),'PATCH',{sha:commit.sha,force:false})
  if(updated?.object?.sha!==commit.sha||(p.source&&updated.ref!=='refs/heads/'+p.branch))throw fail('GitHub did not confirm the new ref. Refresh the branch before retrying.',409)
  return reply({pushed:true,repo:session.repo,branch:p.branch,sha:commit.sha,url:'https://github.com/'+session.repo+'/commit/'+commit.sha})
 }catch(e){return reply({error:e.status?e.message:'GitHub request failed. Check the branch before retrying.'},e.status||502)}
}}
