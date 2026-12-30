const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm')
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8'),NoxBackup=require('../dist/backup.js')
const between=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i);return html.slice(i,j)}
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1])
let data='',etag='',writes=0
async function rpc(op,id,v){
 if(op==='read')return !data?{empty:true}:etag===v.etag?{unchanged:true,etag}:{etag,data}
 assert.equal(v.etag,etag)
 data=v.data;etag=String(++writes);return {etag}
}
const noop=()=>{},turn=(id,txt)=>[{role:'user',content:txt,chatId:id},{role:'assistant',content:'answer'}]
function device(key,chats){
 const map=new Map([['nox',JSON.stringify(chats)]])
 const localStorage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}
 const c={NoxBackup,structuredClone,crypto,atob,btoa,TextDecoder,TextEncoder,localStorage,ns:'',space:'Personal',chats,active:[],temporary:false,reading:false,busy:false,cloudAccess:true,cloudEligible:()=>true,document:{hidden:false,querySelector:()=>null},$:()=>({value:''}),rpc,render:noop,buttons:noop,renderMemories:noop,notice:noop,autoNote:{},auto:{key,id:'test',etag:''},s:{}}
 vm.createContext(c)
 vm.runInContext(between('function merge46','window.Nox41=')+between(' const utf=new TextEncoder(),bytes=', ' async function identity(pass)')+between(' function usable46',' async function tick42'),c)
 return {c,run:()=>c.exchange46(c.auto),save:()=>map.set('nox',JSON.stringify(c.chats))}
}
;(async()=>{
 const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 const a=device(key,[turn('a','first')]),b=device(key,[turn('b','second')])
 await a.run();await b.run();await a.run()
 assert.equal(a.c.chats.length,2);assert.equal(b.c.chats.length,2)
 assert(!data.includes('first'));assert.equal(writes,2)
 await a.run();await b.run();assert.equal(writes,2)
 a.c.active=a.c.chats[0]
 b.c.chats[1].push(...turn('c','followup'));b.save();await b.run();await a.run()
 assert.equal(a.c.active[2].content,'followup')
 a.c.active.push(...turn('d','branch1'));a.save()
 b.c.chats[1].push(...turn('e','branch2'));b.save()
 await a.run();await assert.rejects(b.run,/Conflicting/)
 assert.equal(b.c.chats[1].at(-2).content,'branch2')
 const merge=a.c.merge46, original=turn('deleted','original')
 assert.throws(()=>merge({nox:[]},{nox:[original]},{nox:[original]}),/Local deletion/)
 assert.throws(()=>merge({nox:[original]},{nox:[]},{nox:[original]}),/Cloud deletion/)
 console.log('PASS known local and cloud deletions halt merge rather than propagating')
 const empty=device(key,[]);await empty.run();assert.equal(empty.c.chats.length,2)
 const bad=device(await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']),[]);await assert.rejects(bad.run);assert.equal(bad.c.chats.length,0)
 console.log('PASS encrypted roundtrip, two-way, idle, extension, conflict, empty device, wrong key')
 const elements={},$=id=>elements[id]??={open:true,value:'',checked:true}
 let plays=[],listens=0,submits=0
 const speechSynthesis={speak:u=>plays.push(u),cancel:noop,pause:noop,resume:noop}
 const v={$,speechSynthesis,window:{speechSynthesis,SpeechRecognition:class{start(){listens++}abort(){}}},SpeechSynthesisUtterance:class{constructor(t){this.text=t}},document:{addEventListener:noop},busy:false,reading:false,speechOn:false,ear:null,draft:t=>$('q').value=t}
 $('model').value='mini';$('q').form={requestSubmit:()=>{submits++;v.busy=true}}
 vm.createContext(v);vm.runInContext(between('let voiceEpoch46','$(\'semantic\').onchange'),v)
 $('listen').onclick();const r=v.ear
 const speak=(text,final)=>r.onresult({results:[Object.assign([{transcript:text}],{isFinal:final})]})
 speak('hello',false);assert.equal(submits,0);speak('hello there',true);assert.equal(submits,1)
 v.busy=false;$('q').value='';v.speakTurn('A test');$('pause46').onclick();assert.equal($('pause46').textContent,'Resume')
 $('pause46').onclick();$('interrupt46').onclick();plays[0].onend();assert.equal(listens,2)
 $('quiet').onclick();$('q').value='draft';$('listen').onclick();assert.equal(listens,2)
 console.log('PASS captions, turn submission, pause, interruption, stale event, draft guard')
 const values=vm.runInNewContext(between('   const values=()=>Array.from(table.rows','   const btn=action(root,')+';values()', {table:{rows:[{cells:[{innerText:'Tea'},{innerText:'Coffee'}]},{cells:[{innerText:'=1+2'},{innerText:'-3.5'}]}]}})
 assert.equal(values,"Tea\tCoffee\n'=1+2\t-3.5")
 console.log('PASS TSV dimensions, formula escaping, negative numbers')
})()