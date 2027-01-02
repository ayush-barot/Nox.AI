"""Measured tall above-fold image is a review signal, not a generic vertical-scroll defect."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Photo layout fixture</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="style.css"></head><body><picture><source media="(min-width:700px)" srcset="portrait.svg"><img id="hero" src="portrait.svg" alt="Ceramic product photo"></picture><h1>Photo store</h1><button id="add">Add</button><output id="count">0</output><img id="narrow" src="portrait.svg" alt="Narrow image"><div class="spacer"></div><img id="below" src="portrait.svg" alt="Below fold image"><script src="app.js"></script></body></html>',
 'style.css':'*{box-sizing:border-box}body{margin:0}img{display:block}#hero{width:100%;height:40vh;object-fit:contain}#narrow{width:20%;height:170vh}.spacer{height:120vh}#below{width:100%;height:170vh}@media(min-width:700px){#hero{height:170vh}}',
 'app.js':'document.querySelector("#add").onclick=()=>document.querySelector("#count").textContent=String(+document.querySelector("#count").textContent+1)',
 'portrait.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="90" height="120"><rect width="90" height="120" fill="orange" /></svg>'
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   url=r.request.url
   if url.startswith('https://nox.devs.surf/'):
    path=url.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      payload=r.request.post_data_json;posts.append(payload)
      revised=dict(files);revised['style.css']=revised['style.css'].replace('@media(min-width:700px){#hero{height:170vh}}','@media(min-width:700px){#hero{height:48vh}}')
      value=files if len(posts)==1 else list(revised.items())
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(x) for x in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(value)},{'type':'done'}])+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'203'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');q.fill('/app build a local photo store with a hero photo');q.press('Enter')
  panel=page.locator('#appPreview106');frame=page.frame_locator('#appPreview106 iframe');expect(panel).to_be_visible()
  assert any('deliberately bounded responsive image area' in m.get('content','') for m in posts[0]['messages'])
  viewport=panel.get_by_label('App preview viewport');viewport.select_option('phone')
  panel.get_by_role('button',name='Review static layout').click()
  status=panel.locator('#appLayout147');expect(status).to_contain_text('Static layout · 390 px')
  expect(status).to_contain_text('0 of 3 visible HTML image(s) not loaded');assert 'taller than 125%' not in status.inner_text()
  viewport.select_option('desktop');expect(status).to_contain_text('Static layout · 1280 px')
  expect(status).to_contain_text('1 wide above-fold photo(s) taller than 125% of viewport height; tallest 1360 px in 800 px')
  expect(status).to_contain_text('No horizontal overflow detected')
  assert frame.locator('#hero').evaluate('e=>e.clientHeight')==1360
  report=panel.locator('#appMeasured148');report.locator('summary').click()
  expect(report.locator('pre')).to_contain_text('1 tall above-fold photo(s), tallest 1360 px at 800 px viewport height')
  choice=report.get_by_label('Tall photo layout to review');assert choice.locator('option').count()==2
  choice.select_option(index=1);repair=report.get_by_role('button',name='Review AI photo layout repair')
  expect(repair).to_be_enabled();repair.click()
  edit=page.locator('#appEdit108');expect(edit).to_be_visible();expect(panel).to_be_hidden()
  goal=edit.get_by_label('App AI edit request')
  assert '1360 px' in goal.input_value() and 'Do not hide images' in goal.input_value() and 'if intentional' in goal.input_value()
  assert len(posts)==1 and dict(json.loads(edit.locator('pre').inner_text()))==files
  original=page.evaluate('active.at(-1).content')
  page.on('dialog',lambda d:d.accept())
  edit.get_by_role('button',name='Draft AI app revision').click();expect(edit).to_be_hidden();assert len(posts)==1
  q.press('Enter');expect(panel).to_be_visible();viewport.select_option('desktop')
  frame.get_by_role('button',name='Add',exact=True).click();expect(frame.locator('#count')).to_have_text('1')
  panel.get_by_role('button',name='Review static layout').click();expect(status).to_contain_text('Static layout · 1280 px')
  expect(status).to_contain_text('0 of 3 visible HTML image(s) not loaded')
  assert 'taller than 125%' not in status.inner_text()
  assert frame.locator('#hero').evaluate('e=>e.clientHeight')==384
  panel.get_by_role('button',name='Close app preview').click()
  assert len(posts)==2 and page.evaluate('active[1].content')==original
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS 1360px wide above-fold hero detected at 800px viewport, narrow/below-fold excluded, reviewed repair draft, 384px corrected hero and behavior, original retained')
  page.close()
 b.close()
