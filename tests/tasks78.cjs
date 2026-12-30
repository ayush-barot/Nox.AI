const A=require('../dist/advanced.js'),assert=require('node:assert/strict')
const start=new Date(2026,11,20,9,30).getTime(),now=new Date(2026,11,30,10,0).getTime()
const t={id:'a',at:start,repeat:'daily',hour:9,minute:30,done:false}
const next=A.completeTask(t,now)
assert.equal(new Date(next.at).getDate(),31);assert.equal(new Date(next.at).getHours(),9);assert.equal(new Date(next.at).getMinutes(),30)
assert.notEqual(A.taskOccurrence(t),A.taskOccurrence(next));assert.equal(A.due([{...t,paused:true}],now).length,0)
assert.equal(A.completeTask({...t,repeat:'once'},now).done,true)
const weekly=A.completeTask({...t,repeat:'weekly'},now)
assert.equal(new Date(weekly.at).getDay(),new Date(start).getDay());assert.ok(weekly.at>now)
const fs=require('node:fs'),vm=require('node:vm'),html=fs.readFileSync(__dirname+'/../dist/index.html','utf8'),env={crypto:require('node:crypto'),NoxAdvanced:A}
vm.runInNewContext(html.slice(html.indexOf('function taskAnswer25'),html.indexOf('function runTask25')),env)
const today=env.taskAnswer25('/today',[t,{...t,id:'b',paused:true}],null,now)
assert.equal(today.ids.length,1)
const done=env.taskAnswer25('/done 1',[t],today.ids,now).save
assert.equal(done[0].at,next.at)
assert.equal(env.taskAnswer25('/done 1',done,today.ids,now).save,undefined)
console.log('PASS calendar recurrence, missed occurrence coalescing, pause, Dot stale occurrence protection')
