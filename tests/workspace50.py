"""Run from the repo root with Playwright. Only synthetic local data is used."""
import os
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]/'dist'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in (390,1280):
        page=browser.new_page(viewport={'width':width,'height':810})
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.set_default_timeout(4500)
        page.goto(url)
        page.evaluate("""()=>{
            localStorage.nox=JSON.stringify([[{role:'user',content:'Archived notes',archived:true,project:'Bench'},{role:'assistant',content:'Sample ચકાસણી'}]])
            localStorage.projects=JSON.stringify(['Bench'])
            localStorage.noxShelf=JSON.stringify([{name:'Report.txt',text:'Example'}])
            localStorage['biz.nox']=JSON.stringify([[{role:'user',content:'privatebusiness'}]])
        }""")
        page.goto(url+'?open=search')
        expect(page.locator('#find')).to_be_focused()
        page.fill('#find','privatebusiness')
        expect(page.locator('#recent')).to_contain_text('No matches')
        page.fill('#find','Report')
        expect(page.locator('#recent')).to_contain_text('Report.txt')
        page.fill('#find','Bench')
        expect(page.locator('#recent')).to_contain_text('Project')
        page.fill('#find','ચકાસણી')
        page.locator('#recent .title23').click()
        expect(page.locator('#thread')).to_contain_text('ચકાસણી')
        page.fill('#q','debug this code')
        page.reload()
        expect(page.locator('#q')).to_have_value('debug this code')
        page.keyboard.press('Control+Shift+o')
        expect(page.locator('#q')).to_have_value('debug this code')
        page.goto(url+'?open=library')
        expect(page.locator('#lib')).to_be_visible()
        page.evaluate('navigator.serviceWorker.ready.then(()=>true)')
        page.context.set_offline(True)
        page.goto(url+'?open=models')
        expect(page.locator('#manager')).to_be_visible()
        assert page.evaluate("typeof imageIntent35==='function' && !!window.NoxPreview49")
        assert not errors,errors
        page.close()
        print(width,'PASS search, workspace isolation, draft recovery, launcher and offline shell')
    browser.close()
server.shutdown()
