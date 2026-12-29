/* Pure validation and conflict handling for v16 features. */
const NoxV16=(()=>{
 function plan(text,allowed){
  if(typeof text!=='string'||text.length>6500)throw Error('Invalid model plan');
  const steps=(typeof module!=='undefined'?require('./v15-core.js'):NoxV15).plan(text);
  for(const s of steps){if(!allowed.includes(s.tool))throw Error('Tool not enabled: '+s.tool);if(['gmail','drive','github'].includes(s.tool)&&s.input!=='list')throw Error('Only metadata list is allowed');if(s.tool==='math'){const r=(typeof module!=='undefined'?require('./math.js'):NoxMath).calculate(s.input);if(!r||r.error)throw Error('Invalid arithmetic step')}}
  return steps;
 }
 function reconcile(base,local,remote){if(!base||!remote||base.user!==remote.user||base.space!==remote.space||remote.revision<base.revision)return 'stop';const l=local!==base.note,r=remote.revision!==base.revision;if(!r&&remote.note!==base.note)return 'stop';return l&&r?(local===remote.note?'pull':'conflict'):l?'push':r?'pull':'idle'}
 function doi(value){const x=String(value).trim().replace(/^https:\/\/doi\.org\//i,'');if(x.length>200||!/^10\.\d{4,9}\/[!-~]+$/.test(x)||/[<>"?#]/.test(x))throw Error('Enter a valid DOI');return x.toLowerCase()}
 function verifyDoi(expected,record){const id=doi(expected);if(!record||typeof record.DOI!=='string'||doi(record.DOI)!==id)throw Error('DOI mismatch');const title=Array.isArray(record.title)?record.title[0]:'';if(typeof title!=='string'||!title.trim())throw Error('No title returned');return {doi:id,title:title.slice(0,2000),year:record.published?.['date-parts']?.[0]?.[0]||null,url:'https://doi.org/'+id,scope:'Registry metadata only; claims and full text not verified'}}
 return {plan,reconcile,doi,verifyDoi};
})();
if(typeof module!=='undefined')module.exports=NoxV16;
