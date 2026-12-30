"""Synthetic OAuth provider fixture: tests navigation/callback, not real Google credentials."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os
root=Path(__file__).resolve().parents[1]/'dist'
site='https://nox.example.test'
provider='https://identity.example.test/start'
fixture={'account':'synthetic-account','name':'Test account'}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
 context=browser.new_context(service_workers='block')
 signed=False
 def route(r):
  global signed
  u=r.request.url
  if u==provider:
   return r.fulfill(content_type='text/html',headers={'x-frame-options':'DENY'},body=f'<a href="{site}/?neon_auth_session_verifier=fixture">Complete simulated sign-in</a>')
  from urllib.parse import urlparse
  path=urlparse(u).path
  if urlparse(u).hostname!='nox.example.test':return r.abort()
  if path=='/mobile-preview.html':
   return r.fulfill(content_type='text/html',headers={'content-security-policy':"frame-src 'self'; script-src 'self'"},body=(root/'mobile-preview.html').read_text())
  if path=='/mobile-preview.js':return r.fulfill(content_type='application/javascript',body=(root/'mobile-preview.js').read_text())
  if path=='/':return r.fulfill(content_type='text/html',body=(root/'login.html').read_text())
  if path=='/login52.js':return r.fulfill(content_type='application/javascript',body=(root/'login52.js').read_text())
  if path=='/identity52.js':
   return r.fulfill(content_type='application/javascript',body=f"window.noxAuthClient={{signIn:{{social:async()=>{{throw Error('Do not use SDK social redirect')}}}},getSession:async()=>({{data:{{}}}})}}")
  if path=='/api/chat':return r.fulfill(json={'authenticated':signed,'account':fixture['account'] if signed else None,'appleSignIn':False})
  if path=='/api/auth/sign-in/social':
   assert r.request.method=='POST'
   assert r.request.post_data_json=={'provider':'google','callbackURL':site+'/','disableRedirect':True}
   assert r.request.headers.get('origin')==site
   return r.fulfill(json={'url':provider,'redirect':False})
  if path=='/api/auth/get-session':return r.fulfill(json={})
  if path=='/api/auth/exchange':
   signed=True
   return r.fulfill(json=fixture)
  if path=='/workspace52.txt':return r.fulfill(content_type='text/plain',body='<!doctype html><html><body><h1>Authenticated fixture</h1></body></html>')
  return r.fulfill(status=404,body='')
 context.route('**/*',route)
 page=context.new_page()
 page.goto(site+'/mobile-preview.html')
 frame=page.frame_locator('iframe')
 expect(frame.get_by_role('button',name='Continue with Google')).to_be_enabled()
 frame.get_by_role('button',name='Continue with Google').click()
 expect(page).to_have_url(provider)
 expect(page.get_by_role('link',name='Complete simulated sign-in')).to_be_visible()
 page.get_by_role('link',name='Complete simulated sign-in').click()
 expect(page).to_have_url(site+'/mobile-preview.html')
 expect(page.frame_locator('iframe').get_by_role('heading',name='Authenticated fixture')).to_be_visible()
 print('PASS framed login opens provider at top level and restores preview after verified return')
 signed=False
 page.goto(site+'/')
 page.get_by_role('button',name='Continue with Google').click()
 expect(page).to_have_url(provider)
 page.get_by_role('link',name='Complete simulated sign-in').click()
 expect(page.get_by_role('heading',name='Authenticated fixture')).to_be_visible()
 assert page.url.startswith(site+'/') and not page.url.endswith('/mobile-preview.html')
 print('PASS direct browser sign-in stays outside preview')
 # Mobile preview follows the real app at top level instead of using an iframe.
 signed=False
 mobile=browser.new_context(**p.devices['iPhone 13'],service_workers='block')
 mobile.route('**/*',route)
 phone=mobile.new_page();phone.goto(site+'/mobile-preview.html')
 expect(phone).to_have_url(site+'/')
 expect(phone.get_by_role('button',name='Continue with Google')).to_be_visible()
 expect(phone.locator('iframe')).to_have_count(0)
 phone.get_by_role('button',name='Continue with Google').click()
 expect(phone).to_have_url(provider)
 phone.get_by_role('link',name='Complete simulated sign-in').click()
 expect(phone.get_by_role('heading',name='Authenticated fixture')).to_be_visible()
 assert not phone.url.endswith('/mobile-preview.html')
 print('PASS phone preview redirects to top-level mobile app and completes sign-in fixture')
 mobile.close()
 # No JavaScript or blocked script still leaves a visible escape route.
 fallback=browser.new_context(**p.devices['iPhone 13'],java_script_enabled=False,service_workers='block')
 fallback.route('**/*',route); f=fallback.new_page();f.goto(site+'/mobile-preview.html')
 expect(f.get_by_role('link',name='Continue to Nox')).to_be_visible()
 f.get_by_role('link',name='Open full screen').click();expect(f).to_have_url(site+'/')
 print('PASS phone preview offers full screen even with JavaScript disabled')
 fallback.close()
 browser.close()
