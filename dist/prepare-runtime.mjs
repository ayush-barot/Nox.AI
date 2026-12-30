// Copy the pinned browser distribution alongside the site, without any user data.
import {createHash} from 'node:crypto'
import {mkdir,writeFile,rename,rm,copyFile,readdir} from 'node:fs/promises'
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
 const pack=execFileSync('npm',['pack','@huggingface/transformers@3.5.2','--silent','--ignore-scripts'],{cwd:temp,encoding:'utf8',timeout:120000}).trim()
 if(pack!=='huggingface-transformers-3.5.2.tgz')throw Error('Unexpected runtime package')
 for(const [file,hash] of Object.entries(files)){
  const data=execFileSync('tar',['-xOf',join(temp,pack),'package/dist/'+file],{maxBuffer:26000000})
  if(createHash('sha256').update(data).digest('hex')!==hash)throw Error('Unexpected distribution hash for '+file)
  await writeFile(join(temp,file),data)
 }
 await mkdir(join(root,'runtime'),{recursive:true})
 for(const file of Object.keys(files))await rename(join(temp,file),join(root,'runtime',file))
 if(process.argv.includes('--publish')){
  const out=join(root,'public')
  await mkdir(out,{recursive:true})
  const {build}=await import('esbuild')
  await build({stdin:{contents:"import {createAuthClient} from '@neon/auth';window.noxAuthClient=createAuthClient(location.origin+'/api/auth')",resolveDir:root},bundle:true,minify:true,platform:'browser',outfile:join(out,'identity52.js')})
  for(const f of await readdir(root,{withFileTypes:true})){
   if(f.isFile()&&/^[a-zA-Z0-9.-]+\.(?:html|js|png|webp|webmanifest|txt)$/.test(f.name))await copyFile(join(root,f.name),join(out,f.name))
  }
  await copyFile(join(root,'index.html'),join(out,'workspace52.txt'))
  await copyFile(join(root,'login.html'),join(out,'index.html'))
  await mkdir(join(out,'runtime'),{recursive:true})
  for(const file of [...Object.keys(files),'NOTICE.txt','ONNX-LICENSE.txt','APACHE-LICENSE.txt'])await copyFile(join(root,'runtime',file),join(out,'runtime',file))
 }
 console.log('Verified Nox local inference runtime')
}catch(e){
 console.warn('Local runtime unavailable. Browser CDN fallback remains enabled.',e.message)
 if(process.argv.includes('--required'))process.exitCode=1
}finally{await rm(temp,{recursive:true,force:true})}
