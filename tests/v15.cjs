const assert=require('node:assert/strict'),v=require('../dist/v15-core.js');
const base={user:'a',hash:'old',revision:2},remote={user:'a',revision:2};
for(const [local,r,expected] of [[{hash:'old'},remote,'idle'],[{hash:'new'},remote,'upload'],[{hash:'old'},{...remote,revision:3},'review-download'],[{hash:'new'},{...remote,revision:3},'conflict'],[{hash:'old'},{...remote,user:'b'},'stop']])assert.equal(v.syncDecision(base,local,r),expected);
assert.deepEqual(v.plan('math: 2+2\nreason: explain'),[{tool:'math',input:'2+2'},{tool:'reason',input:'explain'}]);
assert.equal(v.plan('GMAIL: list')[0].tool,'gmail');
for(const input of ['', 'shell: rm -rf /', 'reason:', 'math: 2+2\n'.repeat(7), 'reason: '+'x'.repeat(1001)])assert.throws(()=>v.plan(input));
console.log('12 v15 assertions passed');
