#!/usr/bin/env node
// Run a reviewed Nox plan in an isolated browser or deploy a linked Vercel preview.
import {readFileSync,writeFileSync,mkdirSync,openSync,closeSync,readdirSync,lstatSync,realpathSync} from 'node:fs'
import {resolve,join,relative} from 'node:path'
import {createHash,randomUUID} from 'node:crypto'
import {spawn,spawnSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
const [,,planFile,...flags]=process.argv
const fail=msg=>{throw new Error(msg)}
const sha=x=>createHash('sha256').update(x).digest('hex')
if(!planFile)fail('Usage: node runner.mjs plan.json [--project=path] [--approve=review-id] [--background]')
const raw=readFileSync(planFile,'utf8'),p=JSON.parse(raw)
if(p.version!==1||!['browse','preview'].includes(p.kind))fail('Unsupported plan')
const start=p.start?Date.parse(p.start):Date.now()
if(!Number.isFinite(start)||start>Date.now()+7*86400000)fail('Schedule within seven days')
const preview=p.kind==='preview',site=preview?null:new URL(p.url)
if(site&&(site.protocol!=='https:'||site.username||site.password||site.port||site.hostname.endsWith('.local')||!/[a-z]+\.[a-z]{2,}$/i.test(site.hostname)))fail('Use a public HTTPS site')
const projectOption=flags.find(v=>v.startsWith('--project='))
if(preview&&!projectOption)fail('Specify --project=path to your reviewed, linked project')
const root=preview?realpathSync(projectOption.slice(10)):null
function snapshot(){
 const files=[]
 function scan(path){
  for(const name of readdirSync(path).sort()){
   const f=join(path,name),s=lstatSync(f)
   if(s.isSymbolicLink())fail('Remove symlinks before deployment')
   if(['.git','node_modules','.next','.vercel'].includes(name)&&s.isDirectory())continue
   if(/^(\.env|\.npmrc|\.netrc|id_rsa)|\.(pem|key|p12)$/i.test(name))fail('Remove local secrets before deployment')
   if(s.isDirectory())scan(f)
   else if(s.isFile()&&s.size<10000000&&files.length<2000)files.push([relative(root,f),sha(readFileSync(f))])
   else fail('Unsupported project entry or project too large')
  }
 }
 if(root){
  scan(root)
  const link=join(root,'.vercel','project.json')
  if(realpathSync(link)!==link)fail('Use a local Vercel project link')
  const {orgId,projectId}=JSON.parse(readFileSync(link,'utf8'))
  if(!orgId||!projectId)fail('Link the directory with vercel link first')
  files.push(['Vercel target',orgId,projectId])
 }
 return {files,review:sha(JSON.stringify([raw,root,files])).slice(0,20)}
}
const {files,review}=snapshot()
if(!flags.includes('--approve='+review)){
 console.log(JSON.stringify({plan:p,project:root,files:files.map(f=>f[0]),target:files.at(-1),approval:'--approve='+review},null,2))
 console.log('Inspect all files before approval. Preview uploads the linked directory to Vercel. Browser jobs visit up to five pages on the approved origin.')
 process.exit(0)
}
const job=resolve('.nox-jobs',review+'-'+randomUUID())
mkdirSync(job,{recursive:true,mode:0o700})
if(flags.includes('--background')){
 const log=openSync(join(job,'worker.log'),'wx',0o600)
 const child=spawn(process.execPath,[fileURLToPath(import.meta.url),resolve(planFile),...flags.filter(f=>f!=='--background')],{detached:true,stdio:['ignore',log,log]})
 closeSync(log);child.unref();console.log('Worker PID',child.pid,'log',join(job,'worker.log'));process.exit(0)
}
console.log('Job directory',job)
await delay(Math.max(0,start-Date.now()))
if(snapshot().review!==review)fail('Project changed since approval')
if(preview){
 if(relative(root,job).split(/[\\/]/)[0]!=='..')fail('Run the worker from outside the project directory')
 const env={...process.env};delete env.VERCEL_PROJECT_ID;delete env.VERCEL_ORG_ID
 const r=spawnSync('vercel',['deploy','--yes','--target','preview'],{cwd:root,env,encoding:'utf8',timeout:600000,shell:false})
 if(r.error||r.status!==0)fail('Preview failed. Check the Vercel CLI, project access and dashboard.')
 const url=r.stdout.trim().split(/\s+/).at(-1)
 if(!/^https:\/\/[\w.-]+\.vercel\.app\/?$/.test(url))fail('Review deployment in the linked dashboard')
 console.log('Preview',url)
 const response=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(15000)})
 console.log('Preview HTTP status',response.status);await response.body?.cancel()
}else{
 const {chromium}=await import('playwright')
 const browser=await chromium.launch({headless:true})
 try{
  const ctx=await browser.newContext({serviceWorkers:'block',acceptDownloads:false,permissions:[]})
  await ctx.route('**/*',route=>{
   const req=route.request(),url=new URL(req.url())
   return url.origin===site.origin&&!url.username&&!url.password&&['GET','HEAD'].includes(req.method())?route.continue():route.abort()
  })
  await ctx.routeWebSocket('**/*',socket=>socket.close())
  const page=await ctx.newPage(),seen=new Set(),queue=[{url:site.href,score:0}]
  ctx.on('page',popup=>{if(popup!==page)popup.close().catch(()=>{})})
  const terms=String(p.goal||'').toLowerCase().split(/\s+/).filter(x=>x.length>2).slice(0,12)
  const result=[]
  while(queue.length&&seen.size<5){
   const {url}=queue.sort((a,b)=>b.score-a.score).shift()
   if(seen.has(url))continue
   seen.add(url)
   const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:18000})
   const body=await page.locator('body').innerText({timeout:5000})
   result.push({url,status:response?.status(),title:await page.title(),matches:body.split('\n').filter(l=>terms.some(t=>l.toLowerCase().includes(t))).slice(0,15).map(l=>l.slice(0,250))})
   await page.screenshot({path:join(job,seen.size+'.png'),timeout:10000})
   const links=await page.locator('a[href]').evaluateAll(nodes=>nodes.slice(0,150).map(a=>[a.href,a.innerText]))
   for(const [href,label] of links){
    let u;try{u=new URL(href)}catch{continue}
    if(u.origin!==site.origin||u.username||u.password||u.search||/logout|delete|remove|unsubscribe|signout/i.test(href))continue
    u.hash=''
    const score=terms.filter(t=>(label+' '+u.pathname).toLowerCase().includes(t)).length
    if(score)queue.push({url:u.href,score})
   }
  }
  writeFileSync(join(job,'report.json'),JSON.stringify(result,null,2),{mode:0o600})
  console.log('Pages reviewed',result.length)
 }finally{await browser.close()}
}
