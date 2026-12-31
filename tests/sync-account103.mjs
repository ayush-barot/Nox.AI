import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto'
import app from '../dist/api/chat.mjs'
const text=readFileSync(new URL('../dist/api/chat.mjs',import.meta.url),'utf8')
const syncSource=text.slice(text.indexOf('let syncWindow'),text.indexOf('// Authorization code flow')).replace("await import('@vercel/blob')",'store')
const authSource=text.slice(text.indexOf("const digest="),text.indexOf('function authenticated'))
const auth=new Function('createHash','createHmac','timingSafeEqual',authSource+';return identity52')(createHash,createHmac,timingSafeEqual)
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture';process.env.BLOB_READ_WRITE_TOKEN='fixture'
const origin='https://nox.devs.surf',url=origin+'/api/chat'
const a='a'.repeat(64),b='b'.repeat(64),id='c'.repeat(64)
function signed(account){
 const payload=(Math.floor(Date.now()/1000)+3600)+'.'+randomBytes(24).toString('base64url')+account
 const signature=createHmac('sha256',process.env.NOX_SESSION_SECRET).update('nox-session-v30:'+payload).digest('base64url')
 return '__Host-nox_session='+payload+'.'+signature
}
const a1=signed(a),a2=signed(a),b1=signed(b)
const identity=c=>auth(new Request(url,{headers:{cookie:c}}))
assert.equal(identity(a1),a);assert.equal(identity(a2),a);assert.equal(identity(b1),b)
const blobs=new Map(),calls=[]
let rev=0
const store={
 get:async path=>{calls.push(path);const v=blobs.get(path);return v?{statusCode:200,blob:{etag:v.etag},stream:new Response(v.data).body}:null},
 head:async path=>({etag:blobs.get(path).etag}),
 put:async(path,data,opts)=>{calls.push(path);if(blobs.has(path)&&opts.ifMatch!==blobs.get(path).etag)throw Error('Precondition failed');const etag='rev'+(++rev);blobs.set(path,{data,etag});return{etag,url:path}},
 del:async path=>blobs.delete(path)
}
const sync=new Function('store','reply','randomBytes',syncSource+';return sync41')(store,(body,status=200)=>({body,status}),randomBytes)
const data=Buffer.alloc(42,3).toString('base64'),scope='account-v3'
assert.equal((await sync({id,op:'write',data,etag:'',scope,account:b},identity(a1))).status,200)
const same=await sync({id,op:'read',scope},identity(a2));assert.equal(same.body.data,data)
assert.equal((await sync({id,op:'read',scope,account:a},identity(b1))).body.empty,true)
assert.equal((await sync({id,op:'read'},identity(a1))).body.empty,true)
assert(calls.includes('nox/account-v3/'+a+'/'+id+'.enc')&&calls.includes('nox/account-v3/'+b+'/'+id+'.enc')&&calls.includes('nox/v1/'+id+'.enc'))
// V125 current clients pin the account used to derive their key.
assert.equal((await sync({id,op:'read',scope,accountBinding:a},identity(a2))).body.data,data)
const boundBefore=calls.length
for(const op of ['read','write','probe']){
 assert.equal((await sync({id,op,scope,accountBinding:a,data,etag:''},identity(b1))).status,409)
}
assert.equal((await sync({id,op:'read',scope,accountBinding:'invalid'},identity(a1))).status,400)
assert.equal(calls.length,boundBefore,'stale tab reached storage')
const before=calls.length
assert.equal((await sync({id,op:'read',scope},'legacy')).status,403)
assert.equal((await sync({id,op:'read',scope:'unknown'},a)).status,400)
assert.equal(calls.length,before)
const post=(action,body={},cookie='',headers={})=>app.fetch(new Request(url,{method:'POST',headers:{origin,cookie,'x-nox-session-action':action,'content-type':'application/json',...headers},body:JSON.stringify(body)}))
const login=await post('login',{},'',{'x-nox-access':process.env.NOX_ACCESS_CODE})
const legacy=login.headers.get('set-cookie').split(';')[0]
assert.equal((await post('sync',{id,op:'read',scope},legacy)).status,403)
assert.equal((await post('sync',{id,op:'read',scope:'wrong'},a1)).status,400)
assert.equal((await post('sync',{id,op:'read',scope})).status,401)
assert.equal((await post('sync',{id,op:'read',scope,accountBinding:a},b1)).status,409)
assert.equal((await post('sync',{id,op:'probe',scope,accountBinding:'invalid'},a1)).status,400)
assert(text.includes("if(syncing)return await sync41(body,identity52(req))"))
console.log('PASS stable signed account isolation, separate legacy path, untrusted account field ignored, current account binding and stale tab denial before storage, legacy/unauthenticated denial')
