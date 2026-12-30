"""Local companion UI against a real synthetic SQLite/HTTP server; no Ollama calls."""
import os,sys,tempfile,threading
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
with tempfile.TemporaryDirectory() as d:
 server.DB=Path(d)/'test.sqlite';server.init()
 http=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler);server.PORT=http.server_port
 threading.Thread(target=http.serve_forever,daemon=True).start()
 os.environ['NOX_REASON_MODEL']='fixture-only'
 base=f'http://127.0.0.1:{server.PORT}'
 try:
  with sync_playwright() as p:
   browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
   for width in (390,1280):
    page=browser.new_page(viewport={'width':width,'height':844})
    page.on('dialog',lambda d:d.accept())
    page.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    page.goto(base+'?companion=1')
    assert page.evaluate("""async u=>{const r=await fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user:u,password:'fixture-password-123'})});return r.ok}""",'fixture'+str(width))
    page.evaluate("document.querySelectorAll('dialog[open]').forEach(d=>d.close());[...$('options').querySelectorAll('button')].find(b=>b.textContent.trim()==='Scheduled model prompts').click()")
    box=page.locator('#scheduledJobs');expect(box).to_be_visible()
    date=page.evaluate("(()=>{const d=new Date(Date.now()+3600000);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')})()")
    page.locator('#jobPrompt').fill('Synthetic reminder');page.locator('#jobAt').fill(date)
    page.locator('#jobInterval').select_option('3600');page.locator('#jobCount').fill('3');page.locator('#jobCreate').click()
    row=page.locator('#jobList .taskRow78');expect(row).to_contain_text('3 remaining')
    row.get_by_role('button',name='Pause job').click();expect(row).to_contain_text('paused')
    row.get_by_role('button',name='Edit schedule').click();expect(page.locator('#jobPrompt')).to_have_value('Synthetic reminder')
    page.locator('#jobPrompt').fill('Edited synthetic task');page.locator('#jobCount').fill('2');page.locator('#jobCreate').click()
    expect(row).to_contain_text('Edited synthetic task');expect(row).to_contain_text('2 remaining');expect(row).to_contain_text('paused')
    row.get_by_role('button',name='Resume job').click();expect(row).to_contain_text('queued')
    row.get_by_role('button',name='Cancel job').click();expect(row).to_contain_text('cancelled')
    row.get_by_role('button',name='Delete result').click();expect(page.locator('#jobList')).to_contain_text('No scheduled prompts.')
    print(width,'PASS real local companion HTTP/SQLite schedule, pause, edit, resume, cancel, delete')
    page.close()
   browser.close()
 finally:http.shutdown();http.server_close()
