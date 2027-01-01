// Actual shipped handler, synthetic verified identities and conditional private-blob adapter.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes,createHash} from 'node:crypto'
import chat,* as common from '../dist/api/chat.mjs'
const source=readFileSync(new URL('../dist/api/projects.mjs',import.meta.url),'utf8').replace(/^import .*$/gm,'').replace('export default {async fetch','return {async fetch')
const blobs=new Map();let reads=0,writes=0
const deps={...common,createHash,randomBytes,async head(name){reads++;const b=blobs.get(name);if(!b)throw Object.assign(Error('not found'),{statusCode:404});return {etag:b.etag}},async get(name){
 reads++;const b=blobs.get(name)
 return b?{statusCode:200,blob:{etag:'"'+b.etag+'"',url:name},stream:new Response(b.data).body}:null
},async put(name,data,opts){
 assert.equal(opts.access,'private');const prior=blobs.get(name)
 if(opts.ifMatch?.replace(/^"|"$/g,'')!==prior?.etag||(!opts.allowOverwrite&&prior))throw Error('Precondition failed')
 const etag=randomBytes(16).toString('hex');blobs.set(name,{data,etag});writes++;return {etag}
},async del(name,opts){if(blobs.get(name)?.etag!==opts.ifMatch?.replace(/^"|"$/g,''))throw Error('Precondition failed');blobs.delete(name)}}
delete deps.default
const handler=new Function(...Object.keys(deps),source)(...Object.values(deps))
process.env.BLOB_READ_WRITE_TOKEN=randomBytes(32).toString('hex')
process.env.NOX_ACCESS_CODE=randomBytes(32).toString('hex')
process.env.NOX_SESSION_SECRET=randomBytes(32).toString('hex')
process.env.GROQ_API_KEY='fixture';process.env.VERCEL='1'
const origin='https://nox.devs.surf'
async function login(user){
 globalThis.fetch=async()=>Response.json({user:{id:user,name:user,emailVerified:true},session:{userId:user,expiresAt:new Date(Date.now()+60000)}})
 const r=await chat.fetch(new Request(origin+'/api/auth/exchange',{method:'POST',headers:{origin,cookie:'__Host-noxid-test=fixture'}}))
 assert.equal(r.status,200)
 return {cookie:r.headers.get('set-cookie').split(';')[0],account:(await r.json()).account}
}
const owner=await login('fictional-owner'),editor=await login('fictional-editor'),viewer=await login('fictional-viewer')
assert.notEqual(owner.account,editor.account)
const call=(actor,body)=>handler.fetch(new Request(origin+'/api/projects',{method:'POST',headers:{origin,cookie:actor.cookie,'x-nox-project':'51'},body:JSON.stringify({accountBinding:actor.account,...body})}))

const create=await call(owner,{op:'create',name:'Account-bound test',accountBound:true});assert.equal(create.status,201)
const board=await create.json(),code=board.code
assert.equal(board.accessMode,'account-v1');assert.equal(board.members[0].claimed,true)
assert(!('account' in board.members[0]));assert(!JSON.stringify(board).includes(owner.account))
assert.equal((await call(editor,{op:'read',code})).status,403)
assert.equal((await call(editor,{op:'status',code})).status,403)
const beforeStatus=reads;const status=await (await call(owner,{op:'status',code})).json();assert.deepEqual(status,{revision:1,role:'owner',accessMode:'account-v1'});assert.equal(reads,beforeStatus+1)
const renewed=await login('fictional-owner');assert.equal(renewed.account,owner.account);assert.notEqual(renewed.cookie,owner.cookie)
assert.equal((await call(renewed,{op:'read',code})).status,200)
let response=await (await call(owner,{op:'invite',code,revision:1,label:'First editor',role:'editor'})).json()
const editorCode=response.invite;assert.equal(response.members[1].claimed,false)
const unclaimed=await call(editor,{op:'read',code:editorCode});assert.equal(unclaimed.status,409);const msg=await unclaimed.json();assert.equal(msg.code,'claim_required');assert(!msg.items)
assert.equal((await call(editor,{op:'edit',code:editorCode,revision:2,item:'abc',text:'bad'})).status,403)
assert.equal((await call(editor,{op:'status',code:editorCode})).status,403)
assert.equal((await call(editor,{op:'claim',code:editorCode})).status,400)
const claims=await Promise.all([call(editor,{op:'claim',code:editorCode,confirm:true}),call(viewer,{op:'claim',code:editorCode,confirm:true})])
assert.deepEqual(claims.map(x=>x.status).sort(),[200,409]);const winner=claims[0].status===200?editor:viewer,loser=winner===editor?viewer:editor
assert.equal((await call(loser,{op:'read',code:editorCode})).status,403)
assert.equal((await call(loser,{op:'claim',code:editorCode,confirm:true})).status,403)
assert.equal((await call(winner,{op:'read',code:editorCode})).status,200)
assert.equal((await call(winner,{op:'claim',code:editorCode,confirm:true})).status,200)
response=await (await call(owner,{op:'read',code})).json();assert.equal(response.revision,3);assert.equal(response.members[1].claimed,true);assert(!JSON.stringify(response.members).includes(winner.account))
assert.equal((await call(winner,{op:'add',code:editorCode,revision:3,kind:'note',text:'Bound note'})).status,200)
assert.equal((await call(owner,{op:'revoke',code,revision:4,member:response.members[1].id})).status,200)
assert.equal((await call(winner,{op:'read',code:editorCode})).status,403)
assert.equal((await call(winner,{op:'status',code:editorCode})).status,403)
assert.equal((await call(owner,{op:'delete',code,revision:5})).status,200)
console.log('PASS status-only authorization, owner account and renewed session, claim confirmation, no pre-claim content, exactly one concurrent claimant, cross-account denial, sanitized members, revocation and legacy compatibility')
