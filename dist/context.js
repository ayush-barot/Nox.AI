// Local context selection. Token cost is supplied by the loaded model tokenizer.
const NoxContext=(()=>{
 const terms=s=>new Set((String(s).normalize('NFKC').toLowerCase().match(/[\p{L}\p{M}\d]+/gu)||[]).filter(t=>t.length>2&&!['the','and','what','how','that','this','you','with','for','from','was','were','hai','kya','aur','batao'].includes(t)))
 function candidates(turns,query){
  const q=terms(query),pairs=[]
  for(let i=Math.max(0,turns.length-80);i+1<turns.length;i+=2){
   const a=turns[i],b=turns[i+1]
   if(a.role!=='user'||b.role!=='assistant'||b.interrupted||b.refs)continue
   const text=terms(a.content+' '+b.content)
   pairs.push({i,score:[...q].filter(t=>text.has(t)).length,pair:[a,b].map(m=>({role:m.role,content:m.content.slice(0,6000)}))})
  }
  const recent=pairs.slice(-3).reverse(),older=pairs.slice(0,-3).filter(p=>p.score>0).sort((a,b)=>b.score-a.score||b.i-a.i)
  return [...recent,...older,...pairs.slice(0,-3).reverse().filter(p=>!p.score)].slice(0,12).sort((a,b)=>a.i-b.i).map(p=>p.pair).flat()
 }
 function fit(messages,count,budget=1800){
  if(messages.length<2||messages[0].role!=='system'||messages.at(-1).role!=='user')throw Error('Invalid chat context')
  const system=messages[0],last=messages.at(-1),base=[system,last]
  let tokens=count(base)
  if(!Number.isFinite(tokens)||tokens>budget)throw Error('Question and instructions exceed the local model context budget. Shorten the question, memory or attached evidence.')
  const history=messages.slice(1,-1),q=terms(last.content),pairs=[]
  for(let i=0;i+1<history.length;i+=2){
   if(history[i].role!=='user'||history[i+1].role!=='assistant')continue
   const pair=history.slice(i,i+2),words=terms(pair.map(m=>m.content).join(' '))
   pairs.push({i,pair,score:[...q].filter(t=>words.has(t)).length})
  }
  const recent=pairs.slice(-3).reverse(),old=pairs.slice(0,-3).sort((a,b)=>b.score-a.score||b.i-a.i),chosen=[]
  for(const p of [...recent,...old]){
   const attempt=[...chosen,p].sort((a,b)=>a.i-b.i),next=[system,...attempt.flatMap(x=>x.pair),last],n=count(next)
   if(Number.isFinite(n)&&n<=budget){chosen.push(p);tokens=n}
  }
  return {messages:[system,...chosen.sort((a,b)=>a.i-b.i).flatMap(x=>x.pair),last],tokens,kept:chosen.length,omitted:pairs.length-chosen.length,budget}
 }
 function followup(query,turns){
  // Only use a preceding document question for short, explicitly dependent turns.
  if(query.length>160||!/(?:\b(?:it|that|those|them|same|previous|above|its|their|also|and what|and when|and how)\b|^(?:aur|uska|uski|uske|isko|isme|iska|iske|તેનું|તેના|त्याचे|त्याचा|उसका|उसकी|इसका|और)(?:\s|$))/iu.test(query))return query
  const prev=turns.at(-1),question=turns.at(-2)
  return prev?.refs?.rows?.length&&question?.role==='user'?query+' '+question.content.slice(0,300):query
 }
 function memoryText(records){return records.filter(x=>x.enabled!==false).map(x=>x.text).join('\n').slice(0,1000)}
 function reference(query,rows){
 if(!rows?.length)return null
 let m=query.match(/(?:\bsource|\breference|\bfile|\bpassage)\s*#?\s*(\d+)|\[(\d+)\]/i)
 if(!m)return null
 let r=rows[Number(m[1]||m[2])-1]
 return r?[r]:[]
 }
 function scoped(rows,scope){return scope===null?[]:rows.filter(v=>v&&((typeof v.project==='string'?v.project:v.project==null?'':null)===scope))}
 function replaceScoped(rows,scope,next){if(scope===null)throw Error('Temporary chat cannot save context.');return [...rows.filter(v=>!scoped([v],scope).length),...next.map(v=>({...v,project:scope}))]}
 return {candidates,fit,followup,memoryText,reference,scoped,replaceScoped}
})()
if(typeof module!=='undefined')module.exports=NoxContext

if(typeof self!=='undefined')self.NoxContext=NoxContext
