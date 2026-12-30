"""Selection/drop/paste safety, actual PowerPoint text extraction, no external provider."""
import io,os,zipfile
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright,expect
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(Path(__file__).resolve().parents[1]/'dist')))
Thread(target=server.serve_forever,daemon=True).start()
buf=io.BytesIO()
with zipfile.ZipFile(buf,'w',compression=zipfile.ZIP_DEFLATED) as z:
 for i,t in [(10,'Tenth slide review'),(2,'Second slide revenue')]:
  z.writestr(f'ppt/slides/slide{i}.xml',f'<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><p:spTree><a:p><a:r><a:t>{t}</a:t></a:r></a:p></p:spTree></p:sld>')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 for width in (402,1280):
  page=browser.new_page(viewport={'width':width,'height':874},service_workers='block')
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  f=page.locator('#file');label=page.locator('#label');status=page.locator('#status')
  f.set_input_files({'name':'good.txt','mimeType':'text/plain','buffer':b'old valid attachment'})
  expect(label).to_contain_text('good.txt')
  f.set_input_files({'name':'bad.exe','mimeType':'application/octet-stream','buffer':b'nope'})
  expect(status).to_contain_text('Existing attachments kept')
  expect(label).to_contain_text('good.txt')
  f.set_input_files({'name':'empty.txt','mimeType':'text/plain','buffer':b''})
  expect(status).to_contain_text('nonempty')
  expect(label).to_contain_text('good.txt')
  f.set_input_files({'name':'broken.pptx','mimeType':'application/vnd.openxmlformats-officedocument.presentationml.presentation','buffer':b'bad zip'})
  expect(status).to_contain_text('Existing attachments kept')
  expect(label).to_contain_text('good.txt')
  f.set_input_files({'name':'fake.png','mimeType':'image/png','buffer':b'not a real image'})
  expect(status).to_contain_text('Existing attachments kept')
  expect(label).to_contain_text('good.txt')
  f.set_input_files({'name':'deck.pptx','mimeType':'application/vnd.openxmlformats-officedocument.presentationml.presentation','buffer':buf.getvalue()})
  expect(label).to_contain_text('deck.pptx')
  assert page.evaluate('doc.includes("Second slide revenue") && doc.includes("Tenth slide review") && doc.indexOf("Second")<doc.indexOf("Tenth")')
  page.evaluate("""()=>{const d=new DataTransfer();d.items.add(new File(['pasted file'],'paste.txt',{type:'text/plain'}));document.querySelector('#q').dispatchEvent(new ClipboardEvent('paste',{clipboardData:d,bubbles:true,cancelable:true}))}""")
  expect(label).to_contain_text('paste.txt')
  page.evaluate("""()=>{const d=new DataTransfer();d.items.add(new File(['drop file'],'drop.txt',{type:'text/plain'}));document.querySelector('#q').form.dispatchEvent(new DragEvent('drop',{dataTransfer:d,bubbles:true,cancelable:true}))}""")
  expect(label).to_contain_text('drop.txt')
  print(width,'PASS preserve old attachments on error, PPTX text/slide order, clipboard attachment and file drop')
  page.close()
 browser.close()
server.shutdown()
