let generator
self.onmessage=async({data:{id,model,messages,maxTokens}})=>{
 let send=(type,value)=>postMessage({id,type,value})
 try{
 const local=await import('./runtime/transformers.min.js').catch(()=>null)
 const {pipeline,env,TextStreamer}=local||await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/transformers.min.js')
 if(!generator){
 env.allowLocalModels=['localhost','127.0.0.1'].includes(location.hostname);env.localModelPath=new URL('./models/',self.location.href).href
 env.useBrowserCache=true
 if(local)env.backends.onnx.wasm.wasmPaths=new URL('./runtime/',self.location.href).href
 env.backends.onnx.wasm.numThreads=self.crossOriginIsolated?Math.max(1,Math.min(4,self.navigator.hardwareConcurrency||1)):1
 let last
 generator=await pipeline('text-generation',model==='qwen'?'onnx-community/Qwen2.5-0.5B-Instruct':'HuggingFaceTB/SmolLM2-360M-Instruct',{dtype:model==='qwen'?'int8':'q4',device:'wasm',progress_callback:p=>{
 if(p.status!=='progress')return
 if(typeof p.file==='string'&&Number.isFinite(p.loaded))send('progress',{file:p.file,loaded:p.loaded})
 let percent=Math.floor(p.progress||0),file=String(p.file||'model').split('/').pop(),label='Loading '+file+' · '+percent+'%'
 if(label!==last){send('status',label);last=label}
 }})
 }
 send('ready');if(!messages)return
 send('status','Preparing token-budgeted context…')
 await import('./context.js')
 const tokenizer=generator.tokenizer
 const fitted=self.NoxContext.fit(messages,list=>tokenizer.encode(tokenizer.apply_chat_template(list,{tokenize:false,add_generation_prompt:true}),{add_special_tokens:false}).length)
 messages=fitted.messages
 send('status',`Context: ${fitted.tokens}/${fitted.budget} input tokens · ${fitted.kept} earlier turns included`)
 send('status','Nox is writing…')
 const streamer=new TextStreamer(generator.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:t=>send('chunk',t)})
 let result=await generator(messages,{streamer,max_new_tokens:[96,160,240,340,450].includes(maxTokens)?maxTokens:450,do_sample:false,return_full_text:false})
 let t=result[0].generated_text
 send('done',typeof t==='string'?t:t.at(-1).content)
 }catch(e){send('error',String(e.message||e).slice(0,180))}
}
