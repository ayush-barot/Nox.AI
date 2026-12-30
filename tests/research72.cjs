const A=require('../dist/advanced.js'),assert=require('node:assert/strict')
const meta={name:'Metadata',url:'https://doi.org/10.123/a',provider:'Crossref',year:2023}
const excerpt={name:'Abstract',url:'https://doi.org/10.123/A',provider:'OpenAlex',body:'Actual result.\nSecond sentence.'}
for(const rows of [[meta,excerpt],[excerpt,meta]]){
 const unique=A.cleanSources(rows,2020)
 assert.equal(unique.length,1);assert.equal(unique[0].provider,'OpenAlex');assert.equal(unique[0].year,2023);assert.equal(unique[0].body,'Actual result. Second sentence.')
 assert.equal(A.cleanSources(rows,2024).length,0)
}
assert.equal(A.openAlexAbstract({world:[1],Hello:[0],bad:[-1,3001]}),'Hello world')
assert.equal(A.openAlexAbstract(null),'')
assert.equal(A.cleanSources([{...meta,url:'https://doi.org:8443/10.123/a'}]).length,0)
const many=Array.from({length:17},(_,i)=>({...meta,url:'https://doi.org/10.123/'+i,name:'Title '+i,body:'a'.repeat(2200)}))
const brief=A.brief('topic',many)
assert.ok(brief.length<=5900);assert.equal([...brief.matchAll(/^\[\d+\] https:\/\/doi\.org\//gm)].length,17)
assert.throws(()=>A.brief('topic',[]))
assert.match(A.brief('topic',[{...meta,body:''}]),/Metadata only; no excerpt available/)
console.log('Research source merge, reconstructed abstract, safe URLs, budget and labels passed')
