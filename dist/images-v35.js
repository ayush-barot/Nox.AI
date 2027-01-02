/* In-chat image pipeline. No separate generator screen. */
let imageRefs35=[],refUrls35=[],imageConsent35=false;
// The managed account storage proxy (scope52.js) already isolates this key.
// Keep existing same-account consent; recheck it before every image send.
const imageAccount110=window.noxIdentity52?.account==='legacy'?'legacy':/^[a-f0-9]{64}$/.test(window.noxIdentity52?.account||'')?window.noxIdentity52.account:'anonymous'
const imageConsentKey200='nox.image.consent35'
function refreshImageConsent116(){try{imageConsent35=localStorage.getItem(imageConsentKey200)==='yes'}catch{imageConsent35=false}return imageConsent35}
function setImageConsent116(allow){
 try{if(allow)localStorage.setItem(imageConsentKey200,'yes');else localStorage.removeItem(imageConsentKey200)}catch{return false}
 return refreshImageConsent116()===!!allow
}
refreshImageConsent116()
window.addEventListener?.('storage',refreshImageConsent116)
// Separate image bytes and personalized home backgrounds for each account.
const imageStore110='nox-generated-images-v110.'+imageAccount110
function openImageDb110(name){return new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains('images'))r.result.createObjectStore('images')};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function imageDb32(){return openImageDb110(imageStore110)}
async function imagePut32(id,blob){const db=await imageDb32();try{await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').put(blob,id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}}
async function readImage110(db,id){try{return await new Promise((resolve,reject)=>{const r=db.transaction('images','readonly').objectStore('images').get(id);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}finally{db.close()}}
async function imageGet32(id){
 const current=await readImage110(await imageDb32(),id)
 if(current!==undefined)return current
 // Do not read arbitrary old IDs, including the shared non-UUID home backdrop.
 if(!window.noxLegacyImageAllowed110?.(id))return undefined
 const old=await readImage110(await openImageDb110('nox-generated-images-v32'),id)
 if(!(old instanceof Blob))return undefined
 try{
  const db=await imageDb32()
  try{await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').add(old,id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)})}finally{db.close()}
 }catch{
  // A concurrent restore may have added the preferred new copy.
  try{const newer=await readImage110(await imageDb32(),id);if(newer!==undefined)return newer}catch{}
 }
 return old
}
function imageNoticeText35(text,allow=false){
 const box=$('imageNotice35');box.replaceChildren();box.hidden=!text;if(!text)return;box.append(document.createTextNode(text));
 if(allow){const b=add('button','Allow cloud image processing',box);b.type='button';b.onclick=()=>{if(!setImageConsent116(true)){imageNoticeText35('Could not save image permission. Your draft is unchanged.',true);return}imageNoticeText35('Cloud image processing enabled.');document.querySelector('form').requestSubmit()}}
}
function updateRefs35(){
 const box=$('imageRefs35');if(!box)return;for(const u of refUrls35)URL.revokeObjectURL(u);refUrls35=[];box.replaceChildren();box.hidden=!imageRefs35.length;
 imageRefs35.forEach((r,i)=>{const item=add('div','',box);item.className='ref35';const pic=add('img','',item);pic.alt=r.name||'Reference photo';const u=URL.createObjectURL(r.blob);refUrls35.push(u);pic.src=u;pic.title='Adjust photo';pic.tabIndex=0;pic.setAttribute('role','button');pic.onclick=()=>edit36(r.blob);pic.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pic.click()}};const x=add('button','×',item);x.type='button';x.setAttribute('aria-label','Remove image '+(i+1));x.onclick=()=>{if(!busy&&!reading){imageRefs35.splice(i,1);if(imageRefs35.length)updateRefs35();else resetImageRefs35()}}});
}
function resetImageRefs35(){
 imageRefs35=[];
 if($('imageRefs35')){updateRefs35();imageNoticeText35('')}
}
// Browser-native HEIF decoding only; no remote conversion, original file is untouched.
function heif170(file){return /\.(?:heic|heif)$/i.test(file.name)||/^image\/(?:heic|heif)$/i.test(file.type)}
function photoDimensions170(width,height){if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)throw Error('Could not read image dimensions.');if(width*height>40000000){const e=Error('Photo exceeds 40 megapixels. Export a smaller copy (under 40 MP and 10 MB), then attach it.');e.code='photo-too-large';throw e;}}
async function photoElement187(file){
 const url=URL.createObjectURL(file),img=new Image();let timer;
 try{await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('Image element decode unavailable'));timer=setTimeout(()=>reject(Error('Image element decode timed out')),12000);img.src=url});return {image:img,width:img.naturalWidth,height:img.naturalHeight,close:()=>{img.src='';URL.revokeObjectURL(url)}}}
 catch(e){img.src='';URL.revokeObjectURL(url);throw e}finally{clearTimeout(timer);img.onload=img.onerror=null}
}
// Some browsers can display a photo even when ImageBitmap is unavailable.
// Both decoding paths are local, with a bounded image-element wait and cleanup.
async function decodePhoto187(blob){
 let decoded;
 try{const im=await createImageBitmap(blob);decoded={image:im,width:im.width,height:im.height,close:()=>im.close()}}
 catch{decoded=await photoElement187(blob)}
 try{photoDimensions170(decoded.width,decoded.height);return decoded}catch(e){decoded.close();throw e}
}
async function preparePhoto170(file){
 const heif=heif170(file);let decoded;
 try{decoded=await decodePhoto187(file)}
 catch(e){if(e.code==='photo-too-large')throw e;if(heif)throw Error('This browser cannot decode that HEIC/HEIF photo. Export a JPEG or PNG copy, then attach the copy.');throw Error('Could not decode photo. Choose a valid PNG, JPEG, WebP or GIF.')}
 try{
  if(!heif)return {blob:file,name:file.name};
  const scale=Math.min(1,2048/Math.max(decoded.width,decoded.height)),canvas=canvas35(decoded.width*scale,decoded.height*scale),ctx=canvas.getContext('2d');
  ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(decoded.image,0,0,canvas.width,canvas.height);
  const blob=await blob35(canvas,'image/jpeg',.92);if(blob.type!=='image/jpeg'||!blob.size||blob.size>10000000)throw Error('Could not prepare a JPEG reference. Export a JPEG copy instead.');
  return {blob,name:(file.name||'Photo').replace(/\.(?:heic|heif)$/i,'')+'.jpg',converted:true};
 }finally{decoded.close()}
}
async function attachImages35(files){
 if(files.length>4||files.some(f=>!f.size||f.size>10000000)){notice('Up to four images, 10 MB each. Existing attachments kept.');$('file').value='';return}
 reading=true
 try{
 const refs=[];
 for(const f of files)refs.push(await preparePhoto170(f));
 clearFile();imageRefs35=refs;updateRefs35();const converted=refs.filter(r=>r.converted).length;
 imageNoticeText35((converted?converted+' HEIC/HEIF '+(converted===1?'photo':'photos')+' converted locally to JPEG (up to 2048 px); your original is unchanged. ':'')+'Use /vision to ask about a photo or /ocr to read text. Cloud requests require consent.');$('q').focus()
 }catch(e){notice((e.message||'Could not read image.')+' Existing attachments kept.')}finally{reading=false;$('file').value=''}
}
// Route each message independently. History supplies a reference only for visual edits.
function imageIntent35(query,attachedOverride=null){
 const q=query.trim(),attached=attachedOverride??(imageRefs35.length>0);
 // Never send a previously selected image when the current brief explicitly
 // says not to use or upload source/reference photos. Local-only tools can
 // remain local, but a conflicting brief must retain its draft for review.
 const noReference207=/\b(?:without\s+(?:using|sending|uploading)\s+|(?:do not|don['’]t|never)\s+(?:use|send|upload|include)\s+|ignore\s+|exclude\s+)(?:(?:the|a|any|my|these|those|this|that)\s+){0,2}(?:(?:attached|selected|previous|prior|last|reference|source|original)\s+){0,2}(?:photos?|images?|pictures?|pics?|references?)\b|\b(?:without|no)\s+(?:any\s+)?references?\b(?!\s+to\b)|\b(?:do not|don['’]t|never)\s+(?:send|upload)\s+(?:it|them)\b|\bbina\s+(?:(?:pichli|pichhli|purani|attached|selected)\s+)?(?:reference|photo|image)(?:\s+(?:photo|image|use|kiye|ke)){0,4}\b|\b(?:(?:pichli|pichhli|purani|attached|selected|reference|source|is|iss|yeh)\s+)?(?:photos?|images?|references?)(?:\s+ko)?\s*(?:use|upload|bhej(?:o|na)?)?\s*(?:mat|nahi|nhi|nahin)\b/i.test(q);
 const noUse207=noReference207&&/\b(?:without\s+using|(?:do not|don['’]t|never)\s+use|ignore|exclude|(?:without|no)\s+(?:any\s+)?references?|bina|use\s*(?:mat|nahi|nhi|nahin))\b/i.test(q);
 const latest=active.slice().reverse().find(m=>m.role==='assistant');
 const recent=!!(latest?.imageId||latest?.imageIds?.length||latest?.source==='Cloud vision'&&active.at(-2)?.imageRefs?.length);
 const has=attached||recent;
 const visual=/\b(?:images?|photos?|pics?|pictures?|illustrations?|artwork|wallpapers?|posters?|logos?|thumbnails?|banners?|avatars?|portraits?|sketch|drawing|dp|tasveer|chitra)\b|तस्वीर|फोटो|इमेज/i.test(q);
 if(/^\/cutout\b|(?:ai|neural|portrait) (?:background removal|remove background|cutout)|remove background (?:with )?ai/i.test(q))return {op:'matte',count:1,noReference207,noUse207,prompt:q}
 if(/^\/superres\b|(?:ai upscale|neural upscale|super[- ]?resolution|upscale (?:with )?ai)/i.test(q))return {op:'superres',count:1,noReference207,noUse207,prompt:q}
 const direct=/^\/image(?:\s|$)/i.test(q);
 if(!direct&&!attached&&!/^\/(?:ocr|vision)\b/i.test(q)&&(/\b(?:prompt|tutorial|how to|kaise|kaisa|code|explain|website|component|css|javascript|python|lyrics|essay|article|email|poem)\b/i.test(q)||/^(?:how (?:can|do)|what is|why|write|describe|tell me about)\b/i.test(q)))return null;
 if(/^\/(?:vision|ocr)\b/i.test(q)||(has&&/^(?:describe (?:this|the) (?:image|photo|picture)|what (?:is|can you see) in (?:this|the) (?:image|photo)|read (?:the )?text|extract text|ocr\b)|^(?:is|iss|yeh) (?:photo|image).*(?:likha|dikh)/i.test(q)))return {op:'vision',count:1,noReference207,noUse207,prompt:q.replace(/^\/vision\s*/i,'').replace(/^\/ocr\b/i,'Transcribe all visible text exactly. ')||'Describe this image.'}
 if(attached&&/^(?:describe|analyze|analyse|what (?:is|are|do you see)|read|extract text|ocr)\b|(?:kya hai|ky hai|kya dikh)/i.test(q))return {op:'vision',count:1,noReference207,noUse207,prompt:q};
 const wallpaper=/\b(?:wall\s*papers?|lock\s*screen (?:image|background)|home\s*screen background)\b/i.test(q)
 const phone=/\b(?:i\s*phone\s*\d*|mobile|phone|android|samsung|pixel\s*\d*|lock\s*screen)\b/i.test(q)
 const asking=/\b(?:i\s+(?:need|want|would like)|i['’]d like|give me|send me|can i get|looking for|please make|mujhei?|chahiye|chaiye|bna do|bana do|banao|dedo|de do)\b/i.test(q)
 const about=/\b(?:setting[s]?|set up|how|why|what size|where|which|explain|tutorial|instructions?|guide|steps?|prompt[s]?|links?|urls?|sites?|ideas?|tips?|size|dimensions?|kaise|kaha|kyu|meaning|recommendations?|not working|nahi|nhi|instead of|don't|do not|not a)\b/i.test(q)
 if(!direct&&!attached&&wallpaper&&about&&!/\b(?:generate|draw|design|banao|banado)\b/i.test(q))return null
 const wantsVisual=!about&&((visual||wallpaper)&&asking||wallpaper&&(phone||/^(?:\w+ ){0,4}wallpapers?[.!]?$/i.test(q)))
 const create=direct||wantsVisual||visual&&/\b(?:create|generate|draw|render|make|design|paint|bana(?:o|do|na|ke|de)?|bna(?:o|do|de)?|chahiye|chaiye)\b|बना/i.test(q)
  ||/^(?:(?:please|can you|could you) )?(?:draw|paint|sketch|render)\s+(?!a?\s*(?:conclusion|comparison|attention|table|graph|chart|diagram)\b)/i.test(q)
  ||/^(?:generate|create|make) (?:a |an )?(?:cat|dog|car|city|landscape|mountain|character|house|robot)\b/i.test(q);
 const refers=/\b(?:this|it|same|previous|last|uska|iska|iski|isko|ise|isme|ismein|usme|yeh|background|colou?r|rang|pichli|pichhli|pichle|pichhle|purani|purana)\b/i.test(q);
 const edit=/\b(?:edit|change|replace|recolou?r|restyle|remove|add|turn|make|kar\s*do|kr\s*do|karo|kro|badal|hata\w*|rakho|bana\s*do|banao)\b/i.test(q)||/\b(?:give|set|put)\b.+\b(?:background|colou?r|lighting|tone|crop)\b/i.test(q);
 const command=q.replace(/^\/image\s*/i,'');
 const mergeSources196=/\b(?:merge|merging|combine|combining|blend|blending)\s+(?:(?:the|these|those|my|all|both|attached|selected|reference|previous|first|second|third|fourth|and|one|two|three|four|\d+)\s+){0,8}(?:photos?|images?|pictures?|pics?|references?)\b|\b(?:photos?|images?|pictures?|pics?|tasvee(?:r|rein|ren)|references?)\s+(?:ko\s+)?(?:merge|combine|blend|jod(?:o|kar)?)\b/i.test(command);
 // Hindi/Hinglish can describe combining both source photos without the
 // English verb "merge". Require both source-photo wording, a single shared
 // scene/output, AND a composition verb; subject counts alone never qualify.
 const bothPhotoInputs201=/\b(?:dono|donon|both|(?:these|those|the|in|inn|yeh|ye)\s+(?:two|2|do))\s+(?:(?:attached|selected|reference|wali|waali)\s+){0,2}(?:photos?|images?|pictures?|pics?|tasvee(?:r|rein|ren)|references?)\b|\b(?:two|2|do)\s+(?:attached|selected|reference)\s+(?:photos?|images?|pictures?|pics?|tasveer|references?)\b|\b(?:two|2|do)\s+(?:photos?|images?|pictures?|pics?|tasveer|references?)\s+ko\b|\b(?:put|place)\s+(?:two|2)\s+(?:photos?|images?|pictures?|pics?)\s+(?:into|together|in)\b|दोनों\s*(?:फोटो|तस्वीरों?|इमेज)/i.test(command);
 const singlePhotoScene201=/\b(?:ek|one|single)\s+(?:hi\s+)?(?:(?:real|realistic|photorealistic|nayi|naya|new|same|merged|combined|coherent|common|shared)\s+){0,3}(?:photo|image|picture|pic|frame|scene|tasveer)\b|\b(?:same|shared|single|one)\s+(?:frame|scene)\b|एक\s*(?:ही\s*)?(?:फोटो|तस्वीर|इमेज|फ्रेम)/i.test(command);
 const composePhotos201=/\b(?:mila(?:o|do|de)?|milao|jod(?:o|do|de)?|jodo|lagao|laga|bana(?:o|do|de)?|banado|bna(?:o|do|de)?|create|make|put|place|combine|merge|blend|mix)\b|मिला|जोड़|बना/i.test(command);
 const implicitMerge201=bothPhotoInputs201&&singlePhotoScene201&&composePhotos201;
 const mergeIntent196=mergeSources196||implicitMerge201||attached&&(/^(?:please\s+)?(?:merge|combine|blend)[.!?]?$/i.test(command)||/\b(?:merge|combine|blend)\s+(?:them|both|these|all)\b/i.test(command)||/\b(?:merged|combined|blended)\s+(?:photos?|images?|pictures?|outputs?|variations?)\s+(?:from|of)\s+(?:(?:these|those|selected|attached|both|the)\s+)*(?:photos?|images?|pictures?|references?)\b/i.test(command));
 const namedCollage199=/\b(?:collage|contact sheet)\b/i.test(command)&&!/\b(?:no|not|without|instead of|rather than)\s+(?:a\s+)?(?:collage|contact sheet)\b|\b(?:collage|contact sheet)\s+(?:mat|nahi|nhi|nahin)\b/i.test(command);
 // An explicit edit of the previous picture must not silently become a new image.
 // 'New background' and 'another flower' modify the existing image, not its identity.
 const freshPhoto=/\b(?:new|another|nayi(?: wali)?|naya(?: wala)?)\s+(?:(?:portrait|landscape|square|wide|vertical|separate|different|realistic|photorealistic|beautiful|cinematic|professional|red|blue|green|black|white|orange|yellow|purple|dark|light)\s+){0,3}(?:photos?|images?|pictures?|pics?|tasveer|artwork|wallpapers?|posters?|logos?|illustrations?)\b/i.test(command);
 // Nearby demonstrative + photo noun is a clear reference, including
 // common Hinglish constructions. Do not infer a reference from "photo banao".
 const namedReference=/\b(?:this|that|same|previous|last|is|iss|us|yeh|ye|woh|pichli|pichhli|pichle|pichhle|purani|purana)\s+(?:photo|image|picture|pic|tasveer)\b/i.test(command)
 const ordinals={first:1,second:2,third:3,fourth:4,fifth:5,pehli:1,pehla:1,pahli:1,pahla:1,dusri:2,dusra:2,doosri:2,doosra:2,teesri:3,teesra:3,tisri:3,tisra:3,chauthi:4,chautha:4};
 const token='(?:'+Object.keys(ordinals).join('|')+'|\\d+(?:st|nd|rd|th))';
 const clauses=[...command.matchAll(new RegExp('\\b('+token+'(?:\\s*(?:,|and|aur|&)\\s*'+token+')*)\\s+(?:photos?|images?|pictures?|pics?|tasveer)\\b','gi'))];
 const targets=[...new Set(clauses.flatMap(m=>[...m[1].matchAll(new RegExp('\\b'+token+'\\b','gi'))].map(v=>ordinals[v[0].toLowerCase()]??parseInt(v[0],10))))];
 const referenceAmbiguous=!noReference207&&(mergeIntent196?targets.length>0:edit&&targets.length>1),referenceOrdinal=!noReference207&&!mergeIntent196&&edit&&targets.length===1?targets[0]:null;


 const variationReference=namedReference&&/\b(?:variations?|variants?|versions?)\b/i.test(command);
 const explicitReference=referenceOrdinal!==null||referenceAmbiguous||!freshPhoto&&(variationReference||direct&&/^(?:edit|recolou?r|restyle|replace|remove|change|variations?|extend|expand|upscale)\b/i.test(command)||namedReference&&edit);
 const reuse=explicitReference||recent&&!freshPhoto&&(edit&&refers||/^(?:variations?|extend|expand)\b/i.test(command));
 const transform=transformIntent39(command);
 if(referenceAmbiguous)return {op:mergeIntent196?'merge':'edit',prompt:command,count:1,referenceAmbiguous:true,noReference207,noUse207};
 if(has&&transform)return {op:'transform',prompt:command,count:1,referenceOrdinal,noReference207,noUse207};
 let op;
 // Explicit photo merge must use the AI composition path even if the brief
 // places subjects side by side or asks for background changes. An explicit
 // collage/contact sheet remains a separate local, literal layout operation.
 if(noReference207&&!attached&&freshPhoto&&create&&!mergeIntent196&&!namedCollage199)op='create';
 else if(mergeIntent196&&!namedCollage199)op='merge';
 else if((has||mergeIntent196||bothPhotoInputs201)&&namedCollage199)op='collage';
 else if((direct&&!attached&&!reuse)||(!attached&&create&&!reuse))op=attached?'edit':'create';
 else if(has||explicitReference){
  if(/(?:remove|erase|delete|hata|hatado|nikaal)\s*(?:the\s*)?(?:background|bg)|(?:background|bg)\s*(?:remove|hata|nikal)|transparent\s*(?:background|png)/i.test(q))op='remove-background';
  else if(/\b(?:animate|gif|animation)\b/i.test(q))op='animate';
  else if(/\b(?:upscale|upscaling|increase resolution|enlarge|2x|4x)\b|resolution badha/i.test(q))op='upscale';
  else if(namedCollage199||/\bside.by.side\b/i.test(q))op='collage';
  else if(/\b(?:extend|expand|outpaint|uncrop)\b/i.test(q)&&(attached||visual||refers||/canvas/i.test(q)))op=/\b(?:canvas|border|padding|plain|non.generative)\b/i.test(q)?'expand-canvas':'expand';
  else if(/\b(?:variations?|variants?|versions?)\b/i.test(q))op='variations';
  else if(attached||reuse||edit&&(visual||refers||/^(?:edit|recolor|restyle|replace|remove|add|change)\b/i.test(q)&&!/\b(?:numbers?|list|text file|account|password|settings|details|paragraph|project|task|reminder|two|plus|\d+)\b/i.test(q)))op='edit';
 }
 if(!op)return null;
 // Quantity is a separate output-file request. Mask explicit aspect ratios
 // and pixel dimensions before count parsing, preserving string offsets for
 // Hinglish imperative checks. Otherwise “9:16 portrait photo” becomes 16.
 const maskCount206=m=>' '.repeat(m.length);
 const countText206=q.replace(/\b\d{1,5}\s*[:×x]\s*\d{1,5}\b/gi,maskCount206)
  .replace(/\b(?:i\s*phone|(?:google\s+)?pixel|(?:samsung\s+)?galaxy|oneplus)\s*(?:[sazm]\s*)?\d{1,3}\b/gi,maskCount206);
 const ordinaryCount=countText206.match(/\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|chaar|paanch)\s+(?:(?:separate|different|new|realistic|photorealistic|professional|cinematic|nayi|naya|alag|portrait|landscape|square|wide|vertical)\s+){0,3}(?:images?|photos?|pics?|pictures?|tasvee(?:r|rein|ren)|variations?|versions?|variants?|wallpapers?|posters?|logos?)\b/i);
 // In a merge, a bare number of photos usually describes the inputs.
 // Count outputs only after an explicit output verb or "into" phrase.
 const mergeCount196=countText206.match(/\b(?:into|output|produce|generate|create|make|return)\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|char|chaar|paanch)\s+(?:(?:separate|different|merged|combined|blended|new|realistic|photorealistic|portrait|landscape|square|wide|vertical)\s+){0,3}(?:outputs?|images?|photos?|pics?|pictures?|tasveer|variations?|versions?|variants?)\b/i);
 const n=op==='merge'?mergeCount196:ordinaryCount;
 const words={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,ek:1,do:2,teen:3,char:4,chaar:4,paanch:5};
 const requested=n&&!(n[1].toLowerCase()==='do'&&/\b(?:bana|bna|kar|kr|de)\s*$/i.test(q.slice(0,n.index)))?(words[n[1].toLowerCase()]??Number(n[1])):(op==='variations'?2:1);
 const count=['create','edit','variations','expand','merge'].includes(op)?requested:1;

 const mobileWall=wallpaper&&phone&&!/\b(?:16:9|desktop|laptop|horizontal|wide screen)\b/i.test(q)
 const aspect=/\b16\s*:\s*9\b/i.test(q)?'wide':/\b9\s*:\s*16\b/i.test(q)?'tall':mobileWall?'portrait':/\b(?:landscape|4:3|wide)\b/i.test(q)?'landscape':/\b(?:portrait|3:4|vertical|phone wallpaper)\b/i.test(q)?'portrait':/\b(?:square|1:1)\b/i.test(q)?'square':op==='create'?'square':'match';
 const fit=mobileWall&&['create','edit','variations'].includes(op)&&!/\b(?:9\s*:\s*16|3\s*:\s*4|4\s*:\s*3)\b/.test(q)
 const size=fit?(/\bi\s*phone\s*17\b(?!\s*(?:pro|max|air|e)\b)/i.test(q)?[1206,2622]:[1080,2340]):null
 return {op,prompt:q.replace(/^\/image\s*/i,''),count,aspect,size,referenceOrdinal,referenceAmbiguous,noReference207,noUse207};
}
// Request the nearest supported composition for an edit unless the user
// explicitly asks for a new output ratio. A reference is never stretched.
async function imageAspect164(request,refs){
 if(request.aspect!=='match')return request.aspect
 if(!refs.length)return 'square'
 const im=await decodePhoto187(refs[0].blob)
 try{
  const ratio=im.width/im.height
  return ratio>=1.55?'wide':ratio>1.15?'landscape':ratio<=.65?'tall':ratio<.87?'portrait':'square'
 }finally{im.close()}
}
function canvas35(w,h){const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c}
function blob35(c,type='image/png',quality=.9){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Image encoding failed.')),type,quality))}
async function bitmap35(b,max=2048){const im=await decodePhoto187(b);try{const scale=Math.min(1,max/Math.max(im.width,im.height));const c=canvas35(im.width*scale,im.height*scale);c.getContext('2d').drawImage(im.image,0,0,c.width,c.height);return c}finally{im.close()}}
async function reference35(b){const c=await bitmap35(b,496);const dst=canvas35(c.width,c.height),ctx=dst.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,dst.width,dst.height);ctx.drawImage(c,0,0);const jpeg=await blob35(dst,'image/jpeg',.87);const a=new Uint8Array(await jpeg.arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
function removeBg35(c,q=''){
 const tolerance=/strict|low tolerance/i.test(q)?30:/strong|high tolerance/i.test(q)?85:55;
 // Border-connected color key, not neural subject segmentation.
 const ctx=c.getContext('2d',{willReadFrequently:true}),w=c.width,h=c.height,d=ctx.getImageData(0,0,w,h),a=d.data,seen=new Uint8Array(w*h),queue=new Int32Array(w*h);
 const corners=[0,w-1,(h-1)*w,h*w-1].map(i=>[a[i*4],a[i*4+1],a[i*4+2]]);
 const close=i=>{let p=i*4;return a[p+3]<8||corners.some(rgb=>(a[p]-rgb[0])**2+(a[p+1]-rgb[1])**2+(a[p+2]-rgb[2])**2<=tolerance**2)};
 let start=0,end=0;function push(i){if(i<0||i>=w*h||seen[i])return;seen[i]=1;if(close(i))queue[end++]=i}
 for(let x=0;x<w;x++){push(x);push((h-1)*w+x)}for(let y=0;y<h;y++){push(y*w);push(y*w+w-1)}
 while(start<end){const i=queue[start++];a[i*4+3]=0;const x=i%w;if(x>0)push(i-1);if(x<w-1)push(i+1);push(i-w);push(i+w)}
 ctx.putImageData(d,0,0);return c
}
function expandCanvas35(c,q){
 const left=/\bleft\b/i.test(q),right=/\bright\b/i.test(q),top=/\btop\b|\bupward\b/i.test(q),bottom=/\bbottom\b|\bdownward\b/i.test(q),specific=left||right||top||bottom;
 const x=Math.round(c.width*.22),y=Math.round(c.height*.22),l=left||!specific?x:0,r=right||!specific?x:0,t=top||!specific?y:0,b=bottom||!specific?y:0;
 const out=canvas35(c.width+l+r,c.height+t+b),ctx=out.getContext('2d');
 if(!/transparent/i.test(q)){ctx.filter='blur(24px)';ctx.drawImage(c,0,0,out.width,out.height);ctx.filter='none'}ctx.drawImage(c,l,t);return out
}
function gifBytes35(frames,w,h,delay=8){
 // GIF89a, fixed 256-color RGB332 palette. Frequent clear codes keep LZW at 9 bits.
 const out=[],byte=n=>out.push(n&255),word=n=>{byte(n);byte(n>>8)},str=s=>{for(const c of s)byte(c.charCodeAt(0))};
 str('GIF89a');word(w);word(h);byte(247);byte(0);byte(0);
 for(let i=0;i<256;i++){byte(Math.round(((i>>5)&7)*255/7));byte(Math.round(((i>>2)&7)*255/7));byte((i&3)*85)}
 byte(33);byte(255);byte(11);str('NETSCAPE2.0');byte(3);byte(1);word(0);byte(0);
 for(const pixels of frames){byte(33);byte(249);byte(4);byte(4);word(delay);byte(0);byte(0);byte(44);word(0);word(0);word(w);word(h);byte(0);byte(8);
  const packed=[];let bits=0,acc=0;const emit=n=>{acc|=n<<bits;bits+=9;while(bits>=8){packed.push(acc&255);acc>>>=8;bits-=8}};
  emit(256);for(let i=0;i<pixels.length;i++){if(i&&i%200===0)emit(256);emit(pixels[i])}emit(257);if(bits)packed.push(acc&255);
  for(let i=0;i<packed.length;i+=255){const n=Math.min(255,packed.length-i);byte(n);for(let j=0;j<n;j++)byte(packed[i+j])}byte(0)
 }byte(59);return new Uint8Array(out)
}
async function animate35(c,signal,refs,q){
 if(refs.length>1){
  const w=384,h=384,frame=canvas35(w,h),ctx=frame.getContext('2d',{willReadFrequently:true}),frames=[]
  for(const ref of refs){
   if(signal.aborted)throw Error('Stopped')
   const photo=await bitmap35(ref.blob,w)
   ctx.fillStyle='#111';ctx.fillRect(0,0,w,h);ctx.drawImage(photo,(w-photo.width)/2,(h-photo.height)/2)
   const pixels=ctx.getImageData(0,0,w,h).data,packed=new Uint8Array(w*h)
   for(let j=0;j<packed.length;j++)packed[j]=(pixels[j*4]&224)|((pixels[j*4+1]&224)>>3)|(pixels[j*4+2]>>6)
   frames.push(packed)
  }
  return new Blob([gifBytes35(frames,w,h,/fast|tez/i.test(q)?30:/slow|dheere/i.test(q)?150:80)],{type:'image/gif'})
 }
 const scale=288/Math.max(c.width,c.height),w=Math.max(1,Math.round(c.width*scale)),h=Math.max(1,Math.round(c.height*scale)),frame=canvas35(w,h),ctx=frame.getContext('2d',{willReadFrequently:true}),frames=[];
 for(let k=0;k<16;k++){if(signal.aborted)throw Error('Stopped');const z=1+.10*(1-Math.cos(2*Math.PI*k/16))/2;ctx.fillStyle='#111';ctx.fillRect(0,0,w,h);ctx.drawImage(c,(w-w*z)/2,(h-h*z)/2,w*z,h*z);const d=ctx.getImageData(0,0,w,h).data,p=new Uint8Array(w*h);for(let i=0;i<p.length;i++)p[i]=(d[4*i]&224)|((d[4*i+1]&224)>>3)|(d[4*i+2]>>6);frames.push(p);await new Promise(r=>setTimeout(r,0))}
 return new Blob([gifBytes35(frames,w,h,9)],{type:'image/gif'})
}
// Match simple commands only. Leave multi-step creative requests to the editor.
function transformIntent39(text){
 const cmd=text.toLowerCase().replace(/^\/image\s*/,'').replace(/[.!?]+$/,'')
  .replace(/\b(?:please|the|this|photo|image|picture|it|isko|yeh|ko|kar\s*do|kr\s*do|karo|kro|mein|me|to|by|degrees?|se)\b|°/g,' ')
  .replace(/\s+/g,' ').trim();
 const crop=cmd.match(/^(?:center )?crop(?: (square|portrait|landscape|1:1|4:5|5:4|9:16|16:9|3:4|4:3))?$/);
 if(crop){
  const ratio=({portrait:'4:5',landscape:'16:9',square:'1:1'})[crop[1]]||crop[1]||'1:1';
  const [w,h]=ratio.split(':').map(Number);
  return {ratio:w/h,label:'Center crop '+ratio};
 }
 if(/^(flip|mirror)( horizontal(ly)?| vertical(ly)?)?$/.test(cmd))
  return cmd.includes('vertical')?{y:-1,label:'Vertical flip'}:{x:-1,label:'Horizontal flip'};
 const rotation=cmd.match(/^rotate(?: (90|180|270))?(?: (left|right|clockwise|counterclockwise|anticlockwise))?$/);
 if(rotation){
  const angle=Number(rotation[1]||90)*(/left|counter|anti/.test(cmd)?-1:1);
  return {angle,label:'Rotated '+Math.abs(angle)+'° '+(angle<0?'left':'right')};
 }
}
async function transform39(blob,q){
 const t=transformIntent39(q);
 if(!t)throw Error('Specify a crop ratio, rotation or flip direction.');
 const src=await decodePhoto187(blob);
 try{
  let w=src.width,h=src.height;
  if(t.ratio){w=Math.min(w,h*t.ratio);h=w/t.ratio}
  const swap=t.angle%180!==0&&!!t.angle;
  const scale=Math.min(1,4096/Math.max(w,h));
  const out=canvas35((swap?h:w)*scale,(swap?w:h)*scale),ctx=out.getContext('2d');
  ctx.translate(out.width/2,out.height/2);
  ctx.rotate((t.angle||0)*Math.PI/180);
  ctx.scale(t.x||1,t.y||1);
  const dw=swap?out.height:out.width,dh=swap?out.width:out.height;
  ctx.drawImage(src.image,(src.width-w)/2,(src.height-h)/2,w,h,-dw/2,-dh/2,dw,dh);
  return {blob:await blob35(out),label:t.label+' · '+out.width+' × '+out.height};
 }finally{src.close()}
}
async function localImage35(op,refs,q,signal){
 if(!refs.length)throw Error('Attach a photo or select a previous image first.');
 if(op==='matte'||op==='superres')return Nox41.neural(op,refs[0].blob,signal);
 if(op==='transform')return transform39(refs[0].blob,q);
 const c=await bitmap35(refs[0].blob,op==='remove-background'?1400:2048);
 if(op==='remove-background')return {blob:await blob35(removeBg35(c,q)),label:'Background removed (simple color-key; best on plain backgrounds)'};
 if(op==='upscale'){const factor=/\b4x\b/i.test(q)?4:2,s=Math.min(factor,4096/Math.max(c.width,c.height)),out=canvas35(c.width*s,c.height*s),ctx=out.getContext('2d');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(c,0,0,out.width,out.height);
 if(/sharp|detail|enhance/i.test(q)){
  const w=out.width,h=out.height
  for(let y=1;y<h-1;y+=128){
   if(signal.aborted)throw Error('Stopped')
   const rows=Math.min(128,h-1-y),im=ctx.getImageData(0,y-1,w,rows+2),p=im.data,copy=p.slice()
   for(let j=w*4;j<(rows+1)*w*4;j+=4){
    if(j%(w*4)===0||j%(w*4)===w*4-4)continue
    for(let a=j;a<j+3;a++)p[a]=copy[a]*2-(copy[a-4]+copy[a+4]+copy[a-w*4]+copy[a+w*4])/4
   }
   ctx.putImageData(im,0,y-1,0,1,w,rows)
   await new Promise(resolve=>setTimeout(resolve,0))
  }
 }
 return {blob:await blob35(out),label:'Resized '+out.width+' × '+out.height+' (interpolation, not AI detail recovery)'}}
 if(op==='expand-canvas')return {blob:await blob35(expandCanvas35(c,q)),label:'Expanded canvas (non-generative)'};
 if(op==='animate')return {blob:await animate35(c,signal,refs,q),label:refs.length>1?'Animated GIF · '+refs.length+' photos':'Animated GIF · subtle camera zoom loop (not AI video)'};
 if(op==='collage'){if(refs.length<2)throw Error('Attach at least two photos for a collage.');const cols=2,rows=Math.ceil(refs.length/cols),out=canvas35(1024,rows*512),ctx=out.getContext('2d');ctx.fillStyle='#151515';ctx.fillRect(0,0,out.width,out.height);for(let i=0;i<refs.length;i++){const im=await bitmap35(refs[i].blob,512),x=i%2*512,y=Math.floor(i/2)*512,ratio=Math.min(496/im.width,496/im.height);ctx.drawImage(im,x+(512-im.width*ratio)/2,y+(512-im.height*ratio)/2,im.width*ratio,im.height*ratio)}return {blob:await blob35(out),label:'Combined photos · collage'}}
 throw Error('Unsupported local image operation.')
}
function recentPhotos40(){
 for(const m of [...active].reverse()){
  if(m.role==='assistant'&&m.imageIds?.length)return m.imageIds
  if(m.role==='assistant'&&m.imageId)return [m.imageId]
  if(m.role==='user'&&m.imageRefs?.length)return m.imageRefs
 }
 return []
}
function lastImageResult169(){for(const m of [...active].reverse())if(m.role==='assistant'&&(m.imageIds?.length||m.imageId))return m.imageIds?.length?m.imageIds:[m.imageId];return []}
async function latestRefs35(request){
 if(imageRefs35.length)return request?.referenceOrdinal?[imageRefs35[request.referenceOrdinal-1]].filter(Boolean):imageRefs35.slice();
 const ids=request?.referenceOrdinal?[lastImageResult169()[request.referenceOrdinal-1]].filter(Boolean):recentPhotos40(),list=[];
 for(const id of ids.slice(0,4)){const blob=await imageGet32(id);if(!(blob instanceof Blob))throw Error('A selected original photo is missing on this device. No image request was sent. Reattach the intended photo or restore it first.');list.push({blob,id,name:'Previous image'})}
 return list
}
function imageLoader35(label){
 const box=add('div','');box.className='img32';box.setAttribute('role','status');add('div',label,box).className='img32-title';const frame=add('div','',box);frame.className='img32-frame';for(const cls of ['img32-field','img32-glow','img32-glow'])add('div','',frame).className=cls;
 const badge=add('span','0 s',frame);badge.className='img32-progress';const start=performance.now(),timer=setInterval(()=>badge.textContent=Math.floor((performance.now()-start)/1000)+' s',1000);
  document.querySelector('article').scrollTop=document.querySelector('article').scrollHeight;return {step(i,n){box.firstChild.textContent=label+' · '+i+' of '+n},stop(){clearInterval(timer);box.remove()}}
}
function downloadImage35(blob,id){const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='nox-image-'+id+'.'+({ 'image/jpeg':'jpg','image/gif':'gif','image/webp':'webp','image/png':'png'}[blob.type]||'png');a.hidden=true;document.body.append(a);try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)}}
async function useImage35(ids,prompt=''){
 if(busy||reading)return;const next=[];reading=true;
 try{for(const id of ids.slice(0,4)){const blob=await imageGet32(id);if(blob instanceof Blob)next.push({id,blob,name:'Previous image'})}if(next.length!==ids.slice(0,4).length){notice('Selected image is unavailable. Existing draft and attachments kept.');return}if(busy)return;clearFile();imageRefs35=next;updateRefs35()}catch{notice('Could not load selected image. Existing draft and attachments kept.');return}finally{reading=false}
 if(!$('q').value.trim()&&prompt)draft(prompt);$('q').focus()
}
function bindViewer38(img,blob,id){
 img.tabIndex=0;
 img.setAttribute('aria-haspopup','dialog');
 img.title='Open full screen';
 img.style.cursor='zoom-in';
 img.onclick=()=>openViewer38(blob,id,img.alt);
 img.onkeydown=e=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();img.click()}
 };
}

function openViewer38(blob,id,alt){
 if($('viewer38'))return;
 const viewer=add('dialog','',document.body);
 viewer.id='viewer38';
 viewer.setAttribute('aria-label','Full screen image');
 const bar=add('div','',viewer);bar.className='viewerBar';
 function button(parent,label,path,handler){
  const b=add('button','',parent);
  b.type='button';b.setAttribute('aria-label',label);b.title=label;
  b.innerHTML='<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  b.onclick=handler;
  return b
 }
 const close=button(bar,'Close image','M6 6l12 12M18 6 6 18',()=>viewer.close());
 close.autofocus=true;
 const edit=button(bar,'Edit','M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4',()=>{
  controls.hidden=!controls.hidden;
  edit.setAttribute('aria-expanded',String(!controls.hidden));
  if(!controls.hidden)field.focus({preventScroll:true});else field.blur();fitViewer()
 });
 edit.append('Edit');edit.setAttribute('aria-expanded','false');
 const save=button(bar,'Download','M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',()=>downloadImage35(blob,id));
 save.append('Download');
 const stage=add('div','',viewer);stage.className='viewerStage';
 const image=add('img','',stage);
 let url=URL.createObjectURL(blob);
 image.src=url;image.alt=alt;image.draggable=false;
 // References may reappear in several turns. Keep each photo at its first position.
 const ids=[...new Set(active.flatMap(m=>[...(m.imageRefs||[]),...(m.imageIds||[]),m.imageId]).filter(Boolean))];
 if(!ids.includes(id))ids.push(id);
 let index=ids.indexOf(id),target=index,revision=0;
 const prev=button(viewer,'Previous image','M15 5l-7 7 7 7',()=>move(-1));
 const next=button(viewer,'Next image','M9 5l7 7-7 7',()=>move(1));
 prev.className='galleryPrev';next.className='galleryNext';
 const zoom=add('div','',viewer);zoom.className='galleryZoom';
 const minus=button(zoom,'Zoom out','M5 12h14',()=>scaleTo(scale/1.25));
 const reset=add('button','100%',zoom);reset.title='Reset zoom';reset.type='button';
 reset.onclick=()=>scaleTo(1);
 const plus=button(zoom,'Zoom in','M5 12h14M12 5v14',()=>scaleTo(scale*1.25));
 const counter=add('button','',zoom);
 counter.type='button';counter.className='photoIndex52';
 counter.setAttribute('aria-haspopup','dialog');
 counter.title='Browse chat images';
 counter.onclick=()=>{
  if(!viewer.open||$('photoGrid52'))return;
  const grid=add('dialog','',document.body);
  grid.id='photoGrid52';grid.setAttribute('aria-label','Chat images');
  const head=add('div','',grid);
  add('strong','Chat images',head);
  button(head,'Close gallery','M6 6l12 12M18 6 6 18',()=>grid.close());
  const tiles=add('div','',grid);
  const urls=new Set();
  // Fetch only nearby thumbnails. Release decoded images as tiles leave the viewport.
  const observer=new IntersectionObserver(entries=>{
   for(const {target:tile,isIntersecting} of entries){
    const stamp=tile.generation=(tile.generation||0)+1;
    if(!isIntersecting){
     if(tile.url){URL.revokeObjectURL(tile.url);urls.delete(tile.url);tile.url=null}
     tile.replaceChildren();continue
    }
    const n=Number(tile.dataset.index);
    imageGet32(ids[n]).then(photo=>{
     if(!grid.open||tile.generation!==stamp)return;
     if(!(photo instanceof Blob))throw Error();
     const pic=add('img','',tile);pic.alt='';pic.decoding='async';
     pic.onerror=()=>{if(grid.open&&tile.generation===stamp)tile.textContent='Unavailable'};
     tile.url=URL.createObjectURL(photo);urls.add(tile.url);pic.src=tile.url
    }).catch(()=>{if(grid.open&&tile.generation===stamp)tile.textContent='Unavailable'})
   }
  },{root:tiles,rootMargin:'100px'});
  ids.forEach((_,n)=>{
   const tile=add('button','',tiles);
   tile.type='button';tile.dataset.index=String(n);
   tile.setAttribute('aria-label','Open image '+(n+1));
   if(n===index)tile.setAttribute('aria-current','true');
   tile.onclick=()=>{grid.close();move(n-target)};
   observer.observe(tile)
  });
  grid.onclose=()=>{
   observer.disconnect();for(const u of urls)URL.revokeObjectURL(u);
   grid.remove()
  };
  grid.showModal();
  tiles.children[index].scrollIntoView({block:'nearest'})
 };
 const drafts=new Map();
 async function move(step){
  const dest=target+step;
  if(dest<0||dest>=ids.length)return;
  target=dest;
  const ticket=++revision;
  refresh();
  if(dest===index)return;
  let newUrl;
  try{
   const candidate=await imageGet32(ids[dest]);
   if(!viewer.open||ticket!==revision)return;
   if(!(candidate instanceof Blob))throw Error();
   newUrl=URL.createObjectURL(candidate);
   const preload=new Image();preload.src=newUrl;await preload.decode();
   if(!viewer.open||ticket!==revision)return;
   drafts.set(id,field.value);
   index=dest;id=ids[index];blob=candidate;
   field.value=drafts.get(id)||'';
   image.alt='Chat image '+(index+1);
   image.src=newUrl;URL.revokeObjectURL(url);url=newUrl;newUrl=null;
   pointers.clear();swipe=null;pinch=null;slide=0;image.style.willChange='';scaleTo(1);refresh();
  }catch{
   if(ticket===revision){target=index;refresh();counter.textContent='Unavailable'}
  }finally{if(newUrl)URL.revokeObjectURL(newUrl)}
 }
 let scale=1,x=0,y=0,slide=0,frame=0,swipe=null,pinch=null;
 const pointers=new Map();
 let backdropTap=false;
 function paint(){
  frame=0;
  const dx=Math.max(0,(image.offsetWidth*scale-stage.clientWidth)/2);
  const dy=Math.max(0,(image.offsetHeight*scale-stage.clientHeight)/2);
  x=Math.max(-dx,Math.min(dx,x));y=Math.max(-dy,Math.min(dy,y));
  image.style.transform='translate3d('+(x+slide)+'px,'+y+'px,0) scale('+scale+')';
  image.style.cursor=scale===1?'zoom-in':'grab';
  const label=Math.round(scale*100)+'%';
  if(reset.textContent!==label)reset.textContent=label;
  minus.disabled=scale<=1;plus.disabled=scale>=5
 }
 function draw(){if(!frame)frame=requestAnimationFrame(paint)}
 function refresh(){
  prev.hidden=next.hidden=counter.hidden=ids.length<2;
  prev.setAttribute('aria-disabled',String(target===0));next.setAttribute('aria-disabled',String(target===ids.length-1));
  counter.textContent=(index+1)+' / '+ids.length;
  counter.setAttribute('aria-label','Browse chat images, '+(index+1)+' of '+ids.length);
  draw()
 }
 const clampZoom=v=>Math.max(1,Math.min(5,v));
 function scaleTo(value,clientX,clientY){
  const bounds=stage.getBoundingClientRect();
  const px=clientX==null?0:clientX-bounds.left-bounds.width/2;
  const py=clientY==null?0:clientY-bounds.top-bounds.height/2;
  const size=clampZoom(value);
  x=px+(x-px)*size/scale;y=py+(y-py)*size/scale;
  scale=size;draw()
 }
 stage.addEventListener('wheel',e=>{
  e.preventDefault();scaleTo(scale*Math.exp(-e.deltaY*.002),e.clientX,e.clientY)
 },{passive:false});
 image.ondblclick=e=>scaleTo(scale>1?1:2,e.clientX,e.clientY);
 function pair(){
  const [a,b]=pointers.values();
  return {cx:(a.clientX+b.clientX)/2,cy:(a.clientY+b.clientY)/2,
   span:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))}
 }
 stage.onpointerdown=e=>{
  if(e.button!==0||pointers.size>=2)return;
  backdropTap=!pointers.size&&e.target===stage&&e.pointerType==='mouse';
  if(e.isTrusted)e.target.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,e);
  image.style.willChange='transform';
  if(pointers.size===2){
   // Pinch always wins, even when both fingers lift at the original scale.
   swipe=null;slide=0;
   const r=stage.getBoundingClientRect();
   pinch={...pair(),scale,x,y,ox:r.left+r.width/2,oy:r.top+r.height/2};
   draw()
  }else{
   swipe=scale===1&&ids.length>1?{start:e,width:stage.clientWidth}:null
  }
 };
 stage.onpointermove=e=>{
  const last=pointers.get(e.pointerId);if(!last)return;
  pointers.set(e.pointerId,e);
  if(swipe&&Math.abs(e.clientX-swipe.start.clientX)>5)backdropTap=false;
  if(pinch){
   const now=pair();
   scale=clampZoom(pinch.scale*now.span/pinch.span);
   const ratio=scale/pinch.scale;
   x=now.cx-pinch.ox-(pinch.cx-pinch.ox-pinch.x)*ratio;
   y=now.cy-pinch.oy-(pinch.cy-pinch.oy-pinch.y)*ratio
  }else if(scale>1){
   x+=e.clientX-last.clientX;y+=e.clientY-last.clientY
  }else if(swipe){
   const dx=e.clientX-swipe.start.clientX,dy=e.clientY-swipe.start.clientY;
   const edge=dx>0?target===0:target===ids.length-1;
   slide=Math.abs(dx)>Math.abs(dy)?dx*(edge ? .1 : .48):0
  }
  draw()
 };
 function finish(e){
  if(!pointers.delete(e.pointerId))return;
  if(swipe&&e.type==='pointerup'&&scale===1){
   const dx=e.clientX-swipe.start.clientX,dy=e.clientY-swipe.start.clientY;
   const threshold=Math.max(38,Math.min(84,swipe.width*.15));
   const flick=Math.abs(dx)>=28&&Math.abs(dx)/Math.max(1,e.timeStamp-swipe.start.timeStamp)>.55;
   if(Math.abs(dx)>Math.abs(dy)*1.4&&(Math.abs(dx)>=threshold||flick))move(dx<0?1:-1)
  }
  if(pinch&&scale<1.025){scale=1;x=y=0}
  swipe=null;pinch=null;slide=0;
  if(!pointers.size)image.style.willChange='';
  draw()
 }
 stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=finish;
 stage.onclick=e=>{if(e.target===stage&&backdropTap&&scale===1)viewer.close()};
 viewer.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select,[contenteditable]')||e.altKey||e.metaKey||e.ctrlKey)return;
  switch(e.key){
   case 'ArrowLeft':move(-1);break;
   case 'ArrowRight':move(1);break;
   case '+':case '=':scaleTo(scale*1.25);break;
   case '-':scaleTo(scale/1.25);break;
   case '0':scaleTo(1);break;
   default:return
  }
  e.preventDefault();e.stopPropagation()
 });
 const resize=new ResizeObserver(refresh);
 resize.observe(stage);resize.observe(image);
 const controls=add('div','',viewer);controls.className='viewerEdit';controls.hidden=true;
 button(controls,'Adjust photo','M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',()=>edit36(blob,id));
 const field=add('input','',controls);
 field.placeholder='Describe your edit…';field.setAttribute('aria-label','Describe your edit');
 const viewerNotice179=add('small','',controls);viewerNotice179.setAttribute('aria-live','polite');viewerNotice179.style.cssText='color:#ffd8a4;flex-basis:100%;white-space:normal';viewerNotice179.hidden=true;
 const viewerProblem179=text=>{viewerNotice179.textContent=text;viewerNotice179.hidden=!text;controls.style.flexWrap=text?'wrap':''};
 field.oninput=()=>viewerProblem179('');
 function submitEdit(){
  const prompt=field.value.trim();
  if(!prompt||busy||reading||target!==index)return;
  const request=imageIntent35(prompt,true)||{op:'edit',aspect:'match',count:1,prompt};
  const local=['matte','superres','transform','remove-background','upscale','expand-canvas','collage','animate'].includes(request.op),prepared=imagePromptBudget179(request,local,request.op==='vision');
  if(prepared.error)return viewerProblem179(prepared.error);
  if($('q').value.trim()||doc||imageRefs35.length)return viewerProblem179('Your current draft or attachments are still open. Finish or clear them before applying this edit.');
  viewer.close();clearFile();imageRefs35=[{id,blob,name:'Previous image'}];draft(prompt);updateRefs35();
  runImage35(prompt,request)
 }
 button(controls,'Apply edit','M12 20V4m-7 7 7-7 7 7',submitEdit);
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submitEdit()}};
 edit.disabled=busy||reading;
 // Track the visible iOS keyboard area without resizing during browser pinch.
 const viewport=window.visualViewport;
 const events=new AbortController();
 function fitViewer(){
  if(!viewport||Math.abs(viewport.scale-1)>.02)return;
  viewer.style.height=viewport.height+'px';
  viewer.style.top=viewport.offsetTop+'px';
  viewer.classList.toggle('editing52',!controls.hidden&&viewport.height<550)
 }
 for(const name of ['scroll','resize'])viewport?.addEventListener(name,fitViewer,{signal:events.signal,passive:true});
 fitViewer();
 viewer.onclose=()=>{events.abort();$('photoGrid52')?.close();revision++;cancelAnimationFrame(frame);resize.disconnect();URL.revokeObjectURL(url);viewer.remove()};
 viewer.showModal();refresh()
}

