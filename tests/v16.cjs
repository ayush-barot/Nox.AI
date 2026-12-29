const assert=require('node:assert/strict'),v=require('../dist/v16-core.js');
const b={user:'alice',space:'Personal',note:'old',revision:2};
for(const [draft,remote,want] of [['old',b,'idle'],['new',b,'push'],['old',{...b,note:'new',revision:3},'pull'],['my',{...b,note:'their',revision:3},'conflict'],['same',{...b,note:'same',revision:3},'pull'],['old',{...b,user:'bob'},'stop'],['old',{...b,space:'Business'},'stop'],['old',{...b,revision:1},'stop'],['old',{...b,note:'changed'},'stop']])assert.equal(v.reconcile(b,draft,remote),want);
assert.deepEqual(v.plan('math: 3*9\nreason: summarize',['math','reason']),[{tool:'math',input:'3*9'},{tool:'reason',input:'summarize'}]);
for(const [plan,allowed] of [['gmail: list',['math']],['github: delete',['github']],['shell: cat /etc/passwd',['shell']],['math: 1/0',['math']],['```\nreason: yes\n```',['reason']]])assert.throws(()=>v.plan(plan,allowed));
assert.equal(v.doi('https://doi.org/10.1234/AbC'),'10.1234/abc');for(const d of ['https://evil.test/10.1234/a','10.1234/','10.1234/a?secret','10.1234/<tag>'])assert.throws(()=>v.doi(d));
assert.equal(v.verifyDoi('10.1234/a',{DOI:'10.1234/A',title:['A paper']}).title,'A paper');assert.throws(()=>v.verifyDoi('10.1234/a',{DOI:'10.1234/b',title:['Other paper']}));assert.throws(()=>v.verifyDoi('10.1234/a',{DOI:'10.1234/a'}));
console.log('23 v16 assertions passed');
