"""Isolated DOM test of the actual v17 UI module; no app navigation or real provider."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':390,'height':844});errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('dialog',lambda d:d.accept())
 page.set_content('<button id="imVision"></button><button id="imCamStop"></button><dialog id="imageStudio"></dialog><dialog id="options"></dialog><div id="tools"></div><video id="imVideo"></video><input id="imPrompt"><p id="imStatus"></p>')
 page.add_script_tag(content='let temporary=false,busy=false,reading=false,business=false,active=[],doc="";function notice(t){};function draft(t){};function getMemories(){return [{text:"Prefer Gujarati"},{text:"Disabled",enabled:false}]};function tool(n,i,f){let b=document.createElement("button");b.textContent=n;b.onclick=f;document.querySelector("#tools").append(b)}')
 for name in ['data.js','v17-core.js','v17.js']:page.add_script_tag(content=(root/name).read_text())
 page.get_by_role('button',name='Interactive CSV charts',exact=True).click();expect(page.locator('#v17Charts')).to_be_visible();page.locator('#chPlot').click();expect(page.locator('#chBars')).to_contain_text('9,200');expect(page.locator('#chBars')).to_contain_text('-3,000');page.locator('#chBars button').first.click();expect(page.locator('#chStatus')).to_contain_text('signed group total');page.locator('#chCsv').fill('A,B\nx,1');page.locator('#chPlot').click();expect(page.locator('#chStatus')).to_contain_text('Reload columns first');page.locator('#v17Charts .close').click()
 page.get_by_role('button',name='Create Word, PowerPoint, Excel').click();page.locator('#artKind').select_option('pptx');page.locator('#artTemplate').click();assert '"slides"' in page.locator('#artJson').input_value();page.locator('#v17Artifact .close').click()
 page.get_by_role('button',name='Memory relevance review').click();page.locator('#memQuery').fill('Gujarati');page.locator('#memRank').click();expect(page.locator('#memRankOut')).to_contain_text('Prefer Gujarati');expect(page.locator('#memRankOut')).not_to_contain_text('Disabled');page.locator('#v17Memory .close').click()
 page.set_viewport_size({'width':1280,'height':800});page.get_by_role('button',name='Coding workspace',exact=True).click();page.locator('#cRun').click();assert page.locator('#cFrame iframe').get_attribute('sandbox')=='allow-scripts';page.locator('#cStop').click();expect(page.locator('#cFrame iframe')).to_have_count(0);page.locator('#v17Code .close').click();assert not errors,errors
 print('v17 isolated DOM UI checks passed: charts, Office template, memory, sandbox controls; narrow and desktop viewport');b.close()
