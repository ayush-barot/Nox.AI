"""Synthetic agent responses: real browser preview, in-chat routing, no actual provider usage."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json,re
root=Path(__file__).resolve().parents[1]/'dist'
origin='https://nox.devs.surf/'
html='''<!doctype html><html><head><title>Fixture Store</title><meta name="viewport" content="width=device-width"><style>body{background:#fff;color:#123}</style></head><body><h1>Fixture Store</h1><button id="add">Add item</button><output id="total">0</output><a href="https://untrusted.example.test/">External link</a><script>document.querySelector('#add').onclick=()=>document.querySelector('#total').textContent=Number(document.querySelector('#total').textContent)+1;fetch('https://untrusted.example.test/').catch(()=>{})</script></body></html>'''
revised=html.replace('Fixture Store','Updated Store').replace('background:#fff','background:#bde')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for w,h in [(402,874),(1280,820)]:
  ctx=browser.new_context(viewport={'width':w,'height':h},service_workers='block')
  page=ctx.new_page();page.set_default_timeout(7000);errors=[];requests=[];external=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  def serve(r):
   req=r.request;url=req.url;path=url.split('?',1)[0].removeprefix(origin)
   if url.startswith('https://untrusted.example.test/'):external.append(url);return r.abort()
   if path=='api/chat':
    if req.method=='POST':
     body=req.post_data_json;requests.append(body);query=body['messages'][-1]['content']
     if 'incomplete' in query.lower():answer='Here is an incomplete draft: ```html\n<html><body>unfinished'
     elif 'Space page' in query:answer='# Fictional audit\n\nTest page generated for this fixture.'
     elif 'Word document' in query:answer='Fixture report\n\nA synthetic, downloadable report.'
     elif 'welcoming tagline' in query or 'alternative tagline' in query:answer='Welcome, friends.'
     elif 'change the background' in query:answer='```html\n'+revised+'\n```'
     else:answer='```html\n'+html+'\n```'
     return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(v) for v in [{'type':'provider','name':'Groq','model':'fixture-model'},{'type':'chunk','text':answer},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'54.1','imageAvailable':True})
   if not url.startswith(origin):return r.abort()
   f=root/(path or 'index.html')
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.fulfill(status=404,body='')
  page.route('**/*',serve);page.goto(origin)
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');surface=page.locator('#workSurface61')
  def send(text):q.fill(text);q.press('Enter')
  def close():surface.get_by_role('button',name='Close work preview').click();expect(surface).to_be_hidden()
  def frame():return page.frame_locator('#workSurface61 iframe')
  send('side panel open karo');expect(surface).to_be_visible();expect(surface).to_contain_text('Nox work panel');assert not requests;close()
  send('Mere sneakers ke liye website bana do')
  expect(surface).to_be_visible()
  expect(frame().get_by_role('heading',name='Fixture Store')).to_be_visible()
  assert 'Create the requested usable browser website now' in requests[-1]['messages'][0]['content']
  assert requests[-1]['deep'] is True
  expect(page.locator('#thread .workCard61')).to_have_count(1)
  assert page.locator('#workSurface61 iframe').get_attribute('sandbox')=='allow-scripts'
  expect(frame().locator('a')).not_to_have_attribute('href',re.compile('.+'))
  frame().get_by_role('button',name='Add item').click();expect(frame().locator('#total')).to_have_text('1')
  assert not external,external
  if w<700:
   bounds=surface.bounding_box();assert bounds['width']>=400 and bounds['height']>=870,bounds
  else:
   assert page.locator('body').evaluate("(b)=>b.classList.contains('workPreview61')")
  surface.get_by_role('button',name='Code',exact=True).click();expect(surface.locator('pre')).to_contain_text('Fixture Store')
  with page.expect_download() as dl:surface.get_by_role('button',name='Download HTML').click()
  assert dl.value.suggested_filename=='Nox-website.html'
  close();before=len(requests);send('open side panel');expect(surface).to_be_visible();assert len(requests)==before;close()
  send('change the background color to blue')
  expect(surface).to_be_visible();expect(frame().get_by_role('heading',name='Updated Store')).to_be_visible()
  assert 'Create the requested usable browser website now' in requests[-1]['messages'][0]['content'];close()
  assert page.evaluate("NoxWork61.classify('Make a short alternative tagline for the website. Do not modify the website.',active.at(-1))")==''
  assert page.evaluate("NoxWork61.classify('Make a beautiful responsive website with a short tagline',active.at(-1))")=='site'
  assert page.evaluate("NoxWork61.classify('Make a short tagline for the website',active.at(-1))")==''
  assert page.evaluate("NoxWork61.classify('Do not modify the website, but change the background color',active.at(-1))")=='site'
  assert page.evaluate("NoxWork61.classify('Create a website without payments',active.at(-1))")=='site'
  send('For this fictional cafe, write just one short welcoming tagline. Do not modify the website.')
  expect(page.locator('#thread')).to_contain_text('Welcome, friends.')
  expect(surface).to_be_hidden();assert 'Create the requested usable browser website now' not in requests[-1]['messages'][0]['content']
  assert 'complete preview was not generated' not in page.locator('#status').inner_text()
  send('Make a short alternative tagline for the website. Do not modify the website.')
  expect(page.locator('#thread')).to_contain_text('Welcome, friends.')
  expect(page.locator('#send')).to_be_enabled();expect(surface).to_be_hidden()
  assert 'complete preview was not generated' not in page.locator('#status').inner_text()
  assert 'Create the requested usable browser website now' not in requests[-1]['messages'][0]['content']
  send('Create a Word document about a fictional project')
  expect(surface).to_be_visible();expect(surface).to_contain_text('Fixture report')
  with page.expect_download() as dl:surface.get_by_role('button',name='Download Word (.docx)').click()
  assert dl.value.suggested_filename=='Nox.docx';close()
  send('Build an incomplete website for testing')
  expect(page.locator('#status')).to_contain_text('complete preview was not generated');expect(surface).to_be_hidden()
  send('Explain how HTML works')
  expect(page.locator('#send')).to_be_enabled();expect(surface).to_be_hidden()
  before=len(requests);send('open library');expect(page.locator('#lib')).to_be_visible();assert len(requests)==before;page.locator('#lib .close').click()
  send('Create a Space page about a fictional audit')
  pages=page.locator('#pages66')
  expect(pages).to_be_visible()
  expect(pages.get_by_label('Page title')).to_have_value('Fictional audit')
  pages.get_by_role('button',name='Close Pages').click()
  usage=page.evaluate("JSON.parse(localStorage.getItem('usage65')||'[]')")
  assert len(usage)==len(requests),(usage,requests)
  assert all(set(r)=={'at','kind','status','provider'} and r['kind']=='Cloud chat' for r in usage)
  perf=page.evaluate("NoxPerf71.read()")
  assert len(perf)==len(requests)
  assert all(row['provider']=='Groq' and row['model']=='fixture-model' and row['firstMs'] is not None and row['totalMs']>=row['firstMs']>=0 for row in perf)
  assert all(set(row)=={'at','kind','provider','model','profile','status','device','firstMs','readyMs','totalMs'} for row in perf)
  assert all(row['device']==('Mobile layout' if w<700 else 'Desktop layout') for row in perf)
  assert 'welcoming tagline' not in json.dumps(perf)
  print(w,'PASS actual streamed timing records and negated website intent')
  print(w,'PASS natural panel, generated interactive website, sandbox, download, reopen, revision, Word artifact, incomplete and explanatory response, direct library',flush=True)
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  ctx.close()
 browser.close()