async function renderAttached35(row,ids){const box=add('div','',row);box.className='ref35-history';for(const id of ids){try{const b=await imageGet32(id);if(!b||!box.isConnected)continue;const im=add('img','',box),u=URL.createObjectURL(b);im.alt='Attached reference image';im.onload=im.onerror=()=>URL.revokeObjectURL(u);im.src=u;bindViewer38(im,b,id)}catch{}}}
// A stopped or narrowly recoverable partial batch may continue only slots
// that were never attempted. An uncertain/failed provider request is never replayed here.
const partialResumeReasons194=new Set(['timeout','network-or-interrupted','invalid-output']);
function eligiblePartial194(batch,diag){return !!batch&&batch.status==='partial'&&!!diag&&partialResumeReasons194.has(diag.reason)&&Number.isInteger(diag.index)&&Number.isInteger(diag.attempts)&&diag.attempts>0&&batch.requested===diag.requested&&batch.saved===diag.index-1&&batch.notAttempted===batch.requested-diag.index&&batch.notAttempted>0}
function remainingImagePlan174(m){
 const plan=m?.imageResume174,batch=m?.imageBatch,index=active.indexOf(m),previous=active[index-1];
 if(!plan||plan.used!==false||!(batch?.status==='stopped'||eligiblePartial194(batch,m?.imageFailure172))||!Number.isInteger(batch.notAttempted)||batch.notAttempted<1||batch.notAttempted>2||batch.notAttempted!==plan.remaining||index<1||previous?.role!=='user')return null;
 if(!['create','edit','variations','merge'].includes(plan.op)||!['square','portrait','landscape','wide','tall','match'].includes(plan.aspect)||!['square','portrait','landscape','wide','tall'].includes(plan.resolvedAspect))return null;
 if(!Array.isArray(plan.referenceIds)||plan.referenceIds.length>4||plan.referenceIds.some(id=>typeof id!=='string'||!id)||JSON.stringify(plan.referenceIds)!==JSON.stringify(previous.imageRefs||[]))return null;
 if(plan.ordinalContext188!==undefined&&(typeof plan.ordinalContext188!=='boolean'||plan.ordinalContext188&&plan.referenceIds.length!==1))return null;
 if(plan.op==='create'&&plan.referenceIds.length||plan.op!=='create'&&!plan.referenceIds.length||plan.op==='merge'&&plan.referenceIds.length<2)return null;
 if(plan.size!==null&&!['1206,2622','1080,2340'].includes(Array.isArray(plan.size)?plan.size.join(','):''))return null;
 if(typeof m.imagePrompt!=='string'||!m.imagePrompt.trim()||m.imagePrompt.length>2048||!Array.isArray(m.imageIds)||!m.imageIds.length||m.imageIds.length+plan.remaining>batch.requested)return null;
 return plan
}
async function continueImages174(m){
 if(busy||reading||temporary||business||doc)return;
 const plan=remainingImagePlan174(m);if(!plan)return notice('This incomplete batch has no unattempted images available.');
 const prepared=imagePromptBudget179({...plan,prompt:m.imagePrompt});if(prepared.error)return notice(prepared.error+' Start a new shortened request if needed; your old images are unchanged.');
 if($('q').value.trim()||imageRefs35.length)return notice('Keep your current draft safe: finish or clear it before continuing the incomplete batch.');
 if(!cloudAccess||!cloudConsent||!refreshImageConsent116())return notice('Enable cloud image processing for this browser account and sign in before continuing this batch.');
 const owner=active,refs=[];reading=true;
 try{for(const id of plan.referenceIds){const blob=await imageGet32(id);if(!(blob instanceof Blob))throw Error('An original reference is missing on this device. No image request was sent.');refs.push({id,blob,name:'Original reference'})}}
 catch(e){notice(e.message||'Original references could not be loaded.');return}finally{reading=false}
 if(owner!==active||busy||remainingImagePlan174(m)!==plan||$('q').value.trim()||imageRefs35.length)return notice('Chat or draft changed. No image request was sent.');
 const count=plan.remaining,partial=m.imageBatch?.status==='partial';
 if(!confirm('Generate only '+count+' never-attempted image'+(count===1?'':'s')+' using the original prompt and '+refs.length+' original reference(s)? '+(partial?'The failed or uncertain request is not replayed. Continue only when ready; the previous issue may still occur. ':'The interrupted request is not replayed, ')+(partial?'Already saved images stay unchanged.':'and already saved images stay unchanged.')+' Free-provider limits apply.'))return;
 const description='Continue '+count+' previously unattempted image'+(count===1?'':'s')+' from the '+(partial?'partial':'stopped')+' batch';
 return runImage35(description,{op:plan.op,prompt:m.imagePrompt,count,aspect:plan.aspect,size:plan.size,ordinalContext188:plan.ordinalContext188===true,continuation174:{message:m,plan,refs,resolvedAspect:plan.resolvedAspect}})
}
async function reserveContinuation174(c){
 if(!c||remainingImagePlan174(c.message)!==c.plan||!chats.includes(active))throw Error('This continuation is no longer available.');
 const owner=active,key=c.message.imageId;
 if(typeof key!=='string'||!key||key.length>100)throw Error('This continuation is missing its original result.');
 // IndexedDB add is atomic across tabs for this browser/account; a crash after
 // reserving intentionally does not permit automatic replay of the request.
 const db=await openImageDb110('nox-photo-continuations174.'+imageAccount110);
 try{await new Promise((resolve,reject)=>{const tx=db.transaction('images','readwrite'),write=tx.objectStore('images').add({reserved:true},key);let failure;write.onerror=()=>{failure=write.error};tx.oncomplete=resolve;tx.onabort=()=>reject(failure||tx.error||Error('Could not record continuation'))})}
 catch(e){if(e.name==='ConstraintError'){c.plan.used=true;throw Error('Continuation already requested in this browser. Reopen the latest chat. No image request was sent.')}throw Error('Could not safely reserve continuation. No image request was sent.')}
 finally{db.close()}
 if(active!==owner||!chats.includes(owner)||remainingImagePlan174(c.message)!==c.plan)throw Error('Chat changed; continuation was not sent.');
 c.plan.used=true;
 try{localStorage[ns+'nox']=JSON.stringify(chats)}catch{throw Error('Could not safely record continuation. No image request was sent.')}
}
 // Reserve room synchronously before IndexedDB/image decode finishes.
 // Follow only a just-completed result if the user was at the latest message.
 let imageArrival205=null;
 function validImageSize205(size){return Array.isArray(size)&&size.length===2&&size.every(n=>Number.isSafeInteger(n)&&n>0&&n<=10000)&&size[0]*size[1]<=40000000}
 function armImageArrival205(owner,message,count){
  const pane=typeof document!=='undefined'?document.querySelector('article'):null;if(!pane)return {pane:null,follow:false,top:0};
  const top=pane.scrollTop,follow=pane.scrollHeight-pane.clientHeight-top<100;
  imageArrival205=null;
  if(follow&&message&&count>0){
   const ticket={owner,message,pending:count};imageArrival205=ticket;
   setTimeout(()=>{if(imageArrival205===ticket)imageArrival205=null},8000)
  }
  return {pane,follow,top}
 }
 function settleImageArrival205(m,row){
  const ticket=imageArrival205;
  if(!ticket||ticket.owner!==active||ticket.message!==m||!row.isConnected)return;
  if(--ticket.pending>0)return;
  requestAnimationFrame(()=>{if(imageArrival205!==ticket||ticket.owner!==active||!row.isConnected)return;imageArrival205=null;const pane=document.querySelector('article');if(pane)pane.scrollTop=pane.scrollHeight})
 }
