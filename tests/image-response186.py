"""Terminal provider failures retain a draft and expose sanitized details without replay."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
cases=[(502,'invalid-output',200),(504,'timeout',None),(502,'network-or-interrupted',None)]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  posts=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     if r.request.method=='POST':
      posts.append(r.request.post_data_json)
      status,reason,provider=cases[len(posts)-1]
      data={'error':'Image provider test failure','reason':reason}
      if provider is not None:data['providerStatus']=provider
      return r.fulfill(status=status,json=data)
     return r.fulfill(json={'authenticated':True,'cloud':True,'imageAvailable':True,'imageEditing':True,'version':'186'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());setImageConsent116(true)")
  q=page.locator('#q')
  for i,(status,reason,provider) in enumerate(cases,1):
   prompt='/image generate a new square photo case '+str(i)
   q.fill(prompt);q.press('Enter');page.wait_for_function('!busy')
   expect(q).to_have_value(prompt)
   detail=page.locator('#thread .photoDiagnostic172').last;expect(detail).to_be_visible();detail.locator('summary').click()
   d=detail.get_by_role('textbox',name='Sanitized photo failure details').input_value()
   assert 'Reason: '+reason in d and 'Nox HTTP status: '+str(status) in d and 'Nox request attempts for image: 1' in d,d
   assert ('Provider HTTP status: 200' in d)==(provider==200),d
   assert len(posts)==i and prompt not in d,d
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS terminal image failure diagnostics and retained exact prompt; no retry')
  page.close()
 b.close()
