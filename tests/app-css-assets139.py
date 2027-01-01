"""Real sandbox rendering of local vector CSS backgrounds; external refs stay blocked."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io
root=Path(__file__).resolve().parents[1]/'dist'
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Asset demo</title><link rel="stylesheet" href="css/theme.css"><style>#inline{background-image:url("assets/red.svg")} /* url(assets/red.svg) */</style></head><body><h1>Assets</h1><div id="linked" class="box"></div><div id="inline" class="box"></div><div id="attr" class="box" style="background-image:url(assets/red.svg)"></div><div id="external" class="box"></div></body></html>',
 'css/theme.css':'.box{width:40px;height:40px;background-size:cover}#linked{background-image:URL(../assets/red.svg)}#external{background-image:url(https://untrusted.example.test/img.svg)}#linked::after{content:"url(../assets/red.svg)"} /*url(../assets/red.svg)*/',
 'assets/red.svg':'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#ff0000"/></svg>'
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
   if not u.startswith('https://nox.devs.surf/'):return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body and body.get('messages'):
     requests.append(body)
     return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'139'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional visual site');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();frame=page.frame_locator('#appPreview106 iframe')
  expect(frame.get_by_role('heading',name='Assets')).to_be_visible()
  for key in ('linked','inline','attr'):
   node=frame.locator('#'+key)
   assert node.evaluate('(e)=>getComputedStyle(e).backgroundImage').startswith('url("data:image/svg+xml,')
   shot=Image.open(io.BytesIO(node.screenshot())).convert('RGB')
   rgb=shot.getpixel((shot.width//2,shot.height//2))
   # linked pseudo-element text overlays upper edge; sample near bottom instead
   rgb=shot.getpixel((shot.width//2,max(0,shot.height-3)))
   assert rgb[0]>220 and rgb[1]<35 and rgb[2]<35,(key,rgb)
  assert frame.locator('#linked').evaluate("(e)=>getComputedStyle(e,'::after').content")=='"url(../assets/red.svg)"'
  assert not external
  result=page.evaluate('''(files)=>NoxApp106.cssAssets139('css/theme.css',files['css/theme.css'],new Map(Object.entries(files)))''',files)
  assert result['linked']==1 and '/*url(../assets/red.svg)*/' in result['text'] and 'content:"url(../assets/red.svg)"' in result['text']
  cap=page.evaluate('''(files)=>NoxApp106.cssAssets139('css/theme.css','url(../assets/red.svg) '.repeat(50),new Map(Object.entries(files)))''',files)
  assert cap['linked']==24
  preview.get_by_role('button',name='Close app preview').click()
  assert json.loads(page.evaluate('active.at(-1).content'))==files and page.evaluate('active.at(-1).appDraft107===undefined')
  assert len(requests)==1 and not external and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS linked relative, inline and attribute SVG CSS background rendered actual red pixels; strings/comments intact, bounded, no external requests or source change')
  page.close()
 b.close()
