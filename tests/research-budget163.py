"""Preview exact report budget and keep digest excerpts complete."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=browser.new_page(viewport={'width':width,'height':844},accept_downloads=True)
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:d.accept())
  def route(r):
   u=r.request.url
   if 'en.wikipedia.org/w/api.php' in u:
    return r.fulfill(json={'query':{'pages':{'1':{'title':'Photosynthesis','pageid':1,'extract':'Plants convert light into chemical energy. '+('w'*2100)}}}},headers={'access-control-allow-origin':'*'})
   if 'api.crossref.org/works' in u:
    return r.fulfill(json={'message':{'items':[{'DOI':'10.1234/ABC','title':['Paper metadata'],'issued':{'date-parts':[[2024]]}},{'DOI':'10.1234/ONLY','title':['Metadata only paper']},{'DOI':'10.1234/LONG1','title':['Long one'],'abstract':'a'*2200},{'DOI':'10.1234/LONG2','title':['Long two'],'abstract':'b'*2200}] }},headers={'access-control-allow-origin':'*'})
   if 'api.openalex.org/works' in u:
    return r.fulfill(json={'results':[{'doi':'https://doi.org/10.1234/abc','title':'Paper with abstract','publication_year':2024,'abstract_inverted_index':{'Plants':[0],'absorb':[1],'light.':[2]}}]},headers={'access-control-allow-origin':'*'})
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'64'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;document.querySelectorAll('dialog[open]').forEach(d=>d.close());$('deepResearch').showModal()")
  page.locator('#drTopic').fill('photosynthesis')
  page.locator('#drRun').click()
  expect(page.locator('#drStatus')).to_contain_text('5 sources · 4 with excerpts')
  expect(page.locator('#drList')).to_contain_text('OpenAlex')
  expect(page.locator('#drList')).to_contain_text('Plants absorb light.')
  expect(page.locator('#drList')).not_to_contain_text('Paper metadata')
  expect(page.locator('#drBudget163')).to_contain_text('excerpt(s) shortened')
  assert page.locator('.researchBudget163').count()==5
  expect(page.locator('#drList')).to_contain_text('Report: metadata only')
  report_len=page.evaluate("Number(document.querySelector('#drBudget163').textContent.match(/Draft size: (\\d+)/)[1])")
  assert 5800<=report_len<=5900
  page.locator('#drExcerpts').click()
  expect(page.locator('#drSelection')).to_have_text('4 selected · 4 with retrieved excerpts')
  expect(page.locator('#drList')).to_contain_text('Not selected for report')
  page.get_by_role('checkbox',name='Include Long two').uncheck()
  expect(page.locator('#drBudget163')).to_contain_text('All retrieved excerpts fit the report')
  page.get_by_role('checkbox',name='Include Long two').check()
  expect(page.locator('#drBudget163')).to_contain_text('excerpt(s) shortened')
  with page.expect_download() as dl:page.locator('#drDownload').click()
  report=Path(dl.value.path()).read_text()
  assert 'Metadata only paper' not in report and 'Retrieved excerpt: Plants absorb light.' in report and 'a'*2200 in report and 'b'*2200 in report
  report_len=page.evaluate("Number(document.querySelector('#drBudget163').textContent.match(/Draft size: (\\d+)/)[1])")
  page.locator('#drBrief40').click()
  prompt=page.locator('#q').input_value()
  assert 'https://doi.org/10.1234/abc OpenAlex' in prompt and 'Metadata only paper' not in prompt and len(prompt)==report_len<=5900 and 'a'*2200 not in prompt
  assert not errors,errors
  print(width,'PASS exact displayed report size, fair budget, toggling selection, original digest, draft')
  page.close()
 browser.close()
