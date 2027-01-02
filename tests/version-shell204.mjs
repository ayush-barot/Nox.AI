import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
const html=readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const sw=readFileSync(new URL('../dist/sw.js',import.meta.url),'utf8')
const chat=readFileSync(new URL('../dist/api/chat.mjs',import.meta.url),'utf8')
const images=readFileSync(new URL('../dist/images-v35.js',import.meta.url),'utf8')
const appVersion=html.match(/const build='(\d+)',account=/)?.[1]
assert(appVersion)
assert.equal(chat.match(/version:'(\d+)',setup:/)?.[1],appVersion,'API release mismatch')
assert.equal(sw.match(/const CACHE='nox-shell-v(\d+)'/)?.[1],appVersion,'shell version mismatch')
const imageVersion=images.match(/const imageBuild172='(\d+)'/)?.[1]
assert(imageVersion)
assert.equal(html.match(/images-v35\.js\?v=(\d+)/)?.[1],imageVersion,'HTML image script mismatch')
assert.equal(html.match(/window\.NoxImageBuild204==='(\d+)'/)?.[1],imageVersion,'image asset guard mismatch')
assert.equal(sw.match(/images-v35\.js\?v=(\d+)/)?.[1],imageVersion,'cache image script mismatch')
const handlers=new Map(),base='https://nox.devs.surf/',requested=[]
const context=vm.createContext({
 self:{registration:{scope:base},addEventListener:(name,cb)=>handlers.set(name,cb)},
 location:{origin:'https://nox.devs.surf'},URL,Response,
 caches:{open:async name=>({match:async url=>{requested.push([name,url]);return 'exact cached response'}})},
 fetch:async()=>{throw Error('offline')}
})
vm.runInContext(sw,context)
function dispatch(path,method='GET',mode='same-origin'){
 let result
 handlers.get('fetch')({request:{url:new URL(path,base).href,method,mode},respondWith(v){result=v}})
 return result
}
assert.equal(await dispatch('images-v35.js?v='+imageVersion),'exact cached response')
assert.deepEqual(requested, [['nox-shell-v'+appVersion,base+'images-v35.js?v='+imageVersion]])
assert.equal(dispatch('images-v35.js?v=99999'),undefined,'never map a different requested build to old cached bytes')
assert.equal(dispatch('images-v35.js'),undefined)
assert.equal(dispatch('api/chat'),undefined)
assert.equal(dispatch('api/chat','POST'),undefined)
assert.equal(await dispatch('/','GET','navigate'),'exact cached response')
assert.equal(requested.at(-1)[1],base+'index.html')
console.log('PASS consistent API/HTML/shell/image versions, exact cache fallback only, no API caching')
