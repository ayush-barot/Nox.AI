"""Two independent, authenticated local HTTP sessions and browser contexts.
No production data, hosted account creation, external provider or paid service."""
import http.client,json,os,sys,tempfile,threading,sqlite3
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from playwright.sync_api import sync_playwright,expect
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server

def main():
 with tempfile.TemporaryDirectory() as tmp:
  server.DB=Path(tmp)/'team.sqlite'
  with sqlite3.connect(server.DB) as db:
   db.execute("CREATE TABLE teams(id TEXT PRIMARY KEY,name TEXT,note TEXT DEFAULT '')")
   db.execute("INSERT INTO teams VALUES('legacy','Legacy team','Existing note preserved')")
  server.init()
  with server.conn() as db:
   row=db.execute("SELECT note,revision,updated_by FROM teams WHERE id='legacy'").fetchone()
   assert tuple(row)==('Existing note preserved',0,None)
  srv=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler);server.PORT=srv.server_port
  threading.Thread(target=srv.serve_forever,daemon=True).start()
  origin=f'http://127.0.0.1:{server.PORT}'
  def call(path,body={},cookie=''):
   conn=http.client.HTTPConnection('127.0.0.1',server.PORT,timeout=10)
   conn.request('POST','/api/'+path,json.dumps(body),{'Content-Type':'application/json','Origin':origin,'Cookie':cookie})
   r=conn.getresponse();result=r.status,json.loads(r.read()),(r.getheader('Set-Cookie') or '').split(';')[0];conn.close();return result
  try:
   a=call('register',{'user':'fixture-owner','password':'fixture-owner-127!'})[2]
   m=call('register',{'user':'fixture-member','password':'fixture-member-127!'})[2]
   outsider=call('register',{'user':'fixture-other','password':'fixture-other-127!'})[2]
   team=call('team/create',{'team':'Local collaboration fixture'},a)[1]['id']
   invite=call('team/invite',{'team':team},a)[1]['invite']
   assert call('team/join',{'invite':invite},m)[0]==200
   assert call('team/read',{'team':team},outsider)[0]==403
   assert call('team/read',{'team':team},a)[1]['revision']==0
   assert call('team/write',{'team':team,'note':'legacy'},a)[0]==409
   assert call('team/write',{'team':team,'note':'bad','user':'fixture-owner','revision':True},a)[0]==409
   assert call('team/write',{'team':team,'note':'bad','user':'fixture-owner','revision':0},m)[0]==409
   with ThreadPoolExecutor(max_workers=2) as pool:
    results=list(pool.map(lambda x:call('team/write',{'team':team,'user':x[0],'note':x[0],'revision':0},x[1]), [('fixture-owner',a),('fixture-member',m)]))
   assert sorted(r[0] for r in results)==[200,409],results
   first=call('team/read',{'team':team},a)[1]
   assert first['revision']==1 and first['note']==first['updated_by']
   assert call('team/read',{'team':team},m)[1]['note']==first['note']
   assert call('team/write',{'team':team,'user':'fixture-other','note':'outsider','revision':1},outsider)[0]==403
   meta=call('team/status',{'team':team},a)[1]
   assert meta['revision']==1 and 'note' not in meta
   assert call('team/status',{'team':team},outsider)[0]==403
   print('HTTP revision metadata, concurrent write, stale account, legacy and outsider protections passed')
   with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--no-sandbox'])
    pages=[]
    for width,user,cookie in [(390,'fixture-owner',a),(1280,'fixture-member',m)]:
     ctx=browser.new_context(viewport={'width':width,'height':844},service_workers='block')
     ctx.add_cookies([{'name':'nox_session','value':cookie.split('=',1)[1],'url':origin,'httpOnly':True}])
     page=ctx.new_page();page.on('dialog',lambda d:d.accept());page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(origin+'/') else route.abort())
     page.goto(origin+'/?companion=1');page.evaluate("document.querySelector('#options').showModal()")
     page.get_by_role('button',name='Local models, sync & teams',exact=True).click()
     # The tool menu may remain underneath the active dialog.
     expect(page.locator('#serverDesk')).to_be_visible()
     page.locator('#svTeam').fill(team);page.locator('#svRead').click()
     expect(page.locator('#svNoteRevision')).to_contain_text('Revision 1')
     expect(page.locator('#svNote')).to_have_value(first['note']);pages.append((page,ctx))
    owner,member=pages[0][0],pages[1][0]
    owner.locator('#svNote').fill('Owner work, revision two');member.locator('#svNote').fill('Member unsaved work')
    owner.locator('#svWrite').click();expect(owner.locator('#svNoteRevision')).to_contain_text('Saved revision 2')
    member.locator('#svWrite').click();expect(member.locator('#svNoteRevision')).to_contain_text('New revision available')
    expect(member.locator('#svNote')).to_have_value('Member unsaved work')
    expect(member.locator('#svNoteLatest')).to_contain_text('Owner work, revision two')
    expect(member.locator('#svWrite')).to_be_disabled()
    member.locator('#svKeepDraft').click();expect(member.locator('#svNote')).to_have_value('Member unsaved work')
    expect(member.locator('#svNoteRevision')).to_contain_text('Draft kept against revision 2')
    member.locator('#svWrite').click();expect(member.locator('#svNoteRevision')).to_contain_text('Saved revision 3')
    owner.locator('#svRead').click();expect(owner.locator('#svNote')).to_have_value('Member unsaved work')
    # Follow is disabled by default, then opt-in in one independent browser.
    expect(member.locator('#svFollowTeam')).not_to_be_checked()
    seen=[]
    member.on('request',lambda r:seen.append(r.url) if '/api/team/status' in r.url else None)
    member.locator('#svFollowTeam').check()
    expect(member.locator('#svFollowStatus')).to_contain_text('Following team changes')
    owner.locator('#svNote').fill('Owner revision four');owner.locator('#svWrite').click()
    expect(owner.locator('#svNoteRevision')).to_contain_text('Saved revision 4')
    expect(member.locator('#svNote')).to_have_value('Owner revision four',timeout=12000)
    member.locator('#svNote').fill('Unsaved member draft')
    owner.locator('#svNote').fill('Owner revision five');owner.locator('#svWrite').click()
    expect(owner.locator('#svNoteRevision')).to_contain_text('Saved revision 5')
    expect(member.locator('#svNoteLatest')).to_contain_text('Owner revision five',timeout=12000)
    expect(member.locator('#svNote')).to_have_value('Unsaved member draft')
    expect(member.locator('#svWrite')).to_be_disabled()
    member.locator('#svFollowTeam').uncheck();before=len(seen)
    member.wait_for_timeout(4300);assert len(seen)==before
    member.locator('#svFollowTeam').check()
    assert call('team/remove',{'team':team,'member':'fixture-member'},a)[0]==200
    expect(member.locator('#svFollowStatus')).to_contain_text('Team access ended',timeout=12000)
    expect(member.locator('#svFollowTeam')).not_to_be_checked()
    expect(member.locator('#svWrite')).to_be_disabled()
    expect(member.locator('#svNote')).to_have_value('Unsaved member draft')
    assert call('team/status',{'team':team},m)[0]==403
    assert call('team/read',{'team':team},a)[1]['note']=='Owner revision five'
    browser.close()
    print('390px + 1280px independent browser sessions: conflict review, explicit rebase, clean follow, dirty draft protection, pause and revocation PASS')
  finally:
   srv.shutdown();srv.server_close()
if __name__=='__main__':main()
