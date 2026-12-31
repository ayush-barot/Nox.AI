"""Chromium touch viewport plus synthetic visualViewport keyboard geometry; no physical iPhone."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import os,json
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width,height in ((390,844),(402,874)):
  c=b.new_context(viewport={'width':width,'height':height},is_mobile=True,has_touch=True,device_scale_factor=3,service_workers='block',reduced_motion='reduce')
  c.add_init_script("""(()=>{const v=new EventTarget();Object.assign(v,{height:innerHeight,width:innerWidth,offsetTop:0,offsetLeft:0,scale:1});Object.defineProperty(window,'visualViewport',{get:()=>v});window.setVV=(height,top=0)=>{v.height=height;v.offsetTop=top;v.dispatchEvent(new Event('resize'))}})()""")
  page=c.new_page();requests=[];errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':
     body=r.request.post_data_json if r.request.method=='POST' else {}
     if body and body.get('messages'):
      requests.append(body);q=body['messages'][-1]['content']
      result=json.dumps({'index.html':'<html><body><h1>Mobile demo</h1></body></html>','app.js':'const x=1;'}) if q.startswith('/app') else '```html\n<!doctype html><html><body><h1>Run preview</h1><button onclick="this.textContent=\'Done\'">Click</button></body></html>\n```'
      events=[{'type':'provider','name':'Fixture','model':'fixture'},{'type':'chunk','text':result},{'type':'done'}]
      return r.fulfill(content_type='application/x-ndjson',body='\n'.join(json.dumps(e) for e in events)+'\n')
     return r.fulfill(json={'authenticated':True,'cloud':True,'version':'106'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route);page.goto('https://nox.devs.surf/')
  page.evaluate("cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close())")
  def set_vv(h,top):
   page.evaluate('([h,top])=>setVV(h,top)',[h,top])
   page.wait_for_function("([h,top])=>document.documentElement.style.getPropertyValue('--phoneH')===h+'px'&&document.documentElement.style.getPropertyValue('--phoneY')===top+'px'",arg=[h,top],timeout=3000)
  set_vv(height,0)
  q=page.locator('#q');nav=page.locator('#tabbar63');side=page.locator('#side')
  expect(nav).to_be_visible();q.fill('First line');q.press('End');q.press('Shift+Enter');q.type('Second line')
  expect(q).to_have_value('First line\nSecond line');assert not requests
  set_vv(480,110)
  expect(page.locator('html')).to_have_class(__import__('re').compile('phoneTyping'))
  expect(nav).to_be_hidden()
  form=q.locator('..');r=form.bounding_box();assert r['y']>=109 and r['y']+r['height']<=591,r
  assert float(q.evaluate('(e)=>parseFloat(getComputedStyle(e).fontSize)'))>=16
  # Open drawer via button while keyboard is up; field loses focus, draft stays.
  page.locator('#menu').click();expect(side).to_be_visible()
  assert page.evaluate('document.activeElement!==document.getElementById("q")')
  expect(q).to_have_value('First line\nSecond line')
  r=side.bounding_box();assert abs(r['y']-110)<2 and abs(r['height']-480)<2,r
  page.locator('#searchToggle').click();find=page.locator('#find');expect(find).to_be_visible();find.focus()
  set_vv(420,120)
  expect(page.locator('html')).to_have_class(__import__('re').compile('phoneTyping'))
  r=side.bounding_box();assert abs(r['y']-120)<2 and abs(r['height']-420)<2,r
  page.locator('#collapse').click();expect(side).to_be_hidden()
  assert page.evaluate('document.activeElement!==document.getElementById("find")')
  set_vv(height,0);expect(nav).to_be_visible();expect(q).to_have_value('First line\nSecond line')
  # Enter sends only once; work preview is full-screen and close returns to chat.
  q.fill('/app build a tiny local demo');q.press('Enter')
  app=page.locator('#appPreview106');expect(app).to_be_visible();assert len(requests)==1
  r=app.bounding_box();assert abs(r['height']-height)<2 and abs(r['width']-width)<2,r
  app.get_by_role('button',name='Close app preview').click()
  editor=page.get_by_label('File contents');editor.focus()
  set_vv(450,100)
  expect(page.locator('html')).to_have_class(__import__('re').compile('phoneTyping'))
  expect(nav).to_be_hidden()
  assert float(editor.evaluate('(e)=>parseFloat(getComputedStyle(e).fontSize)'))>=16
  # Focused source editor remains within accessible visible viewport.
  r=editor.bounding_box();assert r['y']<550 and r['y']+r['height']>100,r
  editor.blur();set_vv(height,0);expect(nav).to_be_visible()
  page.get_by_role('button',name='AI edit project').click()
  d=page.locator('#appEdit108');expect(d).to_be_visible();d.get_by_label('App AI edit request').fill('Keep draft only.')
  set_vv(400,130)
  expect(page.locator('html')).to_have_class(__import__('re').compile('phoneTyping'))
  r=d.bounding_box();assert abs(r['height']-400)<2 and abs(r['y']-130)<2,r
  d.get_by_role('button',name='Cancel AI app edit').click();set_vv(height,0);expect(nav).to_be_visible();assert len(requests)==1
  # Generic code Run also fits visual viewport while keyboard is contracting.
  q.fill('Only give code for an HTML snippet.');q.press('Enter')
  run=page.get_by_role('button',name='Run isolated preview');expect(run).to_be_visible(timeout=10000)
  set_vv(520,80)
  run.click();preview=page.locator('#codePreview33');expect(preview).to_be_visible()
  r=preview.bounding_box();assert abs(r['height']-520)<2 and abs(r['y']-80)<2 and abs(r['width']-width)<2,r
  frame=page.frame_locator('#previewHost33 iframe');expect(frame.get_by_role('heading',name='Run preview')).to_be_visible()
  frame.get_by_role('button',name='Click').click();expect(frame.get_by_role('button',name='Done')).to_be_visible()
  preview.get_by_role('button',name='Close').click();expect(preview).to_be_hidden()
  set_vv(height,0);expect(nav).to_be_visible()
  # Real CDP touch events in Chromium mobile emulation: horizontal edge open,
  # left swipe close, vertical edge scroll ignored. No OS keyboard simulation.
  page.evaluate('openChat([])')
  expect(side).to_be_hidden()
  cdp=c.new_cdp_session(page)
  def swipe(x,y,endx,endy):
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
   for i in range(1,6):cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+(endx-x)*i/5,'y':y+(endy-y)*i/5}]})
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  q.fill('Unsent swipe draft')
  swipe(35,200,55,380);expect(side).to_be_hidden()
  swipe(35,200,190,200);expect(side).to_be_visible()
  swipe(230,500,60,500);expect(side).to_be_hidden()
  expect(q).to_have_value('Unsent swipe draft')
  assert len(requests)==2
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS mock keyboard viewport composer/source/dialog/sidebar/full-screen code Run, multiline/Enter, close, actual touch drawer gestures and draft')
  c.close()
 b.close()
