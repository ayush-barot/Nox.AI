"""Honest timing UI and metadata-only exports with synthetic measurements."""
import os,json
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (402,1280):
  page=browser.new_page(viewport={'width':width,'height':874},service_workers='block',accept_downloads=True)
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  page.evaluate("""()=>{
   const a={kind:'Cloud',provider:'Groq',model:'fixture',profile:'storm',status:'complete',device:'narrow viewport',firstMs:100,totalMs:300,readyMs:50,prompt:'SECRET_PROMPT_FIXTURE'}
   NoxPerf71.record(a);NoxPerf71.record({...a,firstMs:200,totalMs:700})
   NoxPerf71.record({...a,status:'HTTP 429',firstMs:null,totalMs:1000})
   NoxPerf71.record({kind:'Local',provider:'Local',model:'qwen',profile:'auto',status:'completed',device:'desktop viewport',firstMs:50,totalMs:100,readyMs:20})
   temporary=true;NoxPerf71.record(a);temporary=false
  }""")
  rows=page.evaluate('NoxPerf71.read()')
  assert len(rows)==4 and 'SECRET_PROMPT_FIXTURE' not in json.dumps(rows)
  assert all(row['device']=='Mobile layout' for row in rows if row['kind']=='Cloud')
  summary=page.evaluate('NoxPerf71.summarize(NoxPerf71.read())')
  cloud=next(r for r in summary if r['kind']=='Cloud')
  assert cloud=={'kind':'Cloud','attempts':3,'completed':2,'medianFirstMs':150,'medianTotalMs':500}
  if page.locator('#side').is_hidden():page.locator('#menu').click()
  page.locator('#settings').click()
  if width>=700:page.locator('#settings22').click()
  page.get_by_role('button',name='Performance dashboard',exact=True).filter(visible=True).click()
  box=page.locator('#performanceDialog71');expect(box).to_be_visible()
  expect(box).to_contain_text('0.15 s')
  expect(box).to_contain_text('0.50 s')
  expect(box).to_contain_text('not an AI-quality score')
  with page.expect_download() as dl:box.get_by_role('button',name='Download timing report').click()
  payload=json.loads(Path(dl.value.path()).read_text())
  assert len(payload['measurements'])==4 and 'SECRET_PROMPT_FIXTURE' not in json.dumps(payload)
  page.once('dialog',lambda d:d.accept())
  box.get_by_role('button',name='Clear local timing history').click()
  expect(box).to_contain_text('No measurements yet')
  print(width,'PASS performance dashboard, medians, temporary exclusion, count-only export and clearing')
  page.close()
 browser.close()
server.shutdown()
