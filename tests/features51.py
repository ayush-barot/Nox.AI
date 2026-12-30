"""Exercise bundled UI with local static files, fake speech and an in-memory project endpoint."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in (390,1280):
        page=browser.new_page(viewport={'width':width,'height':820})
        page.set_default_timeout(4000)
        errors=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        items=[]
        def handle(route):
            request=route.request
            path=request.url.split('?',1)[0].removeprefix('https://nox.devs.surf/')
            if path=='api/chat':
                return route.fulfill(json={'authenticated':True,'cloud':True,'version':'51.0'})
            if path=='api/projects':
                body=request.post_data_json
                if body['op']=='read':
                    return route.fulfill(status=403,json={'error':'Project unavailable or access revoked.'})
                if body['op']=='add':
                    items.append({'id':'1','text':body['text'],'kind':body['kind'],'done':False,'author':'Owner','time':123456789})
                if body['op']=='toggle': items[0]['done']=True
                return route.fulfill(json={'name':'Test','role':'owner','code':'sample','members':[],'revision':1,'exp':2000000000000,'items':items})
            file=root/(path or 'index.html')
            if file.is_file() and file.resolve().is_relative_to(root):
                return route.fulfill(path=file)
            route.abort()
        page.route('**/*',handle)
        page.add_init_script("""window.SpeechRecognition=class{
          start(){window.listens=(window.listens||0)+1}
          abort(){window.aborts=(window.aborts||0)+1}
        }""")
        page.goto('https://nox.devs.surf/')
        page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
        page.click('#plus')
        page.get_by_role('button',name='Shared projects',exact=True).click()
        page.fill('#projects51 input[placeholder="Project name"]','Test')
        page.get_by_text('Create board',exact=True).click()
        page.fill('#projects51 textarea','Verify on mobile')
        page.get_by_text('Add task',exact=True).click()
        page.get_by_text('Mark done',exact=True).click()
        expect(page.get_by_text('Reopen',exact=True)).to_be_visible()
        page.locator('#projects51').get_by_role('button',name='Refresh',exact=True).click()
        expect(page.locator('#projects51')).to_contain_text('access revoked')
        expect(page.locator('#projects51')).not_to_contain_text('Verify on mobile')
        expect(page.locator('#projects51 textarea')).to_have_count(0)
        page.locator('#projects51 button').first.click()
        page.evaluate("openVoice()")
        page.click('#listen')
        page.click('#mute51')
        assert page.evaluate("window.aborts===1")
        page.click('#mute51')
        assert page.evaluate("window.listens===2")
        page.click('#quiet')
        assert page.evaluate("window.aborts===2")
        assert not errors,errors
        print(width,'PASS project UI and mic controls')
        page.close()
    browser.close()
