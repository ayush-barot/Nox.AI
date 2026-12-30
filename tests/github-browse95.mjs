import assert from 'node:assert/strict'
import {createHash,randomBytes} from 'node:crypto'
import app from '../dist/api/chat.mjs'
import writer from '../dist/api/github-write.mjs'
const origin='https://nox.devs.surf'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.GEMINI_API_KEY='fixture'
const login=async()=>await app.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'x-nox-session-action':'login','x-nox-access':process.env.NOX_ACCESS_CODE,'content-type':'application/json'},body:'{}'}))
const session=(await login()).headers.get('set-cookie').split(';')[0]
let cookie=session
const post=(body,extra={})=>writer.fetch(new Request(origin+'/api/github-write',{method:'POST',headers:{origin,cookie,'x-nox-github-write':'82','content-type':'application/json',...extra},body:JSON.stringify(body)}))
const token='github_pat_'+'a'.repeat(44)
const hash=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex')
let head='1'.repeat(40),tree='2'.repeat(40),next='3'.repeat(40),calls=[]
const old='old source'
globalThis.fetch=async (url,options)=>{
 const u=new URL(url),p=u.pathname,method=options.method,body=options.body?JSON.parse(options.body):null
 assert.equal(u.hostname,'api.github.com')
 assert.equal(options.headers.Authorization,'Bearer '+token)
 calls.push({p,method,body})
 if(p==='/repos/sample/fixture')return Response.json({full_name:'sample/fixture',permissions:{push:true},default_branch:'main'})
 if(p==='/user')return Response.json({login:'sample'})
 if(p.endsWith('/git/ref/heads/main'))return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:head}})
 if(p.endsWith('/git/commits/'+head))return Response.json({tree:{sha:tree}})
 if(p.endsWith('/git/trees/'+tree))return Response.json({truncated:false,tree:[{path:'index.html',type:'blob',mode:'100755',sha:hash(old),size:old.length},{path:'.env',type:'blob',mode:'100644',sha:hash('secret'),size:6},{path:'docs/notes.md',type:'blob',mode:'100644',sha:hash('notes'),size:5}]})
 if(p.endsWith('/git/blobs/'+hash(old)))return Response.json({encoding:'base64',content:Buffer.from(old).toString('base64')})
 if(method==='POST'&&p.endsWith('/git/blobs'))return Response.json({sha:hash(Buffer.from(body.content,'base64').toString())})
 if(method==='POST'&&p.endsWith('/git/trees')){assert.equal(body.base_tree,tree);assert.deepEqual(body.tree,[{path:'index.html',mode:'100755',type:'blob',sha:hash('new source')},{path:'style.css',mode:'100644',type:'blob',sha:hash('body{}')}]);return Response.json({sha:'4'.repeat(40)})}
 if(method==='POST'&&p.endsWith('/git/commits')){assert.deepEqual(body,{message:'Update site',tree:'4'.repeat(40),parents:[head]});return Response.json({sha:next})}
 if(method==='PATCH'&&p.endsWith('/git/refs/heads/main')){assert.deepEqual(body,{sha:next,force:false});head=next;return Response.json({object:{sha:head}})}
 throw Error('Unexpected endpoint '+p)
}
assert.equal((await post({op:'status'},{cookie:''})).status,401)
assert.equal((await post({op:'status'},{origin:'https://evil.test'})).status,403)
assert.equal((await (await post({op:'status'})).json()).connected,false)
assert.equal((await post({op:'connect',repo:'sample/fixture',token:'ghp_bad'})).status,400)
let connect=await post({op:'connect',repo:'sample/fixture',token})
assert.equal(connect.status,200)
const conn=connect.headers.get('set-cookie');assert.match(conn,/HttpOnly; Secure; SameSite=Strict/);assert(!conn.includes(token))
assert(!JSON.stringify(await connect.json()).includes(token));cookie=session+'; '+conn.split(';')[0]
const other=(await login()).headers.get('set-cookie').split(';')[0]
assert.equal((await (await post({op:'status'},{cookie:other+'; '+conn.split(';')[0]})).json()).connected,false)
const data={branch:'main',message:'Update site',files:[{path:'index.html',content:'new source'},{path:'style.css',content:'body{}'}]}
assert.equal((await post({op:'review',...data,files:[{path:'.env',content:'x'}]})).status,400)
assert.equal((await post({op:'review',...data,files:[{path:'index.html',content:token}]})).status,400)
const browse=await post({op:'browseFiles',branch:'main',filter:'index',confirm:true});assert.equal(browse.status,200)
const listed=await browse.json();assert.equal(listed.expected,head);assert.deepEqual(listed.files.map(x=>x.path),['index.html']);assert(!JSON.stringify(listed).includes('.env'))
const read={op:'readFile',branch:'main',selection:listed.files[0].selection,confirm:true}
const reads=calls.length
assert.equal((await post({...read,confirm:false})).status,400)
assert.equal((await post({...read,selection:'forged'})).status,409)
assert.equal((await post(read,{cookie:other+'; '+conn.split(';')[0]})).status,401)
assert.equal(calls.length,reads)
let savedHead=head;head='8'.repeat(40);assert.equal((await post(read)).status,409);head=savedHead
const loaded=await post(read);assert.equal(loaded.status,200);assert.deepEqual(await loaded.json(),{path:'index.html',content:old,sha:hash(old),expected:head})
assert(calls.every(c=>c.method==='GET'))
let review=await post({op:'review',...data});assert.equal(review.status,200)
let v=await review.json();assert.equal(v.files[0].previous,old);assert.equal(v.files[1].kind,'Add');assert(!JSON.stringify(v).includes(token))
assert(calls.every(c=>c.method==='GET'))
const commit={op:'commit',...data,review:v.review,confirm:true}
assert.equal((await post({...commit,confirm:false})).status,409)
assert.equal((await post({...commit,message:'Changed'})).status,409)
const saveHead=head;head='9'.repeat(40);assert.equal((await post(commit)).status,409);head=saveHead
assert(calls.every(c=>c.method==='GET'))
const result=await post(commit);assert.equal(result.status,200);assert.deepEqual(await result.json(),{pushed:true,repo:'sample/fixture',branch:'main',sha:next,url:'https://github.com/sample/fixture/commit/'+next})
assert.equal((await post(commit)).status,409)
assert.equal(calls.filter(c=>c.method==='PATCH').length,1)
const disconnect=await post({op:'disconnect'});assert.match(disconnect.headers.get('set-cookie'),/Max-Age=0/)
console.log('PASS scoped source browse, selected exact read, confirmation, owner/stale rejection, reviewed commit')
