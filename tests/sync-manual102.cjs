const assert=require('node:assert/strict'),fs=require('node:fs'),B=require('../dist/backup.js')
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8')
const src=html.slice(html.indexOf('function merge46'),html.indexOf('window.Nox41='))
const plan=new Function(src+';return manualSyncPlan102')()
const turn=(id,q)=>[{role:'user',content:q,chatId:id},{role:'assistant',content:'answer'}]
const short=turn('fixture','initial'),long=[...short,{role:'user',content:'followup'},{role:'assistant',content:'new answer'}]
const base={nox:[short],projects:['one'],canvas:'old note',memories:[{id:'m',text:'existing',source:'UI',created:'date'}]}
const values=Object.fromEntries(Object.entries(base).map(([k,v])=>['biz.'+k,k==='canvas'?v:JSON.stringify(v)]))
const storage={getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}
const keys=['nox','projects','memories','canvas']
let result=plan(storage,'biz.',keys,base,{nox:[long],projects:['one','two']})
assert.deepEqual(result.merged.nox,[long]);assert.equal(result.entries.length,2);assert.deepEqual(result.merged.projects,['one','two'])
assert.equal(result.entries.find(e=>e.key==='biz.nox').old,JSON.stringify([short]))
assert.equal(plan(storage,'biz.',keys,{...base,nox:[long]},{nox:[short]}).entries.length,0)
assert.throws(()=>plan(storage,'biz.',keys,base,{nox:[turn('fixture','different')]}),/Conflicting edits/)
assert.throws(()=>plan(storage,'biz.',keys,base,{memories:[{...base.memories[0],text:'different'}]}),/Conflicting edits/)
assert.throws(()=>plan(storage,'biz.',keys,base,{canvas:'new note'}),/Canvas edits differ/)
assert.throws(()=>plan(storage,'biz.',keys,base,{nox:[short,short]}),/Duplicate cloud identifiers/)
assert.throws(()=>plan(storage,'biz.',keys,{...base,nox:[short,short]},{nox:[short]}),/Duplicate local identifiers/)
assert.equal(values['biz.nox'],JSON.stringify([short]))
B.commit(storage,result.entries)
assert.equal(values['biz.nox'],JSON.stringify([long]));assert.equal(values.nox,undefined)
values['biz.nox']='[]'
assert.throws(()=>B.commit(storage,result.entries),/Data changed/)
console.log('PASS manual sync chat extension, conflicting records, workspace scope, duplicates and stale local commit')
