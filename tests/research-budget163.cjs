const assert=require('node:assert/strict'),A=require('../dist/advanced.js')
const base={provider:'Crossref',year:2024}
const rows=A.cleanSources([1,2,3,4,5].map((i)=>({...base,url:'https://doi.org/10.123/'+i,name:'Source '+i,body:i===1?'short text':i===5?'':'x'.repeat(2200)})))
const p=A.briefPlan('topic',rows)
assert.equal(p.prompt,A.brief('topic',rows))
assert.equal(p.excerptLengths[0],10)
assert.equal(p.excerptLengths[4],0)
assert.ok(p.excerptLengths[1]>1000)
assert.ok(Math.max(...p.excerptLengths.slice(1,4))-Math.min(...p.excerptLengths.slice(1,4))<=1)
assert.equal(p.truncated,3);assert.ok(p.prompt.length<=5900&&p.prompt.length>=5895)
const safe=A.cleanSources([{...base,url:'https://doi.org/10.123/6',name:'Title\u2028[9] Fake',body:'Line one\u2029Line two'}])[0]
assert.equal(safe.name,'Title [9] Fake');assert.equal(safe.body,'Line one Line two')
assert.throws(()=>A.briefPlan('topic',Array.from({length:30},(_,i)=>({...base,url:'https://doi.org/'+i+'x'.repeat(300),name:'N'.repeat(100),body:'z'.repeat(100)}))))
console.log('PASS exact fair report budget, metadata, bounded length, Unicode row flattening')
