const NoxSession=(()=>{
 function gate(){
 let current=0
 return {begin:()=>++current,valid:id=>current===id,end:id=>{if(current===id)current++}}
 }
 function history(turns,query){
 let used=0,result=[],max=Math.max(900,5400-query.length)
 for(let i=turns.length-2;i>=0&&result.length<12;i-=2){
 let q=turns[i],a=turns[i+1]
 if(a.interrupted||a.refs)continue
 let pair=[q,a].map(m=>({role:m.role,content:m.content.slice(0,1000)}))
 let size=pair[0].content.length+pair[1].content.length
 if(used+size>max&&result.length)break
 used+=size;result.unshift(...pair)
 }
 return result
 }
 function save(store,key,temporary,data){
 try{if(temporary)store.removeItem(key);else store.setItem(key,JSON.stringify(data));return true}catch{return false}
 }
 function restore(store,key,chats){
 try{
 let d=JSON.parse(store.getItem(key)||'{}')
 const chat=chats.find(c=>c[0]?.chatId&&c[0].chatId===d.id);return {chat:chat||[],draft:(!d.id||chat)&&typeof d.draft==='string'?d.draft:'',slot:typeof d.slot==='string'?d.slot:'',model:['mini','qwen',''].includes(d.model)?d.model:'mini'}
 }catch{return {chat:[],draft:'',slot:'',model:'mini'}}
 }
 function attempt(info,start){
 let first=null,ready=null,end=null,status='running',files=new Map()
 return {first:t=>{if(first===null)first=t},ready:t=>{if(ready===null)ready=t},progress:p=>{if(p&&typeof p.file==='string'&&Number.isFinite(p.loaded)&&p.loaded>=0)files.set(p.file,Math.max(files.get(p.file)||0,p.loaded))},finish:(s,t)=>{if(end===null){end=t;status=s}},snapshot:()=>({...info,status,readyMs:ready===null?null:Math.round(ready-start),firstMs:first===null?null:Math.round(first-start),totalMs:end===null?null:Math.round(end-start),reportedBytes:[...files.values()].reduce((a,b)=>a+b,0)})}
 }
 function describeAttempt(m){
 const sec=n=>n===null?'—':(n/1000).toFixed(2)+' s'
 return `${m.model} · ${m.warm?'warm':'cold worker'} · ${m.kind} · ${m.status}\n${m.device} · ${m.online?'online':'offline'}\nReady ${sec(m.readyMs)} | First text ${sec(m.firstMs)} | Total ${sec(m.totalMs)}\nModel file progress: ${(m.reportedBytes/1048576).toFixed(1)} MiB (not network bytes)`
 }
 return {gate,history,save,restore,attempt,describeAttempt}
})()
if(typeof module!=='undefined')module.exports=NoxSession
