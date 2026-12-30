/* Local-first utilities. No private data transmitted by these functions. */
const NoxAdvanced=(()=>{
 const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
 const request=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
 async function db(){let r=indexedDB.open('nox-knowledge-v1'+(window.noxIdentity52?.account&&window.noxIdentity52.account!=='legacy'?'.'+window.noxIdentity52.account:''),1);r.onupgradeneeded=()=>r.result.createObjectStore('documents',{keyPath:'id'});return request(r)}
 async function transaction(mode,fn){let d=await db();try{let t=d.transaction('documents',mode),complete=new Promise((ok,no)=>{t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error||Error('Storage transaction failed'))});let result=await fn(t.objectStore('documents'));await complete;return result}finally{d.close()}}
 function record(space,pages,index){if(!['Personal','Business'].includes(space)||!pages.length||pages.some(p=>typeof p.text!=='string'||typeof p.name!=='string')||pages.reduce((n,p)=>n+p.text.length,0)>2000000)throw Error('Invalid document set');return {version:1,id:uid(),space,name:[...new Set(pages.map(p=>p.name))].join(', '),created:new Date().toISOString(),pages,index}}
 async function save(space,pages,index){let r=record(space,pages,index);await transaction('readwrite',s=>request(s.add(r)));return r}
 async function list(space){return (await transaction('readonly',s=>request(s.getAll()))).filter(r=>r.space===space&&r.version===1)}
 async function remove(space,id){return transaction('readwrite',async s=>{let r=await request(s.get(id));if(r?.space!==space)throw Error('Document not found in this workspace');return request(s.delete(id))})}
 function combineSets(records,ids,space){
  if(!ids.length)throw Error('Select at least one document set.');let selected=records.filter(r=>r.space===space&&ids.includes(r.id));if(selected.length!==new Set(ids).size)throw Error('A selected set is not available in this workspace.');let pages=[],size=0,source=0;
  for(let r of selected){let mapping=new Map();for(let p of r.pages){size+=p.text.length;if(size>2000000||pages.length>=800)throw Error('Selected sets exceed 2 million characters or 800 sections.');let original=p.source??p.name;if(!mapping.has(original))mapping.set(original,++source);pages.push({...p,source:mapping.get(original),name:p.name+' [set '+r.id.slice(0,8)+']'})}}
  return pages
 }
 function knowledgeExport(space,records){
  let data={format:'nox-knowledge',version:1,space,sets:records.filter(r=>r.space===space).map(r=>({pages:r.pages}))};validateKnowledge(data,space);return data
 }
 function validateKnowledge(data,space){
  if(!['Personal','Business'].includes(space)||data?.format!=='nox-knowledge'||data.version!==1||data.space!==space||!Array.isArray(data.sets)||data.sets.length>30)throw Error('Invalid knowledge backup or wrong workspace.');let total=0;
  for(let set of data.sets){if(!Array.isArray(set?.pages)||!set.pages.length||set.pages.length>800)throw Error('Invalid document sections');for(let p of set.pages){if(typeof p?.name!=='string'||!p.name||p.name.length>1000||typeof p.text!=='string'||(p.page!=null&&(!Number.isInteger(p.page)||p.page<1))||(p.source!=null&&(!Number.isInteger(p.source)||p.source<1)))throw Error('Invalid document page');total+=p.text.length;if(total>2000000)throw Error('Knowledge backup exceeds 2 million characters');}}
  return data
 }
 function planKnowledge(data,space,existing){validateKnowledge(data,space);let seen=new Set(existing.filter(r=>r.space===space).map(r=>JSON.stringify(r.pages))),fresh=[];for(let set of data.sets){let tag=JSON.stringify(set.pages);if(!seen.has(tag)){seen.add(tag);fresh.push(set.pages)}}return fresh}
 async function importKnowledge(data,space,build){validateKnowledge(data,space);return transaction('readwrite',async s=>{let existing=await request(s.getAll()),fresh=planKnowledge(data,space,existing);for(let pages of fresh)await request(s.add(record(space,pages,build(pages))));return fresh.length})}
 function cleanSources(items,minYear=0){let seen=new Set(),out=[];for(let item of items){if(typeof item?.name!=='string'||!item.name.trim()||typeof item.url!=='string')continue;let u;try{u=new URL(item.url)}catch{continue}if(u.protocol!=='https:'||u.username||u.password||!['doi.org','en.wikipedia.org'].includes(u.hostname))continue;let key=u.hostname==='doi.org'?u.pathname.toLowerCase():u.href;let year=Number.isInteger(item.year)&&item.year>=1000&&item.year<=9999?item.year:null;if(minYear&&year&&year<minYear||seen.has(key))continue;seen.add(key);out.push({name:item.name.slice(0,500),url:u.href,year,body:typeof item.body==='string'?item.body.slice(0,2200):'',provider:u.hostname==='doi.org'?'Crossref':'Wikipedia'})}return out}
 function report(topic,items,errors=[]){return '# Research: '+topic+'\n\nRetrieved '+items.length+' sources. This is a source digest, not a verified synthesis.\n\n'+items.map((v,i)=>`[${i+1}] ${v.name}${v.year?' ('+v.year+')':''}${v.provider?' · '+v.provider:''}\n${v.url}\n${v.body||'Metadata only; no excerpt available.'}`).join('\n\n')+(errors.length?'\n\nIncomplete sources: '+errors.join('; '):'')}
 function canvasSave(files,id,name,text){if(!name.trim()||name.length>100||text.length>200000)throw Error('Name or content exceeds limit.');let old=files.find(f=>f.id===id);if(!old&&files.length>=30)throw Error('Maximum 30 Canvas files.');let next={id:old?.id||uid(),name:name.trim(),text,history:old?[{text:old.text,time:new Date().toISOString()},...old.history].slice(0,5):[]};return [...files.filter(f=>f.id!==next.id),next]}
 function diff(a,b){let x=a.split('\n'),y=b.split('\n'),start=0,end=0;while(start<Math.min(x.length,y.length)&&x[start]===y[start])start++;while(end<Math.min(x.length,y.length)-start&&x[x.length-1-end]===y[y.length-1-end])end++;return [...x.slice(start,x.length-end).map(s=>'- '+s),...y.slice(start,y.length-end).map(s=>'+ '+s)].join('\n')||'No changes'}
 function due(tasks,now=Date.now()){return tasks.filter(t=>!t.done&&Number.isFinite(t.at)&&t.at<=now)}
 return {record,save,list,remove,combineSets,knowledgeExport,validateKnowledge,planKnowledge,importKnowledge,cleanSources,report,canvasSave,diff,due,uid}
})();if(typeof module!=='undefined')module.exports=NoxAdvanced;
