/* Local structural citation review of exact research brief source numbers.
   No browsing, claim verification, or model calls. */
;(()=>{
 const el=(tag,text='',parent)=>{const e=document.createElement(tag);e.textContent=text;parent?.append(e);return e}
 const prefix='Write a concise research brief about '
 const marker='\n\nSources supplied for this brief\n'
 function links(query){
  if(typeof query!=='string'||!query.startsWith(prefix)||query.length>12000)return []
  const result=[]
  for(const m of query.matchAll(/^\[(\d{1,4})\] (https:\/\/(?:en\.wikipedia\.org|doi\.org)\/\S+) (Wikipedia|OpenAlex|Crossref) ([^\n]*)/gm)){
   const [,id,url,provider,title]=m
   try{const u=new URL(url);if(u.protocol!=='https:'||!['en.wikipedia.org','doi.org'].includes(u.hostname)||u.username||u.password)continue}catch{continue}
   // The research workspace deliberately flattens source excerpts to one
   // text line. Only accept the explicit immediately following evidence label;
   // older or edited prompts without it have unknown evidence, not invented text.
   const following=query.slice(m.index+m[0].length).replace(/^\r?\n/,'').split(/\r?\n/,1)[0]||''
   const retrieved=following.startsWith('Retrieved excerpt: ')?following.slice('Retrieved excerpt: '.length):''
   const evidence=retrieved.trim()?'excerpt':following==='Metadata only; no excerpt available.'?'metadata':'unknown'
   result.push({id:Number(id),url,name:'['+id+'] '+provider+' · '+title.trim().slice(0,120),evidence,excerpt:evidence==='excerpt'?retrieved:''})
   if(result.length>=30)break
  }
  return result
 }
 const appendix=rows=>marker+rows.map(x=>x.name+' '+x.url).join('\n')
 function inspect(query,answer){
  const sources=links(query);if(!sources.length)return null
  const suffix=appendix(sources),raw=String(answer||'')
  const original=raw.endsWith(suffix)?raw.slice(0,-suffix.length):raw,mask=x=>x.replace(/[^\n]/g,'\u0000')
  const body=original.replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g,mask).replace(/\x60[^\x60\n]*\x60/g,mask)
  const counts=new Map(),cited=new Set(),unknown=new Set(),invalid=[],contexts=new Map(),differentTargets=[],unreviewedTargets=[]
  for(const x of sources)counts.set(x.id,(counts.get(x.id)||0)+1)
  let scanned=0,capped=false
  for(const m of body.matchAll(/\[([0-9]+(?:\s*[,\-–]\s*[0-9]+)*)\]/g)){
   if(++scanned>200){capped=true;break}
   for(const part of m[1].split(',')){
    const pair=part.trim().split(/[-–]/).map(x=>Number(x.trim()))
    if(pair.length>2||pair.some(n=>!Number.isSafeInteger(n)||n<1||n>9999)||pair.length===2&&(pair[1]<pair[0]||pair[1]-pair[0]>20)){
     if(invalid.length<30)invalid.push(m[0].slice(0,80));continue
    }
    const first=pair[0],last=pair.at(-1)
    for(let n=first;n<=last;n++){
     cited.add(n);if(!counts.has(n))unknown.add(n)
     // Capture a bounded exact answer fragment around this citation, never
     // infer which sentence or claim the citation actually supports.
     if(counts.has(n)){
      const start=Math.max(body.lastIndexOf('\n',m.index-1),body.lastIndexOf('\u0000',m.index-1))+1,tail=body.slice(m.index+m[0].length),boundary=tail.search(/[\n\u0000]/)
      const lineEnd=boundary<0?body.length:m.index+m[0].length+boundary,left=Math.max(start,m.index-110),right=Math.min(lineEnd,m.index+m[0].length+110)
      const fragment=(left>start?'…':'')+original.slice(left,right).trim()+(right<lineEnd?'…':'')
      const seen=contexts.get(n)||[]
      if(fragment&&!seen.includes(fragment)&&seen.length<3){seen.push(fragment);contexts.set(n,seen)}
     }
    }
   }
   // For ordinary single-number Markdown links, compare their explicit
   // destination to the supplied URL. Other Markdown syntax is not resolved.
   if(/^\[\d{1,4}\]$/.test(m[0])){
    const id=Number(m[1]),tail=body.slice(m.index+m[0].length,m.index+m[0].length+2048)
    if(tail.startsWith('(')&&counts.get(id)===1){
     const target=tail.match(/^\((https?:\/\/[^\s()]+)\)/i)
     if(target){
      let same=false;try{same=new URL(target[1]).href===new URL(sources.find(x=>x.id===id).url).href}catch{}
      if(!same&&!differentTargets.includes(id))differentTargets.push(id)
     }else if(!unreviewedTargets.includes(id))unreviewedTargets.push(id)
    }
   }
  }
  const ambiguous=[...counts].filter(([,n])=>n>1).map(([id])=>id),uncited=[...counts.keys()].filter(id=>!cited.has(id)),matched=[...cited].filter(id=>counts.get(id)===1)
  const metadataCited=sources.filter(x=>cited.has(x.id)&&x.evidence==='metadata').map(x=>x.id),unknownEvidenceCited=sources.filter(x=>cited.has(x.id)&&x.evidence==='unknown').map(x=>x.id)
  return {sources,cited:[...cited],matched,unknown:[...unknown],invalid,ambiguous,uncited,capped,metadataCited,unknownEvidenceCited,contexts:Object.fromEntries(contexts),differentTargets,unreviewedTargets}
 }
 function warnings(query,answer){
  const a=inspect(query,answer);if(!a)return ''
  let text=''
  if(!a.cited.length)text+='\n\nCitation check: no numbered citations were found. Review the source excerpts before relying on this report.'
  if(a.unknown.length)text+='\n\nCheck citations: an index is outside the supplied sources.'
  if(a.invalid.length||a.ambiguous.length||a.capped)text+='\n\nCitation check: ambiguous, invalid or unreviewed citation groups were found.'
  if(a.metadataCited.length)text+='\n\nEvidence check: metadata-only sources were cited (numbers '+[...new Set(a.metadataCited)].join(', ')+'). Metadata may establish a title or year, not a research finding.'
  if(a.differentTargets.length)text+='\n\nCitation link check: some linked numbers point to a different URL than supplied ('+a.differentTargets.join(', ')+'). Review the original links.'
  return text
 }
 function card(parent,query,answer){
  const a=inspect(query,answer);if(!a)return
  const d=el('details','',parent);d.className='researchAudit159'
  el('summary','Review numbered citations · '+a.matched.length+' of '+new Set(a.sources.map(x=>x.id)).size+' supplied numbers matched',d)
  el('p','Structural reference check only. This does not verify that any source supports a claim. Uncited supplied sources are not necessarily an error.',d)
  el('p',a.unknown.length?'Unknown citation numbers: '+a.unknown.join(', '):'No unknown numbers detected in the checked groups.',d)
  if(a.invalid.length)el('p','Invalid citation groups: '+a.invalid.join(', '),d)
  if(a.ambiguous.length)el('p','Duplicate supplied source numbers: '+a.ambiguous.join(', '),d)
  if(a.capped)el('p','Review limit reached; more citation groups may exist.',d)
  if(a.differentTargets.length)el('p','Different citation link destinations: '+a.differentTargets.join(', ')+'. Compare the supplied URL below; no link was opened.',d)
  if(a.unreviewedTargets.length)el('p','Citation link format not checked: '+a.unreviewedTargets.join(', ')+'.',d)
  if(a.metadataCited.length)el('p','Cited metadata-only numbers: '+[...new Set(a.metadataCited)].join(', ')+'. Metadata alone does not establish findings.',d)
  if(a.unknownEvidenceCited.length)el('p','Cited numbers with no explicit supplied evidence label: '+[...new Set(a.unknownEvidenceCited)].join(', ')+'. Review the original prompt.',d)
  const withExcerpt=a.sources.filter(x=>x.evidence==='excerpt').length
  el('p',withExcerpt+' with supplied excerpt · '+a.sources.filter(x=>x.evidence==='metadata').length+' metadata only · '+a.sources.filter(x=>x.evidence==='unknown').length+' unlabelled evidence',d)
  for(const x of a.sources){
   const label=a.ambiguous.includes(x.id)?'Ambiguous':a.cited.includes(x.id)?'Cited':'Not cited'
   const p=el('p',label+' · ',d),link=el('a',x.name,p);link.href=x.url;link.target='_blank';link.rel='noopener noreferrer'
   const fragments=a.contexts[x.id]||[]
   if(fragments.length){const context=el('details','',d);el('summary','View answer context · '+x.id,context);el('p','Up to three exact fragments surrounding the number, not verified claims.',context);for(const fragment of fragments)el('p',fragment,context)}
   if(x.evidence==='excerpt'){const excerpt=el('details','',d);el('summary','View supplied excerpt · '+x.id,excerpt);el('p',x.excerpt,excerpt)}
   else el('p',x.evidence==='metadata'?'Metadata only; no excerpt was supplied.':'No explicit excerpt label in the saved prompt.',d)
  }
  const cp=el('button','Copy supplied evidence report',d);cp.type='button';cp.onclick=()=>copy('Structural citation review; these are supplied excerpts and answer context, not verified findings.\n'+(a.differentTargets.length?'Different citation link destinations: '+a.differentTargets.join(', ')+'\n':'')+(a.unreviewedTargets.length?'Citation link format not checked: '+a.unreviewedTargets.join(', ')+'\n':'')+a.sources.map(x=>(a.cited.includes(x.id)?'Cited':'Not cited')+' · '+x.name+'\n'+x.url+'\n'+(a.contexts[x.id]?.length?'Answer context (up to three fragments):\n'+a.contexts[x.id].join('\n')+'\n':'')+(x.evidence==='excerpt'?'Supplied excerpt: '+x.excerpt:x.evidence==='metadata'?'Metadata only; no excerpt supplied.':'No explicit excerpt label.')).join('\n\n'))
 }
 const style=el('style','',document.head);style.textContent='.researchAudit159{border:1px solid var(--line);border-radius:10px;padding:8px;margin:8px 0;overflow-wrap:anywhere}.researchAudit159 summary{min-height:44px;cursor:pointer}.researchAudit159 p{margin:6px 0}'
 window.NoxCitation159={links,appendix,inspect,warnings,card}
 if(!busy&&active.some(m=>m.role==='user'&&links(m.content).length))render()
})()
