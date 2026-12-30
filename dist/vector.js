let embed
const cache=new Map()
async function vector(s){
 if(cache.has(s))return cache.get(s)
 let v=await embed(s,{pooling:'mean',normalize:true})
 if(cache.size>=150)cache.delete(cache.keys().next().value)
 cache.set(s,v.data);return v.data
}
self.onmessage=async({data:{query,rows}})=>{
 try{
 if(!embed){
 const local=await import('./runtime/transformers.min.js').catch(()=>null)
 const {pipeline,env}=local||await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/transformers.min.js')
 if(local)env.backends.onnx.wasm.wasmPaths=new URL('./runtime/',self.location.href).href
 env.backends.onnx.wasm.numThreads=1;env.allowLocalModels=['localhost','127.0.0.1'].includes(location.hostname);env.localModelPath=new URL('./models/',self.location.href).href
 embed=await pipeline('feature-extraction','Xenova/paraphrase-multilingual-MiniLM-L12-v2',{dtype:'q8',device:'wasm',progress_callback:p=>{if(p.status==='progress')postMessage({status:'Loading search model · '+Math.round(p.progress||0)+'%'})}})
 }
 let q=await vector(query),results=[]
 for(let [i,r] of rows.entries()){
 postMessage({status:'Comparing passages · '+(i+1)+' / '+rows.length})
 let parts=[r.text]
 if(rows.length<=12){let sentences=r.text.split(/(?<=[.!?।])\s+/u).filter(x=>x.length>18)
 if(sentences.length>1)parts.push(...sentences.slice(0,4))}
 let best=-1
 for(let text of parts){
 let v=await vector(text),dot=0
 for(let j=0;j<v.length;j++)dot+=q[j]*v[j]
 best=Math.max(best,dot)
 }
 if(best>=.32)results.push({id:r.id,score:best})
 }
 postMessage({results:results.sort((a,b)=>b.score-a.score).slice(0,12)})
 }catch(e){postMessage({error:e.message})}
}
