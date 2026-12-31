"""Quote a selected reply into a local draft, without auto-send or attachment changes."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
    for width in (390,1280):
        pg=browser.new_page(viewport={'width':width,'height':844},service_workers='block',has_touch=width<700)
        posts=[];errors=[];pg.on('pageerror',lambda e:errors.append(str(e)))
        def route(r):
            u=r.request.url
            if u.startswith('https://nox.devs.surf/'):
                path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
                if path=='api/chat':
                    if r.request.method=='POST':posts.append(r.request.post_data_json)
                    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'118'})
                f=root/path
                if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
            return r.abort()
        pg.route('**/*',route);pg.add_init_script("window.noxIdentity52={account:'a'.repeat(64),name:'Fixture'}")
        pg.goto('https://nox.devs.surf/')
        pg.evaluate(r"""() => {
         chats=[[{role:'user',content:'Explain a reliable queue',chatId:'quote1'},{role:'assistant',content:'Retries preserve the transaction.\n\nKeep a stable identifier.'}]]
         persist();openChat(chats[0]);draft('Why does this work?');imageRefs35=[{id:'fixture-ref',blob:new Blob(['reference'],{type:'image/png'}),name:'Fixture reference'}];updateRefs35()
        }""")
        q=pg.locator('#q');chip=pg.locator('#quoteSelection118')
        def select_text(selector,start,end):
            pg.evaluate("""([selector,start,end])=>{const n=document.querySelector(selector).firstChild,r=document.createRange();r.setStart(n,start);r.setEnd(n,end);const s=window.getSelection();s.removeAllRanges();s.addRange(r)}""",[selector,start,end])
        select_text('#thread .user',0,7);expect(chip).to_be_hidden()
        select_text('#thread [data-turn="1"] .answer44 p',0,7)
        expect(chip).to_be_visible();chip.get_by_role('button',name='Ask about selected text').click()
        expect(q).to_have_value('Why does this work?\n\nSelected excerpt from a previous answer (quoted context only):\n> Retries')
        expect(chip).to_be_hidden()
        # Accessible fallback: exact read-only textarea selection.
        pg.locator('#thread details').locator('summary').click()
        pg.get_by_role('button',name='Quote excerpt',exact=True).click()
        d=pg.locator('#quoteExcerpt118');expect(d).to_be_visible()
        a=d.get_by_role('textbox',name='Answer text to quote');expect(a).to_have_attribute('readonly','')
        a.evaluate("(e)=>{const n=e.value.indexOf('stable identifier');e.focus();e.setSelectionRange(n,n+17)}")
        d.get_by_role('button',name='Quote selected text').click()
        expect(d).not_to_be_visible()
        assert q.input_value().endswith('> stable identifier')
        # Oversize draft rejected with no silent truncation.
        q.fill('x'*5990)
        pg.locator('#thread details').locator('summary').click();pg.get_by_role('button',name='Quote excerpt',exact=True).click()
        d.get_by_role('button',name='Quote entire answer').click()
        expect(d.get_by_role('status')).to_contain_text('exceeds 6,000 characters')
        assert q.input_value()=='x'*5990
        d.get_by_role('button',name='Close',exact=True).click()
        assert not posts and pg.evaluate('active.length')==2
        assert pg.evaluate("imageRefs35.length===1&&imageRefs35[0].id==='fixture-ref'")
        assert not [e for e in errors if 'Service worker is disabled' not in e],errors
        print(width,'PASS select assistant only, exact quote via chip and accessible dialog, preserved draft, oversized guard, no send')
        pg.close()
    browser.close()
