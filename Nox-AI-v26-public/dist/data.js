// CSV inspection and aggregation; no remote processing or spreadsheet formula evaluation.
const NoxData=(()=>{
 function parse(input){
  const text=String(input).replace(/^\uFEFF/,'');if(text.length>2000000)throw Error('CSV exceeds 2 million characters.')
  let rows=[],row=[],cell='',state='plain'
  function pushCell(){row.push(cell);cell='';state='plain';if(row.length>100)throw Error('Maximum 100 columns.')}
  function pushRow(){pushCell();if(row.some(v=>v!==''))rows.push(row);row=[];if(rows.length>20001)throw Error('Maximum 20,000 data rows.')}
  for(let i=0;i<text.length;i++){
   const ch=text[i]
   if(state==='quoted'){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else state='closed'}else cell+=ch;continue}
   if(ch===','){pushCell();continue}
   if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;pushRow();continue}
   if(state==='closed')throw Error('Unexpected character after closing quote.')
   if(ch==='"'){if(cell!=='')throw Error('Unexpected quote in unquoted cell.');state='quoted'}else cell+=ch
  }
  if(state==='quoted')throw Error('Unclosed quoted field.')
  if(row.length||cell||state==='closed')pushRow()
  if(rows.length<2)throw Error('CSV needs a header and at least one data row.')
  let headers=rows.shift();if(rows.some(r=>r.length!==headers.length))throw Error('Inconsistent CSV column count.')
  return {headers:headers.map((x,i)=>x.trim()||`Column ${i+1}`),rows}
 }
 const number=s=>{let v=String(s).trim();return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)&&Number.isFinite(Number(v))?Number(v):null}
 function summarize(data){return data.headers.map((name,i)=>{
  const values=data.rows.map(row=>row[i]).filter(v=>v.trim()!==''),nums=values.map(number),numeric=!!nums.length&&nums.every(v=>v!==null)
  let item={name,index:i,count:values.length,missing:data.rows.length-values.length,numeric}
  if(numeric){const sum=nums.reduce((a,b)=>a+b,0);if(!Number.isFinite(sum))throw Error('Numeric total exceeds safe range.');Object.assign(item,{sum,mean:sum/nums.length,min:Math.min(...nums),max:Math.max(...nums)})}
  return item
 })}
 function group(data,category,value){
  if(!Number.isInteger(category)||!Number.isInteger(value)||category<0||value<0||category>=data.headers.length||value>=data.headers.length)throw Error('Choose valid columns.')
  let groups=new Map(),skipped=0
  for(const row of data.rows){let n=number(row[value]);if(n===null){skipped++;continue}let k=row[category].trim()||'(blank)';let sum=(groups.get(k)||0)+n;if(!Number.isFinite(sum))throw Error('Numeric total exceeds safe range.');groups.set(k,sum)}
  const ranked=[...groups.entries()].map(([label,total])=>({label,total})).sort((a,b)=>Math.abs(b.total)-Math.abs(a.total));return {items:ranked.slice(0,15),totalGroups:ranked.length,skipped}
 }
 function csv(rows){return rows.map(row=>row.map(v=>{let s=String(v??'');if(typeof v==='string'&&/^[\s\u0000-\u001f]*[=+\-@]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')}
 return {parse,summarize,group,csv}
})()
if(typeof module!=='undefined')module.exports=NoxData
