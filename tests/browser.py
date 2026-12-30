"""Local browser regression tests; model worker faults are injected, not real inference."""
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 context=browser.new_context(viewport={'width':390,'height':844})
 errors=[]
 page=context.new_page();page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 # Fault injection: real browser Worker whose script crashes; no model download.
 context.route('**/model.js',lambda r:r.fulfill(content_type='application/javascript',body='throw new Error("Injected worker crash")'))
 page.goto(url);page.locator('#pick24').click();page.locator('#manage50').click();expect(page.locator('#manager')).to_be_visible();page.locator('#manager .close').click()
 page.locator('#q').fill('Crash recovery test');page.locator('#send').click();expect(page.locator('#thread')).to_contain_text('No answer generated',timeout=15000);expect(page.locator('#q')).to_have_value('Crash recovery test');expect(page.locator('#send')).to_be_enabled()
 page.locator('#pick24').click();page.locator('#manage50').click();expect(page.locator('#diagnostics')).to_contain_text('worker error');expect(page.locator('#diagnostics')).not_to_contain_text('Crash recovery test');page.locator('#manager .close').click()
 page.reload();expect(page.locator('#q')).to_have_value('Crash recovery test')
 print('PASS mobile manager, worker crash, recoverable retry, diagnostics privacy, reload draft')
 # Explicit offline state + worker load blocked; no real model inference.
 context.set_offline(True);page.locator('#q').fill('Offline recovery');page.locator('#send').click();expect(page.locator('#thread')).to_contain_text('No answer generated',timeout=15000);expect(page.locator('#q')).to_have_value('Offline recovery');context.set_offline(False)
 print('PASS offline failure keeps draft')
 context.unroute('**/model.js')
 context.route('**/model.js',lambda r:r.fulfill(content_type='application/javascript',body='self.onmessage=({data:{id,messages}})=>{postMessage({id,type:"ready"});if(messages){postMessage({id,type:"chunk",value:"Partial test"});setTimeout(()=>postMessage({id,type:"done",value:"Late result"}),3000)}}'))
 page.locator('#q').fill('Stop test');page.locator('#send').click();expect(page.locator('#thread')).to_contain_text('Partial test');page.locator('#stop').click();expect(page.locator('#thread')).to_contain_text('Incomplete');expect(page.locator('#thread')).not_to_contain_text('Late result');expect(page.locator('#send')).to_be_enabled();page.wait_for_timeout(3200);expect(page.locator('#thread')).not_to_contain_text('Late result')
 print('PASS streamed partial preserved, late output discarded (injected worker)')
 page.set_viewport_size({'width':1280,'height':800});page.goto(url+'#files');page.reload();page.locator('#ragDemo').click();expect(page.locator('#thread')).to_contain_text('₹80,000');expect(page.locator('#thread')).to_contain_text('15 March');print('PASS real local retrieval on desktop')
 # Deterministic arithmetic, memory and CSV UI; no model inference for these.
 page.locator('#fresh').click();page.locator('#q').fill('What is 2 + 2?');page.locator('#send').click();expect(page.locator('#thread')).to_contain_text('2 + 2 = 4')
 page.locator('#q').fill('Multiply that by 7');page.locator('#send').click();expect(page.locator('#thread')).to_contain_text('= 28')
 page.locator('#settings').click();page.locator('#personal22').click();page.locator('#memoryNew').fill('Prefer short answers');page.locator('#memoryAdd').click();expect(page.locator('#memoryList')).to_contain_text('Prefer short answers');page.locator('#box button').filter(has_text='Close').click()
 page.locator('#fresh').click();page.locator('#file').set_input_files({'name':'data.csv','mimeType':'text/csv','buffer':b'Category,Amount\nA,20\nB,-5\nA,7'})
 expect(page.locator('#stats')).to_be_visible();page.locator('#stats').click();expect(page.locator('#dataSummary')).to_contain_text('22');expect(page.locator('#dataBars')).to_contain_text('A');page.locator('#dataDesk .close').click()
 print('PASS calculator, explicit memory and CSV UI')
 assert not errors, errors
 browser.close()
server.shutdown()
