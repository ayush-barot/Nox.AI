/* Distinct, reviewable art-direction briefs. Blueprint cards are illustrative,
   not generated website screenshots. No network or model call until Send. */
;(()=>{
 const presets=[
  {id:'editorial',label:'Editorial craft',note:'Cafés, hospitality, fashion, studios',palette:['#f4eee3','#1c3028','#ad603b'],layout:'Asymmetric photo-led hero, one oversized editorial headline in a solid contrasting panel, small uppercase eyebrow, directional CTA, borderless menu or collection rows, generous vertical rhythm and full-bleed image accents. Use warm professional original photographs with intentional cropping; avoid text floating on bright imagery.'},
  {id:'minimal',label:'Quiet luxury',note:'Portfolios, brands, premium products',palette:['#faf8f4','#171717','#746c5e'],layout:'Restrained monochrome base, generous negative space, oversized type with fine hairline dividers, distinctive asymmetrical grid and only one accent. Use one confident image focal point, not a grid of rounded cards. Product details and navigation should feel precise and tactile.'},
  {id:'bold',label:'Bold launch',note:'Streetwear, events, creative brands',palette:['#1c1a1a','#ecf44b','#f16142'],layout:'High contrast geometric hierarchy, expressive headline, substantial full-width image panel, crisp graphic blocks and one energetic accent. Build one memorable section transition and purposeful hover feedback, with reduced-motion fallback. No gratuitous neon or gradients.'},
  {id:'product',label:'Product-led',note:'SaaS, apps, tools, technology',palette:['#f5f7fb','#16243a','#275ee8'],layout:'Clear product value proposition, believable interactive product mockup or workflow based on requested functions, a responsive feature narrative with compact rows, clear primary and secondary actions, precise typographic hierarchy and meaningful controls. Never invent quantified claims, metrics or testimonials.'},
  {id:'dashboard',label:'Control room',note:'Dashboards, admin, analytics',palette:['#10151c','#dce8ee','#4eb9ad'],layout:'Task-first hierarchy: compact responsive navigation, dominant working view, clear filters and small consistent metadata, carefully differentiated surfaces and useful empty/loading/error states. Only show user-supplied data or labelled demonstration content. No marketing hero unless requested.'}
 ]
 function brief(id,{subject='',notes='',revision=false}={}){
  const p=presets.find(v=>v.id===id)
  if(!p)throw Error('Choose a design direction.')
  subject=String(subject).trim();notes=String(notes).trim()
  if(!revision&&!subject)throw Error('Describe the website first.')
  if(subject.length>1500||notes.length>1000)throw Error('Shorten the website brief.')
  return (revision?'Refine the existing website design using ':'Build a complete responsive website for '+subject+' using ')+p.label+' art direction. '+p.layout+' '+(revision?'Preserve existing content, image slots and working interactions, fix broken internal links; do not invent new business claims. ':'Use an original, coherent visual identity; preserve supplied facts. ')+ 'Suggested palette only if the user has not specified colors: '+p.palette.join(', ')+'. Design phone-first then adapt to wide screens. '+(notes?'Additional requirements: '+notes+'. ':'')+'Use realistic photographic image slots when relevant; return a complete functional HTML page.'
 }
 window.NoxDesign76={presets,brief}
})()
