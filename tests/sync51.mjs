import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
const text=readFileSync(new URL('../dist/api/chat.mjs',import.meta.url),'utf8')
const src=text.slice(text.indexOf('let syncWindow'),text.indexOf('// Authorization code flow')).replace("await import('@vercel/blob')",'store')
const id=randomBytes(32).toString('hex')
let etag='rev1',data=Buffer.alloc(40,6).toString('base64'),changed=false
const store={
 get:async()=>({statusCode:200,blob:{etag:'"'+etag+'"'},stream:new Response(data).body}),
 head:async()=>({etag:changed?'rev2':etag}),
 put:async(name,value,opts)=>{
  if(opts.ifMatch!==etag)throw Error('Precondition failed')
  data=value;return {etag:etag='saved'}
 }
}
process.env.BLOB_READ_WRITE_TOKEN='test'
const sync=new Function('store','reply',src+';return sync41')(store,(body,status=200)=>({body,status}))
const read=await sync({op:'read',id})
assert.equal(read.body.etag,'rev1')
assert.equal(read.body.data,data)
assert((await sync({op:'read',id,etag:'rev1'})).body.unchanged)
changed=true
assert.equal((await sync({op:'read',id})).status,409)
changed=false
assert.equal((await sync({op:'write',id,data,etag:'stale'})).status,409)
assert.equal((await sync({op:'write',id,data,etag:read.body.etag})).body.etag,'saved')
console.log('PASS sync ETag and concurrent read/write checks')
