(()=>{
'use strict'
const el=id=>document.getElementById(id)
const email=()=>el('email').value.trim(), pass=()=>el('password').value, otp=()=>el('otp').value.trim()
let mode='login',busy=false,client
const setStatus=s=>el('status').textContent=s
// One deadline across session startup, not just the first status request.
// Abort fetches and ignore late script/SDK completion before writing the app.
function deadline52(ms,fn){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),ms)
 return Promise.resolve().then(()=>fn(c.signal)).finally(()=>clearTimeout(timer))
}
const timedOut52=()=>Error('Connection timed out. Please try again.')
function checkSignal52(signal){if(signal?.aborted)throw timedOut52()}
function wait52(value,signal){
 if(!signal)return value
 return new Promise((resolve,reject)=>{
  const abort=()=>reject(timedOut52())
  if(signal.aborted){abort();return}
  signal.addEventListener('abort',abort,{once:true})
  Promise.resolve(value).then(resolve,reject).finally(()=>signal.removeEventListener('abort',abort))
 })
}
function loadIdentity52(signal){
 if(window.noxAuthClient)return Promise.resolve()
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  const cleanup=()=>{signal.removeEventListener('abort',abort);script.onload=script.onerror=null}
  const abort=()=>{cleanup();script.remove();reject(timedOut52())}
  if(signal.aborted){abort();return}
  signal.addEventListener('abort',abort,{once:true})
  script.src='/identity52.js'
  script.onload=()=>{cleanup();resolve()}
  script.onerror=()=>{cleanup();script.remove();reject(Error('Login service could not load.'))}
  document.head.append(script)
 })
}
// OAuth providers may prohibit framing, and the mobile preview deliberately
// permits only same-origin frames. Navigate its top-level tab for OAuth.
const previewReturnKey='nox.mobilePreviewReturn52'
function inMobilePreview(){
 try{return window.top!==window&&window.top.location.origin===location.origin&&window.top.location.pathname==='/mobile-preview.html'}catch{return false}
}
function openSocialURL(url){
 if(inMobilePreview()){
  // Keep the return flag in this tab only; no account identity or token.
  try{sessionStorage.setItem(previewReturnKey,'1')}catch{}
  window.top.location.assign(url.href)
 }else location.assign(url.href)
}
function returnToMobilePreview(){
 if(window.top!==window)return false
 try{
  if(sessionStorage.getItem(previewReturnKey)!=='1')return false
  sessionStorage.removeItem(previewReturnKey)
 }catch{return false}
 location.replace('/mobile-preview.html')
 return true
}

