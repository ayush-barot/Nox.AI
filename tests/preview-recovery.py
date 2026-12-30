"""Run from the repository root with Playwright and Chromium. No external requests."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME'))
    for width in (390, 1280):
        page = browser.new_page(viewport={'width': width, 'height': 840})
        page.set_default_timeout(3000)
        page.route('**/*', lambda route: route.fulfill(content_type='text/html', body='<dialog id="account"></dialog>'))
        page.goto('http://localhost/')
        page.evaluate("""() => {
          Object.assign(window, {ns:'', cloudEligible:()=>true, cloudAccess:true, cloudConsent:true,
            $:id=>document.getElementById(id), add:(tag,text,parent)=>{
              const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
            }})
          localStorage.preview49=JSON.stringify([{id:'example',name:'Example',exp:Date.now()+60000}])
          window.fetch=async (_,opts)=>{
            const req=JSON.parse(opts.body)
            if(!window.tried){window.tried=true;return new Response('Unavailable',{status:503})}
            if(req.op==='load')return Response.json({revision:1,exp:Date.now()+60000,data:{},files:[['index.html','<p>Ready</p>']]})
            return Response.json({error:'Save unavailable'},{status:window.code})
          }
        }""")
        page.add_script_tag(content=Path('dist/previews49.js').read_text())
        page.evaluate('NoxPreview49.list()')
        page.get_by_text('Example',exact=True).click()
        page.get_by_text('Retry',exact=True).click()
        page.frame_locator('iframe').get_by_text('Ready').wait_for()
        frame=page.frames[-1]
        for code,body,expected in [(503,'{}',503),(413,'{}',413),(409,'{}',409),(401,'{}',401),(503,'{',400),(503,'"'+('₹'*11000)+'"',413)]:
            page.evaluate('(code)=>window.code=code',code)
            actual=frame.evaluate("async body=>(await fetch('/api/data',{method:'PUT',body})).status",body)
            assert actual==expected,(actual,expected)
        page.get_by_text('All previews',exact=True).click()
        page.get_by_text('Example',exact=True).wait_for()
        page.close()
        print(width,'PASS load recovery, save status, malformed JSON, UTF-8 limit and navigation')
    browser.close()
