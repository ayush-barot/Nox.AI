import {waitUntil} from '@vercel/functions'
import {get,put,head} from '@vercel/blob'
import {randomBytes} from 'node:crypto'
import {authenticated,identity52,owner47,seal47,unseal47,providers,clip47} from './chat.mjs'

const reply=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'private, no-store'}})
const home='https://nox.devs.surf'
const key=()=>process.env.BLOB_READ_WRITE_TOKEN
const statePath=id=>'nox/jobs48/'+id+'.json'
const safeError='Job interrupted. Please retry.'
const validTag154=t=>typeof t==='string'&&t.length>0&&t.length<=256&&!/[\r\n*]/.test(t)&&!/^W\//i.test(t)
const normalize154=t=>String(t).replace(/^"|"$/g,'')
async function recoverTag154(path,ciphertext){
 // A consistent GET can omit a usable strong tag. Only recover when two
 // metadata reads bracket a second consistent read of identical ciphertext.
 const before=await head(path),again=await get(path,{access:'private',useCache:false})
 if(!again||again.statusCode!==200)return null
 const same=await new Response(again.stream).text()===ciphertext,after=await head(path)
 if(!same||!validTag154(before?.etag)||before.etag!==after?.etag)return null
 if(validTag154(again.blob?.etag)&&normalize154(again.blob.etag)!==normalize154(before.etag))return null
 return before.etag
}
async function load(id,changing){
 const path=statePath(id),result=await get(path,{access:'private',useCache:false})
 if(!result)return {}
 if(result.statusCode!==200)throw Error('Storage read failed')
 const sealed=await new Response(result.stream).text(),value=unseal47(key(),'job/'+id,sealed)
 if(!changing)return {value}
 let etag
 if(validTag154(result.blob?.etag)){
  const current=await head(path)
  if(validTag154(current?.etag)&&normalize154(current.etag)===normalize154(result.blob.etag))etag=current.etag
 }else etag=await recoverTag154(path,sealed)
 if(!validTag154(etag))return {conflict:true}
 return {value,etag}
}
async function save(id,value,etag){
 const path=statePath(id),body=seal47(key(),'job/'+id,{...value,exp:Date.now()+86400000})
 if(etag!==undefined&&!validTag154(etag))throw Error('Precondition: invalid storage revision')
 const result=await put(path,body,{access:'private',contentType:'text/plain',addRandomSuffix:false,allowOverwrite:!!etag,...(etag?{ifMatch:etag}:{})})
 const tag=validTag154(result?.etag)?result.etag:await recoverTag154(path,body)
 if(!validTag154(tag))throw Error('Missing storage revision')
 return tag
}
async function answer(prompt){
 const end=Date.now()+36000
 for(const p of providers(true)){
  const remaining=end-Date.now()
  if(remaining<1000)break
  const payload={model:p.model,messages:[{role:'system',content:'You are Nox. Respond in the language of the user. Work only from this prompt. No browsing or external actions are available. Never claim you performed any.'},{role:'user',content:prompt}],max_tokens:1800}
  if(p.name==='OpenRouter')payload.provider={max_price:{prompt:0,completion:0}}
  try{
   const r=await fetch(p.url,{method:'POST',headers:{authorization:'Bearer '+p.key,'content-type':'application/json'},body:JSON.stringify(payload),redirect:'error',signal:AbortSignal.timeout(Math.min(remaining,18000))})
   const output=await r.json(),choice=output.choices?.[0],text=choice?.message?.content
   if(r.ok&&typeof text==='string'&&text.trim()&&text.trim().length<=18000&&String(choice.finish_reason||'').toLowerCase()==='stop')return {text:text.trim(),provider:p.name,model:p.model}
  }catch{}
 }
 throw Error('No complete provider answer in time.')
}
async function review(){
 const [{default:bin},{chromium}]=await Promise.all([import('@sparticuz/chromium'),import('playwright-core')])
 const executablePath=await bin.executablePath()
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','HOME','TMPDIR','LD_LIBRARY_PATH','FONTCONFIG_PATH','LANG','TZ'].includes(k)))
 const checks=[]
 let version=''
 // Serverless Chromium can terminate its single process with the first context.
 // Use an independent process for each device, and close it even on a failed check.
 for(const width of [402,1280]){
  const browser=await chromium.launch({args:[...bin.args,'--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'],executablePath,headless:true,env,timeout:12000})
  version=browser.version()
  try{
   const phone=width===402
   const ctx=await browser.newContext({viewport:{width,height:phone?874:800},isMobile:phone,hasTouch:phone,serviceWorkers:'block',acceptDownloads:false})
   await ctx.grantPermissions(['camera','microphone'],{origin:home})
   // Synthetic accounts stay inside this isolated browser. Never submit test
   // passwords or verification requests to the real identity provider.
   let account=null
   await ctx.route('**/*',route=>{
    const r=route.request(),u=new URL(r.url())
    if(u.origin===home){
     if(u.pathname==='/api/chat')return route.fulfill({json:{version:'52.0',cloud:true,authenticated:!!account,...account}})
     if(u.pathname.startsWith('/api/auth/')){
      const action=u.pathname.slice(10)
      if(action==='get-session')return route.fulfill({body:'null',contentType:'application/json'})
      if(action==='sign-out')account=null
      if(action==='email-otp/verify-email'||action==='sign-in/email')account={authenticated:true,account:r.postDataJSON().email[0].repeat(64),name:'QA'}
      return route.fulfill({json:account||{success:true}})
     }
     if(u.pathname==='/workspace52.txt'&&r.method()==='GET')return route.continue()
    }
    if(r.method()!=='GET'||u.origin!==home||!(u.pathname==='/'||u.pathname==='/api/chat'||/^\/[a-z0-9_.-]+\.(?:js|png|webmanifest)$/i.test(u.pathname)))return route.abort()
    return route.continue()
   })
   await ctx.routeWebSocket('**/*',socket=>socket.close())
   const page=await ctx.newPage()
   page.setDefaultTimeout(3800)
   await page.goto(home+'/',{waitUntil:'load',timeout:11000})
   const q=page.locator('#q')
   await page.locator('#email').waitFor({state:'visible',timeout:9000})
   if(await q.count())throw Error('Workspace visible before login')
   if(phone){
    await page.click('#toggle')
    await page.fill('#name','QA')
    await page.fill('#email','alice@example.test')
    await page.fill('#password','example-only-123')
    await page.click('#submit')
    await page.fill('#otp','123456')
    await page.click('#submit')
    await q.waitFor({state:'visible',timeout:9000})
    await page.evaluate(()=>localStorage.setItem('fixture','A'))
    await page.evaluate(()=>window.noxLogout52())
    await page.waitForSelector('#email',{timeout:8000})
   }
   await page.fill('#email','bob@example.test')
   await page.fill('#password','example-only-123')
   await page.click('#submit')
   await q.waitFor({state:'visible',timeout:9000})
   if(await page.evaluate(()=>localStorage.getItem('fixture')))throw Error('Account isolation failed')
   checks.push(width+' px · simulated '+(phone?'signup, email code, logout, account switch':'email login')+' passed')
   if(phone)await q.tap();else await q.click()
   if(!await q.evaluate(node=>node===document.activeElement))throw Error('Focus failed')
   await page.keyboard.type('Keyboard test')
   if(phone){await page.keyboard.press('Enter');await page.keyboard.type('Second line')}
   if(await q.inputValue()!==(phone?'Keyboard test\nSecond line':'Keyboard test'))throw Error('Unexpected input')
   await page.locator('#send').waitFor({state:'visible'})
   await page.locator('#plus').click()
   await page.locator('#quick45 [data-mode=image]').click()
   await page.locator('#mode45').waitFor({state:'visible'})
   await page.locator('#mode45').click()
   if(!(await q.inputValue()).startsWith('Keyboard test'))throw Error('Lost draft')
   checks.push(width+' px · '+(phone?'tap, newline, ':'')+'typing, send control, image mode and draft passed')
   if(phone){
    try{
     const media=await page.evaluate(async()=>{
      const stream=await navigator.mediaDevices.getUserMedia({video:true,audio:true})
      try{
       const recorder=new MediaRecorder(stream,{mimeType:'video/webm'})
       const size=await new Promise((resolve,reject)=>{
        recorder.ondataavailable=e=>resolve(e.data.size)
        recorder.onerror=()=>reject(Error('Recording failed'))
        recorder.start();setTimeout(()=>recorder.stop(),1200)
       })
       return size>100&&stream.getAudioTracks().length===1&&stream.getVideoTracks().length===1
      }finally{stream.getTracks().forEach(t=>t.stop())}
     })
     checks.push(media?'Simulated camera and microphone · recording passed':'Simulated media produced no data')
    }catch{checks.push('Simulated camera or microphone unavailable')}
   }else{
    try{
     const session=await ctx.newCDPSession(page)
     await session.send('WebAuthn.enable')
     await session.send('WebAuthn.addVirtualAuthenticator',{options:{protocol:'ctap2',ctap2Version:'ctap2_1',transport:'internal',hasResidentKey:true,hasUserVerification:true,isUserVerified:true,automaticPresenceSimulation:true,hasPrf:true}})
     const matched=await page.evaluate(async()=>{
      const rand=()=>crypto.getRandomValues(new Uint8Array(32))
      const extensions={prf:{eval:{first:new TextEncoder().encode('Nox workspace 47 / Personal')}}}
      await navigator.credentials.create({publicKey:{rp:{name:'Nox QA'},user:{id:rand(),name:'simulation',displayName:'simulation'},pubKeyCredParams:[{type:'public-key',alg:-7}],challenge:rand(),authenticatorSelection:{residentKey:'required',userVerification:'required'},extensions},signal:AbortSignal.timeout(4000)})
      async function open(){
       const credential=await navigator.credentials.get({publicKey:{challenge:rand(),userVerification:'required',extensions},signal:AbortSignal.timeout(4000)})
       return new Uint8Array(credential.getClientExtensionResults().prf?.results?.first||[])
      }
      const a=await open(),b=await open()
      return a.length===32&&b.length===32&&a.every((v,i)=>v===b[i])
     })
     checks.push(matched?'Virtual passkey · create and repeat unlock passed':'Virtual passkey PRF unavailable')
    }catch(e){checks.push('Virtual passkey check unavailable · '+e.name)}
   }
  }catch(e){
   const details=String(e.message).split('\n').filter(line=>/error|failed|closed|timeout|denied|missing/i.test(line)).slice(-3).join(' ').slice(0,320)
   throw Error(width+'px '+checks.length+' completed · '+details)
  }finally{await browser.close().catch(()=>{})}
 }
 return 'Chromium · '+version+'\n'+checks.join('\n')+'\nNo message was sent. This check does not use an iPhone or physical keyboard.'
 }
