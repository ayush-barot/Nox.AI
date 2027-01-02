"""Offline app preview makes missing and blocked HTML photo sources actionable."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Fixture</title><link rel="stylesheet" href="style.css"></head><body><h1>Morning Leaf</h1><img id="missing" src="assets/missing.jpg"><img id="external" src="https://example.invalid/private-url-marker.jpg"><img id="empty"><img id="srcset" src="logo.svg" srcset="https://example.invalid/private-srcset-marker.jpg 2x"><img id="unsupported" src="script.js"><a href="menu.html">Menu</a><button id="add">Add</button><output id="count">0</output><script src="script.js"></script></body></html>',
 'menu.html':'<!doctype html><html lang="en"><head><title>Menu</title></head><body><h1>Menu</h1><img src="logo.svg" alt="local logo"><a href="index.html">Home</a></body></html>',
 'style.css':'body{font-family:system-ui}img{width:24px;height:24px}.hero{background-image:url(assets/missing-bg.jpg)}',
 'script.js':"document.getElementById('add').onclick=()=>document.getElementById('count').textContent=String(+document.getElementById('count').textContent+1)",
 'logo.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24" fill="green"/></svg>'
}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body and body.get('messages'):
     posts.append(body)
     return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'190'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional cafe website');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 5 files',exact=True).locator('..')
  original=page.evaluate('active.at(-1).content')
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible()
  frame=page.frame_locator('#appPreview106 iframe')
  details=preview.locator('#appPhotoReadiness190');expect(details.locator('summary')).to_have_text('Image readiness · 5 HTML source note(s)')
  details.locator('summary').click()
  text=details.locator('pre').inner_text()
  for expected in ['Image #1 · Referenced local image is unavailable','Image #2 · External image URL not loaded','Image #3 · No fallback src','Image #4 · Responsive srcset ignored','Image #5 · Unsupported image source']:assert expected in text,text
  assert 'private-url-marker' not in text and 'private-srcset-marker' not in text
  assert frame.locator('#srcset').evaluate('(im)=>im.complete&&im.naturalWidth===24')
  frame.get_by_role('button',name='Add').click();expect(frame.locator('#count')).to_have_text('1')
  preview.get_by_role('button',name='Full app view').click();expect(details).not_to_be_visible();expect(frame.locator('#count')).to_have_text('1')
  preview.get_by_role('button',name='Exit full view').click();expect(details).to_be_visible();expect(frame.locator('#count')).to_have_text('1')
  frame.get_by_role('link',name='Menu').click();expect(frame.get_by_role('heading',name='Menu')).to_be_visible();expect(details).to_be_hidden()
  preview.get_by_role('button',name='Back page').click();expect(details).to_be_visible();details.locator('summary').click()
  details.get_by_role('button',name='Close preview & review image assets').click()
  expect(preview).to_be_hidden();check=page.locator('#appChecks121');expect(check).to_be_visible()
  expect(check).to_contain_text('CSS background');expect(check).to_contain_text('assets/missing-bg.jpg');expect(check).to_contain_text('External')
  assert 'private-url-marker' not in check.inner_text() and 'private-srcset-marker' not in check.inner_text()
  assert len(posts)==1 and page.evaluate('active.at(-1).content')==original and not external,external
  check.get_by_role('button',name='Close checks').click()
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact static HTML slot reasons, local logo rendered, full view state retained, page-specific report, direct full image asset review, zero extra calls')
  page.close()
 b.close()
