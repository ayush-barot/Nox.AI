const B=require('../dist/backup.js'),assert=require('node:assert/strict');
const id='00000000-0000-4000-8000-000000000000', draft={code:'<!doctype html><html><body><h1>Draft</h1></body></html>',photos:{0:{id,source:'Upload'}},updated:1};
const backup=value=>({format:'nox-workspace',version:1,space:'Personal',data:{nox:[[{role:'user',content:'Make a site'},{role:'assistant',content:'Original',siteDraft90:value}]]}});
assert.doesNotThrow(()=>B.validate(backup(draft),'Personal'))
for(const value of [{...draft,code:'x'.repeat(100001)},{...draft,photos:{0:{id:'invalid',source:'Upload'}}},{...draft,photos:{0:{id,source:'Unknown'}}},{...draft,updated:-1}]){
 assert.throws(()=>B.validate(backup(value),'Personal'),/Invalid Nox backup/)
}
const bad=backup(draft);bad.data.nox[0][0].siteDraft90=draft;
assert.throws(()=>B.validate(bad,'Personal'),/Invalid Nox backup/)
console.log('PASS website draft backup bounds and assistant-message scope')
