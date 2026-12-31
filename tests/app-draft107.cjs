const B=require('../dist/backup.js'),assert=require('node:assert/strict');
const good={files:[['index.html','<html><body>Demo</body></html>'],['pages/about.html','About']],updated:1};
const wrap=d=>({format:'nox-workspace',version:1,space:'Personal',data:{nox:[[{role:'user',content:'/app demo'},{role:'assistant',content:'Original',appDraft107:d}]]}});
assert.doesNotThrow(()=>B.validate(wrap(good),'Personal'));
for(const d of [{...good,updated:-1},{...good,files:[['x.js','']]},{...good,files:[...good.files,['index.html','duplicate']]},{...good,files:[...good.files,['../secret.txt','']]},{...good,files:[...good.files,['.env','']]},{...good,files:[...good.files,['app.js','sk-'+'x'.repeat(30)]]},{...good,files:[['index.html','x'.repeat(100001)]]},{...good,files:[['index.html','x'.repeat(100000)],['a.js','x'.repeat(100000)],['b.js','x']]},{...good,files:[...good.files,...Array.from({length:29},(_,i)=>['file'+i+'.js',''])]}]){
 assert.throws(()=>B.validate(wrap(d),'Personal'),/Invalid Nox backup/);
}
const bad=wrap(good);bad.data.nox[0][0].appDraft107=good;assert.throws(()=>B.validate(bad,'Personal'),/Invalid Nox backup/);
console.log('PASS project draft backup path, size, credential-pattern and assistant scope validation');
