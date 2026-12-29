"""Isolated v18 UI smoke checks; no external model calls or live account access."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
    page.set_content('<dialog id="options"></dialog><div id="tools"></div><dialog id="v17Code"><textarea id="cHtml"></textarea><textarea id="cCss"></textarea><textarea id="cJs"></textarea><button id="closeCode" onclick="this.parentElement.close()">Close</button></dialog><dialog id="v17Artifact"><select id="artKind"><option value="docx">Word</option><option value="xlsx">Excel</option></select><textarea id="artJson"></textarea><p id="artStatus"></p></dialog>')
    page.add_script_tag(content='let temporary=false,busy=false,reading=false,business=false;function notice(t){};function getMemories(){return []};function tool(n,i,f){let b=document.createElement("button");b.textContent=n;b.onclick=f;document.querySelector("#tools").append(b)}')
    for name in ['v16-core.js','v17-core.js','v18-core.js','v18.js']:page.add_script_tag(content=(root/name).read_text())
    page.get_by_role('button',name='AI website builder',exact=True).click();expect(page.locator('#v18Builder')).to_be_visible();page.locator('#wbReview').click();expect(page.locator('#v17Code')).to_be_visible();assert 'Build something great' in page.locator('#cHtml').input_value();page.locator('#closeCode').click()
    page.get_by_role('button',name='AI website builder',exact=True).click();page.locator('#wbJson').fill('{}');page.locator('#wbReview').click();expect(page.locator('#wbStatus')).to_contain_text('Invalid title');page.locator('#v18Builder .close').click()
    page.evaluate('document.getElementById("v17Artifact").showModal()');page.locator('#artTheme').select_option('forest');page.locator('#artDashboard').click();assert '"theme": "forest"' in page.locator('#artJson').input_value();assert '"dashboard"' in page.locator('#artJson').input_value();page.evaluate('document.getElementById("v17Artifact").close()')
    page.get_by_role('button',name='Semantic memory search',exact=True).click();page.locator('#smRun').click();expect(page.locator('#smOut')).to_contain_text('enable at least one');page.locator('#v18Semantic .close').click()
    page.set_viewport_size({'width':1280,'height':800});page.get_by_role('button',name='Live account vault record',exact=True).click();page.locator('#lvStart').click();expect(page.locator('#lvStatus')).to_contain_text('choose a saved record');page.locator('#v18LiveVault .close').click();assert not errors,errors
    browser.close();print('v18 isolated UI checks passed: website review, invalid draft, dashboard template, memory guard, sync guard')
