"""From image review, preselect only the exact supported HTML/CSS source span."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
from PIL import Image
import os,json,io
root=Path(__file__).resolve().parents[1]/'dist'
img=io.BytesIO();Image.new('RGB',(40,30),'green').save(img,format='PNG');png=img.getvalue()
files={
 'index.html':'<!doctype html><html lang="en"><head><title>Photo fixture</title><link rel="stylesheet" href="css/theme.css"></head><body><h1>Cafe fixture</h1><img id="target" src="assets/unique-missing.png" width="40" height="30"><img src="duplicate.png"><img src="duplicate.png"><img src="other.png" srcset="alt.png 2x"><img src=plain.png><div id="bg"></div></body></html>',
 'css/theme.css':'#bg{width:40px;height:30px;background-image:url(../assets/a-missing.png)}\n.second{background-image:url(../assets/a-missing.png)}'
}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block');posts=[];external=[];errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body and body.get('messages'):
     posts.append(body);return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':json.dumps(files)},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'191'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  page.locator('#q').fill('/app build a fictional cafe');page.locator('#q').press('Enter')
  preview=page.locator('#appPreview106');expect(preview).to_be_visible();preview.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 2 files',exact=True).locator('..')
  original=page.evaluate('active.at(-1).content')
  card.get_by_role('button',name='Manage local project photos').click();dialog=page.locator('#appPhotos140')
  dialog.get_by_label('Choose project photos').set_input_files({'name':'cafe.png','mimeType':'image/png','buffer':png})
  expect(dialog.get_by_role('status')).to_contain_text('Photos ready');dialog.get_by_role('button',name='Save project photos').click();expect(dialog).to_be_hidden()
  check=page.locator('#appChecks121');review=page.locator('#appAssetReview145');place=page.locator('#appPlacePhoto143')
  def show():
   card.get_by_role('button',name='Check app project').click();check.get_by_role('button',name='Image asset review').click();expect(review).to_be_visible()
  show()
  # Duplicated HTML values, unquoted src, and srcset never get direct placement.
  for value in ['duplicate.png','other.png','plain.png']:
   rows=review.locator('.appCheckResults121 section').filter(has_text=value)
   assert rows.count()>=1 and rows.get_by_role('button',name='Review placing local photo').count()==0,value
  target=review.locator('.appCheckResults121 section').filter(has_text='unique-missing.png')
  expect(target.get_by_role('button',name='Review placing local photo')).to_be_visible()
  target.get_by_role('button',name='Review placing local photo').click()
  expect(place).to_be_visible();expect(check).to_be_hidden()
  expect(place.get_by_label('Current image tag')).to_contain_text('id="target"')
  expect(place.get_by_label('Proposed image tag')).to_contain_text('assets/cafe.png')
  place.get_by_role('button',name='Cancel photo placement').click();expect(place).to_be_hidden()
  expect(card.get_by_label('File contents')).to_have_value(files['index.html'])
  # Review the unique HTML slot again, then apply the locally reviewed replacement.
  show();review.locator('.appCheckResults121 section').filter(has_text='unique-missing.png').get_by_role('button',name='Review placing local photo').click()
  place.get_by_role('button',name='Apply photo to working source').click();expect(place).to_be_hidden()
  expect(card.get_by_label('File contents')).to_have_value(files['index.html'].replace('assets/unique-missing.png','assets/cafe.png'))
  # Two identical CSS values have distinct exact scanner ranges. Choose line 1 only.
  show();cssrows=review.locator('.appCheckResults121 section').filter(has_text='assets/a-missing.png');expect(cssrows).to_have_count(2)
  cssrows.filter(has_text='line 1').get_by_role('button',name='Review placing local photo').click()
  expect(place.get_by_label('Current CSS declaration')).to_contain_text('../assets/a-missing.png')
  expect(place.get_by_label('Proposed CSS declaration')).to_contain_text('../assets/cafe.png')
  place.get_by_role('button',name='Apply photo to working source').click();expect(place).to_be_hidden()
  card.get_by_label('Source file').select_option('css/theme.css')
  expect(card.get_by_label('File contents')).to_have_value(files['css/theme.css'].replace('../assets/a-missing.png','../assets/cafe.png',1))
  assert page.evaluate('active.at(-1).content')==original and page.evaluate('active.at(-1).appDraft107===undefined')
  card.get_by_role('button',name='Save project draft').click()
  card.get_by_role('button',name='Preview app').click();expect(preview).to_be_visible();frame=page.frame_locator('#appPreview106 iframe')
  assert frame.locator('#target').evaluate('(im)=>im.complete&&im.naturalWidth===40')
  assert frame.locator('#bg').evaluate('(e)=>getComputedStyle(e).backgroundImage').startswith('url("data:image/png;base64,')
  preview.get_by_role('button',name='Close app preview').click()
  assert len(posts)==1 and not external and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS unique HTML, exact duplicate CSS occurrence, ambiguous HTML refused, cancel/apply then actual local raster and CSS render, original preserved')
  page.close()
 browser.close()
