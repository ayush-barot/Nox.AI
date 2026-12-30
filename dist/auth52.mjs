// Keep the managed session first-party for Home Screen and Safari users.
const base='https://ep-frosty-poetry-bs5pjjxi.neonauth.c-7.ap-southeast-1.aws.neon.tech/neondb/auth'
const origin='https://nox.devs.surf'
const routes=new Set(['sign-in/email-otp','sign-in/email','sign-up/email','sign-in/social','sign-out','email-otp/verify-email','email-otp/send-verification-otp','email-otp/request-password-reset','email-otp/reset-password','forget-password/email-otp','get-session','token','list-accounts'])
const prefix='__Host-noxid-'
const fail=(status,message)=>Response.json({message},{status,headers:{'cache-control':'no-store'}})
function cookies(req){
 return (req.headers.get('cookie')||'').split(';').map(c=>c.trim()).filter(c=>c.startsWith(prefix)).map(c=>c.slice(prefix.length)).join('; ')
}
function copyCookies(up,h){
 for(const raw of up.headers.getSetCookie()){
  const [kv,...attrs]=raw.split(';')
  h.append('set-cookie',prefix+kv+'; Path=/; Secure; HttpOnly; SameSite=Lax'+attrs.filter(a=>/^\s*(expires|max-age)=/i.test(a)).map(a=>';'+a).join(''))
 }
}
export async function account52(req,issue){
 const url=new URL(req.url),path=url.searchParams.get('auth52')||url.pathname.slice('/api/auth/'.length)
 if(url.origin!==origin||!routes.has(path)&&path!=='exchange')return fail(404,'Unknown request')
 const read=['get-session','token','list-accounts'].includes(path)
 if(read?req.method!=='GET':req.method!=='POST'||req.headers.get('origin')!==origin)return fail(403,'Invalid request')
 const exchange=path==='exchange'
 const target=new URL(base+'/'+(exchange?'get-session':path))
 const headers={'origin':origin,'cookie':cookies(req),'accept':'application/json'}
 for(const k of ['x-neon-client-info','x-neon-auth-session-verifier','x-neon-auth-popup','x-neon-auth-oauth-verifier','x-neon-auth-token','x-neon-auth-client','x-neon-auth-session-data'])if(req.headers.has(k))headers[k]=req.headers.get(k)
 url.searchParams.delete('auth52')
 if(!exchange)target.search=url.search
 let body
 if(!read&&!exchange){
  if(Number(req.headers.get('content-length'))>8192)return fail(413,'Too large')
  let data
  try{body=await req.text();if(body.length>8192)return fail(413,'Too large');data=JSON.parse(body||'{}')}catch{return fail(400,'Invalid form')}
  if(path==='sign-in/social'&&!['google','apple'].includes(data?.provider))return fail(400,'Unknown provider')
  if(path==='sign-in/social'&&data.callbackURL!==origin+'/')return fail(400,'Invalid return address')
  // Only the managed auth service may choose the OAuth entry URL.
  // Don't relay caller-controlled redirect, scope or account-linking options.
  if(path==='sign-in/social')data={provider:data.provider,callbackURL:origin+'/',disableRedirect:true}
  headers['content-type']='application/json'
  body=JSON.stringify(data)
 }
 try{
  const r=await fetch(target,{headers,method:read||exchange?'GET':'POST',body,redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(14000)})
  const h=new Headers({'cache-control':'private, no-store','content-type':'application/json','x-content-type-options':'nosniff'})
  copyCookies(r,h)
  if(path==='sign-in/social'&&r.ok){
   const result=await r.json()
   const next=new URL(result.url)
   if(next.protocol!=='https:'||next.username||next.password||next.port)return fail(502,'Invalid provider URL')
   return Response.json({url:next.href,redirect:false},{headers:h})
  }
  if(exchange){
   const account=await r.json()
   if(!r.ok||!account?.user?.id||account.session?.userId!==account.user.id||account.user.emailVerified!==true||!(Date.parse(account.session.expiresAt)>Date.now()))return fail(401,'Sign in with a verified email.')
   return issue(account.user,h,Date.parse(account.session.expiresAt))
  }
  if(path==='sign-out')for(const pair of cookies(req).split('; '))if(pair)h.append('set-cookie',prefix+pair.split('=')[0]+'=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax')
  for(const k of ['set-auth-jwt','set-auth-token','x-neon-auth-session-verifier'])if(r.headers.has(k))h.set(k,r.headers.get(k))
  return new Response(r.body,{status:r.status,headers:h})
 }catch{return fail(503,'Sign-in service unavailable. Please retry.')}
}
