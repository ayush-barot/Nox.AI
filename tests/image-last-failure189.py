"""Latest photo support metadata is account-local, short-lived and never sent automatically."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json)
      return r.fulfill(status=400,json={'error':'Synthetic provider failure raw-private-marker','reason':'model-input','providerCode':3030,'providerStatus':400,'account':'hidden-account-marker'})
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'189'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.add_init_script("""(()=>{const a=new URLSearchParams(location.search).get('account');if(a)window.noxIdentity52={account:a.repeat(64),name:'Synthetic account'}})()""")
  enable="cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)"
  def goto(a,fragment=''):
   page.goto('https://nox.devs.surf/?account='+a+fragment);page.evaluate(enable)
  goto('a')
  q=page.locator('#q');prompt='/image generate photo private-prompt-marker';q.fill(prompt);q.press('Enter');page.wait_for_function('!busy')
  expect(page.locator('#thread .photoDiagnostic172')).to_be_visible();expect(q).to_have_value(prompt)
  d=page.evaluate('readLastPhotoFailure189()');assert d['providerCode']==3030 and d['surface']=='chat' and d['reason']=='model-input' and d['attempts']==1,d
  stored=page.evaluate('localStorage.getItem(lastPhotoFailureKey189)')
  assert len(posts)==1 and not any(x in stored for x in ('private','account-marker',prompt,'a'*64)),stored
  page.reload();page.evaluate(enable)
  def privacy():
   page.evaluate('NoxPrivacy69.open()');panel=page.locator('#privacyDialog69');expect(panel).to_be_visible();return panel
  panel=privacy();expect(panel).to_contain_text('Last image failure')
  detail=panel.locator('.photoDiagnostic172');detail.locator('summary').click()
  summary=detail.get_by_role('textbox',name='Sanitized photo failure details').input_value()
  assert 'Provider code: 3030' in summary and 'Surface: chat' in summary and 'private' not in summary
  assert len(posts)==1
  panel.get_by_role('button',name='Close',exact=True).click()
  goto('b');assert page.evaluate('readLastPhotoFailure189()') is None
  panel=privacy();expect(panel).not_to_contain_text('Last image failure');panel.get_by_role('button',name='Close',exact=True).click()
  goto('a','#business');assert page.evaluate('readLastPhotoFailure189()') is None
  goto('a');assert page.evaluate('readLastPhotoFailure189().providerCode')==3030
  # Same key replaced by separate website diagnostic; do not keep underlying prompt.
  website=page.evaluate("""async()=>{try{await NoxSite75.generate('site-private-marker','wide',new AbortController().signal)}catch(e){return e.photoDiagnostic}}""")
  assert website['surface']=='website' and len(posts)==2
  assert page.evaluate('readLastPhotoFailure189().surface')=='website'
  assert 'private' not in page.evaluate('localStorage.getItem(lastPhotoFailureKey189)')
  # Simulate the existing client deadline without waiting 55 seconds.
  page.evaluate("""()=>{const fetch0=window.fetch,timer0=window.setTimeout;window.testDeadlineCalls=0;window.fetch=(url,opts)=>{if(opts?.headers?.['x-nox-session-action']==='image'){window.testDeadlineCalls++;return new Promise((resolve,reject)=>opts.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}return fetch0(url,opts)};window.setTimeout=(fn,ms,...args)=>timer0(fn,ms===55000?500:ms,...args);window.restoreDeadline=()=>{window.fetch=fetch0;window.setTimeout=timer0}}""")
  q=page.locator('#q');timeoutPrompt='/image generate a new photo timeout test';q.fill(timeoutPrompt);q.press('Enter');page.wait_for_function('!busy && window.testDeadlineCalls===1')
  expect(q).to_have_value(timeoutPrompt);assert page.evaluate('readLastPhotoFailure189().reason')=='timeout'
  page.evaluate('()=>{restoreDeadline();return true}')
  panel=privacy();panel.get_by_role('button',name='Clear last image failure').click()
  expect(panel.get_by_role('status')).to_contain_text('Last image failure cleared');assert page.evaluate('readLastPhotoFailure189()') is None
  panel.get_by_role('button',name='Close',exact=True).click()
  # Expired entries are removed, not exposed. Temporary mode never saves or reads.
  page.evaluate("""()=>{localStorage.setItem(lastPhotoFailureKey189,JSON.stringify({...photoDiagnostic172({surface:'chat'},{reason:'timeout'}),time:new Date(Date.now()-86400001).toISOString()}));return true}""")
  assert page.evaluate('readLastPhotoFailure189()') is None and page.evaluate('localStorage.getItem(lastPhotoFailureKey189)') is None
  page.evaluate("""()=>{openChat([],false,{temporary:true});rememberPhotoFailure189(photoDiagnostic172({surface:'chat'},{reason:'timeout'}))}""")
  assert page.evaluate('readLastPhotoFailure189()') is None and page.evaluate('localStorage.getItem(lastPhotoFailureKey189)') is None
  assert len(posts)==2 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact metadata only, no extra network, reload, synthetic account/workspace isolation, website overwrite, clear and expiry, temporary exclusion')
  page.close()
 browser.close()
