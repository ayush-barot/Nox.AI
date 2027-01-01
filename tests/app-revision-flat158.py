"""Recover a real observed flat alternating filename/source response without changing source strings."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,zipfile
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'<!doctype html><html><head><title>Home</title><link rel="stylesheet" href="css/style.css"><script defer src="js/app.js"></script></head><body><h1>Home</h1><div id="wide">Wide card</div><img alt="Missing photo" src="missing.jpg" width="20" height="20"><button id="add">Add</button><output id="count">0</output><a href="pages/menu.html#special">Menu</a><a href="https://untrusted.example.test/" onclick="location.href=\'https://untrusted.example.test/\'">External</a><a href="missing.html">Missing</a><form action="https://untrusted.example.test/"><button>Submit</button></form><img src="assets/logo.svg" alt="Local logo"></body></html>',
'pages/menu.html':'<!doctype html><html><head><title>Menu</title><link rel="stylesheet" href="../css/style.css"><script defer src="../js/app.js"></script></head><body><h1>Menu</h1><h2 id="special">Special</h2><button id="add">Add</button><output id="count">0</output><a href="../index.html">Home</a><a href="//untrusted.example.test/x">External</a></body></html>',
'css/style.css':'body { background: rgb(221, 238, 255); } #wide{width:650px} @media (max-width:600px){body{background:rgb(255,221,238)}}',
'js/app.js':"document.querySelector('#add').onclick=()=>document.querySelector('#count').textContent=Number(document.querySelector('#count').textContent)+1;fetch('https://untrusted.example.test/').catch(()=>{});",
'assets/logo.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="red"/></svg>'
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  requests=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if 'untrusted.example.test' in u:external.append(u);return r.abort()
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):
      requests.append(body);q=body['messages'][-1]['content']
      result=json.dumps(files) if len(requests)==1 else json.dumps([[name,content.replace('width:650px','width:min(650px,100%)') if name=='css/style.css' else content] for name,content in json.loads(q.split('\n',1)[1])['files']])
      if len(requests)>1:result=json.dumps([v for pair in json.loads(result) for v in pair])
      events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':result},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'119'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional multi-page web app');page.locator('#q').press('Enter')
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe')
  expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  assert len(requests)==1 and page.locator('#appPreview106 iframe').get_attribute('sandbox')=='allow-scripts'
  assert frame.locator('body').evaluate('(e)=>getComputedStyle(e).backgroundColor')==('rgb(255, 221, 238)' if width==390 else 'rgb(221, 238, 255)')
  expect(frame.get_by_role('img',name='Local logo')).to_have_attribute('src',__import__('re').compile('^data:image/svg'))
  expect(frame.get_by_text('External',exact=True)).not_to_have_attribute('href',__import__('re').compile('.+'))
  expect(frame.get_by_text('Missing',exact=True)).not_to_have_attribute('href',__import__('re').compile('.+'))
  frame.get_by_text('External',exact=True).click(force=True);expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  frame.get_by_role('button',name='Submit').click()
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  panel.get_by_role('button',name='Close app preview').click();expect(panel).to_be_hidden()
  card=page.locator('#thread').get_by_text('Web app · 5 files',exact=True).locator('..')
  original=page.evaluate('active.at(-1).content')
  card.get_by_role('button',name='Preview app',exact=True).click();expect(panel).to_be_visible()
  picker=panel.get_by_label('App preview viewport');picker.select_option('phone')
  panel.get_by_role('button',name='Review static layout').click()
  report=panel.locator('#appLayout147');expect(report).to_contain_text('268 px horizontal overflow')
  picker.select_option('tablet');expect(report).to_contain_text('No horizontal overflow detected')
  summary=panel.get_by_text('Measured layout report · 2 observation(s)',exact=True);summary.click()
  pick=panel.get_by_label('Measured overflow to repair');button=panel.get_by_role('button',name='Review AI layout repair')
  expect(button).to_be_disabled();assert pick.locator('option').count()==2
  pick.select_option(index=1);expect(button).to_be_enabled()
  # Changing the exact working source after measurement rejects the saved review.
  page.evaluate("()=>{const r=active.at(-1),rows=NoxApp106.working(r,Object.entries(JSON.parse(r.content)));rows[0][1]+='<!-- changed after measurement -->'}")
  button.click();expect(panel.get_by_text('Source or preview changed. Reopen the project and measure again.')).to_be_visible()
  assert len(requests)==1
  panel.get_by_role('button',name='Close app preview').click()
  page.evaluate("()=>{const r=active.at(-1),rows=NoxApp106.working(r,Object.entries(JSON.parse(r.content)));rows[0][1]=JSON.parse(r.content)['index.html']}")
  card.get_by_role('button',name='Preview app',exact=True).click();picker.select_option('phone')
  panel.get_by_role('button',name='Review static layout').click();expect(report).to_contain_text('268 px horizontal overflow')
  panel.get_by_text('Measured layout report · 1 observation(s)',exact=True).click()
  pick.select_option(index=1);button.click()
  edit=page.locator('#appEdit108');expect(edit).to_be_visible();expect(panel).to_be_hidden()
  goal=edit.get_by_label('App AI edit request').input_value()
  assert 'index.html at 390 px viewport (268 px overflow)' in goal and 'not runtime diagnosis' in goal
  assert dict(json.loads(edit.locator('pre').inner_text()))==files
  assert len(requests)==1 and page.evaluate('active.at(-1).content')==original
  edit.get_by_role('button',name='Cancel AI app edit').click();expect(edit).to_be_hidden();assert len(requests)==1
  card.get_by_role('button',name='Preview app',exact=True).click();picker.select_option('phone')
  panel.get_by_role('button',name='Review static layout').click();expect(report).to_contain_text('268 px horizontal overflow')
  panel.get_by_text('Measured layout report · 1 observation(s)',exact=True).click()
  pick.select_option(index=1);button.click();expect(edit).to_be_visible()
  page.on('dialog',lambda d:d.accept())
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_hidden()
  q=page.locator('#q');data=json.loads(q.input_value().split('\n',1)[1]);assert data['change']==goal and dict(data['files'])==files
  assert len(requests)==1
  q.press('Enter');expect(panel).to_be_visible();expect(frame.get_by_role('heading',name='Home')).to_be_visible()
  picker.select_option('phone');panel.get_by_role('button',name='Review static layout').click()
  expect(report).to_contain_text('390 px · No horizontal overflow detected')
  panel.get_by_role('button',name='Close app preview').click()
  assert len(requests)==2 and page.evaluate('active[1].content')==original
  raw=page.evaluate('active.at(-1).content');flat=json.loads(raw);assert len(flat)==10 and all(isinstance(x,str) for x in flat)
  result=dict(zip(flat[::2],flat[1::2]))
  assert result['css/style.css']==files['css/style.css'].replace('width:650px','width:min(650px,100%)')
  # The normalizer never guesses missing source content, extra paths, duplicate paths,
  # nested JSON syntax or arbitrary trailing commentary.
  integrity=page.evaluate('''()=>{const r=active.at(-1),q=active.at(-2).content,original=r.content,valid=NoxApp106.revisionResult(q,original),f=JSON.parse(original),wrong=f.slice(),duplicate=f.slice(),badSource=f.slice(),secret=f.slice(),mixed=f.slice();wrong[0]="other.html";duplicate[2]=duplicate[0];badSource[1]="data:image/png;base64,AAAA";secret[1]="sk-thisisnotarealsecretfixturebutlongenough";mixed[1]=["nested"];const bad=[JSON.stringify(wrong),JSON.stringify(duplicate),JSON.stringify(badSource),JSON.stringify(secret),JSON.stringify(mixed),JSON.stringify(f.slice(0,-1)),original.slice(0,-1)+"}",original+" extra",JSON.stringify(f.concat(["extra.js","x"]))];return {recovered:valid.flatRecovered158===true,strict:bad.every(x=>{try{NoxApp106.revisionResult(q,x);return false}catch{return true}}),rawUnchanged:r.content===original}}''')
  assert integrity=={'recovered':True,'strict':True,'rawUnchanged':True},integrity
  # Exact shape observed in live V157 Fast model quality check.
  observed=['index.html','<button id="add">Add</button>','styles.css','.cta{width:min(650px,100%)}','app.js','const count=0;']
  observed_prompt='/app revise selected project\n'+json.dumps({'change':'Fix only CSS','files':[['index.html',observed[1]],['styles.css','.cta{width:650px}'],['app.js',observed[5]]]})
  actual=page.evaluate("([q,r])=>{const a=NoxApp106.revisionResult(q,r);return {pairs:a,regrouped:a.flatRecovered158===true}}",[observed_prompt,json.dumps(observed)])
  assert actual=={'pairs':[[observed[i],observed[i+1]] for i in range(0,len(observed),2)],'regrouped':True}

  revised=page.locator('#thread').get_by_text('Web app · 5 files',exact=True).last.locator('..')
  expect(revised.get_by_role('status')).to_contain_text('Regrouped an explicit flat filename/source list')
  revised.get_by_label('Source file').select_option(label='css/style.css')
  editor=revised.get_by_label('File contents');editor.fill(editor.input_value().replace('width:min(650px,100%)','width:999px'))
  revised.get_by_role('button',name='Compare AI revision').click()
  review=page.locator('#appReview120');expect(review).to_be_visible();expect(review).to_contain_text('flat alternating filename/source list')
  review.get_by_role('button',name='Compare measured layout').click()
  results=review.locator('#appRevisionChecks124');expect(results).to_be_visible()
  expect(results).to_contain_text('local photo metadata are excluded')
  results.get_by_role('button',name='Measure both revisions').click()
  expect(results.locator('p[aria-live]')).to_contain_text('Sent 268 px horizontal overflow · Returned 0 px horizontal overflow · Reduced by 268 px',timeout=10000)
  assert page.locator('iframe[title="Temporary isolated static layout measurement"]').count()==0
  results.get_by_label('Compare layout viewport').select_option('tablet')
  results.get_by_role('button',name='Measure both revisions').click()
  expect(results.locator('p[aria-live]')).to_contain_text('Sent 0 px horizontal overflow · Returned 0 px horizontal overflow · No measured change',timeout=10000)
  results.get_by_label('Compare layout page').select_option('pages/menu.html')
  results.get_by_role('button',name='Measure both revisions').click()
  review.get_by_role('button',name='Close review').click();expect(review).to_be_hidden()
  expect(page.locator('iframe[title="Temporary isolated static layout measurement"]')).to_have_count(0)
  assert len(requests)==2 and page.evaluate('active[1].content')==original
  assert not external,external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS explicit flat pair regrouping, invalid structure/unsafe paths denied, raw preserved, actual fixture preview and measured comparison')
  page.close()
 b.close()
