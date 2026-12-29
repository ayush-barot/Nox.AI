const assert=require('node:assert/strict'),B=require('../dist/backup.js')
function store(values={}){
 return {getItem:k=>values[k]??null,setItem:(k,v)=>values[k]=v,removeItem:k=>delete values[k]}
}
const chat=[{role:'user',content:'Hi'},{role:'assistant',content:'Hello',refs:{name:'notes',rows:[{name:'notes',text:'ok'}]}}]
let src=store({nox:JSON.stringify([chat]),projects:'["Test"]',profile:'old',noxBots:'[{"name":"A","rules":"B"}]',noxShelf:'[{"name":"file","pages":[{"name":"page","text":"txt"}]}]',canvas:'note','biz.company':'{"name":"Demo"}','biz.profile':'company'})
const b=B.capture(src,'Personal',B.keys),target=store({profile:'keep',projects:'["Other"]'})
assert.equal(Object.keys(b.data).length,6)
assert.equal(B.capture(src,'Business',B.keys).data.company.name,'Demo')
assert.throws(()=>B.validate(b,'Business'))
assert.throws(()=>B.validate({...b,version:2},'Personal'))
assert.throws(()=>B.validate({...b,data:{bad:[]}},'Personal'))
assert.throws(()=>B.validate({...b,data:{nox:[[{role:'user',content:'X'},{role:'assistant',content:'x',sources:[{name:'x',url:'javascript:void(0)'}]}]]}},'Personal'))
let plan=()=>B.plan(target,'Personal',b,B.keys)
assert.equal(target.getItem('nox'),null)
B.commit(target,plan())
assert.equal(target.getItem('profile'),'keep')
assert.equal(target.getItem('projects'),'["Other","Test"]')
assert.equal(target.getItem('nox'),JSON.stringify([chat]))
assert.ok(plan().every(e=>!e.added))
assert.deepEqual(B.capture(src,'Personal',['canvas']).data,{canvas:'note'})
let stale=plan();target.setItem('canvas','changed');assert.throws(()=>B.commit(target,stale))
let rollback=store(),set=rollback.setItem;rollback.setItem=(k,v)=>{if(k==='projects')throw Error();set(k,v)}
assert.throws(()=>B.commit(rollback,B.plan(rollback,'Personal',b,B.keys)))
assert.equal(rollback.getItem('nox'),null)
console.log('15 backup checks passed')
