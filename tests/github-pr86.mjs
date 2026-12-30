import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import app from '../dist/api/chat.mjs'
import writer from '../dist/api/github-write.mjs'
const origin='https://nox.devs.surf'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.GEMINI_API_KEY='fixture'
const login=async()=>await app.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'x-nox-session-action':'login','x-nox-access':process.env.NOX_ACCESS_CODE,'content-type':'application/json'},body:'{}'}))
let cookie=(await login()).headers.get('set-cookie').split(';')[0]
const post=(body)=>writer.fetch(new Request(origin+'/api/github-write',{method:'POST',headers:{origin,cookie,'x-nox-github-write':'82','content-type':'application/json'},body:JSON.stringify(body)}))
const token='github_pat_'+'a'.repeat(44),root='/repos/sample/fixture'
const main='1'.repeat(40),next='2'.repeat(40),baseTree='3'.repeat(40),nextTree='4'.repeat(40)
let base=main,feature=null,calls=[],existing=false
const blob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex')
globalThis.fetch=async(url,opts)=>{
 const u=new URL(url),p=u.pathname,method=opts.method,b=opts.body?JSON.parse(opts.body):null
 assert.equal(u.hostname,'api.github.com');assert.equal(opts.headers.Authorization,'Bearer '+token)
 calls.push({p,method,b})
 if(p===root)return Response.json({full_name:'sample/fixture',default_branch:'main',permissions:{push:true}})
 if(p==='/user')return Response.json({login:'sample'})
 if(p===root+'/git/ref/heads/main')return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:base}})
 if(p===root+'/git/ref/heads/feature/new')return feature?Response.json({ref:'refs/heads/feature/new',object:{type:'commit',sha:feature}}):Response.json({}, {status:404})
 if(p===root+'/git/commits/'+main)return Response.json({tree:{sha:baseTree}})
 if(p===root+'/git/trees/'+baseTree)return Response.json({truncated:false,tree:[]})
 if(p===root+'/git/blobs'&&method==='POST')return Response.json({sha:blob(Buffer.from(b.content,'base64').toString())})
 if(p===root+'/git/trees'&&method==='POST'){assert.equal(b.base_tree,baseTree);return Response.json({sha:nextTree})}
 if(p===root+'/git/commits'&&method==='POST'){assert.deepEqual(b.parents,[main]);return Response.json({sha:next})}
 if(p===root+'/git/refs'&&method==='POST'){assert.deepEqual(b,{ref:'refs/heads/feature/new',sha:next});assert.equal(feature,null);feature=next;return Response.json({ref:'refs/heads/feature/new',object:{sha:next}})}
 if(p===root+'/compare/'+base+'...'+feature){assert.equal(method,'GET');return Response.json({status:'ahead',ahead_by:1,behind_by:0,files:[{filename:'index.html',status:'added',additions:1,deletions:0,patch:'PRIVATE PATCH'}]})}
 if(p===root+'/pulls'&&method==='GET'){assert.equal(u.searchParams.get('head'),'sample:feature/new');assert.equal(u.searchParams.get('base'),'main');return Response.json(existing?[{number:5}]:[])}
 if(p===root+'/pulls'&&method==='POST'){assert.deepEqual(b,{title:'Review site',body:'Tested locally.',head:'feature/new',base:'main',draft:true});existing=true;return Response.json({number:5,head:{sha:feature},base:{sha:base}})}
 throw Error('unexpected '+method+' '+p)
}
const conn=await post({op:'connect',repo:'sample/fixture',token});assert.equal(conn.status,200);cookie+='; '+conn.headers.get('set-cookie').split(';')[0]
const payload={branch:'feature/new',newBranch:true,baseBranch:'main',message:'Update',files:[{path:'index.html',content:'<h1>Hello</h1>'}]}
let r=await post({op:'review',...payload});assert.equal(r.status,200);let v=await r.json();assert.equal(v.source,'main');assert.equal(v.expected,main)
assert(calls.every(c=>c.method==='GET'))
const commit={op:'commit',...payload,review:v.review,confirm:true}
base='5'.repeat(40);assert.equal((await post(commit)).status,409);base=main
feature='6'.repeat(40);assert.equal((await post(commit)).status,409);feature=null
assert(calls.every(c=>c.method==='GET'));assert.equal((await post({...commit,confirm:false})).status,409)
r=await post(commit);assert.equal(r.status,200);assert.equal((await r.json()).branch,'feature/new');assert.equal(feature,next);assert.equal(base,main)
assert.equal(calls.filter(c=>c.method==='PATCH').length,0);assert.equal((await post(commit)).status,409)
const pr={headBranch:'feature/new',baseBranch:'main',title:'Review site',body:'Tested locally.',draft:true}
r=await post({op:'reviewPR',...pr});assert.equal(r.status,200);v=await r.json();assert.equal(v.baseSHA,main);assert.equal(v.headSHA,next);assert(!JSON.stringify(v).includes('PRIVATE PATCH'))
const make={op:'createPR',...pr,review:v.review,confirm:true}
assert.equal((await post({...make,title:'Changed'})).status,409);assert.equal((await post({...make,confirm:false})).status,409)
feature='7'.repeat(40);assert.equal((await post(make)).status,409);feature=next
existing=true;assert.equal((await post(make)).status,409);existing=false
assert.equal(calls.filter(c=>c.p===root+'/pulls'&&c.method==='POST').length,0)
r=await post(make);assert.equal(r.status,200);assert.deepEqual(await r.json(),{created:true,number:5,repo:'sample/fixture',url:'https://github.com/sample/fixture/pull/5',exactHeads:true})
assert.equal((await post(make)).status,409)
assert.equal(calls.filter(c=>c.p===root+'/pulls'&&c.method==='POST').length,1)
console.log('PASS new immutable branch-ref creation, no force update, stale/duplicate rejection, reviewed PR body and branch heads, one creation (mock)')
