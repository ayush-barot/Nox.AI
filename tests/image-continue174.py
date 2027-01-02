"""Explicit continuation uses only unattempted slot, exact original reference and no duplicate resume."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
def png(color):
 b=BytesIO();Image.new('RGB',(64,48),color).save(b,format='PNG');return b.getvalue()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  context=browser.new_context(viewport={'width':width,'height':844},service_workers='block');page=context.new_page();posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  approvals={'accept':False};messages=[]
  def dialog(d):
   messages.append(d.message)
   if approvals['accept']:d.accept()
   else:d.dismiss()
  page.on('dialog',dialog)
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      assert r.request.headers.get('x-nox-session-action')=='image';posts.append(r.request.post_data_json)
      return r.fulfill(content_type='image/png',body=png('green' if len(posts)==1 else 'blue'))
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'174'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  enable="cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)"
  page.evaluate(enable)
  page.locator('#file').set_input_files({'name':'original.png','mimeType':'image/png','buffer':png('red')})
  expect(page.locator('#imageRefs35 img')).to_have_count(1)
  # The first edit result reaches the mock server. The second is interrupted.
  page.evaluate("""()=>{const real=window.fetch;window.counter174=0;window.fetch=(url,options)=>{if(options?.headers?.['x-nox-session-action']==='image'&&++window.counter174>=2){window.pending174=true;return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true}))}return real(url,options)}}""")
  q=page.locator('#q');prompt='/image edit this photo into 3 variations';q.fill(prompt);q.press('Enter');page.wait_for_function('window.pending174===true');page.locator('#stop').click()
  button=page.get_by_role('button',name='Generate 1 unattempted image',exact=True);expect(button).to_be_visible();page.wait_for_function('!busy');assert len(posts)==1 and len(posts[0]['references'])==1
  original=page.evaluate('active.at(-1).imageId');ref=page.evaluate('active.at(-2).imageRefs[0]')
  # A new draft is not discarded; cancel and reload do not consume continuation.
  q.fill('Unsent personal draft');button.click();expect(page.locator('#status')).to_contain_text('Keep your current draft safe');expect(q).to_have_value('Unsent personal draft');assert len(posts)==1
  q.fill('')
  with page.expect_event('dialog') as declined:button.click()
  assert 'interrupted request is not replayed' in declined.value.message and len(posts)==1
  page.wait_for_function('!busy && !reading')
  page.reload();page.evaluate(enable);button=page.get_by_role('button',name='Generate 1 unattempted image',exact=True)
  if not button.is_visible():
   sidebar=page.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   page.get_by_role('button',name=prompt,exact=True).click()
  expect(button).to_be_visible()
  page.evaluate("""id=>{const real=window.imageGet32;window.imageGet32=async key=>key===id?undefined:real(key);window.restoreRef174=()=>window.imageGet32=real}""",ref)
  button.click();expect(page.locator('#status')).to_contain_text('An original reference is missing');assert len(posts)==1 and not page.evaluate('active[1].imageResume174.used')
  page.evaluate('()=>{restoreRef174();return true}')
  # A stale second tab of the same browser/account must not replay the slot.
  other=page.context.new_page();other.route('**/*',route);other.on('dialog',dialog);other.goto('https://nox.devs.surf/');other.evaluate(enable)
  otherbutton=other.get_by_role('button',name='Generate 1 unattempted image',exact=True)
  if not otherbutton.is_visible():
   sidebar=other.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   other.get_by_role('button',name=prompt,exact=True).click()
  expect(otherbutton).to_be_visible();approvals['accept']=True;button.click()
  expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(2);page.wait_for_function('!busy')
  assert len(posts)==2 and posts[0]==posts[1], 'Continuation must retain exact payload on same browser'
  assert page.evaluate('active[1].imageId')==original and page.evaluate('active[1].imageResume174.used') and page.evaluate('active.at(-2).imageRefs[0]')==ref
  expect(page.get_by_text('Continuation already requested; saved images remain unchanged.',exact=True)).to_be_visible();expect(button).to_have_count(0)
  expect(otherbutton).to_be_visible();otherbutton.click();expect(other.locator('#thread').get_by_text('Continuation already requested in this browser. Reopen the latest chat. No image request was sent.',exact=True)).to_be_visible()
  assert len(posts)==2;other.close()
  page.reload();page.evaluate(enable)
  marker=page.get_by_text('Continuation already requested; saved images remain unchanged.',exact=True)
  if not marker.is_visible():
   sidebar=page.get_by_role('button',name='Open sidebar')
   if sidebar.is_visible():sidebar.click()
   page.get_by_role('button',name=prompt,exact=True).click()
  expect(marker).to_be_visible();expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(2);assert len(posts)==2
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS one never-attempted output, exact original source payload, draft protection, decline/reload and duplicate reservation guard')
  context.close()
 browser.close()