// Recorded image provenance, including recognized labels from old chats.
 // Do not claim cloud generation for an older output with no recorded origin.
 const requestedRatios209={square:1,portrait:3/4,landscape:4/3,wide:16/9,tall:9/16};
 function imageDetails209(message,size){
  if(!validImageSize205(size))return '';
  const [w,h]=size;let a=w,b=h;while(b){const r=a%b;a=b;b=r}
  const ratio=w/a<=40&&h/a<=40?' · '+w/a+':'+h/a:'';
  let expected=typeof message?.imageRequestedAspect209==='string'&&Object.hasOwn(requestedRatios209,message.imageRequestedAspect209)?requestedRatios209[message.imageRequestedAspect209]:null;
  const originalSize=validImageSize205(message?.imageRequestedSize209)?message.imageRequestedSize209:null;
  if(originalSize)expected=originalSize[0]/originalSize[1];
  let note='';
  if(originalSize&&(originalSize[0]!==w||originalSize[1]!==h))note=' · Requested '+originalSize.join(' × ')+'; returned size kept.';
  else if(expected&&Math.abs((w/h)/expected-1)>.035)note=' · Requested '+({square:'1:1',portrait:'3:4',landscape:'4:3',wide:'16:9',tall:'9:16'}[message.imageRequestedAspect209]||'different aspect')+'; returned aspect kept.';
  return w+' × '+h+ratio+note
 }
 function imageOrigin208(m){
  if(m?.imageLocalEdit177===true)return 'adjusted';
  if(m?.imageOrigin208==='cloud'||m?.imageOrigin208==='local')return m.imageOrigin208;
  const label=typeof m?.imageLabel==='string'?m.imageLabel:'';
  if(label==='AI-generated image · FLUX.2 Klein'||/^Phone wallpaper · \d+ × \d+ · fitted to screen$/.test(label))return 'cloud';
  if(label==='Combined photos · collage'||label==='Expanded canvas (non-generative)'||label==='Portrait cutout · MODNet'||label==='Background removed (simple color-key; best on plain backgrounds)'||
   /^(?:Resized \d+ × \d+ \(interpolation, not AI detail recovery\)|Animated GIF · (?:\d+ photos|subtle camera zoom loop \(not AI video\))|Swin2SR · \d+ × \d+|(?:Center crop [0-9:]+|Horizontal flip|Vertical flip|Rotated \d+° (?:left|right)) · \d+ × \d+)$/.test(label))return 'local';
  return 'unknown'
 }
