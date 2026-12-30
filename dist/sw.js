/* Cache only shipped public app assets. Never cache API requests, documents, or remote models. */
const CACHE='nox-shell-v61.0';
const SHELL=['index.html','images-v35.js?v=52.1','previews49.js','projects51.js','model-profiles60.js?v=54.1','work-actions61.js?v=58','workspace62.js?v=58','mobile63.js?v=56','usage65.js?v=57','pages66.js?v=59.1','privacy69.js?v=61','signedout.html','thor.webp','advanced-ui.js','v14.js','v15-core.js','v15.js','v16-core.js','v16.js','v17-core.js','v17.js','v18-core.js','v18.js','advanced.js','backup.js','context.js','data.js','math.js','model.js','office.js','rag.js','session.js','transfer.js','vector.js','manifest.webmanifest','icon-192.png','icon-512.png'];
const base=self.registration.scope;
const urls=SHELL.map(x=>new URL(x,base).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(urls))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('nox-shell-')&&k!==CACHE).map(k=>caches.delete(k))))));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const u=new URL(e.request.url);if(u.origin!==location.origin)return;const target=e.request.mode==='navigate'&&[new URL(base).pathname,new URL('index.html',base).pathname].includes(u.pathname)?urls[0]:u.pathname===new URL('images-v35.js?v=52.1',base).pathname?new URL('images-v35.js?v=52.1',base).href:urls.includes(u.href)?u.href:null;if(!target)return;e.respondWith(fetch(e.request).catch(()=>caches.open(CACHE).then(c=>c.match(target)).then(r=>r||Response.error())))});
