"""Review exact citation context and mismatched supplied URLs."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
qtext='Write a concise research brief about fictional plants.\n[1] https://en.wikipedia.org/wiki/Plant Wikipedia First\nRetrieved excerpt: Plants absorb light.\n[2] https://doi.org/10.1234/two OpenAlex Second\nMetadata only; no excerpt available.\n[3] https://doi.org/10.1234/three Crossref Third\nRetrieved excerpt: Chlorophyll captures energy.\n[4] https://doi.org/10.1234/four Crossref Fourth'
answer='First statement [1](https://en.wikipedia.org/wiki/Plant).\nSecond statement [2](https://example.test/not-the-source).\nThird [3](relative).\nFourth line [1].\nFifth line [1].\nSixth line [1].\nCode example `[99]`. Unknown [5]. Reversed [4-1].' 
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},service_workers='block')
  calls=[];external=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if not u.startswith('https://nox.devs.surf/'):external.append(u);return r.abort()
   if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
   path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
   if path=='api/chat':
    body=r.request.post_data_json if r.request.method=='POST' else {}
    if body and body.get('messages'):
     calls.append(body);return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(x) for x in [{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':answer},{'type':'done'}])+'\n')
    return r.fulfill(json={'authenticated':True,'cloud':True,'version':'159'})
   f=root/path
   if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  q=page.locator('#q');q.fill(qtext);q.press('Enter')
  report=page.locator('#thread .researchAudit159');expect(report).to_be_visible()
  expect(report.locator(':scope > summary')).to_have_text('Review numbered citations · 3 of 4 supplied numbers matched')
  report.locator(':scope > summary').click();expect(report).to_contain_text('Unknown citation numbers: 5')
  expect(report).to_contain_text('Invalid citation groups: [4-1]')
  expect(report).to_contain_text('Not cited · [4] Crossref · Fourth')
  assert report.get_by_role('link',name='[4] Crossref · Fourth').get_attribute('href')=='https://doi.org/10.1234/four'
  assert '[99]' not in report.inner_text()
  expect(report).to_contain_text('Different citation link destinations: 2')
  expect(report).to_contain_text('Citation link format not checked: 3')
  expect(page.locator('#thread')).to_contain_text('Citation link check: some linked numbers point to a different URL than supplied (2)')
  report.get_by_text('View answer context · 1',exact=True).click()
  expect(report.get_by_text('First statement [1](https://en.wikipedia.org/wiki/Plant).',exact=True)).to_be_visible()
  expect(report.get_by_text('Fourth line [1].',exact=True)).to_be_visible()
  expect(report.get_by_text('Fifth line [1].',exact=True)).to_be_visible()
  assert report.get_by_text('Sixth line [1].',exact=True).count()==0
  assert not report.get_by_role('link',name='https://example.test/not-the-source').count()
  assert page.evaluate("(q)=>{const a=NoxCitation159.inspect(q,'`[2](https://example.test/fake)`\\nText [1](https://en.wikipedia.org/wiki/Plant).');return a.differentTargets.length===0&&a.cited.join(',')==='1'&&a.contexts[1][0]==='Text [1](https://en.wikipedia.org/wiki/Plant).'}",qtext)
  expect(report).to_contain_text('Cited metadata-only numbers: 2')
  expect(report).to_contain_text('2 with supplied excerpt · 1 metadata only · 1 unlabelled evidence')
  expect(page.locator('#thread')).to_contain_text('Evidence check: metadata-only sources were cited (numbers 2)')
  excerpt=report.get_by_text('View supplied excerpt · 1',exact=True);excerpt.click()
  expect(report).to_contain_text('Plants absorb light.')
  page.context.grant_permissions(['clipboard-read','clipboard-write'],origin='https://nox.devs.surf')
  report.get_by_role('button',name='Copy supplied evidence report').click()
  clip=page.evaluate('navigator.clipboard.readText()')
  assert 'Supplied excerpt: Plants absorb light.' in clip and 'Metadata only; no excerpt supplied.' in clip and 'No explicit excerpt label.' in clip
  assert 'Different citation link destinations: 2' in clip and 'Citation link format not checked: 3' in clip
  assert 'First statement [1](https://en.wikipedia.org/wiki/Plant).' in clip and 'Second statement [2](https://example.test/not-the-source).' in clip and 'Chlorophyll captures energy.' in clip

  assert len(calls)==1 and not external
  assert page.evaluate("(q)=>{const a=NoxCitation159.inspect(q,'No citations'+NoxCitation159.appendix(NoxCitation159.links(q)));return a.cited.length===0&&a.uncited.length===4}",qtext)
  assert page.evaluate("(q)=>{const a=NoxCitation159.inspect(q+'\\n[1] https://doi.org/10.1234/dupe Crossref Duplicate','[1, 2]');return a.ambiguous[0]===1&&a.matched.length===1}",qtext)
  page.reload();expect(page.locator('#thread .researchAudit159')).to_be_visible()
  assert not external and len(calls)==1 and not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS bounded citation contexts, exact URL comparison, metadata caution, copy and no extra requests')
  page.close()
 browser.close()
