const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict')
const html=fs.readFileSync(__dirname+'/../dist/index.html','utf8')
const env={crypto:require('node:crypto'),NoxAdvanced:require('../dist/advanced.js')}
vm.runInNewContext(html.slice(html.indexOf('function taskAnswer25'),html.indexOf('function runTask25')),env)
const run=env.taskAnswer25,now=new Date(2026,11,29,12).getTime()
let tasks=[{id:'later',title:'tomorrow',at:now+86400000},{id:'old',title:'past',at:now-100000},{id:'closed',title:'closed',done:true,at:now}]
assert.equal(run('hello',tasks,null,now),undefined)
assert.equal(run('/task',tasks,null,now).save,undefined)
const next=run('/task Send proposal',tasks,null,now).save
assert.equal(next.length,4)
const pending=run('aaj ka kaam',next,null,now)
assert.equal(pending.ids.length,2)
assert.equal(pending.ids[0],'old')
assert.equal(run('aaj ka jo krna hai kro ab',next,null,now).ids.length,2)
const done=run('/done 1',next.slice().reverse(),pending.ids,now).save
assert.ok(done.find(t=>t.id==='old').done)
assert.equal(run('/done 1',done,pending.ids,now).save,undefined)
assert.equal(run('/done 9',done,pending.ids,now).save,undefined)
assert.equal(run('/today',done,null,now).ids.length,1)
assert.equal(run('/today',[],null,now).ids.length,0)
console.log('11 Dot checks passed')
