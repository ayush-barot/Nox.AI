"""Static accessibility review through generated app card. No external fetch or extra model call."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={
'index.html':'''<!doctype html><html data-lang="fake"><head><title>Accessibility fixture</title><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><h1>Shop</h1><h3>Checkout</h3><input id="email" placeholder="Email"><input id="search" aria-label="Search"><label for="phone">Phone</label><input id="phone"><label>Name<input id="name"></label><input type="hidden" id="hidden"><button id="icon"><svg><path d="M0 0h1"/></svg></button><button aria-labelledby="buyLabel"><svg></svg></button><span id="buyLabel">Purchase</span><a href="#home"><img src="logo.svg" alt="Home"></a><span id="home"></span><img id="missing" src="https://untrusted.example.test/img.png"><div id="clicker" onclick="void 0">Tap here</div><button id="broken" aria-describedby="unknown">More</button><div tabindex="3" id="order">Order</div></body></html>''',
'good.html':'<!doctype html><html lang="en"><head><title>Good</title></head><body><h1>Good</h1><h2>Details</h2><button title="Close"><svg><title>Close</title></svg></button><label for="size">Size</label><select id="size"><option>Small</option></select><textarea aria-label="Message"></textarea><img src="logo.svg" alt=""><div hidden><input id="discarded"></div></body></html>',
'logo.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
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
      requests.append(body);events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'136'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional accessible web app');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread');d=page.locator('#appChecks121')
  original=page.evaluate('active.at(-1).content')
  card.get_by_role('button',name='Check app project',exact=True).click()
  baseline=d.get_by_role('status').inner_text()
  d.get_by_role('button',name='Accessibility review',exact=True).click()
  panel=d.locator('#appAccessibility136');expect(panel).to_be_visible()
  expect(panel.locator('#appAccessStatus136')).to_contain_text('2 HTML page(s)')
  expect(panel.locator('#appAccessStatus136')).to_contain_text('5 issue(s) · 3 review note(s)')
  for text in ['Document language is missing','Heading level jumps from H1 to H3','input #email has no detectable associated label','button #icon has no detectable accessible name','Image #missing is missing alt text','aria-describedby #broken points to a missing ID #unknown','Clickable div #clicker','Positive tabindex #order']:
   expect(panel).to_contain_text(text)
  for disallowed in ['#phone has no','#name has no','#search has no','#hidden','#discarded','#buyLabel has no']:
   assert disallowed not in panel.inner_text(),disallowed
  access=panel.get_by_label('Accessibility results by page');access.select_option('good.html')
  expect(panel).to_contain_text('No listed heuristic findings')
  expect(panel).not_to_contain_text('Document language is missing')
  access.select_option('index.html')
  expect(panel).to_contain_text('Document language is missing')
  assert d.get_by_role('status').inner_text()==baseline
  assert d.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
  panel.get_by_role('button',name='Close accessibility review').click();expect(panel).to_be_hidden()
  d.get_by_role('button',name='Close checks').click()
  assert page.evaluate('active.at(-1).content')==original
  assert page.evaluate('active.at(-1).appDraft107===undefined')
  assert len(requests)==1 and not external,external
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS source-only names, labels, language, headings, keyboard and ARIA heuristics; filter; no source mutation, external or extra model request')
  page.close()
 b.close()