async function execute(id,entry,etag,body){
 let text,meta={}
 try{
  if(entry.kind==='review')text=await review()
  else if(entry.kind==='video'){
   const response=await clip47(body),output=await response.json()
   if(!response.ok)throw Error(output.error)
   text=output.text
  }else{const result=await answer(body.prompt);text=result.text;meta={provider:result.provider,model:result.model}}
 }catch(e){
  console.error('Nox background job',entry.kind,entry.kind==='review'?String(e.message).slice(0,340):'provider unavailable')
  const message=entry.kind==='review'?'Browser check could not finish.':entry.kind==='video'?'Video analysis failed. Check provider availability and video format.':'No complete AI result returned. Try a shorter task or retry later.'
  await save(id,{...entry,state:'failed',text:message},etag).catch(()=>{});return
 }
 // A discarded or superseded job has a different storage revision; never retry
 // its completed answer or overwrite the newer state.
 await save(id,{...entry,state:'done',text:text.slice(0,18000),...meta,...(text.length>18000?{truncated:true}:{})},etag).catch(()=>{})
}
export default {async fetch(req){
 if(req.method!=='POST'||req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('x-nox-job')!=='48')return reply({error:'Invalid request.'},403)
 if(!authenticated(req))return reply({error:'Sign in to Cloud AI first.'},401)
 if(!key())return reply({error:'Private storage unavailable.'},503)
 if(Number(req.headers.get('content-length'))>3100000)return reply({error:'File too large.'},413)
 let body
 try{const raw=await req.text();if(Buffer.byteLength(raw)>3100000)return reply({error:'File too large.'},413);body=JSON.parse(raw)}catch{return reply({error:'Invalid job.'},400)}
 if(!body||!['status','start','clear','discard'].includes(body.op))return reply({error:'Invalid action.'},400)
 if(body.accountBinding!==undefined&&body.accountBinding!==identity52(req))return reply({error:'Account changed. Reopen background jobs.'},409)
 const id=owner47(req)
 try{
  const {value,etag,conflict}=await load(id,body.op!=='status')
  if(conflict)return reply({error:'Job changed. Refresh its status.'},409)
  const current=value?.state==='running'&&Date.now()-value.started>70000?{...value,state:'failed',text:safeError}:value
  if(body.op==='status')return reply(current||{state:'empty'})
  if((body.previous||'')!==(current?.run||''))return reply({error:'Job changed. Refresh its status.'},409)
  if(body.op==='discard'){
   if(current?.state!=='running')return reply({error:'Job is no longer running. Refresh its status.'},409)
   const discarded={state:'discarded',kind:current.kind,started:current.started,run:current.run,blockedUntil:current.started+70000,text:'Result discarded. The already-started provider request may continue; no late answer will replace this state.'}
   await save(id,discarded,etag)
   return reply(discarded)
  }
  if(current?.state==='running')return reply({error:'A job is already running.'},409)
  if(current?.state==='discarded'&&Date.now()<current.blockedUntil)return reply({error:'Previous job may still be running. Wait for its original time limit.'},409)
  if(body.op==='clear'){
   if(etag)await save(id,{state:'empty'},etag)
   return reply({state:'empty'})
  }
  if(!['answer','video','review'].includes(body.kind))return reply({error:'Unknown job.'},400)
  if(body.kind==='answer'&&(typeof body.prompt!=='string'||!body.prompt.trim()||body.prompt.length>5000))return reply({error:'Use a prompt of 1–5000 characters.'},400)
  if(body.kind==='video'&&(typeof body.data!=='string'||body.data.length>3000000||!['video/webm','video/mp4'].includes(body.type)||typeof body.question!=='string'||body.question.length>1500))return reply({error:'Choose a small MP4 or WebM.'},400)
  const entry={state:'running',started:Date.now(),kind:body.kind,run:randomBytes(12).toString('hex')}
  const revision=await save(id,entry,etag)
  waitUntil(execute(id,entry,revision,body))
  return reply(entry,202)
 }catch(e){
  if(/Precondition|already exists/i.test(String(e)))return reply({error:'Job changed. Refresh its status.'},409)
  return reply({error:'Job storage busy or unavailable. Refresh and try again.'},503)}
}}