async function renderImage35(row,m){
 const ids=m.imageIds||[m.imageId],box=add('div','',row);box.className='img32 img35-batch';
 const origin208=imageOrigin208(m);
 if(origin208==='adjusted')add('p','Adjusted locally · original kept · no AI request',box).className='imageBatch168';
 else if(origin208==='local')add('p',m.imageLabel==='Combined photos · collage'?'Local collage · no AI request':'Local processing · no cloud image generation',box).className='imageBatch168';
 else if(origin208==='cloud')add('p',/^Phone wallpaper ·/.test(m.imageLabel||'')?'AI-generated · fitted wallpaper':'AI-generated · FLUX.2 Klein',box).className='imageBatch168';
 if(m.imageFailure172)renderPhotoDiagnostic172(box,m.imageFailure172);
 const batch=m.imageBatch;if(batch&&Number.isInteger(batch.requested)&&batch.requested>1&&batch.requested<=3){const saved=ids.filter(Boolean).length,ending=batch.status==='partial'?(m.imageFailure172?.reason==='consent-revoked'?'. Permission revoked':'. Next image did not complete')+(batch.notAttempted>0?'; '+batch.notAttempted+' not attempted':'')+'.':batch.status==='stopped'?'. Stopped'+(batch.notAttempted>0?'; '+batch.notAttempted+' not attempted':'')+'.':batch.status==='running'?'. Batch unfinished; an in-flight request may have completed. No automatic resume.':'';const label=add('p',saved+' of '+batch.requested+' images saved'+ending,box);label.className='imageBatch168';}
 if(remainingImagePlan174(m)){const resume=action(box,'Generate '+m.imageResume174.remaining+' unattempted image'+(m.imageResume174.remaining===1?'':'s'),()=>continueImages174(m));resume.type='button';add('p',batch?.status==='partial'?'Only never-attempted slots. The failed request is not replayed; continue when ready.':'Only never-attempted slots; the interrupted request is not replayed.',box)}
 else if(m.imageResume174?.used===true)add('p','Continuation already requested; saved images remain unchanged.',box);
 // All placeholders exist before the first asynchronous database read.
 const pending205=ids.map((id,index)=>{
  const card=add('div','',box);card.className='imageCard37';
  const load=add('div','Loading saved photo…',card);load.className='imageLoading205';if(imageArrival205?.message===m)load.setAttribute('role','status');
  const size=validImageSize205(m.imageSizes205?.[index])?m.imageSizes205[index]:null;
  if(size)load.style.aspectRatio=size[0]+' / '+size[1];
  return {id,card,load,size}
 })
 for(const {id,card,load,size} of pending205){
  let blob;try{blob=await imageGet32(id)}catch{}if(!row.isConnected)return;
  if(!(blob instanceof Blob)){load.remove();add('p','Image unavailable in this browser.',card);settleImageArrival205(m,row);continue}
  load.remove();
  const visual=add('div','',card);visual.className='imageVisual209';
  const img=add('img','',visual);img.className='img32-result';img.alt='Image result';if(size){img.width=size[0];img.height=size[1]}
  const dims=add('small',size?imageDetails209(m,size):'',card);dims.className='imageDetails209';dims.hidden=!dims.textContent;
  const url=URL.createObjectURL(blob);let settled=false;
  function settle(ok){if(settled)return;settled=true;URL.revokeObjectURL(url);if(!row.isConnected)return;
   if(!ok){img.hidden=true;dims.hidden=true;visual.style.minHeight='44px';add('p','Saved photo could not be decoded here. Download original if needed.',card)}
   else{dims.textContent=imageDetails209(m,[img.naturalWidth,img.naturalHeight]);dims.hidden=!dims.textContent}
   settleImageArrival205(m,row)
  }
  img.onload=()=>settle(true);img.onerror=()=>settle(false);img.src=url;bindViewer38(img,blob,id);
  const bar=add('div','',visual);bar.className='imageBar37';
  function icon(label,path,fn){
   const button=action(bar,'',fn);
   button.type='button';button.title=label;button.setAttribute('aria-label',label);
   button.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>';
   return button
  }
  icon('Edit','M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4',()=>useImage35([id]));
  icon('Download','M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',()=>downloadImage35(blob,id));
  const menu=add('div','',visual);menu.className='imageMenu37';menu.popover='auto';
  const more=icon('More image options','M5 12h.1M12 12h.1M19 12h.1',()=>{
   if(menu.matches(':popover-open'))return menu.hidePopover();
   menu.showPopover({source:more});
   const r=more.getBoundingClientRect();
   menu.style.left=Math.max(8,Math.min(innerWidth-8,r.right)-menu.offsetWidth)+'px';
   menu.style.top=Math.max(8,Math.min(innerHeight-8-menu.offsetHeight,r.bottom-menu.offsetHeight))+'px';
   menu.querySelector('button').focus()
  });
  more.setAttribute('aria-expanded','false');
  menu.ontoggle=()=>more.setAttribute('aria-expanded',String(menu.matches(':popover-open')));
  function item(label,fn){action(menu,label,()=>{menu.hidePopover();fn()}).type='button'}
  item('Adjust',()=>edit36(blob,id));
  const preceding=active[active.indexOf(m)-1],inputIds=preceding?.role==='user'&&Array.isArray(preceding.imageRefs)?[...new Set(preceding.imageRefs)]:[];
  if(inputIds.length===1&&inputIds[0]!==id)item('Compare with input',()=>window.NoxImageGallery118?.compareChat178(m,id));
  item('Variations',()=>useImage35([id],'Create 2 variations'));
  item('Remove background',()=>useImage35([id],'Remove background'));
  item('Expand',()=>useImage35([id],'Extend the image'));
  item('Upscale',()=>useImage35([id],'Upscale 2x'));
  item('Animate',()=>useImage35([id],'Animate as GIF'));
  item('Use as reference',()=>useImage35([id]));
  if(m.imagePrompt)item('Reuse prompt',()=>draft(m.imagePrompt))
 }
}
async function understand40(refs,prompt,signal){
 const references=[]
 for(const ref of refs){
  const canvas=await bitmap35(ref.blob,refs.length>1?880:1440)
  const flat=canvas35(canvas.width,canvas.height),ctx=flat.getContext('2d')
  ctx.fillStyle='white';ctx.fillRect(0,0,flat.width,flat.height);ctx.drawImage(canvas,0,0)
  references.push(flat.toDataURL('image/jpeg',.82).split(',')[1])
 }
 if(references.some(v=>v.length>1500000)||references.join('').length>3000000)throw Error('Photos too large. Crop them or ask about fewer photos.')
 const r=await fetch('/api/chat',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','x-nox-session-action':'vision'},body:JSON.stringify({prompt,references}),signal}).catch(e=>{globalThis.NoxUsage65?.record('Vision','network error','Cloud');throw e})
 globalThis.NoxUsage65?.record('Vision','HTTP '+r.status,'Cloud')
 if(!r.ok)throw Error(r.status===401?'Sign in and retry.':'Vision request failed (HTTP '+r.status+').')
 let answer='',done=false
 for(const line of (await r.text()).split('\n')){
  if(!line.trim())continue
  const e=JSON.parse(line)
  if(e.type==='error')throw Error('Vision providers unavailable or quota reached. Your draft was kept.')
  if(e.type==='chunk')answer+=e.text
  if(e.type==='done')done=true
 }
 if(!done||!answer.trim())throw Error('Incomplete vision response.')
 return answer
}
// A copy-only support summary. No prompt, photo, URL, identity, raw response or token.
const imageBuild172='209'; // Actual script build; never infer it from a requested cache URL.
window.NoxImageBuild204=imageBuild172;
function sanitizeImageDiagnostic172(d={}){
 const oneOf=(v,values,fallback)=>values.includes(v)?v:fallback;
 const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max?v:null;
 return {version:/^\d{2,5}$/.test(String(d.version||''))?String(d.version):'unknown',time:typeof d.time==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(d.time)?d.time:null,
 surface:oneOf(d.surface,['chat','website'],'chat'),operation:oneOf(d.operation,['create','edit','variations','expand','merge','website-photo'],'create'),aspect:oneOf(d.aspect,['square','portrait','landscape','wide','tall','match'],'unknown'),
 references:integer(d.references,0,4),requested:integer(d.requested,1,3),index:integer(d.index,1,3),attempts:integer(d.attempts,0,2),apiStatus:integer(d.apiStatus,100,599),providerStatus:integer(d.providerStatus,100,599),providerCode:integer(d.providerCode,1000,99999),retryAfter:integer(d.retryAfter,1,120),
 reason:oneOf(d.reason,['local-busy','local-rate','daily-quota','temporary-capacity','paid-required','authorization','input-too-large','timeout','model-unavailable','moderation','dimensions','model-input','invalid-request','provider-error','preflight','consent-revoked','session-expired','invalid-output','network-or-interrupted','local-storage','unclassified'],'unclassified')};
}
// Keep at most the latest sanitized failure on this browser/account for 24h.
 // It is not a chat log, does not contain input data and is never synced.
const lastPhotoFailureKey189='nox.photo.failure189.'+imageAccount110;
function clearLastPhotoFailure189(){if(temporary||business)return false;try{localStorage.removeItem(lastPhotoFailureKey189);return true}catch{return false}}
function readLastPhotoFailure189(){
 if(temporary||business)return null;
 try{const raw=localStorage.getItem(lastPhotoFailureKey189);if(!raw)return null;if(raw.length>1600){clearLastPhotoFailure189();return null}const d=sanitizeImageDiagnostic172(JSON.parse(raw)),age=Date.now()-Date.parse(d.time||'');if(!Number.isFinite(age)||age< -120000||age>=86400000){clearLastPhotoFailure189();return null}return d}catch{return null}
}
function rememberPhotoFailure189(raw){
 if(temporary||business||!raw)return;
 const d=sanitizeImageDiagnostic172(raw);if(!d.time)return;
 try{localStorage.setItem(lastPhotoFailureKey189,JSON.stringify(d))}catch{}
}
function photoDiagnostic172(context,meta={}){return sanitizeImageDiagnostic172({...context,...meta,version:imageBuild172,time:new Date().toISOString()})}
function photoFailure172(response,data,context){
 const e=Error(typeof data?.error==='string'?data.error:'Image request failed.');e.retryAfter=Number.isFinite(data?.retryAfter)?Math.max(1,Math.min(120,Math.ceil(data.retryAfter))):undefined;e.reason=data?.reason;
 e.photoDiagnostic=photoDiagnostic172(context,{apiStatus:response.status,providerStatus:data?.providerStatus,providerCode:data?.providerCode,retryAfter:e.retryAfter,reason:response.status===401?'session-expired':data?.reason});return e
}
function renderPhotoDiagnostic172(parent,raw){
 if(!raw||!parent)return;const d=sanitizeImageDiagnostic172(raw),details=add('details','',parent);details.className='photoDiagnostic172';add('summary','Failure details (no prompt or photo)',details);
 const label={version:'Nox version',time:'UTC time',surface:'Surface',operation:'Operation',aspect:'Aspect',references:'Reference count',requested:'Requested images',index:'Image in this batch',attempts:'Nox request attempts for image',apiStatus:'Nox HTTP status',providerStatus:'Provider HTTP status',providerCode:'Provider code',retryAfter:'Retry wait seconds',reason:'Reason'};
 const text='Nox image failure diagnostic\n'+Object.entries(d).filter(([,v])=>v!==null).map(([k,v])=>label[k]+': '+v).join('\n');const box=add('textarea','',details);box.value=text;box.rows=6;box.readOnly=true;box.setAttribute('aria-label','Sanitized photo failure details');box.style.cssText='width:100%;max-width:100%;font:12px system-ui;resize:vertical';
 const button=add('button','Copy failure details',details);button.type='button';button.onclick=async()=>{try{await navigator.clipboard.writeText(text);button.textContent='Copied failure details'}catch{box.focus();box.select();button.textContent='Select and copy details'}};return details
}
// A single bounded retry for explicit local busy / documented Cloudflare
// capacity only. Never retry a 400, quota, moderation, or ambiguous timeout.
async function requestImage167(payload,signal,onWait=()=>{},onAttempt=()=>{},allowSend=()=>true){
 if(typeof payload?.prompt!=='string'||!payload.prompt.trim()||payload.prompt.length>2048||/[\uD800-\uDFFF]/u.test(payload.prompt))throw Error('Image description exceeds the provider limit or contains incomplete Unicode. Nothing was sent.');
 const checkAllowed=()=>{if(!allowSend()){const e=Error('Cloud image permission was revoked in this browser account. No further requests were sent.');e.reason='consent-revoked';throw e}};
 const started=Date.now(),send=()=>{checkAllowed();onAttempt();return fetch('/api/chat',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json','x-nox-session-action':'image'},body:JSON.stringify(payload),signal})}
 const first=await send()
 if(first.status!==429||signal?.aborted)return first
 const v=await first.clone().json().catch(()=>({})),seconds=Number(v.retryAfter)
 if(!((v.reason==='local-busy')||(v.reason==='temporary-capacity'&&v.providerCode===3040))||!Number.isInteger(seconds)||seconds<1||seconds>8||Date.now()-started>8000)return first
 checkAllowed();onWait(seconds)
 await new Promise((resolve,reject)=>{let timer;const abort=()=>{clearTimeout(timer);reject(new DOMException('Aborted','AbortError'))};if(signal?.aborted)return abort();signal?.addEventListener('abort',abort,{once:true});timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve()},seconds*1000)})
 if(signal?.aborted)throw new DOMException('Aborted','AbortError')
 return send()
}
// Do not clip a user's image brief after adding operation guidance. The
// provider limit is UTF-16 code units, not glyphs (emoji may use two units).
function imagePromptBudget179(request,local=false,vision=false){
 const raw=typeof request?.prompt==='string'?request.prompt:'';
 const prefix=local||vision?'':((Number.isInteger(request.referenceOrdinal)&&request.referenceOrdinal>0||request.ordinalContext188===true)?'One selected reference is supplied. Any numbered photo mentioned below refers to that selected input image, not a separate unseen image. ':'')+(request.size?'Create a full-bleed vertical phone wallpaper. Keep the subject within the central narrow column, with uncluttered space at the top for a clock. Render only the artwork, no phone mockup, frame, UI, icons, clock or watermark. If the user gives no subject, use flowing luminous blue and teal glass ribbons on deep midnight black. ':'')+(request.op==='edit'&&request.aspect==='match'?'Preserve the reference subject, camera framing and composition except for the requested changes. ':'')+(request.op==='expand'?'Extend the original scene into the added borders; preserve the center subject. ':request.op==='variations'?'Create a distinct variation of the reference, maintaining its subject. ':request.op==='merge'?'Blend the reference images into a single coherent composition. ':'');
 const limit=2048-prefix.length;
 if(!raw.trim())return {error:'Enter an image description.',limit};
 if(/[\uD800-\uDFFF]/u.test(raw))return {error:'The description contains an incomplete Unicode character. Edit it and send again. Your prompt is retained.',limit};
 if(raw.length>limit)return {error:'Description is too long for this image mode: '+raw.length+' / '+limit+' UTF-16 units (some emoji count as two). Shorten it by '+(raw.length-limit)+'. Nothing was sent; your prompt and references are retained.',limit};
 return {prompt:prefix+raw,limit};
}
async function runImage35(query,request){
 const vision=request.op==='vision';let answer40='',batchFailure='',failureDiagnostic=null,batchStopped=false
 const local=['matte','superres','transform','remove-background','upscale','expand-canvas','collage','animate'].includes(request.op);
 if(temporary){return notice('Leave temporary chat before using image tools; results are stored in this browser.')}
 if(request.noReference207&&(!local||request.noUse207)&&(imageRefs35.length||request.op!=='create'))return notice('Your prompt says not to use or send source photos. Nothing was sent. Remove attached photos to create a fresh image, or use a local photo tool. Your draft is retained.')
 if(!Number.isInteger(request.count)||request.count<1||request.count>3)return notice('Choose 1, 2 or 3 separate images per request.'+(Number.isInteger(request.count)?' Nox read this as '+request.count+' outputs.':' The count was unclear.')+' Your prompt is retained.')
 if(request.referenceAmbiguous)return notice(request.op==='merge'?'Select exactly the photos to merge using attachments or Saved Images, then remove numbered references from the prompt. Your prompt is retained.':'More than one numbered photo requested. Choose one image to edit, or explicitly attach multiple photos for a merge. Your prompt is retained.')
 if(request.op==='merge'&&!request.continuation174&&imageRefs35.length<2)return notice('Attach at least two exact photos to merge. No image request was sent; your prompt is retained.')
 if(request.referenceOrdinal!==null&&request.referenceOrdinal!==undefined){const available=imageRefs35.length||lastImageResult169().length;if(!available||request.referenceOrdinal<1||request.referenceOrdinal>available)return notice('That numbered image is unavailable. Select the exact photo using its Edit button. If it is already the only attachment, remove the ordinal from your prompt. Your prompt is retained.')}
 if(request.op==='edit'&&!request.continuation174&&!imageRefs35.length&&!request.referenceOrdinal&&recentPhotos40().length>1)return notice('Multiple previous images found. Tap Edit on the exact photo to use. Your prompt is retained.')
 const prepared179=imagePromptBudget179(request,local,vision);if(prepared179.error)return notice(prepared179.error);
 if(!local){
  if(!cloudHost||business||doc)return notice('Use a regular hosted cloud chat for generative image tools.');
  if(!cloudMode){cloudMode=true;try{localStorage.setItem(cloudModeKey,'cloud')}catch{}updateCloudMode()}
  if(!cloudAccess||!cloudConsent){if(cloudChecking)return notice('Connecting…');showCloudSetup();return}
  if(!vision&&!refreshImageConsent116()){imageNoticeText35('Cloud generation and editing send the prompt and selected reference photos to Cloudflare Workers AI. Allow for this browser account (remembered until revoked) to send the current request.',true);return}
 }
 if(vision){
  const count=imageRefs35.length||recentPhotos40().length
  if(!count)return notice('Attach a photo or generate one in this chat first.')
  if(!confirm('Send your question and '+count+(imageRefs35.length?' attached':' most recent chat')+' image(s) to Gemini or OpenRouter free vision providers? They may store inputs. Avoid sensitive photos.'))return
 }
 const photoOwner173=active,resume174=request.continuation174;let nextPlan174=null;
 const diagnosticContext={surface:'chat',operation:request.op,aspect:request.aspect,references:imageRefs35.length,requested:request.count,index:1,attempts:0};let diagnosticReason='preflight';
 let deadlineExpired189=false;
 const ctrl=new AbortController(),timer=setTimeout(()=>{deadlineExpired189=true;ctrl.abort()},['matte','superres'].includes(request.op)?900000:request.count>1?155000:55000),results=[],refIds=[];let loader;
 const incremental175=!local&&!vision&&request.count>1;let receipt175=null;
 // Write every fully validated image and its receipt before starting another
 // request. A hard close can lose an in-flight response, never auto-replay it.
 async function saveReceipt175(status,notAttempted){
  if(active!==photoOwner173)throw Error('Chat changed; image result not placed in another chat.');
  for(const r of results)if(!r.id){const id=crypto.randomUUID();await imagePut32(id,r.blob);r.id=id}
  if(active!==photoOwner173)throw Error('Chat changed; image result not placed in another chat.');
  const ids=results.map(r=>r.id);if(!ids.length)return;
  if(!receipt175){receipt175={role:'assistant'};active.push({role:'user',content:query,imageRefs:refIds.slice()},receipt175);if(dot25)meta(active).dot25=true;if(bot)active[0].bot=bot;if(!meta(active).project&&active.length===2)meta(active).project=dot25?'':group}
  Object.assign(receipt175,{content:results.map(r=>r.label).join('; ')+(request.count>1?' · '+ids.length+' of '+request.count+' images saved. '+(status==='running'?'Batch unfinished.':batchFailure):''),imageId:ids[0],imageIds:ids,imagePrompt:request.prompt,imageLabel:results[0].label,imageOrigin208:local?'local':'cloud'});
  if(results.some(r=>validImageSize205(r.size)))receipt175.imageSizes205=results.map(r=>validImageSize205(r.size)?r.size:null);
  if(!local&&!vision&&Object.hasOwn(requestedRatios209,diagnosticContext.aspect))receipt175.imageRequestedAspect209=diagnosticContext.aspect;
  if(!local&&!vision&&validImageSize205(request.size))receipt175.imageRequestedSize209=request.size.slice();
  if(request.count>1)receipt175.imageBatch={requested:request.count,saved:ids.length,notAttempted,status};
  if(failureDiagnostic)receipt175.imageFailure172=failureDiagnostic;if(nextPlan174)receipt175.imageResume174=nextPlan174;
  chats=[active,...chats.filter(c=>c!==active)];
  // Unlike the general persist() helper, a failed write must stop future
  // requests. Keeping the current in-memory receipt permits local recovery.
  try{localStorage[ns+'nox']=JSON.stringify(chats)}catch{throw Error('Could not save photo progress locally. No further image requests were started.')}
 }

 busy=true;cancelled=false;inflight=()=>ctrl.abort();$('stop').hidden=false;$('send').hidden=true;
 const explicit45=window.composerMode45?.()==='image'
 window.resetMode45?.();$('q').value='';$('q').oninput()
 for(const id of ['attach','remove','model','tools','plus','learn','code','write','temp'])$(id).disabled=true;
 main.classList.remove('empty');$('thread').replaceChildren();for(const [i,m] of active.entries())message(m,i);add('p',query).className='user';
 loader=imageLoader35(vision?'Reading image':local?'Processing image':request.op==='create'?'Creating image':'Editing image');notice('');
 try{
  let refs=resume174?resume174.refs.slice():request.op==='create'&&!imageRefs35.length?[]:await latestRefs35(request);
  if(request.op!=='create'&&!refs.length)throw Error('Attach an image or select a previous image as reference.');
  if(!local&&!vision){const check=await fetch('/api/chat',{cache:'no-store',credentials:'same-origin',signal:ctrl.signal});if(!check.ok||!(await check.json()).imageAvailable)throw Error('Cloud image generation is not active. Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to Vercel production secrets. Local image tools are available.')}
  for(const r of refs){if(!r.id){r.id=crypto.randomUUID();await imagePut32(r.id,r.blob)}refIds.push(r.id)}
  if(vision)answer40=await understand40(refs,request.prompt,ctrl.signal);
  else if(local)results.push(await localImage35(request.op,refs,query,ctrl.signal));
  else{
   if(request.op==='merge'&&refs.length<2)throw Error('Attach at least two references for AI merging.');
   if(request.op==='expand'&&refs.length){const c=await bitmap35(refs[0].blob,1024);const padded=expandCanvas35(c,'transparent '+query);refs=[{blob:await blob35(padded)},...refs.slice(1)]}
   const references=await Promise.all(refs.slice(0,4).map(r=>reference35(r.blob)));
   const aspect=resume174?resume174.resolvedAspect:await imageAspect164(request,refs);diagnosticContext.references=references.length;diagnosticContext.aspect=aspect;
   for(let k=0;k<request.count;k++){
    ctrl.signal.throwIfAborted();if(!refreshImageConsent116()){diagnosticContext.index=k+1;diagnosticContext.attempts=0;const e=Error('Cloud image permission was revoked in this browser account. No further requests were sent.');e.reason='consent-revoked';throw e}if(k===0&&resume174){await reserveContinuation174(resume174);ctrl.signal.throwIfAborted()}if(incremental175&&receipt175){diagnosticReason='local-storage';await saveReceipt175('running',request.count-k-1);ctrl.signal.throwIfAborted()}loader.step(k+1,request.count);diagnosticContext.index=k+1;diagnosticContext.attempts=0;diagnosticReason='network-or-interrupted';
    const res=await requestImage167({prompt:prepared179.prompt,references,aspect},ctrl.signal,n=>notice('Image provider busy · retrying once in '+n+' seconds.'),()=>diagnosticContext.attempts++,refreshImageConsent116).catch(e=>{if(e.reason!=='consent-revoked')globalThis.NoxUsage65?.record('Image generation','network error','Cloudflare');throw e});
    ctrl.signal.throwIfAborted();globalThis.NoxUsage65?.record('Image generation','HTTP '+res.status,'Cloudflare');
    if(res.status===401){cloudAccess=false;cloudConsent=false;updateCloudMode();throw photoFailure172(res,{error:'Session expired. Retry to sign in again.',reason:'session-expired'},diagnosticContext)}
    if(!res.ok){const v=await res.json().catch(()=>({}));throw photoFailure172(res,v,diagnosticContext)}
    diagnosticReason='invalid-output';
    const blob=await res.blob();if(!['image/jpeg','image/png','image/webp'].includes(blob.type)||!blob.size||blob.size>3000000)throw Error('Invalid image response.');
    const decoded=await decodePhoto187(blob)
    try{
     ctrl.signal.throwIfAborted();if(request.size){
      const [w,h]=request.size,out=canvas35(w,h),ctx=out.getContext('2d')
      const scale=Math.max(w/decoded.width,h/decoded.height)
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
      ctx.drawImage(decoded.image,(w-decoded.width*scale)/2,(h-decoded.height*scale)/2,decoded.width*scale,decoded.height*scale)
      const fitted=await blob35(out,'image/jpeg',.96);ctrl.signal.throwIfAborted();results.push({blob:fitted,label:'Phone wallpaper · '+w+' × '+h+' · fitted to screen',size:[w,h]})
     }else results.push({blob,label:'AI-generated image · FLUX.2 Klein',size:[decoded.width,decoded.height]})
    }finally{decoded.close()}
    if(incremental175){diagnosticReason='local-storage';await saveReceipt175(results.length===request.count?'complete':'running',request.count-k-1)}
   }
  }
  if(cancelled||ctrl.signal.aborted)throw Error('Stopped');
 }catch(e){
  if(active!==photoOwner173){results.length=0;return}
  if(!local&&!vision&&!cancelled){failureDiagnostic=e.photoDiagnostic||photoDiagnostic172(diagnosticContext,{reason:deadlineExpired189?'timeout':e.reason==='consent-revoked'?'consent-revoked':diagnosticReason});rememberPhotoFailure189(failureDiagnostic)}
  if(!results.length||cancelled&&(local||vision)){if(!resume174&&!$('q').value){$('q').value=query;$('q').oninput();if(explicit45)window.selectImage45?.()}render();if(!cancelled){main.classList.remove('empty');add('p',query).className='user';add('p',e.message||'Image request failed.').className='img35-error';if(e.retryAfter)add('p','Wait about '+e.retryAfter+' seconds before retrying. Your prompt and references are still available.').className='img35-error';if(!resume174)action($('thread'),'Retry',()=>retry45(query,explicit45));else add('p','Previous images remain saved. This continuation does not automatically retry.');renderPhotoDiagnostic172($('thread'),failureDiagnostic)}notice(resume174?'Continuation not completed · Previous images kept.':cancelled?'Stopped · Draft retained.':'Image request not completed. Draft retained.')}
  else if(results.length<request.count){batchStopped=cancelled;batchFailure=batchStopped?'Stopped by user; completed images kept.':e.reason==='consent-revoked'?'Cloud image permission was revoked; no further images were requested.':'The next image did not complete; remaining images were not attempted.';notice(batchStopped?'Stopped · Completed images kept.':'Partial batch completed: '+e.message)}
 }

 finally{
  try{if(active!==photoOwner173)return;if(answer40&&!cancelled&&!ctrl.signal.aborted){
   active.push({role:'user',content:query,imageRefs:refIds},{role:'assistant',content:answer40,source:'Cloud vision'})
   if(dot25)meta(active).dot25=true
   if(bot)active[0].bot=bot
   if(active.length===2)meta(active).project=dot25?'':group
   chats=[active,...chats.filter(c=>c!==active)];persist();resetImageRefs35();render();notice('Check extracted text against the original image.')
  }else if(results.length&&(!cancelled||!local&&!vision)){
   const notAttempted174=Math.max(0,request.count-Math.max(results.length,diagnosticContext.attempts>0?diagnosticContext.index:results.length));
   if((batchStopped||eligiblePartial194({status:'partial',requested:request.count,saved:results.length,notAttempted:notAttempted174},failureDiagnostic))&&notAttempted174>0&&['create','edit','variations','merge'].includes(request.op))nextPlan174={op:request.op,aspect:request.aspect,resolvedAspect:diagnosticContext.aspect,size:request.size||null,referenceIds:refIds.slice(),ordinalContext188:request.ordinalContext188===true||Number.isInteger(request.referenceOrdinal)&&request.referenceOrdinal>0,remaining:notAttempted174,used:false};
   await saveReceipt175(batchStopped?'stopped':batchFailure?'partial':'complete',notAttempted174);const arrival=armImageArrival205(photoOwner173,receipt175,results.length);resetImageRefs35();render();if(arrival.pane&&!arrival.follow)arrival.pane.scrollTop=arrival.top;if(results.length===request.count)notice('');else if(batchStopped)notice('Stopped · '+results.length+' of '+request.count+' images saved.')}}
  catch(e){if(!receipt175&&!resume174&&!$('q').value){$('q').value=query;$('q').oninput();if(explicit45)window.selectImage45?.()}if(receipt175)render();notice('Could not save the result locally. No further requests were sent.')}
  finally{loader?.stop();clearTimeout(timer);busy=false;inflight=null;$('stop').hidden=true;$('send').hidden=false;for(const id of ['q','attach','remove','model','tools','plus','learn','code','write','temp'])$(id).disabled=false;$('send').disabled=false}
 }
}

function initImages35(){
 const arrivalPane205=document.querySelector('article');
 for(const event of ['pointerdown','wheel','touchmove','keydown'])arrivalPane205?.addEventListener(event,()=>{imageArrival205=null},{passive:true});
 add('style',`
 #viewer38{inset:0;position:fixed;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:0;border-radius:0;background:#0d0d0e;color:white;overflow:hidden;box-sizing:border-box}
 #viewer38[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto auto}
 #viewer38::backdrop{background:#0d0d0e}
 #viewer38 .viewerBar,#viewer38 .viewerEdit{display:flex;align-items:center;gap:8px}
 #viewer38 .viewerBar{padding:calc(12px + env(safe-area-inset-top)) 16px 12px}
 #viewer38 button{display:inline-flex;align-items:center;justify-content:center;gap:7px;height:40px;min-width:40px;width:auto;padding:0 14px;background:#ffffff12;color:white;border:0;border-radius:24px;font:500 14px system-ui}
 #viewer38 button:hover{background:#ffffff27}
 #viewer38 .viewerBar button:first-child{margin-right:auto;padding:0}
 #viewer38 .viewerStage{min-height:0;min-width:0;display:grid;place-items:center;padding:0;overflow:hidden;touch-action:none;overscroll-behavior:contain;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;cursor:zoom-out;grid-template:100% / 100%}
 #viewer38 .viewerStage img{max-height:100%;max-width:100%;width:auto;height:auto;object-fit:contain;cursor:auto;border-radius:8px}
 #viewer38 button[hidden]{display:none}
 #viewer38 button[aria-disabled=true],#viewer38 button:disabled{opacity:.35;cursor:default}
 #viewer38 .galleryPrev,#viewer38 .galleryNext{position:absolute;z-index:2;top:50%;transform:translateY(-50%);padding:0;background:#161616aa;color:white;backdrop-filter:blur(10px);border:1px solid #ffffff24}
 #viewer38 .galleryPrev{left:max(10px,env(safe-area-inset-left))}
 #viewer38 .galleryNext{right:max(10px,env(safe-area-inset-right))}
 #viewer38 .galleryZoom{display:flex;align-items:center;justify-self:center;gap:2px;border-radius:28px;padding:3px;background:#222;margin:10px auto calc(10px + env(safe-area-inset-bottom));font:13px system-ui;font-variant-numeric:tabular-nums}
 #viewer38 .galleryZoom button{background:transparent;padding:0;min-width:42px}
 #viewer38 .galleryZoom button:hover:not(:disabled){background:#ffffff18}
 #viewer38 .galleryZoom .photoIndex52{padding:0 13px 0 8px;gap:7px;font-size:13px;color:#eee}
 #viewer38 .photoIndex52:before{content:'';width:6px;height:6px;border-radius:1px;background:currentColor;box-shadow:8px 0,0 8px,8px 8px;margin:-8px 9px 0 0}
 #viewer38.editing52 .galleryZoom{display:none}
 #viewer38.editing52 .viewerEdit{grid-row:4;margin-bottom:8px}
 #viewer38.editing52 .viewerBar{padding-block:5px}
 #viewer38.editing52 .galleryPrev,#viewer38.editing52 .galleryNext{display:none}
 #photoGrid52{box-sizing:border-box;width:min(520px,96vw);max-width:none;max-height:80dvh;border:1px solid #ffffff24;border-radius:24px;background:#19191b;color:#fafafa;padding:12px;overflow:hidden;font:16px system-ui}
 #photoGrid52::backdrop{background:#000b}
 #photoGrid52>div:first-child{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px 6px}
 #photoGrid52 button{border:none;color:white;background:#ffffff0f;padding:0;cursor:pointer;width:40px;height:40px;border-radius:50%;display:grid;place-items:center}
 #photoGrid52>div:last-child{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;max-height:calc(80dvh - 80px);overflow:auto;overscroll-behavior:contain;padding:3px}
 #photoGrid52>div:last-child button{width:100%;height:auto;aspect-ratio:1;overflow:hidden;border-radius:12px;font-size:11px}
 #photoGrid52 img{width:100%;height:100%;object-fit:cover;min-height:0}
 #photoGrid52 [aria-current=true]{outline:2px solid #75bcff;outline-offset:1px}
 #photoGrid52 button:focus-visible{outline:2px solid white}
 #viewer38 .viewerEdit input{scroll-margin-bottom:8px}
 @media(max-width:700px){#viewer38 .viewerBar button,#viewer38 .galleryZoom button{min-height:44px;min-width:44px}}
 @media(max-height:440px){#viewer38 .viewerBar{padding-block:4px}#viewer38 .galleryZoom{margin-block:3px}}

 #viewer38 .viewerEdit{border-radius:32px;background:#292929;padding:7px;width:min(570px,94vw);box-sizing:border-box;margin:0 auto calc(16px + env(safe-area-inset-bottom))}
 #viewer38 .viewerEdit[hidden]{display:none}
 #viewer38 .viewerEdit input{margin:0;min-width:0;flex:1;padding:6px 0;background:none;color:white;border:0;font-size:16px}
 #viewer38 .viewerEdit button{padding:0}
 #viewer38 .viewerEdit button:last-child{background:white;color:black}
 @media(max-width:380px){#viewer38 .viewerBar{padding-inline:8px}#viewer38 button{padding:0 9px}}
 .imageCard37,.imageVisual209{position:relative;min-width:0}
 .imageDetails209{display:block;margin:5px 0 2px;padding-right:2px;font-size:11px;line-height:1.35;color:var(--muted);overflow-wrap:anywhere}
 .imageCard37 .img32-result{margin:0;max-height:min(72dvh,640px);object-fit:contain;object-position:center}
 .imageLoading205{width:100%;aspect-ratio:1;max-height:min(72dvh,640px);display:grid;place-items:center;border:1px solid var(--line);border-radius:14px;background:var(--hover);color:var(--muted);font-size:13px;box-sizing:border-box}
 @media(max-width:700px){.imageCard37 .img32-result,.imageLoading205{max-height:min(58dvh,480px)}}
 .imageBar37{position:absolute;bottom:10px;right:10px;display:flex;gap:6px}
 .imageBar37 button{display:grid;place-items:center;width:36px;height:36px;padding:0;border:0;border-radius:50%;background:#1119;color:white;backdrop-filter:blur(12px)}
 .imageBar37 button:last-child path{stroke-width:3.6}
 .imageBar37 button:hover,.imageBar37 button:focus-visible{background:#111d;color:white}
 @media(hover:hover) and (pointer:fine){
  .imageBar37{opacity:0;pointer-events:none;transition:opacity .15s}
  .imageCard37:hover .imageBar37,.imageCard37:focus-within .imageBar37{opacity:1;pointer-events:auto}
 }
 .imageMenu37{position:fixed;inset:auto;margin:0;padding:6px;border:1px solid var(--line);border-radius:16px;background:var(--card);color:inherit;box-shadow:0 6px 30px #0004;width:min(196px,90vw);max-height:75dvh;overflow:auto}
 .imageMenu37 button{display:block;text-align:left;width:100%;color:inherit;background:transparent;border:0;border-radius:10px;padding:10px 12px;font-size:14px}
 .imageMenu37 button:hover,.imageMenu37 button:focus-visible{background:#8883}
 #editor36 select,#editor36 button{font:inherit;color:inherit;background:#ffffff10;border:1px solid #ffffff25;padding:6px 8px;border-radius:9px;width:auto;cursor:pointer}
 #editor36 option{color:white;background:#20242b}
 #editor36{width:min(510px,94vw);box-sizing:border-box;color-scheme:dark;background:#191b20;color:#f2f4fa;border:1px solid #ffffff25;border-radius:22px;padding:20px;font:14px system-ui}
 #editor36::backdrop{background:#000a}
 #editor36 header,#editor36 section,#editor36 label{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:12px 0;position:static;width:auto;height:auto;background:none;padding:0}
 #editor36 canvas{display:block;max-width:100%;max-height:40vh;margin:auto;border-radius:6px}
 #editor36 input{width:55%;accent-color:#93bfff}
 #editor36 button.primary36{background:#c3dcff;color:#102849;font-weight:600}
 #editor36 button[aria-pressed=true]{border-color:#93bfff;background:#274362}
 #editor36 .coverFields115{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
 #editor36 .coverFields115 label{display:block;margin:0}
 #editor36 .coverFields115 input{box-sizing:border-box;width:100%;min-width:0;background:#252a34!important;color:#f2f4fa!important;-webkit-text-fill-color:#f2f4fa;border:1px solid #637087;border-radius:10px;padding:9px}
 #editor36 small,#editor36 summary{color:#bdc9dc!important}
 #editor36 :is(button,input,select,summary):focus-visible{outline:2px solid #a6c9ff;outline-offset:2px}
 @media(max-width:700px){#editor36[open]{position:fixed!important;inset:var(--phoneY,0px) 0 auto!important;width:100%!important;height:var(--phoneH,100dvh)!important;max-width:none!important;max-height:none!important;margin:0!important;border:0!important;border-radius:0!important;overflow:auto;padding:calc(12px + env(safe-area-inset-top)) 14px calc(14px + env(safe-area-inset-bottom))}#editor36 canvas{max-height:min(40vh,calc(var(--phoneH,100dvh)*.4))}#editor36 button,#editor36 select{min-height:44px;font-size:16px}}
 `,document.head);
}

// Local hue-range replacement, not semantic segmentation. Process bounded
// strips of the transformed canvas so the original bytes and neutral pixels
// remain untouched and no additional full-resolution copy is needed.
function hsl176(r,g,b){r/=255;g/=255;b/=255;const hi=Math.max(r,g,b),lo=Math.min(r,g,b),delta=hi-lo,l=(hi+lo)/2;if(!delta)return [0,0,l];const sat=delta/(1-Math.abs(2*l-1));let h=hi===r?(g-b)/delta%6:hi===g?(b-r)/delta+2:(r-g)/delta+4;return [(h*60+360)%360,sat,l]}
function rgb176(h,s,l){const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return [(r+m)*255,(g+m)*255,(b+m)*255]}
function colorHue176(hex){if(!/^#[a-f0-9]{6}$/i.test(hex||''))return null;return hsl176(parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16))}
function hueProblem178(config){
 const source=colorHue176(config.from),target=colorHue176(config.to);
 if(!source||source[1]<.1)return 'No hue change: choose a saturated source color. Neutral gray, black and white do not have a usable hue.';
 if(!target||target[1]<.1)return 'No hue change: choose a saturated target hue. This tool does not turn colors into black, white or gray.';
 if(Math.abs(((target[0]-source[0]+540)%360)-180)<.001)return 'No hue change: source and target have the same hue. Pick a different hue.';
 return '';
}
function recolor176(ctx,source,out,config){
 if(!config?.enabled||hueProblem178(config))return;
 const from=colorHue176(config.from),to=colorHue176(config.to);
 const tolerance=Math.min(60,Math.max(5,Number(config.tolerance)||18)),minSat=Math.min(.85,Math.max(.12,(Number(config.saturation)||35)/100));
 let x0=0,y0=0,x1=out.width,y1=out.height;
 const region=config.region;if(region){if(!(region.w>0&&region.h>0))return;const matrix=ctx.getTransform(),x=(region.x-.5)*source.width,y=(region.y-.5)*source.height,w=region.w*source.width,h=region.h*source.height,points=[[x,y],[x+w,y],[x,y+h],[x+w,y+h]].map(([x,y])=>matrix.transformPoint({x,y}));x0=Math.max(0,Math.ceil(Math.min(...points.map(p=>p.x))));x1=Math.min(out.width,Math.floor(Math.max(...points.map(p=>p.x))));y0=Math.max(0,Math.ceil(Math.min(...points.map(p=>p.y))));y1=Math.min(out.height,Math.floor(Math.max(...points.map(p=>p.y))))}
 if(x1<=x0||y1<=y0)return;
 const delta=((to[0]-from[0]+540)%360)-180;
 for(let y=y0;y<y1;y+=96){const pixels=ctx.getImageData(x0,y,x1-x0,Math.min(96,y1-y)),a=pixels.data;
  for(let i=0;i<a.length;i+=4){if(!a[i+3])continue;const [h,s,l]=hsl176(a[i],a[i+1],a[i+2]),distance=Math.abs(((h-from[0]+540)%360)-180);if(s<minSat||distance>=tolerance)continue;
   const strength=Math.min(1,(tolerance-distance)/Math.max(1,tolerance*.25),(s-minSat)/.08);if(strength<=0)continue;const [r,g,b]=rgb176((h+delta*strength+360)%360,s,l);a[i]=r;a[i+1]=g;a[i+2]=b;
  }ctx.putImageData(pixels,x0,y)
 }
}
function paint36(source,state){
 const {turn,flip,ratio,brightness,contrast}=state;
 const w=turn%2?source.height:source.width,h=turn%2?source.width:source.height;
 const out=canvas35(ratio?Math.min(w,h*ratio):w,ratio?Math.min(h,w/ratio):h);
 const ctx=out.getContext('2d');
 ctx.translate(out.width/2,out.height/2);
 ctx.scale(flip?-1:1,1);
 ctx.rotate(turn*Math.PI/2);
 ctx.filter='brightness('+brightness+'%) contrast('+contrast+'%)';
 ctx.drawImage(source,-source.width/2,-source.height/2);
 ctx.filter='none';recolor176(ctx,source,out,state.recolor);ctx.globalCompositeOperation='destination-out';ctx.lineCap='round';ctx.lineJoin='round';
 for(const stroke of state.strokes||[]){
  ctx.lineWidth=stroke.size*Math.min(source.width,source.height);ctx.beginPath()
  for(const [x,y] of stroke.points)ctx.lineTo((x-.5)*source.width,(y-.5)*source.height)
  ctx.stroke()
 }
 // Cover rectangles are opaque, rendered last and stored in normalized source
 // coordinates, so they follow crop, rotation, flip and final PNG resolution.
 ctx.globalCompositeOperation='source-over'
 for(const cover of state.covers||[]){
  const x0=Math.max(0,Math.floor(cover.x*source.width)-1),y0=Math.max(0,Math.floor(cover.y*source.height)-1)
  const x1=Math.min(source.width,Math.ceil((cover.x+cover.w)*source.width)+1),y1=Math.min(source.height,Math.ceil((cover.y+cover.h)*source.height)+1)
  ctx.fillStyle=cover.color==='white'?'#fff':'#000'
  ctx.fillRect(x0-source.width/2,y0-source.height/2,x1-x0,y1-y0)
 }
 return out;
}

// Save only a new copy of an existing image in the same ordinary saved chat.
async function deleteAdjusted177(id){const db=await imageDb32();try{await new Promise((ok,no)=>{const tx=db.transaction('images','readwrite');tx.objectStore('images').delete(id);tx.oncomplete=ok;tx.onabort=tx.onerror=()=>no(tx.error)})}finally{db.close()}}
async function edit36(blob,sourceId=null){
 if(!blob||busy||reading||$('editor36'))return;
 const owner=active;
 const canKeep=()=>!temporary&&!busy&&!reading&&active===owner&&chats.includes(owner)&&!!sourceId&&owner.some(m=>m.imageId===sourceId||m.imageIds?.includes(sourceId)||m.imageRefs?.includes(sourceId));
 const dialog=add('dialog','',document.body);dialog.id='editor36';dialog.setAttribute('aria-label','Adjust photo');
 dialog.onclose=()=>dialog.remove();
 dialog.showModal();
 try{
  const original=await bitmap35(blob,4096);
  if(!dialog.open)return;
  const preview=await bitmap35(blob,800);
  const head=add('header','',dialog);add('strong','Adjust photo',head);
  const size=add('small','',head),frame=add('div','',dialog),tools=add('section','',dialog);frame.tabIndex=-1;frame.setAttribute('aria-label','Adjusted photo preview')
  const crop=add('select','',tools);crop.setAttribute('aria-label','Center crop');
  for(const [v,t] of [[0,'Original'],[1,'Square'],[.75,'Portrait 3:4'],[4/3,'Landscape 4:3'],[9/16,'Story 9:16']])crop.add(new Option(t,v));
  const initial={turn:0,flip:false,ratio:0,brightness:100,contrast:100};
  const initialRecolor=()=>({enabled:false,from:'#d32626',to:'#2454d8',tolerance:20,saturation:35,region:null});
  let state={...initial,strokes:[],covers:[],recolor:initialRecolor()},mode='none',drawing=null,paintPending=0
  const eraser=action(tools,'Erase',()=>{mode=mode==='erase'?'none':'erase';update()})
  eraser.setAttribute('aria-label','Erase area')
  const radius=add('input','',tools);Object.assign(radius,{type:'range',min:1,max:20,value:5});radius.setAttribute('aria-label','Eraser size')
  action(tools,'Undo erase',()=>{if(!drawing){state.strokes.pop();update()}})
  const cover=action(tools,'Cover area',()=>{mode=mode==='cover'?'none':'cover';update()})
  cover.setAttribute('aria-label','Cover area')
  const color=add('select','',tools);color.setAttribute('aria-label','Cover color')
  color.add(new Option('Black cover','black'));color.add(new Option('White cover','white'))
  action(tools,'Undo cover',()=>{if(!drawing){state.covers.pop();update()}})
  const coverStatus=add('small','',dialog);coverStatus.setAttribute('role','status')
  const exact=add('details','',dialog);add('summary','Precise cover rectangle (original photo %)',exact)
  const fields=add('div','',exact);fields.className='coverFields115'
  const numbers={}
  for(const [key,label,value] of [['x','Left %',40],['y','Top %',40],['w','Width %',20],['h','Height %',20]]){
   const line=add('label',label,fields),input=add('input','',line)
   Object.assign(input,{type:'number',min:0,max:100,step:1,value});input.setAttribute('aria-label',label);numbers[key]=input
  }
  action(exact,'View photo',()=>{frame.focus({preventScroll:true});frame.scrollIntoView({block:'start',inline:'nearest',behavior:'auto'})})
  action(exact,'Add exact cover',()=>{
   if(drawing)return
   const [x,y,w,h]=['x','y','w','h'].map(k=>Number(numbers[k].value))
   if(Object.values(numbers).some(f=>!f.value.trim())||![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<1||h<1||x+w>100||y+h>100){coverStatus.textContent='Choose a rectangle entirely inside the original image.';return}
   if(state.covers.length>=30){coverStatus.textContent='Maximum 30 cover regions. Undo or reset a region first.';return}
   state.covers.push({x:x/100,y:y/100,w:w/100,h:h/100,color:color.value});update()
  })
  const colorTools=add('details','',dialog);add('summary','Replace matching hue (local)',colorTools);
  add('p','Shift matching saturated hues while keeping each pixel’s lightness and saturation, not an exact target RGB or AI object mask. Neutral pixels and other hues stay unchanged; another matching color within your rectangle may also change. Review the preview.',colorTools);
  const enabledLabel=add('label','Enable hue replacement',colorTools),recolorEnabled=add('input','',enabledLabel);recolorEnabled.type='checkbox';recolorEnabled.setAttribute('aria-label','Enable hue replacement');
  function hueInput(label,key){const l=add('label',label,colorTools),input=add('input','',l);input.type='color';input.value=state.recolor[key];input.setAttribute('aria-label',label);input.oninput=()=>{state.recolor[key]=input.value;update()};return input}
  const fromColor=hueInput('Source color','from'),toColor=hueInput('Target hue','to');
  function rangeInput(label,key,min,max){const l=add('label',label,colorTools),input=add('input','',l),output=add('output',String(state.recolor[key]),l);Object.assign(input,{type:'range',min,max,value:state.recolor[key]});input.setAttribute('aria-label',label);input.oninput=()=>{state.recolor[key]=+input.value;output.textContent=input.value;update()};return {input,output}}
  const tolerance=rangeInput('Hue range (degrees)','tolerance',5,60),sat=rangeInput('Minimum saturation (%)','saturation',12,85);
  const sample=action(colorTools,'Sample source color',()=>{mode=mode==='sample'?'none':'sample';update();frame.scrollIntoView({block:'start'})});
  const selectRegion=action(colorTools,'Select recolor region',()=>{mode=mode==='recolor-region'?'none':'recolor-region';update();frame.scrollIntoView({block:'start'})});
  action(colorTools,'Clear recolor region',()=>{state.recolor.region=null;mode='none';update()});
  const recolorStatus=add('p','Local hue replacement off.',colorTools);recolorStatus.setAttribute('aria-live','polite');
  recolorEnabled.onchange=()=>{state.recolor.enabled=recolorEnabled.checked;update()};
  function point(event){
   const cv=frame.querySelector('canvas'),rect=cv?.getBoundingClientRect()
   if(!rect?.width||!rect.height)return null
   let x=(event.clientX-rect.left-rect.width/2)*cv.width/rect.width*(state.flip?-1:1)
   let y=(event.clientY-rect.top-rect.height/2)*cv.height/rect.height
   for(let n=0;n<state.turn;n++)[x,y]=[y,-x]
   return [Math.min(1,Math.max(0,x/preview.width+.5)),Math.min(1,Math.max(0,y/preview.height+.5))]
  }
  function schedulePaint(){if(!paintPending)paintPending=requestAnimationFrame(()=>{paintPending=0;update()})}
  function move(event){
   const p=point(event);if(!p||!drawing)return
   if(drawing.kind==='erase'){
    if(drawing.stroke.points.length<1000)drawing.stroke.points.push(p)
   }else{
    const [x,y]=drawing.start,[a,b]=p
    Object.assign(drawing.rect,{x:Math.min(x,a),y:Math.min(y,b),w:Math.abs(x-a),h:Math.abs(y-b)})
   }
   schedulePaint()
  }
  frame.onpointerdown=e=>{
   if(mode==='none'||drawing||e.target.tagName!=='CANVAS'||e.button!==0)return
   const p=point(e);if(!p)return
   if(mode==='sample'){
    const [r,g,b,a]=preview.getContext('2d').getImageData(Math.min(preview.width-1,Math.floor(p[0]*preview.width)),Math.min(preview.height-1,Math.floor(p[1]*preview.height)),1,1).data;
    if(!a||hsl176(r,g,b)[1]<.1){recolorStatus.textContent='Choose a saturated, visible source color.';return}
    state.recolor.from='#'+[r,g,b].map(n=>n.toString(16).padStart(2,'0')).join('');fromColor.value=state.recolor.from;state.recolor.enabled=recolorEnabled.checked=true;mode='none';update();return
   }
   if(mode==='cover'&&state.covers.length>=30){coverStatus.textContent='Maximum 30 cover regions. Undo or reset a region first.';return}
   if(mode==='erase'&&state.strokes.length>=100){coverStatus.textContent='Maximum 100 erase strokes. Undo or reset first.';return}
   frame.setPointerCapture(e.pointerId)
   if(mode==='erase'){
    const stroke={size:+radius.value/100,points:[p,[Math.min(1,p[0]+.00001),Math.min(1,p[1]+.00001)]]}
    drawing={kind:'erase',id:e.pointerId,stroke};state.strokes.push(stroke)
   }else if(mode==='recolor-region'){
    const rect={x:p[0],y:p[1],w:0,h:0};drawing={kind:'recolor-region',id:e.pointerId,start:p,rect,old:state.recolor.region};state.recolor.region=rect
   }else{
    const rect={x:p[0],y:p[1],w:0,h:0,color:color.value}
    drawing={kind:'cover',id:e.pointerId,start:p,rect};state.covers.push(rect)
   }
   schedulePaint()
  }
  frame.onpointermove=e=>{if(drawing?.id===e.pointerId)move(e)}
  function finish(e,cancel=false){
   if(!drawing||drawing.id!==e.pointerId)return
   if(!cancel)move(e)
   const current=drawing;drawing=null
   if(current.kind==='cover'&&(cancel||current.rect.w<.005||current.rect.h<.005))state.covers=state.covers.filter(x=>x!==current.rect)
   if(current.kind==='erase'&&cancel)state.strokes=state.strokes.filter(x=>x!==current.stroke)
   if(current.kind==='recolor-region'){if(cancel||current.rect.w<.005||current.rect.h<.005)state.recolor.region=current.old;mode='none'}
   if(frame.hasPointerCapture(e.pointerId))frame.releasePointerCapture(e.pointerId)
   update()
  }
  frame.onpointerup=e=>finish(e)
  frame.onpointercancel=frame.onlostpointercapture=e=>finish(e,true)
  function update(){
   if(paintPending){cancelAnimationFrame(paintPending);paintPending=0}
   if(!dialog.open)return
   frame.replaceChildren(paint36(preview,state))
   eraser.setAttribute('aria-pressed',String(mode==='erase'));eraser.textContent=mode==='erase'?'Erase on':'Erase'
   cover.setAttribute('aria-pressed',String(mode==='cover'));cover.textContent=mode==='cover'?'Cover on':'Cover area'
   sample.setAttribute('aria-pressed',String(mode==='sample'));selectRegion.setAttribute('aria-pressed',String(mode==='recolor-region'));
   recolorStatus.textContent=mode==='sample'?'Tap a saturated color in the photo.':mode==='recolor-region'?'Drag a rectangle over the area to change.':state.recolor.enabled?(hueProblem178(state.recolor)||'Hue replacement on · '+(state.recolor.region?'selected rectangle':'whole image')+' · preview before saving.'):'Local hue replacement off.'
   frame.style.touchAction=mode==='none'?'auto':'none';frame.style.cursor=mode==='none'?'auto':'crosshair'
   const text=state.covers.length+' opaque cover region(s). '+(mode==='cover'?'Drag on the photo to add a region.':'Local edit only; no AI masking.')
   if(coverStatus.textContent!==text)coverStatus.textContent=text
   const w=state.turn%2?original.height:original.width,h=state.turn%2?original.width:original.height
   size.textContent=Math.max(1,Math.round(state.ratio?Math.min(w,h*state.ratio):w))+' × '+Math.max(1,Math.round(state.ratio?Math.min(h,w/state.ratio):h))
  }
  crop.onchange=()=>{state.ratio=Number(crop.value);update()};
  action(tools,'Rotate 90°',()=>{state.turn=(state.turn+1)%4;update()});
  action(tools,'Flip',()=>{state.flip=!state.flip;update()});
  const reset=[];
  for(const key of ['brightness','contrast']){
   const label=add('label',key==='brightness'?'Brightness':'Contrast',dialog);
   const slider=add('input','',label),value=add('output','100%',label);
   Object.assign(slider,{type:'range',min:30,max:180,value:100});
   slider.oninput=()=>{value.textContent=slider.value+'%';state[key]=Number(slider.value);update()};
   reset.push(()=>{slider.value=100;value.textContent='100%'});
  }
  add('small','Center crop · Local PNG up to 4096 px · Original unchanged. Covers are flattened in the exported copy; review it before sharing.',dialog);
  const footer=add('section','',dialog);
  const exportStatus=add('output','',dialog);exportStatus.setAttribute('aria-live','polite');
  action(footer,'Reset',()=>{state={...initial,strokes:[],covers:[],recolor:initialRecolor()};mode='none';crop.selectedIndex=0;reset.forEach(f=>f());recolorEnabled.checked=false;fromColor.value=state.recolor.from;toColor.value=state.recolor.to;tolerance.input.value=tolerance.output.textContent=state.recolor.tolerance;sat.input.value=sat.output.textContent=state.recolor.saturation;update()});
  action(footer,'Cancel',()=>dialog.close());
  const save=action(footer,'Save copy',async()=>{
   if(drawing)return
   save.disabled=true;
   try{
    const output=await blob35(paint36(original,state));
    if(dialog.open){downloadImage35(output,'edited-'+Date.now());exportStatus.textContent='PNG download requested. Check your downloads; some embedded previews may not show them.'}
   }catch{exportStatus.textContent='PNG export failed. Your preview is kept.'}finally{save.disabled=false}
  });
  if(canKeep()){
   const keep=action(footer,'Keep copy in chat',async()=>{
    if(drawing||!dialog.open||!canKeep()||keep.disabled)return;
    keep.disabled=true;save.disabled=true;
    exportStatus.textContent='Saving a separate PNG locally…';
    let id=null,committed=false;
    try{
     const baseline=localStorage[ns+'nox'];
     if(baseline!==JSON.stringify(chats))throw Error('Saved chats changed in another tab. Download PNG instead.');
     const output=await blob35(paint36(original,state));
     if(output.type!=='image/png'||!output.size||output.size>10000000)throw Error('Copy exceeds 10 MB. Download PNG instead.');
     if(!dialog.open||!canKeep())throw Error('Chat changed. Copy not saved.');
     id=crypto.randomUUID();await imagePut32(id,output);
     if(!dialog.open||!canKeep()||localStorage[ns+'nox']!==baseline)throw Error('Chat changed. Copy not saved; download PNG instead.');
     const turns=[{role:'user',content:'Keep an adjusted photo copy',imageRefs:[sourceId]},{role:'assistant',content:'Adjusted locally. Original kept.',imageId:id,imageIds:[id],imageLabel:'Local adjustment',imageLocalEdit177:true}];
     owner.push(...turns);
     try{localStorage[ns+'nox']=JSON.stringify(chats)}catch{owner.splice(owner.length-2,2);throw Error('Browser storage could not save the copy. Download PNG instead.')}
     committed=true;
     dialog.close();$('viewer38')?.close();render();notice('Adjusted copy saved in this chat and Saved images. Original and draft kept.');
    }catch(e){if(id&&!committed)try{await deleteAdjusted177(id)}catch{}if(dialog.open)exportStatus.textContent=e.message||'Could not save this copy. Your preview is kept.'}
    finally{keep.disabled=false;save.disabled=false}
   });
   keep.type='button';
  }
  action(footer,'Use for AI edit',async()=>{
   if(drawing)return
   try{
    const output=await blob35(paint36(original,state));
    if(!dialog.open)return;
    $('viewer38')?.close();
    clearFile();imageRefs35=[{blob:output,name:'Adjusted photo'}];updateRefs35();dialog.close();$('q').focus()
   }catch{notice('Could not prepare the edited photo.')}
  }).className='primary36';
  update()
 }catch{dialog.close();notice('Could not open this photo. Try a smaller PNG or JPEG.')}
}
