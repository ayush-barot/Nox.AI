"""Image briefs are never silently cropped by operation guidance."""
from pathlib import Path
from io import BytesIO
from PIL import Image
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
buf=BytesIO();Image.new('RGB',(32,48),'red').save(buf,format='PNG');png=buf.getvalue()
def units(s):return len(s.encode('utf-16-le'))//2
def brief(start,n):
 tail=' Keep both handles; recolor only the cup to cobalt blue 🟦'
 return start+'a'*(n-units(start)-units(tail))+tail
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      assert r.request.headers.get('x-nox-session-action')=='image';posts.append(r.request.post_data_json)
      return r.fulfill(content_type='image/png',body=png)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'179'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q');status=page.locator('#status')
  def send(raw):
   q.fill('/image '+raw);q.press('Enter');page.wait_for_function('!busy')
  def blocked(raw,limit,n):
   send(raw);expect(status).to_contain_text(f'{units(raw)} / {limit} UTF-16 units');expect(q).to_have_value('/image '+raw);assert len(posts)==n
  def accepted(raw,n):
   send(raw);expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(n)
   assert len(posts)==n and posts[-1]['prompt'].endswith(raw) and units(posts[-1]['prompt'])==2048
  # The square create brief uses the whole 2048-unit budget.
  square=brief('Create a new square photo: ',2048);blocked(square+'x',2048,0);accepted(square,1)
  # Match edit includes exactly 97 units of guidance. No prompt or attached bytes lost on overflow.
  page.locator('#file').set_input_files({'name':'fixture.png','mimeType':'image/png','buffer':png})
  expect(page.locator('#imageRefs35 img')).to_be_visible()
  edit=brief('Edit this photo: ',1951);blocked(edit+'x',1951,1);expect(page.locator('#imageRefs35 img')).to_have_count(1)
  accepted(edit,2);assert len(posts[-1]['references'])==1 and posts[-1]['prompt'].startswith('Preserve the reference')
  wall=brief('Create a new phone wallpaper: ',1721);blocked(wall+'x',1721,2);accepted(wall,3);assert posts[-1]['prompt'].startswith('Create a full-bleed')
  # Direct viewer input stays open on overflow; it does not clear an existing composer draft.
  q.fill('Existing unsent draft');page.locator('.imageCard37').first.locator('img').click()
  viewer=page.locator('#viewer38');viewer.get_by_role('button',name='Edit',exact=True).click()
  field=viewer.get_by_role('textbox',name='Describe your edit');oversize=brief('Make this photo blue: ',1952)
  field.fill(oversize);viewer.get_by_role('button',name='Apply edit').click();expect(viewer).to_contain_text('1952 / 1951 UTF-16 units')
  expect(field).to_have_value(oversize);expect(q).to_have_value('Existing unsent draft');assert len(posts)==3
  field.fill('Make it blue');viewer.get_by_role('button',name='Apply edit').click();expect(viewer).to_contain_text('Your current draft or attachments');assert len(posts)==3
  viewer.get_by_role('button',name='Close image').click();expect(q).to_have_value('Existing unsent draft')
  q.fill('');page.locator('.imageCard37').first.locator('img').click();viewer.get_by_role('button',name='Edit',exact=True).click()
  field.fill('Make it blue');viewer.get_by_role('button',name='Apply edit').click()
  expect(viewer).not_to_be_visible();expect(page.locator('#thread').get_by_role('img',name='Image result')).to_have_count(4)
  assert len(posts)==4 and posts[-1]['prompt'].endswith('Make it blue') and len(posts[-1]['references'])==1
  # Combined prompt stops before sending even on malformed Unicode; valid surrogate pairs remain.
  assert page.evaluate("imagePromptBudget179({op:'create',prompt:'x'+String.fromCharCode(0xd800)}).error.includes('Unicode')")
  for op in ('variations','expand','merge'):
   assert page.evaluate("(op)=>{const n=imagePromptBudget179({op,prompt:'x',aspect:'match'}).limit;const a=imagePromptBudget179({op,prompt:'x'.repeat(n),aspect:'match'}),b=imagePromptBudget179({op,prompt:'x'.repeat(n+1),aspect:'match'});return a.prompt.length===2048&&!!b.error}",op)
  assert len(posts)==4 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact prompt tails + emoji, explicit creation/match/wallpaper budgets, overflow zero POST, draft/reference retention, viewer guard, other prefix limits')
  page.close()
 b.close()
