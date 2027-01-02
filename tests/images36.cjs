const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const controls = {q:{value:'',oninput(){}}}
const requests = []
const context = vm.createContext({
  window:{},active:[],message(){}, $:id=>controls[id]??={}, AbortController, setTimeout,clearTimeout,
  main:{classList:{remove(){}}},add:()=>({}),notice(){},persist(){},render(){},
  temporary:false,cloudHost:true,business:false,doc:'',cloudMode:true,cloudAccess:true,ns:'',localStorage:{getItem(k){return this[k]??null},setItem(k,v){this[k]=String(v)},removeItem(k){delete this[k]}},
  cloudConsent:true,dot25:false,bot:false,meta:()=>({}),group:'',chats:[],crypto,
  createImageBitmap:async()=>({width:32,height:32,close(){}}),
  fetch:async (url,init)=> {
    if(!init.method)return Response.json({imageAvailable:true})
    requests.push(JSON.parse(init.body))
    return new Response(new Blob(['fixture'],{type:'image/png'}))
  }
})
vm.runInContext(fs.readFileSync(__dirname+'/../dist/images-v35.js','utf8'),context)
const run=code=>vm.runInContext(code,context)
run('setImageConsent116(true)')
assert.equal(run('imageIntent35("3 portrait images banao").aspect'),'portrait')
assert.equal(run('imageIntent35("upscale 2x")'),null)
controls.thread={replaceChildren(){}}
run('imageLoader35=()=>({step(){},stop(){}});imagePut32=async()=>{};resetImageRefs35=()=>{}')
async function test(){
 await run('runImage35("3 portrait images banao",imageIntent35("3 portrait images banao"))')
 assert.equal(requests.length,3)
 assert.ok(requests.every(r=>r.aspect==='portrait'&&r.references.length===0))
 assert.equal(context.active[1].imageIds.length,3)
 for(const q of ['iska colour red kar do','change it to green','isko blue krdo','remove the background'])assert.ok(context.imageIntent35(q),q)
 for(const q of ['hello','how to create an image','image banane ka prompt do','add 2 and 3','create a website','CSS animation bana do'])assert.equal(context.imageIntent35(q),null,q)
 for(const q of ['image banao','ek car ki photo bna do','generate a new image','draw a sneaker','एक फोटो बनाओ'])assert.equal(context.imageIntent35(q).op,'create',q)
 run('imageRefs35=[{id:"sample"}];reference35=async()=>"jpeg"')
 await run('runImage35("2 variations wide",imageIntent35("2 variations wide"))')
 assert.equal(requests.length,5)
 assert.deepEqual(requests[4].references,['jpeg'])
 assert.equal(requests[4].aspect,'landscape')
 console.log('Image request tests passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
