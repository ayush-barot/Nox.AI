"""Shared strict multi-file generator contract: invalid provider source stays text, no preview."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
files={'index.html':'<!doctype html><html><head><title>Safe fixture</title><link rel="stylesheet" href="styles.css"></head><body><h1>Safe fixture</h1><script src="app.js"></script></body></html>','styles.css':'body{color:#123} .x::after{content:"quote \\" example"}','app.js':'const data={message:"\\\"quoted\\\"", a:[1,2]};'}
good=json.dumps(files)
bad=[
 ('duplicate','{"index.html":"first","index.html":"second","styles.css":"x"}','repeated JSON filenames'),
 ('escaped-duplicate','{"index.html":"first","index\\u002ehtml":"second","styles.css":"x"}','repeated JSON filenames'),
 ('case','{"index.html":"first","A.css":"x","a.css":"y"}','duplicate, unsupported or unsafe'),
 ('excluded','{"index.html":"first","node_modules/source.js":"x"}','duplicate, unsupported or unsafe'),
 ('credential',json.dumps({'index.html':'first','app.js':'const key="sk-fakefixturecredentialnotreal123456789";'}),'apparent credentials'),
 ('missing-root','{"page.html":"<html></html>","styles.css":"x"}','missing index.html'),
 ('non-string','{"index.html":"first","styles.css":{"not":"source"}}','text source files'),
 ('too-long',json.dumps({'index.html':'first','styles.css':'x'*100001}),'exceeds source limits'),
 ('malformed','{"index.html":"first","styles.css":"x"]','not complete valid JSON')
]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block',accept_downloads=True)
  requests=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body and body.get('messages'):
     requests.append(body);q=body['messages'][-1]['content'];code=q.split()[-1]
     result=good if code=='valid' else next(x[1] for x in bad if x[0]==code)
     return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':result},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'156'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  # Exercise all structural failures directly on exact raw JSON. For UI exercise
  # two bounded invalid results plus one valid response (the huge raw fixture is not streamed).
  for _,raw,fragment in bad:
   error=page.evaluate("(raw)=>{try{NoxApp106.generatedFiles156(raw);return ''}catch(e){return e.message}}", raw)
   assert fragment in error,(_,error)
  assert dict(page.evaluate("(raw)=>NoxApp106.generatedFiles156(raw)",good))==files
  q=page.locator('#q');panel=page.locator('#appPreview106')
  for case in ('duplicate','credential'):
   q.fill('/app build synthetic '+case);q.press('Enter')
   expect(page.locator('#status')).to_contain_text(next(x[2] for x in bad if x[0]==case))
   expect(panel).to_be_hidden();expect(page.locator('#thread').get_by_text('Web app · 3 files',exact=True)).to_have_count(0)
   assert page.evaluate('active.at(-1).content')==next(x[1] for x in bad if x[0]==case)
  q.fill('/app build synthetic valid');q.press('Enter')
  expect(panel).to_be_visible();expect(page.frame_locator('#appPreview106 iframe').get_by_role('heading',name='Safe fixture')).to_be_visible()
  panel.get_by_role('button',name='Close app preview').click()
  card=page.locator('#thread').get_by_text('Web app · 3 files',exact=True).locator('..')
  # Manual addition also cannot introduce portable case collision or excluded directories.
  for path in ('STYLES.CSS','node_modules/fixture.js'):
   page.once('dialog',lambda d,path=path:d.accept(path))
   card.get_by_role('button',name='Add file').click()
   expect(card.get_by_role('status')).to_contain_text('unique valid source filename')
  with page.expect_download() as dl:card.get_by_role('button',name='Download project ZIP').click()
  import zipfile
  with zipfile.ZipFile(dl.value.path()) as z:assert {n:z.read(n).decode() for n in z.namelist()}==files
  assert len(requests)==3 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS exact generated contract, duplicate/case/unsafe/credential/size/type rejection, raw preserved, genuine preview and ZIP')
  page.close()
 browser.close()
