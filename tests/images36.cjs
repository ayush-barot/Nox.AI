const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const controls = {aspect36:{value:'portrait'},count36:{value:'3'}}
const requests = []
const context = vm.createContext({
  active:[],message(){}, $:id=>controls[id]??={}, AbortController, setTimeout,clearTimeout,
  main:{classList:{remove(){}}},add:()=>({}),notice(){},persist(){},render(){},
  temporary:false,cloudHost:true,business:false,doc:'',cloudMode:true,cloudAccess:true,
  cloudConsent:true,dot25:false,bot:false,meta:()=>({}),group:'',chats:[],crypto,
  createImageBitmap:async()=>({close(){}}),
  fetch:async (url,init)=> {
    if(!init.method)return Response.json({imageAvailable:true})
    requests.push(JSON.parse(init.body))
    return new Response(new Blob(['fixture'],{type:'image/png'}))
  }
})
vm.runInContext(fs.readFileSync(__dirname+'/../dist/images-v35.js','utf8'),context)
const run=code=>vm.runInContext(code,context)
run('imageMode35=true;imageConsent35=true')
assert.equal(run('imageIntent35("wide skyline").aspect'),'portrait')
assert.equal(run('imageIntent35("upscale 2x").count'),1)
controls.thread={replaceChildren(){}}
run('imageLoader35=()=>({step(){},stop(){}});imagePut32=async()=>{};resetImageRefs35=()=>{}')
async function test(){
 await run('runImage35("skyline",imageIntent35("skyline"))')
 assert.equal(requests.length,3)
 assert.ok(requests.every(r=>r.aspect==='portrait'&&r.references.length===0))
 assert.equal(context.active[1].imageIds.length,3)
 controls.count36.value=''
 controls.aspect36.value=''
 run('imageRefs35=[{id:"sample"}];reference35=async()=>"jpeg"')
 await run('runImage35("2 variations wide",imageIntent35("2 variations wide"))')
 assert.equal(requests.length,5)
 assert.deepEqual(requests[4].references,['jpeg'])
 assert.equal(requests[4].aspect,'landscape')
 console.log('Image request tests passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
