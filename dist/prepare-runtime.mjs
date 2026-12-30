// Copy the pinned browser distribution alongside the site, without any user data.
import {createHash} from 'node:crypto'
import {mkdir,writeFile,rename,rm} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
const root=fileURLToPath(new URL('./',import.meta.url))
const temp=join(root,'.runtime-stage')
const files={
 'ort-wasm-simd-threaded.jsep.mjs':'08fb86ec433c78bfb032c5d84a68b8e8e5a8d81268fa39e24314179a5767a5b9',
 'ort-wasm-simd-threaded.jsep.wasm':'c46655e8a94afc45338d4cb2b840475f88e5012d524509916e505079c00bfa39',
 'transformers.min.js':'8154eee40d77f246ccd5a49f06e8e6d707cc01f91b6c56e32c9290c418dc6d9a'
}
try{
 await mkdir(temp,{recursive:true})
 for(const [file,hash] of Object.entries(files)){
  const data=execFileSync('curl',['-fsSL','--max-time','45','https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/'+file],{maxBuffer:26000000})
  if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Unexpected distribution hash for '+file)
  await writeFile(join(temp,file),data)
 }
 await mkdir(join(root,'runtime'),{recursive:true})
 for(const file of Object.keys(files))await rename(join(temp,file),join(root,'runtime',file))
 console.log('Verified Nox local inference runtime')
}catch(e){
 console.warn('Local runtime unavailable. Browser CDN fallback remains enabled.',e.message)
 if(process.argv.includes('--required'))process.exitCode=1
}finally{await rm(temp,{recursive:true,force:true})}
