/* Nox creation studios: reviewable campaign briefs and real local motion clips.
   No automatic posting, uploads, external provider calls, or audio tracks. */
;(()=>{
 const make=(tag,txt='',parent)=>{const e=document.createElement(tag);e.textContent=txt;if(parent)parent.append(e);return e}
 const btn=(p,t,fn)=>{const b=make('button',t,p);b.type='button';b.onclick=fn;return b}
 const field=(p,name,type='text',value='')=>{let l=make('label',name,p),e=make('input','',l);e.type=type;e.value=value;e.setAttribute('aria-label',name);return e}
 const area=(p,name,placeholder,limit)=>{let l=make('label',name,p),e=make('textarea','',l);e.placeholder=placeholder;e.maxLength=limit;e.rows=3;e.setAttribute('aria-label',name);return e}
 const select=(p,name,opts)=>{const l=make('label',name,p),e=make('select','',l);e.setAttribute('aria-label',name);for(const [value,text] of opts){let x=make('option',text,e);x.value=value}return e}
 const modal=(id,title)=>{const d=make('dialog','',document.body);d.id=id;d.className='noxStudio84';d.setAttribute('aria-label',title);const h=make('header','',d);make('h2',title,h);return [d,btn(h,'Close',()=>d.close())]}
 const file=(blob,name)=>{let a=make('a');const u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)}
 const csvCell=s=>'"'+String(s).replace(/^[=+@-]/,"'$&").replace(/"/g,'""')+'"'
 const [campaign]=modal('campaign84','Campaign studio')
 make('p','Plan an actual campaign locally. Review the calendar, then draft a model brief for fresh audience-specific copy. Nothing is posted or sent automatically.',campaign)
 const project=area(campaign,'Product or service','What are you launching? Include verified claims or differentiators.',800)
 const audience=area(campaign,'Audience','Who is it for? What problem are they solving?',500)
 const goal=select(campaign,'Campaign goal',[['awareness','Brand awareness'],['leads','Qualified leads'],['launch','Product launch'],['retention','Customer retention']])
 const channel=select(campaign,'Primary channel',[['LinkedIn','LinkedIn'],['Instagram','Instagram'],['Email','Email'],['Website','Website / blog']])
 const tone=select(campaign,'Writing tone',[['professional','Professional'],['warm','Warm and friendly'],['bold','Bold and concise'],['educational','Educational']])
 const start=field(campaign,'Start date','date');start.value=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
 const duration=select(campaign,'Campaign length',[['7','7 days'],['14','14 days'],['30','30 days']])
 const planBlock=make('section','',campaign);planBlock.className='studioPanel84';planBlock.hidden=true
 const campaignStatus=make('p','',campaign);campaignStatus.setAttribute('role','status')
 function plan(){
  if(!project.value.trim()||!audience.value.trim()||!start.value)throw Error('Add a product, audience and start date first.')
  const d=new Date(start.value+'T12:00:00Z');if(!Number.isFinite(d.valueOf()))throw Error('Choose a valid date.')
  const days=Number(duration.value),step=days===7?2:days===14?3:5
  const journeys={awareness:['Introduce the problem','Explain a differentiator','Share an educational example','Invite conversation','Summarize learning'],leads:['Describe the ideal use case','Share useful advice','Explain how to get started','Answer a common question','Invite an enquiry'],launch:['Tease the launch','Reveal the product','Walk through the experience','Answer launch questions','Share the next step'],retention:['Remind customers of value','Share a practical tip','Request feedback','Highlight a helpful workflow','Invite continued use']}
  const formats={LinkedIn:['Text post','Carousel outline','Case study','Question'],Instagram:['Reel concept','Carousel','Photo caption','Story prompt'],Email:['Subject + preview','Educational email','FAQ email','Follow-up draft'],Website:['Landing copy','Feature article','FAQ','CTA update']}
  const kpis={awareness:'Reach and meaningful engagement',leads:'Qualified enquiries and conversion rate',launch:'Product visits and signup conversion',retention:'Returning users and useful feedback'}
  const rows=[];let j=0
  for(let day=0;day<days;day+=step){let date=new Date(d.valueOf()+day*86400000).toISOString().slice(0,10);rows.push({date,channel:channel.value,format:formats[channel.value][j%4],theme:journeys[goal.value][j%5],kpi:kpis[goal.value]});j++}
  return {product:project.value.trim(),audience:audience.value.trim(),goal:goal.value,tone:tone.value,rows}
 }
 function show(){
  try{const last=plan();planBlock.hidden=false;planBlock.replaceChildren();make('h3','Campaign calendar · '+last.rows.length+' draft ideas',planBlock)
   make('p','Planning template only. No fabricated metrics or published posts.',planBlock)
   for(const r of last.rows){let c=make('article','',planBlock);make('strong',r.date+' · '+r.format,c);make('p',r.theme,c);make('small','Measure: '+r.kpi,c)}
   campaignStatus.textContent='Calendar ready. Edit the inputs to regenerate.'
  }catch(e){campaignStatus.textContent=e.message}
 }
 const actions=make('div','',campaign);actions.className='studioActions84'
 btn(actions,'Build calendar',show)
 btn(actions,'Download CSV',()=>{try{const p=plan();const lines=[['Date','Channel','Format','Theme','KPI'],...p.rows.map(r=>[r.date,r.channel,r.format,r.theme,r.kpi])];file(new Blob([lines.map(l=>l.map(csvCell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),'nox-campaign.csv');campaignStatus.textContent='CSV exported.'}catch(e){campaignStatus.textContent=e.message}})
 btn(actions,'Draft AI campaign',()=>{try{const p=plan();if(document.getElementById('q').value.trim()&&!confirm('Replace the current chat draft with this campaign brief?'))return
  const text='Create an original, practical marketing campaign from the following user-provided brief and editable planning calendar. Write channel-appropriate post or email drafts, headline, CTA and one practical measurement suggestion for each scheduled item. Do not invent testimonials, verified results, prices or statistics. Mark uncertain claims for review. Draft only; do not publish, send, or contact anyone.\n'+JSON.stringify(p,null,2)
  campaign.close();draft(text);notice('Review your campaign brief and Send to generate copy.')
 }catch(e){campaignStatus.textContent=e.message}})
 for(const e of [project,audience,goal,channel,tone,start,duration])e.addEventListener('input',()=>{planBlock.hidden=true;campaignStatus.textContent=''})
 const [motion,closeMotion]=modal('motion84','Motion clip studio')
 make('p','Turn your own photo and title into a moving, silent title clip. Real video export uses your browser; this is not text-to-video AI. Your image stays on this device.',motion)
 const wrap=make('div','',motion);wrap.className='motionCanvas84';const canvas=make('canvas','',wrap);canvas.setAttribute('aria-label','Motion clip preview');const ctx=canvas.getContext('2d')
 const photo=field(motion,'Optional local image','file');photo.accept='image/png,image/jpeg,image/webp'
 const headline=field(motion,'Title','text','Your next big idea');headline.maxLength=75
 const subtitle=field(motion,'Subtitle','text','Made with Nox');subtitle.maxLength=90
 const aspect=select(motion,'Video format',[['portrait','Portrait 9:16'],['landscape','Landscape 16:9'],['square','Square 1:1']])
 const theme=select(motion,'Visual theme',[['midnight','Midnight blue'],['forest','Forest green'],['ember','Warm amber'],['violet','Violet']])
 const seconds=select(motion,'Duration',[['3','3 seconds'],['5','5 seconds'],['8','8 seconds'],['12','12 seconds']]);seconds.value='5'
 const progress=make('progress','',motion);progress.max=1;progress.value=0;progress.setAttribute('aria-label','Clip export progress')
 const motionStatus=make('p','',motion);motionStatus.setAttribute('role','status')
 const row=make('div','',motion);row.className='studioActions84'
 let image=null,imageNonce=0,tick=0,playing=false,rec=null,stream=null,recording=false,cancelled=false,lastBlob=null
 const palette={midnight:['#07111d','#18466a','#92c5f7'],forest:['#071d1a','#215546','#9fe3ba'],ember:['#211009','#8b4128','#ffd291'],violet:['#18102b','#624197','#e3c2ff']}
 function size(){if(aspect.value==='landscape'){canvas.width=720;canvas.height=405}else if(aspect.value==='square'){canvas.width=540;canvas.height=540}else{canvas.width=405;canvas.height=720}}
 function textLines(str,maxWidth,font){ctx.font=font;const result=[];let current='';for(let w of str.split(/\s+/)){while(ctx.measureText(w).width>maxWidth&&w.length>1){let n=1;while(n<w.length&&ctx.measureText(w.slice(0,n+1)).width<=maxWidth)n++;if(current){result.push(current);current=''}result.push(w.slice(0,n));w=w.slice(n)}let n=current?current+' '+w:w;if(ctx.measureText(n).width>maxWidth&&current){result.push(current);current=w}else current=n}if(current)result.push(current);return result}
 function draw(t){
  const w=canvas.width,h=canvas.height,p=palette[theme.value],k=Math.min(1,Math.max(0,t));const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,p[0]);bg.addColorStop(1,p[1]);ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)
  if(image){const z=Math.max(w/image.width,h/image.height)*(1.04+.13*k),iw=image.width*z,ih=image.height*z;ctx.drawImage(image,(w-iw)/2+(w-iw)*.07*Math.sin(k*Math.PI),(h-ih)/2,iw,ih);let overlay=ctx.createLinearGradient(0,0,0,h);overlay.addColorStop(0,'#0003');overlay.addColorStop(.55,'#0002');overlay.addColorStop(1,'#000e');ctx.fillStyle=overlay;ctx.fillRect(0,0,w,h)}
  else{ctx.save();ctx.globalAlpha=.25;ctx.strokeStyle=p[2];ctx.lineWidth=1;for(let i=0;i<9;i++){ctx.beginPath();ctx.ellipse(w*.78+Math.sin(k*Math.PI)*w*.04,h*.34,w*(.18+i*.053),w*(.12+i*.05),-.32+k*.12,0,Math.PI*2);ctx.stroke()}ctx.restore()}
  const fade=Math.min(1,.35+k*5);ctx.save();ctx.globalAlpha=fade;const fs=Math.round(Math.min(w*.079,h*.084)),font='700 '+fs+'px system-ui';const title=textLines(headline.value.trim()||'Untitled clip',w*.82,font).slice(0,5)
  const sub=Math.round(fs*.52),subFont='400 '+sub+'px system-ui',subLines=textLines(subtitle.value,w*.82,subFont).slice(0,2)
  let y=Math.min(h*.66,h*.92-title.length*fs*1.1-subLines.length*sub*1.2-12)+(1-fade)*8
  ctx.fillStyle=p[2];ctx.fillRect(w*.09,y-14,Math.max(14,w*.11),3)
  ctx.fillStyle='#fff';ctx.font=font;ctx.textBaseline='top';for(let line of title){ctx.fillText(line,w*.09,y);y+=fs*1.1}
  ctx.fillStyle='#e1e7eb';ctx.font=subFont;for(const line of subLines){ctx.fillText(line,w*.09,y+8);y+=sub*1.2}
  ctx.restore()
 }
 function stopPreview(){playing=false;cancelAnimationFrame(tick)}
 function preview(){if(recording)return;stopPreview();playing=true;const begin=performance.now(),ms=Number(seconds.value)*1000;const animate=now=>{if(!playing)return;const p=Math.min(1,(now-begin)/ms);draw(p);progress.value=p;if(p<1)tick=requestAnimationFrame(animate);else playing=false};tick=requestAnimationFrame(animate)}
 function lock(v){for(const z of [photo,headline,subtitle,aspect,theme,seconds,play,exportBtn,download,closeMotion])z.disabled=v||(z===download&&!lastBlob);cancel.disabled=!v}
 function finishRecording(){stopPreview();if(rec?.state==='recording')rec.stop()}
 const play=btn(row,'Play preview',preview)
 const exportBtn=btn(row,'Render video',()=>{
  if(recording)return;let mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/mp4','video/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x))
  if(!canvas.captureStream||!mime){motionStatus.textContent='Video export is unavailable in this browser. Preview still works.';return}
  try{stopPreview();lastBlob=null;cancelled=false;size();draw(0);stream=canvas.captureStream(24);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:1800000});const parts=[];recording=true;lock(true);progress.value=0
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   rec.onerror=()=>{cancelled=true;motionStatus.textContent='Export failed. Try a shorter clip.';finishRecording()}
   rec.onstop=()=>{stream?.getTracks().forEach(t=>t.stop());stream=null;rec=null;recording=false;const blob=new Blob(parts,{type:mime.split(';')[0]});if(!cancelled&&blob.size>500){lastBlob=blob;motionStatus.textContent='Rendered '+Math.ceil(blob.size/1024)+' KB of silent video. Download when ready.'}else if(!cancelled)motionStatus.textContent='No video was produced. Try another browser.';lock(false)}
   rec.start(200);const ms=Number(seconds.value)*1000,begin=performance.now();playing=true;motionStatus.textContent='Rendering in real time. Keep this screen open.'
   const animate=now=>{if(!playing||!recording)return;let p=Math.min(1,(now-begin)/ms);draw(p);progress.value=p;if(p<1)tick=requestAnimationFrame(animate);else finishRecording()};tick=requestAnimationFrame(animate)
  }catch(e){stream?.getTracks().forEach(t=>t.stop());recording=false;lock(false);motionStatus.textContent='Export unavailable: '+e.message}
 })
 const cancel=btn(row,'Cancel render',()=>{if(recording){cancelled=true;motionStatus.textContent='Render cancelled.';finishRecording()}});cancel.disabled=true
 const download=btn(row,'Download video',()=>{if(lastBlob)file(lastBlob,'nox-motion.'+(lastBlob.type==='video/mp4'?'mp4':'webm'))});download.disabled=true
 photo.onchange=async()=>{stopPreview();lastBlob=null;download.disabled=true;progress.value=0;const f=photo.files?.[0],nonce=++imageNonce;if(!f){image=null;draw(0);return}if(f.size>5000000||!/^image\/(png|jpeg|webp)$/.test(f.type)){photo.value='';image=null;draw(0);motionStatus.textContent='Select a PNG, JPEG or WebP up to 5 MB.';return}const u=URL.createObjectURL(f);try{const im=new Image();im.src=u;await im.decode();if(nonce!==imageNonce)return;if(im.width*im.height>24000000)throw Error('Image dimensions too large');image=im;draw(0);motionStatus.textContent='Local image loaded.'}catch{if(nonce===imageNonce){image=null;draw(0);motionStatus.textContent='Could not decode that image.'}}finally{URL.revokeObjectURL(u)}}
 for(const e of [headline,subtitle,aspect,theme,seconds])e.oninput=()=>{if(recording)return;stopPreview();lastBlob=null;download.disabled=true;size();draw(0);progress.value=0}
 motion.addEventListener('cancel',e=>{if(recording)e.preventDefault()});motion.addEventListener('close',()=>{stopPreview();imageNonce++;image=null;photo.value='';lastBlob=null;download.disabled=true;motionStatus.textContent=''})
 function open(d){if(busy||reading)return notice('Wait for the current reply to finish.');if(!d.open)d.showModal()}
 window.NoxCreative84={campaign:()=>open(campaign),motion:()=>{open(motion);size();draw(0);progress.value=0}}
})()
