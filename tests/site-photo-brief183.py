"""Full website photo descriptions, no silent clipping or ambiguous long-prefix matches."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,json,html as escaping
root=Path(__file__).resolve().parents[1]/'dist'
buf=BytesIO();Image.new('RGB',(32,32),'blue').save(buf,format='PNG');png=buf.getvalue()
shared='Premium sneaker on stone tabletop. '+'detail '*70
red=shared+' Red suede only 🟥';blue=shared+' Cobalt blue only 🟦'
verylong='x'*2200+' Retain the logo and shoe color 🟦'
def code(slots):
 return '<!doctype html><html><head><title>Photo brief QA</title></head><body><h1>Photo brief QA</h1>'+''.join('<img data-nox-photo="'+escaping.escape(s,quote=True)+'" data-nox-aspect="wide" alt="Photo">' for s in slots)+'</body></html>'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];assets=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      body=r.request.post_data_json
      if r.request.headers.get('x-nox-session-action')=='image':
       assets.append(body);return r.fulfill(content_type='image/png',body=png)
      posts.append(body);q=body['messages'][-1]['content'];answer=code([blue,red]) if 'Update the website' in q else code([verylong,blue]) if 'Oversize' in q else code([red,blue])
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(x) for x in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':'```html\n'+answer+'\n```'},{'type':'done'}])+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'version':'183'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/');page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;imageConsent35=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  surface=page.locator('#workSurface61');q=page.locator('#q');status=surface.locator('.workStatus61')
  def send(s):
   q.fill(s);q.press('Enter');expect(surface).to_be_visible();expect(page.frame_locator('#workSurface61 iframe').get_by_role('heading',name='Photo brief QA')).to_be_visible()
  send('Build a website with AI-generated realistic photos.')
  expect(status).to_contain_text('1 / 2 photos ready');assert len(assets)==1 and red in assets[0]['prompt']
  # Long descriptions differ only after the old clipping limit; retain distinct IDs.
  surface.get_by_role('button',name='Photos',exact=True).click();d=surface.get_by_label('Photo 2 description')
  expect(d).to_have_value(blue)
  limit=page.evaluate("NoxSite75.photoPromptBudget183('x','wide').limit")
  d.fill(verylong);expect(d).to_have_value(verylong);expect(surface).to_contain_text('Photo description is too long')
  card=surface.locator('.sitePhotoCard75').nth(1)
  card.get_by_role('button',name='Generate realistic photo').click();expect(card.get_by_role('status')).to_contain_text('nothing was sent');assert len(assets)==1
  surface.get_by_role('button',name='Generate missing photos (1)').click();expect(status).to_contain_text('Photo 2: Photo description is too long');assert len(assets)==1
  exact='x'*(limit-3)+' 🟦';d.fill(exact)
  card.get_by_role('button',name='Generate realistic photo').click();expect(card.get_by_role('status')).to_contain_text('AI-generated photo saved');assert len(assets)==2 and exact in assets[-1]['prompt'] and len(assets[-1]['prompt'].encode('utf-16-le'))//2==2048
  surface.get_by_role('button',name='Back to preview').click();expect(status).to_contain_text('2 / 2 photos ready')
  originals=page.evaluate('active.at(-1).sitePhotos75');surface.get_by_role('button',name='Close work preview').click()
  send('Update the website layout and keep existing photos.')
  expect(status).to_contain_text('2 / 2 photos ready');assert page.evaluate('active.at(-1).sitePhotos75')=={'0':originals['1'],'1':originals['0']};assert len(assets)==2
  surface.get_by_role('button',name='Close work preview').click();page.evaluate('openChat([])')
  send('Build an Oversize website with AI-generated photos.')
  expect(status).to_contain_text('Photo description is too long');assert len(assets)==2
  surface.get_by_role('button',name='Photos',exact=True).click();expect(surface.get_by_label('Photo 1 description')).to_have_value(verylong)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS full long website brief, exact emoji boundary, explicit user limit, no single/batch/auto overflow POST, unique long-prefix refs reorder')
  page.close()
 b.close()