const show=(id,on)=>el(id).hidden=!on
function screen(next){
 mode=next
 const login=mode==='login',signup=mode==='signup',verify=mode==='verify',reset=mode==='reset',basic=login||signup
 const [heading,intro,submit]={
 code:['Continue with email','We’ll send a sign-in code. New here? Verifying your email creates your Nox account.','Send code'],
 signinOtp:['Check your email','Enter the sign-in code for '+email()+'.','Continue'],
 login:['Welcome back','New to Nox? Create an account or use an email code.','Log in'],
 signup:['Create your account','Get started with Nox.','Create account'],
 verify:['Check your email','Enter the code sent to '+email()+'.','Verify email'],
 forgot:['Forgot password?','Enter your email to request a reset code.','Send code'],
 reset:['Reset password','Enter the reset code for '+email()+'.','Update password']
 }[mode]
 el('heading').textContent=heading;el('intro').textContent=intro;el('submit').textContent=submit
 show('panel',true);show('social',basic);show('forgot',login);show('resend',verify||reset||mode==='signinOtp')
 for(const [wrap,id,on] of [['names','name',signup],['emails','email',basic||mode==='forgot'||mode==='code'],['codes','otp',verify||reset||mode==='signinOtp'],['passwords','password',basic||reset]]){
  show(wrap,on);el(id).disabled=!on;el(id).required=on
 }
 el('password').autocomplete=login?'current-password':'new-password'
 el('password').minLength=login?1:8;el('password').type='password';el('password').value='';el('show').textContent='Show';el('otp').value=''
 el('passlabel').textContent=reset?'New password':'Password'
 el('password').placeholder=login?'Enter password':'At least 8 characters'
 el('hint').textContent=login?'New to Nox?':signup?'Already have an account?':''
 el('toggle').textContent=login?'Create account':signup?'Log in':'Back to login'
 setStatus('')
}
async function run(fn){
 if(busy)return
 busy=true;setStatus('')
 const buttons=[...document.querySelectorAll('button:not(:disabled)')]
 buttons.forEach(b=>b.disabled=true)
 el('form').setAttribute('aria-busy','true')
 const initial=mode
 el('submit').textContent='Please wait…'
 try{await fn()}catch(e){
  if(e.code==='EMAIL_NOT_VERIFIED')screen('verify')
  else if(mode==='login'&&(e.status===401||e.code==='INVALID_EMAIL_OR_PASSWORD'||/invalid (email|password|credentials)/i.test(e.message||''))){
   setStatus('Email or Nox password not recognised. Use an email code, create an account or reset your password. For Gmail, choose Continue with Google.')
  }
  else if(e.name==='AbortError')setStatus('Connection timed out. Please try again.')
  else setStatus(e.status===429?'Too many attempts. Please try again later.':e.message||'Please try again.')
 }finally{
  busy=false
  buttons.forEach(b=>b.disabled=false)
  el('form').removeAttribute('aria-busy')
  if(mode===initial)el('submit').textContent={code:'Send code',signinOtp:'Continue',login:'Log in',signup:'Create account',verify:'Verify email',forgot:'Send code',reset:'Update password'}[mode]
 }
}
async function check(p){
 const {data,error}=await p
 if(error)throw error
 return data
}
async function exchange(signal){
 const r=await fetch('/api/auth/exchange',{method:'POST',cache:'no-store',signal})
 if(!r.ok)return null
 return r.json()
}
async function enter(account,signal){
 checkSignal52(signal)
 const response=await fetch('/workspace52.txt',{cache:'no-store',signal})
 if(!response.ok)throw Error('Unable to open Nox. Please reload.')
 const html=await response.text()
 if(!html.startsWith('<!doctype html>'))throw Error('Workspace unavailable. Please reload.')
 const state=await fetch('/api/chat',{cache:'no-store',signal}).then(r=>r.json())
 checkSignal52(signal)
 if(!state.authenticated||state.account!==account.account)throw Error('Please allow cookies and log in again.')
 if(returnToMobilePreview())return
 if(location.pathname==='/login.html')history.replaceState(null,'','/'+location.hash)
 window.noxIdentity52=account
 document.open();document.write(html);document.close()
}
async function finish(signal){
 if(!signal)return deadline52(20000,finish)
 const a=await exchange(signal)
 checkSignal52(signal)
 if(!a)throw Error('Could not confirm your session. Please log in again.')
 localStorage.setItem('nox.active52',a.account)
 await enter(a,signal)
}
const sendReset=()=>check(client.emailOtp.requestPasswordReset({email:email()}))
el('toggle').onclick=()=>screen(mode==='login'?'signup':'login')
el('useCode').onclick=()=>screen('code')
const sendCode=()=>check(client.emailOtp.sendVerificationOtp({email:email(),type:'sign-in'}))
el('forgot').onclick=()=>screen('forgot')
el('show').onclick=()=>{const hide=el('password').type==='text';el('password').type=hide?'password':'text';el('show').textContent=hide?'Show':'Hide'}
el('resend').onclick=()=>run(async()=>{
 if(mode==='verify')await check(client.emailOtp.sendVerificationOtp({email:email(),type:'email-verification'}))
 else if(mode==='signinOtp')await sendCode()
 else await sendReset()
 setStatus('Check your inbox for a new code.')
})
el('retry').onclick=()=>location.reload()
for(const provider of ['google','apple'])el(provider).onclick=()=>run(async()=>{
 // Call our same-origin managed OAuth endpoint directly. The provider SDK
 // may try its own framed/popup redirect and report a missing URL even when
 // the server successfully supplies one. The server still validates provider,
 // origin, fixed callback and HTTPS destination and handles session cookies.
 const {response,data}=await deadline52(15000,async signal=>{
 const response=await fetch('/api/auth/sign-in/social',{
  method:'POST',credentials:'same-origin',cache:'no-store',signal,
  headers:{'content-type':'application/json','accept':'application/json'},
  body:JSON.stringify({provider,callbackURL:location.origin+'/',disableRedirect:true})
 })
 const data=await response.json().catch(()=>null)
 checkSignal52(signal);return {response,data}
 })
 if(!response.ok){const error=Error(data?.message||'Sign-in unavailable. Please try email.');error.status=response.status;throw error}
 if(!data?.url)throw Error('Sign-in unavailable. Please try email.')
 const url=new URL(data.url)
 if(url.protocol!=='https:'||url.username||url.password||url.port)throw Error('Unexpected sign-in address.')
 openSocialURL(url)
})
el('form').onsubmit=e=>{
 e.preventDefault()
 run(async()=>{
  if(mode==='code'){await sendCode();return screen('signinOtp')}
  if(mode==='signinOtp'){await check(client.signIn.emailOtp({email:email(),otp:otp()}));return finish()}
  if(mode==='forgot'){await sendReset();return screen('reset')}
  if(mode==='reset'){
   await check(client.emailOtp.resetPassword({email:email(),otp:otp(),password:pass()}))
   screen('login');return setStatus('Password updated. Log in with your new password.')
  }
  if(mode==='signup'){
   const name=el('name').value.trim()
   if(!name)throw Error('Enter your name.')
   await check(client.signUp.email({email:email(),password:pass(),name}))
   return screen('verify')
  }
  if(mode==='verify')await check(client.emailOtp.verifyEmail({email:email(),otp:otp()}))
  else await check(client.signIn.email({email:email(),password:pass()}))
  await finish()
 })
}
async function boot(signal){
 const callback=new URLSearchParams(location.search).has('neon_auth_session_verifier')
 const explicit=location.pathname==='/login.html'
 const a=await fetch('/api/chat',{cache:'no-store',signal}).then(r=>r.json())
 if(!explicit&&!callback&&a.authenticated&&a.account==='legacy')return enter(a,signal)
 if(!explicit&&!callback&&a.authenticated){
  const current=await exchange(signal)
  if(current)return enter(current,signal)
 }
 await loadIdentity52(signal);checkSignal52(signal)
 if(a.appleSignIn){el('apple').disabled=false;el('apple').querySelector('small').remove()}
 client=window.noxAuthClient
 if(!client)throw Error('Sign-in unavailable.')
 if(callback){
  try{await wait52(check(client.getSession()),signal);return await finish(signal)}catch{checkSignal52(signal);history.replaceState(null,'','/');screen('login');return setStatus('Sign-in did not finish. Please try again.')}
 }
 if(!explicit&&!a.authenticated&&await fetch('/api/auth/get-session',{cache:'no-store',signal}).then(r=>r.ok?r.json():null).then(x=>x?.user?.emailVerified))return finish(signal)
 checkSignal52(signal);screen('login')
 if(new URLSearchParams(location.search).has('error'))setStatus('Sign-in cancelled or unavailable.')
}
deadline52(15000,boot).catch(e=>{el('intro').textContent='Could not connect to Nox.';setStatus(e.name==='AbortError'?'Connection timed out. Please try again.':e.message);show('retry',true)})
})()
