"""Clear photo-source intent and two-sided unique carry-over in site revisions."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
def photo(c):
 b=BytesIO();Image.new('RGB',(24,24),c).save(b,format='PNG');return b.getvalue()
def html(slots):
 return '<!doctype html><html><head><title>Sneaker fixture</title></head><body><h1>Sneaker fixture</h1>'+''.join('<img data-nox-photo="'+x+'" data-nox-aspect="square" alt="'+x+'">' for x in slots)+'</body></html>'
old=html(['Sneakers','Sneakers','Laces']);reorder=html(['Laces','Sneakers','Sneakers']);dupe_new=html(['Laces','Laces','Sneakers','Sneakers'])
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];assets=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      body=r.request.post_data_json
      if r.request.headers.get('x-nox-session-action')=='image':
       assets.append(body);return r.fulfill(content_type='image/png',body=photo('green'))
      posts.append(body)
      q=body['messages'][-1]['content'];answer=reorder if 'Update the website' in q else old
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(x) for x in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':'```html\n'+answer+'\n```'},{'type':'done'}])+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'version':'182'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/');page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;imageConsent35=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  surface=page.locator('#workSurface61');q=page.locator('#q');status=surface.locator('.workStatus61')
  def open_site(prompt):
   q.fill(prompt);q.press('Enter');expect(surface).to_be_visible();expect(page.frame_locator('#workSurface61 iframe').get_by_role('heading',name='Sneaker fixture')).to_be_visible()
  def close_new():
   surface.get_by_role('button',name='Close work preview').click();page.evaluate('openChat([])')
  # Every brief returns empty photo slots, even when text says no photos.
  for prompt in [
   'Build a clean website with no photos; use color blocks only.',
   'Build a site; use only my uploaded photos; do not generate any images.',
   'Create a premium website with realistic photos.',
   'Build a sneaker website using only real product photos, not generated images.',
   'Build a text-only website.',
   'Build a site with AI-generated photos, but do not generate any images.',
   "Build a website; don't use AI-generated photos.",
   'Build a sneaker website with AI-generated images, but only real sneaker photos.']:
   open_site(prompt);expect(status).to_contain_text('0 / 3 photos ready');assert not assets
   close_new()
  # Explicit photo generation only initiates one bounded photo.
  open_site('Build a website with AI-generated realistic photos.')
  expect(status).to_contain_text('1 / 3 photos ready');assert len(assets)==1
  close_new()
  # Prior photo IDs differ; seed account-scoped fixture images and links.
  open_site('Build a sneaker website using my uploaded photos.')
  surface.get_by_role('button',name='Close work preview').click()
  ids=page.evaluate("""async bytes=>{const out=[];for(let i=0;i<3;i++){const id=crypto.randomUUID();await imagePut32(id,await NoxSite75.jpeg(new Blob([new Uint8Array(bytes[i])],{type:'image/png'})));out.push(id)};active.at(-1).sitePhotos75=Object.fromEntries(out.map((id,i)=>[i,{id,source:'Upload'}]));persist();return out}""",[list(photo(c)) for c in ('red','blue','white')])
  open_site('Update the website layout; preserve the uploaded photos.')
  expect(status).to_contain_text('1 / 3 photos ready');expect(status).to_contain_text('2 ambiguous photo slot(s) left unassigned')
  assert page.evaluate('active.at(-1).sitePhotos75')=={'0':{'id':ids[2],'source':'Upload'}}
  assert page.evaluate('active.at(-3).sitePhotos75')=={str(i):{'id':x,'source':'Upload'} for i,x in enumerate(ids)}
  assert len(assets)==1
  # Manual edit duplicates a previously unique slot, must not duplicate its photo.
  surface.get_by_role('button',name='Code',exact=True).click();surface.get_by_role('button',name='Edit source',exact=True).click()
  surface.get_by_label('Website source editor').fill(dupe_new);surface.get_by_role('button',name='Apply edited source').click()
  expect(status).to_contain_text('0 / 4 photos ready');expect(status).to_contain_text('2 ambiguous photo slot(s) left unassigned')
  surface.get_by_role('button',name='Code',exact=True).click();surface.get_by_role('button',name='Save local draft').click()
  assert page.evaluate('active.at(-1).siteDraft90.photos')=={}
  assert page.evaluate('active.at(-1).sitePhotos75')=={'0':{'id':ids[2],'source':'Upload'}}
  assert len(assets)==1 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS negative/upload/real-only/ambiguous source intent, explicit positive one image, distinct prior IDs retained, unique reordered photo carried, duplicate new slots left empty, original safe')
  page.close()
 b.close()
