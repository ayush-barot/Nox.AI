"""Only unattempted slots of recoverable partial photo batches can be explicitly resumed."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 f=BytesIO();Image.new('RGB',(32,48),color).save(f,format='PNG');return f.getvalue()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[];approvals={'yes':False};dialogs=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def decision(d):
   dialogs.append(d.message)
   if approvals['yes']:d.accept()
   else:d.dismiss()
  page.on('dialog',decision)
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json)
      if len(posts)==2:return r.fulfill(status=504,json={'error':'Fixture unknown timeout','reason':'timeout'})
      if len(posts)==5:return r.fulfill(status=400,json={'error':'Fixture model input rejection','reason':'model-input','providerCode':3030})
      if len(posts)==7:return r.fulfill(status=400,json={'error':'Fixture moderation refusal','reason':'moderation'})
      return r.fulfill(content_type='image/png',body=png('blue'))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'194'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  enable="cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)"
  page.evaluate(enable)
  for wording in ['Generate 3 realistic photos of a mug','Generate 3 new photos of a mug','3 alag photos banao']:
   assert page.evaluate('s=>imageIntent35(s).count',wording)==3,wording
  assert page.evaluate("imageIntent35('Generate a photo of 3 ceramic mugs').count")==1
  q=page.locator('#q');page.locator('#file').set_input_files({'name':'source.png','mimeType':'image/png','buffer':png('red')})
  expect(page.locator('#imageRefs35 img')).to_have_count(1)
  prompt='/image edit this photo into 3 variations';q.fill(prompt);q.press('Enter')
  resume=page.get_by_role('button',name='Generate 1 unattempted image',exact=True);expect(resume).to_be_visible();page.wait_for_function('!busy')
  expect(page.locator('#thread')).to_contain_text('1 of 3 images saved. Next image did not complete; 1 not attempted.')
  assert len(posts)==2 and posts[0]==posts[1] and page.evaluate('active.at(-1).imageResume174.used===false')
  firstid=page.evaluate('active.at(-1).imageId')
  q.fill('Keep my draft');resume.click();expect(page.locator('#status')).to_contain_text('Keep your current draft safe');expect(q).to_have_value('Keep my draft');assert len(posts)==2
  q.fill('');resume.click();page.wait_for_function('!reading && !busy')
  assert 'failed or uncertain request is not replayed' in dialogs[-1] and len(posts)==2
  page.reload();page.evaluate(enable)
  if not resume.is_visible():
   sidebar=page.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   page.get_by_role('button',name=prompt,exact=True).click()
  expect(resume).to_be_visible()
  approvals['yes']=True;resume.click()
  page.wait_for_function("active.at(-2)?.content==='Continue 1 previously unattempted image from the partial batch' && !busy")
  assert len(posts)==3 and posts[2]==posts[0]
  assert page.evaluate('active[1].imageId')==firstid and page.evaluate('active[1].imageResume174.used')
  expect(page.get_by_text('Continuation already requested; saved images remain unchanged.',exact=True)).to_be_visible()
  expect(resume).to_have_count(0)
  # Provider-input and moderation failures remain ineligible, even after one success.
  for text,n in [('/image generate 3 new photos of a fictional vase',5),('/image generate 3 new photos of a fictional teacup',7)]:
   q.fill(text);q.press('Enter');page.wait_for_function('!busy')
   assert len(posts)==n and page.evaluate('active.at(-1).imageBatch.status')=='partial'
   assert not page.evaluate('active.at(-1).imageResume174')
   expect(resume).to_have_count(0)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS recoverable timeout continuation, exact original payload, no auto retry, draft/decline/reload guards, 3030 and moderation no continuation')
  page.close()
 b.close()
