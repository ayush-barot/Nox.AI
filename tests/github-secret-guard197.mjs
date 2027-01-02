import assert from 'node:assert/strict'
import {randomBytes,createHash} from 'node:crypto'
import app from '../dist/api/chat.mjs'
import writer from '../dist/api/github-write.mjs'
const origin='https://nox.devs.surf'
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex');process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex');process.env.GEMINI_API_KEY='fixture'
const login=await app.fetch(new Request(origin+'/api/chat',{method:'POST',headers:{origin,'x-nox-session-action':'login','x-nox-access':process.env.NOX_ACCESS_CODE,'content-type':'application/json'},body:'{}'}))
let cookie=login.headers.get('set-cookie').split(';')[0]
const post=body=>writer.fetch(new Request(origin+'/api/github-write',{method:'POST',headers:{origin,cookie,'x-nox-github-write':'82','content-type':'application/json'},body:JSON.stringify(body)}))
const token='github_pat_'+'a'.repeat(44),calls=[]
const fixtureSecrets=['sk-proj-'+'Q'.repeat(34),'gsk_'+'R'.repeat(40),'AKIA'+'Z'.repeat(16),'AIza'+'T'.repeat(35),'xoxb-'+'W'.repeat(28),'CLOUDFLARE_API_TOKEN="'+'N'.repeat(32)+'"','-----BEGIN ENCRYPTED PRIVATE KEY-----']
let existing='safe source';const sha=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex')
globalThis.fetch=async (url,options)=>{
 const p=new URL(url).pathname;calls.push([p,options.method])
 if(p==='/repos/sample/fixture')return Response.json({full_name:'sample/fixture',permissions:{push:true},default_branch:'main'})
 if(p==='/user')return Response.json({login:'sample'})
 if(p.endsWith('/git/ref/heads/main'))return Response.json({ref:'refs/heads/main',object:{type:'commit',sha:'1'.repeat(40)}})
 if(p.endsWith('/git/commits/'+'1'.repeat(40)))return Response.json({tree:{sha:'2'.repeat(40)}})
 if(p.endsWith('/git/trees/'+'2'.repeat(40)))return Response.json({tree:[{path:'index.js',type:'blob',mode:'100644',sha:sha(existing),size:existing.length}]})
 if(p.endsWith('/git/blobs/'+sha(existing)))return Response.json({encoding:'base64',content:Buffer.from(existing).toString('base64')})
 throw Error('Unexpected provider operation '+p)
}
const connect=await post({op:'connect',repo:'sample/fixture',token});assert.equal(connect.status,200);cookie+='; '+connect.headers.get('set-cookie').split(';')[0]
const base={op:'review',branch:'main',message:'Update source',files:[{path:'index.js',content:'const x=1'}]}
const count=calls.length
for(const secret of fixtureSecrets){
 const r=await post({...base,files:[{path:'index.js',content:'// '+secret}]})
 assert.equal(r.status,400);assert(!(await r.text()).includes(secret));assert.equal(calls.length,count)
}
for(const bad of [{message:fixtureSecrets[0]},{files:[{path:fixtureSecrets[1]+'.js',content:'safe'}]},{branch:fixtureSecrets[2]},{op:'reviewPR',headBranch:'work',baseBranch:'main',title:'Fix',body:fixtureSecrets[3]}]){
 const r=await post({...base,...bad});assert.equal(r.status,400);assert.equal(calls.length,count)
}
const fakeRaster=Buffer.concat([Buffer.from([255,216,255]),Buffer.from(fixtureSecrets[0])])
assert.equal((await post({...base,files:[{path:'a.jpg',encoding:'base64',content:fakeRaster.toString('base64')}]})).status,400);assert.equal(calls.length,count)
let r=await post({...base,files:[{path:'index.js',content:'const api=process.env.OPENAI_API_KEY; const example={GROQ_API_KEY:"your_api_key_here"};'}]});assert.equal(r.status,200)
existing='const privateToken="'+fixtureSecrets[0]+'"'
r=await post(base);assert.equal(r.status,409);assert(!(await r.text()).includes(fixtureSecrets[0]))
assert(calls.every(([,m])=>m==='GET'))
console.log('PASS expanded credential signatures, hardcoded secret key, path/message/PR/raster guards, placeholder and environment use allowed, existing secret withheld, no GitHub writes')
