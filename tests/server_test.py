import sys,tempfile,unittest,os,threading,json,http.client
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
class Companion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory();server.DB=Path(cls.temp.name)/'test.sqlite';server.init();cls.http=server.ThreadingHTTPServer(('127.0.0.1',0),server.Handler);server.PORT=cls.http.server_port;threading.Thread(target=cls.http.serve_forever,daemon=True).start()
    @classmethod
    def tearDownClass(cls):cls.http.shutdown();cls.http.server_close();cls.temp.cleanup()
    def call(self,path,body={},cookie='',origin=None):
        c=http.client.HTTPConnection('127.0.0.1',server.PORT,timeout=5);c.request('POST','/api/'+path,json.dumps(body),{'Origin':origin or f'http://127.0.0.1:{server.PORT}','Content-Type':'application/json','Cookie':cookie});r=c.getresponse();status=r.status;v=json.loads(r.read());new=(r.getheader('Set-Cookie') or '').split(';')[0];c.close();return status,v,new
    def test_v17_vault_and_artifacts(self):
        import base64,io,zipfile
        from docx import Document
        from pptx import Presentation
        from openpyxl import load_workbook
        ac=self.call('register',{'user':'v17owner','password':'owner-pass-123'})[2]
        bc=self.call('register',{'user':'v17other','password':'other-pass-123'})[2]
        base={'user':'v17owner','space':'Personal','id':'a'*24,'kind':'chat','name':'Chat','content':'[{"role":"user","content":"Hello"}]','revision':0}
        self.assertEqual(self.call('vault/save',base,ac)[1]['revision'],1)
        self.assertEqual(self.call('vault/save',base,ac)[0],409)
        self.assertEqual(self.call('vault/get',base,bc)[0],409)
        self.assertEqual(self.call('vault/get',dict(base,user='v17other'),bc)[0],404)
        self.assertEqual(self.call('vault/get',dict(base,space='Business'),ac)[0],404)
        self.assertEqual(len(self.call('vault/list',base,ac)[1]['records']),1)
        self.assertEqual(self.call('vault/save',dict(base,revision=1,kind='chat',content='[]'),ac)[0],400)
        self.assertEqual(self.call('vault/delete',dict(base,revision=1),ac)[0],200)
        self.assertEqual(self.call('vault/get',base,ac)[0],404)
        def export(kind,spec):
            r=self.call('artifact/export',{'user':'v17owner','kind':kind,'spec':spec},ac);self.assertEqual(r[0],200,r[1]);return io.BytesIO(base64.b64decode(r[1]['data']))
        d=Document(export('docx',{'title':'Report','sections':[{'heading':'Summary','paragraphs':['₹80,000','ગુજરાતી']}]}));self.assertIn('ગુજરાતી',[p.text for p in d.paragraphs]);self.assertIn('₹80,000',[p.text for p in d.paragraphs])
        p=Presentation(export('pptx',{'title':'Plan','slides':[{'heading':'Goals','bullets':['Goal one','Goal two']}]}));self.assertEqual(len(p.slides),2);self.assertEqual(p.slides[1].shapes.title.text,'Goals')
        w=load_workbook(export('xlsx',{'title':'Budget','headers':['Item','Amount'],'rows':[['=1+1',8000],['Cost',-3000]]}));self.assertEqual(w.active['A2'].data_type,'s');self.assertEqual(w.active['A2'].value,'=1+1');self.assertEqual(w.active['B3'].value,-3000)
        self.assertEqual(self.call('artifact/export',{'user':'v17other','kind':'docx','spec':{}},ac)[0],409)
        self.assertEqual(self.call('artifact/export',{'user':'v17owner','kind':'xlsx','spec':{'title':'Bad','headers':['a'],'rows':[[1,2]]}},ac)[0],400)
    def test_end_to_end(self):
        a=self.call('register',{'user':'owner','password':'owner-pass-123'});self.assertEqual(a[0],200);ac=a[2]
        b=self.call('register',{'user':'member','password':'member-pass-123'});self.assertEqual(b[0],200);bc=b[2]
        self.assertEqual(self.call('login',{'user':'owner','password':'wrong-password'})[0],401)
        self.assertEqual(self.call('login',{'user':'owner','password':'owner-pass-123'})[0],200)
        self.assertEqual(self.call('team/list')[0],401)
        self.assertEqual(self.call('team/list',cookie=ac,origin='https://evil.test')[0],403)
        snap={'format':'nox-workspace','version':1,'space':'Personal','data':{'profile':'private'}}
        self.assertEqual(self.call('sync/push',{'space':'Personal','snapshot':snap},ac)[0],200)
        self.assertEqual(self.call('sync/pull',{'space':'Personal'},ac)[1]['snapshot'],snap)
        self.assertEqual(self.call('sync/pull',{'space':'Personal'},bc)[0],404)
        self.assertEqual(self.call('sync/pull',{'space':'Business'},ac)[0],404)
        self.assertEqual(self.call('sync/push',{'space':'Business','snapshot':snap},ac)[0],400)
        tid=self.call('team/create',{'team':'Dev'},ac)[1]['id'];self.assertEqual(self.call('team/read',{'team':tid},bc)[0],403)
        invite=self.call('team/invite',{'team':tid},ac)[1]['invite'];self.assertEqual(self.call('team/join',{'invite':invite},bc)[0],200)
        self.assertEqual(self.call('team/join',{'invite':invite},bc)[0],403)
        self.assertEqual(self.call('team/invite',{'team':tid},bc)[0],403)
        self.assertEqual(self.call('team/write',{'team':tid,'note':'Shared note','user':'member','revision':0},bc)[0],200)
        self.assertEqual(self.call('team/read',{'team':tid},ac)[1]['note'],'Shared note')
        self.assertEqual(self.call('team/list',cookie=bc)[1]['teams'][0]['role'],'member')
        self.assertEqual(self.call('team/remove',{'team':tid,'member':'owner'},bc)[0],403)
        self.assertEqual(self.call('team/remove',{'team':tid,'member':'member'},ac)[0],200)
        self.assertEqual(self.call('team/read',{'team':tid},bc)[0],403)
        os.environ.pop('NOX_REASON_MODEL',None);os.environ.pop('NOX_SD_ENABLED',None)
        self.assertEqual(self.call('reason',{'prompt':'test'},ac)[0],503)
        self.assertEqual(self.call('image',{'kind':'generate','prompt':'test'},ac)[0],503)
        self.assertEqual(self.call('logout',cookie=ac)[0],200);self.assertEqual(self.call('team/list',cookie=ac)[0],401)
    def test_v12_jobs_and_sync(self):
        import time, jobs
        ac=self.call('register',{'user':'v12owner','password':'owner-pass-123'})[2]
        bc=self.call('register',{'user':'v12other','password':'other-pass-123'})[2]
        space='Personal';snap={'format':'nox-workspace','version':1,'space':space,'data':{'profile':'v1'}}
        def call(p,b={},cookie=ac):return self.call(p,{'space':space,**b},cookie)
        self.assertEqual(call('sync/status')[1]['revision'],0)
        body={'user':'v12owner','revision':0,'snapshot':snap}
        self.assertEqual(call('sync/compare-push',body)[1]['revision'],1)
        self.assertEqual(call('sync/compare-push',body)[0],409)
        self.assertEqual(call('sync/push',{'snapshot':snap})[0],409)
        self.assertEqual(call('sync/compare-push',dict(body,revision=1,user='v12other'))[0],409)
        self.assertEqual(call('sync/compare-push',dict(body,revision=1,snapshot=dict(snap,data={'profile':'v2'})))[1]['revision'],2)
        self.assertEqual(call('sync/pull')[1]['snapshot']['data']['profile'],'v2')
        self.assertEqual(call('sync/status',cookie=bc)[1]['revision'],0)
        self.assertEqual(call('sync/pull',cookie=bc)[0],404)
        now=int(time.time());jb={'user':'v12owner','prompt':'Compute 2 + 2','due':now}
        jid=call('jobs/create',jb)[1]['id']
        self.assertEqual(call('jobs/create',dict(jb,user='v12other'))[0],409)
        self.assertEqual(call('jobs/list',cookie=bc)[1]['jobs'],[])
        self.assertEqual(call('jobs/list',{'space':'Business'})[1]['jobs'],[])
        self.assertEqual(call('jobs/cancel',{'id':jid},bc)[0],409)
        self.assertEqual(call('jobs/delete',{'id':jid})[0],409)
        self.assertTrue(jobs.run_once(server.conn,lambda p:'4',now))
        self.assertFalse(jobs.run_once(server.conn,lambda p:'duplicate',now))
        item=call('jobs/list')[1]['jobs'][0];self.assertEqual((item['state'],item['result']),('completed','4'))
        self.assertEqual(call('jobs/cancel',{'id':jid})[0],409)
        self.assertEqual(call('jobs/delete',{'id':jid})[0],200)
        cancel=call('jobs/create',dict(jb,due=now+20))[1]['id'];self.assertEqual(call('jobs/cancel',{'id':cancel})[0],200)
        self.assertFalse(jobs.run_once(server.conn,lambda p:'not due',now+21))
        failed=call('jobs/create',jb)[1]['id'];self.assertTrue(jobs.run_once(server.conn,lambda p:'',now));self.assertEqual(next(j for j in call('jobs/list')[1]['jobs'] if j['id']==failed)['state'],'failed')
        crash=call('jobs/create',jb)[1]['id']
        with server.conn() as c:c.execute("UPDATE jobs SET state='running' WHERE id=?",(crash,));jobs.recover(c)
        self.assertEqual(next(j for j in call('jobs/list')[1]['jobs'] if j['id']==crash)['state'],'interrupted')
        tid=call('team/create',{'team':'V12'})[1]['id'];self.assertEqual(call('team/members',{'team':tid})[1]['members'],[{'user':'v12owner','role':'owner'}]);self.assertEqual(call('team/members',{'team':tid},bc)[0],403)
    def test_v71_job_edit_pause_resume(self):
        import time,jobs
        owner='jobs71owner';other='jobs71other'
        ac=self.call('register',{'user':owner,'password':'owner-password-123'})[2]
        bc=self.call('register',{'user':other,'password':'other-password-123'})[2]
        now=int(time.time());base={'user':owner,'space':'Personal'}
        def call(op,extra={},cookie=ac):return self.call('jobs/'+op,{**base,**extra},cookie)
        j=call('create',{'prompt':'Initial','due':now+120,'interval_seconds':3600,'count':3})[1]
        jid=j['id'];snapshot=call('list')[1]['jobs'][0];assert snapshot['revision']==0
        self.assertEqual(call('pause',{'id':jid,'revision':0,'user':other},bc)[0],409)
        self.assertEqual(call('pause',{'id':jid,'revision':0,'space':'Business'})[0],409)
        self.assertEqual(call('pause',{'id':jid,'revision':0})[0],200)
        self.assertFalse(jobs.run_once(server.conn,lambda p:'should not execute',now+130))
        self.assertEqual(call('resume',{'id':jid,'revision':0,'due':now+200})[0],409)
        j=call('list')[1]['jobs'][0];self.assertEqual(j['state'],'paused')
        self.assertEqual(call('edit',{'id':jid,'revision':j['revision'],'due':now+200,'prompt':'Edited','interval_seconds':3600,'count':2})[0],200)
        j=call('list')[1]['jobs'][0];self.assertEqual((j['state'],j['prompt'],j['remaining']),('paused','Edited',2))
        self.assertEqual(call('resume',{'id':jid,'revision':j['revision'],'due':now+300})[0],200)
        j=call('list')[1]['jobs'][0];self.assertEqual(j['state'],'queued')
        self.assertEqual(call('cancel',{'id':jid,'revision':j['revision']-1})[0],409)
        self.assertTrue(jobs.run_once(server.conn,lambda p:'done '+p,now+300))
        j=call('list')[1]['jobs'][0];self.assertEqual((j['runs'],j['remaining'],j['result']),(1,1,'done Edited'))
        self.assertEqual(call('edit',{'id':jid,'revision':j['revision'],'due':now+500,'prompt':'Too many','interval_seconds':3600,'count':30})[0],409)
        self.assertTrue(jobs.run_once(server.conn,lambda p:'final',now+4000))
        j=call('list')[1]['jobs'][0];self.assertEqual(j['state'],'completed')
        self.assertEqual(call('resume',{'id':jid,'revision':j['revision'],'due':now+500})[0],409)
    def test_v13_recurring_jobs(self):
        import time,jobs
        ac=self.call('register',{'user':'v13repeat','password':'repeat-password-123'})[2]
        now=int(time.time())
        def call(path,b={}):return self.call('jobs/'+path,{'space':'Personal',**b},ac)
        base={'user':'v13repeat','prompt':'Local summary','due':now,'interval_seconds':3600,'count':3}
        for invalid in ({'count':31},{'interval_seconds':1},{'interval_seconds':0},{'count':True}):self.assertEqual(call('create',{**base,**invalid})[0],400)
        jid=call('create',base)[1]['id']
        self.assertTrue(jobs.run_once(server.conn,lambda p:'first',now));j=call('list')[1]['jobs'][0]
        self.assertEqual((j['state'],j['runs'],j['remaining'],j['result']),('queued',1,2,'first'));self.assertGreater(j['due'],now)
        self.assertFalse(jobs.run_once(server.conn,lambda p:'duplicate',now))
        self.assertTrue(jobs.run_once(server.conn,lambda p:'late',now+3*3600+15));j=call('list')[1]['jobs'][0];self.assertGreater(j['due'],now+3*3600+15);self.assertEqual(j['remaining'],1)
        self.assertTrue(jobs.run_once(server.conn,lambda p:'last',j['due']));j=call('list')[1]['jobs'][0];self.assertEqual((j['state'],j['runs'],j['remaining']),('completed',3,0))
        self.assertEqual(call('delete',{'id':jid})[0],200)
        fail=call('create',base)[1]['id'];self.assertTrue(jobs.run_once(server.conn,lambda p:'',now));self.assertEqual(call('list')[1]['jobs'][0]['state'],'failed');self.assertFalse(jobs.run_once(server.conn,lambda p:'retry',now+3600));self.assertEqual(call('delete',{'id':fail})[0],200)
        cancel=call('create',base)[1]['id'];self.assertTrue(jobs.run_once(server.conn,lambda p:'one',now));self.assertEqual(call('cancel',{'id':cancel})[0],200);self.assertFalse(jobs.run_once(server.conn,lambda p:'no',now+3600))
    def test_v14_connectors_and_model_options(self):
        from unittest.mock import patch
        ac=self.call('register',{'user':'v14owner','password':'owner-pass-123'})[2]
        bc=self.call('register',{'user':'v14other','password':'other-pass-123'})[2]
        import connectors
        env={'NOX_CONNECTOR_OWNER':'v14owner','NOX_GMAIL_TOKEN':'test-secret','NOX_DRIVE_TOKEN':'test-secret','NOX_GITHUB_TOKEN':'test-secret','NOX_REASON_MODEL':'test-local','NOX_SD_ENABLED':'1'}
        calls=[]
        def fetch(url,token):
            calls.append(url);self.assertEqual(token,'test-secret')
            if 'messages?' in url:return {'messages':[{'id':'abc'}]}
            if '/messages/abc?' in url:return {'payload':{'headers':[{'name':'Subject','value':'Hello'},{'name':'X-Private','value':'omit'}]}}
            if 'drive/v3' in url:return {'files':[{'id':'f','name':'Doc','private':'omit'}]}
            return [{'full_name':'private/repo','private':True,'secret':'omit'}]
        with patch.dict(os.environ,env),patch.object(connectors,'fetch',side_effect=fetch):
            self.assertEqual(self.call('connectors/status',cookie=ac)[1]['providers'],{'gmail':True,'drive':True,'github':True})
            self.assertFalse(any(self.call('connectors/status',cookie=bc)[1]['providers'].values()))
            body={'provider':'gmail','user':'v14owner'}
            self.assertEqual(self.call('connectors/list',body,bc)[0],403)
            self.assertEqual(self.call('connectors/list',dict(body,user='v14other'),ac)[0],409)
            self.assertEqual(self.call('connectors/list',dict(body,provider='https://evil.test'),ac)[0],400)
            self.assertEqual(calls,[])
            self.assertEqual(self.call('connectors/list',body,ac)[1]['items'],[{'id':'abc','headers':{'Subject':'Hello'}}])
            self.assertEqual(self.call('connectors/list',dict(body,provider='drive'),ac)[1]['items'][0]['name'],'Doc')
            r=self.call('connectors/list',dict(body,provider='github'),ac)[1];self.assertTrue(r['items'][0]['private']);self.assertNotIn('secret',json.dumps(r))
            self.assertEqual(len(calls),4)
            self.assertEqual(self.call('reason',{'prompt':'test','user':'v14other'},ac)[0],409)
            with patch.object(server,'provider',return_value={'message':{'content':'ok'}}) as provider:
                self.assertEqual(self.call('reason',{'prompt':'test','depth':'extended','user':'v14owner'},ac)[1]['answer'],'ok')
                self.assertEqual(provider.call_args.args[1]['options']['num_predict'],2048)
                self.assertEqual(self.call('image',{'prompt':'test','kind':'generate','size':4096},ac)[0],400)
                self.assertEqual(self.call('image',{'prompt':'test','kind':'generate','steps':100},ac)[0],400)
            import base64
            img=base64.b64encode(b'\x89PNG\r\n\x1a\nfixture').decode()
            with patch.object(server,'provider',return_value={'images':[img]}) as provider:
                self.assertEqual(self.call('image',{'prompt':'test','kind':'generate','size':768,'steps':25},ac)[1]['image'],img)
                self.assertEqual(provider.call_args.args[1]['width'],768)
                self.assertEqual(provider.call_args.args[1]['steps'],25)
    def test_v15_oauth_and_image_controls(self):
        from unittest.mock import patch
        import oauth,urllib.parse
        ac=self.call('register',{'user':'v15owner','password':'owner-pass-123'})[2]
        bc=self.call('register',{'user':'v15other','password':'other-pass-123'})[2]
        env={'NOX_CONNECTOR_OWNER':'v15owner','NOX_GOOGLE_CLIENT_ID':'client','NOX_GOOGLE_CLIENT_SECRET':'secret','NOX_SD_ENABLED':'1'}
        def callback(state,cookie):
            c=http.client.HTTPConnection('127.0.0.1',server.PORT,timeout=5);c.request('GET','/oauth/callback?'+urllib.parse.urlencode({'state':state,'code':'code'}),headers={'Cookie':cookie});r=c.getresponse();status=r.status;r.read();c.close();return status
        with patch.dict(os.environ,env),patch.object(oauth,'exchange',side_effect=[{'access_token':'access','refresh_token':'refresh','expires_in':1},{'access_token':'renewed','expires_in':3600}]) as ex:
            self.assertEqual(self.call('oauth/start',{'provider':'gmail'},bc)[0],403)
            self.assertFalse(self.call('oauth/status',cookie=bc)[1]['gmail']['configured'])
            r=self.call('oauth/start',{'provider':'gmail'},ac);self.assertEqual(r[0],200)
            q=urllib.parse.parse_qs(urllib.parse.urlsplit(r[1]['url']).query);state=q['state'][0]
            self.assertEqual(q['code_challenge_method'],['S256']);self.assertNotIn('secret',r[1]['url']);self.assertEqual(q['access_type'],['offline'])
            self.assertEqual(callback(state,bc),403);self.assertEqual(callback('wrong',ac),403);self.assertEqual(ex.call_count,0)
            self.assertEqual(callback(state,ac),303);self.assertEqual(callback(state,ac),403)
            self.assertEqual(oauth.challenge(ex.call_args.args[1]['code_verifier']),q['code_challenge'][0])
            self.assertEqual(oauth.token('v15owner','gmail'),'renewed');self.assertEqual(ex.call_args.args[1]['refresh_token'],'refresh')
            self.assertTrue(self.call('oauth/status',cookie=ac)[1]['gmail']['connected'])
            self.assertNotIn('renewed',json.dumps(self.call('oauth/status',cookie=ac)[1]))
            self.assertEqual(self.call('oauth/disconnect',{'provider':'gmail'},bc)[0],403)
            self.assertEqual(self.call('oauth/disconnect',{'provider':'gmail'},ac)[0],200);self.assertIsNone(oauth.token('v15owner','gmail'))
            self.assertEqual(self.call('image',{'kind':'generate','prompt':'test','seed':-2},ac)[0],400)
            import base64
            img=base64.b64encode(b'\x89PNG\r\n\x1a\nfixture').decode()
            with patch.object(server,'provider',return_value={'images':[img]}) as provider:
                self.assertEqual(self.call('image',{'kind':'generate','prompt':'test','seed':123,'negative_prompt':'blur'},ac)[0],200)
                self.assertEqual(provider.call_args.args[1]['seed'],123);self.assertEqual(provider.call_args.args[1]['negative_prompt'],'blur')
    def test_v16_notebook_and_metrics(self):
        from unittest.mock import patch
        a=self.call('register',{'user':'v16alice','password':'alice-pass-123'})[2]
        b=self.call('register',{'user':'v16bob','password':'bob-pass-123'})[2]
        base={'user':'v16alice','space':'Personal'}
        self.assertEqual(self.call('notebook/get',base,a)[1]['revision'],0)
        self.assertEqual(self.call('notebook/save',dict(base,revision=0,note='Private'),a)[1]['revision'],1)
        self.assertEqual(self.call('notebook/save',dict(base,revision=0,note='Stale'),a)[0],409)
        self.assertEqual(self.call('notebook/get',base,b)[0],409)
        self.assertEqual(self.call('notebook/get',dict(base,user='v16bob'),b)[1]['note'],'')
        self.assertEqual(self.call('notebook/get',dict(base,space='Business'),a)[1]['note'],'')
        self.assertEqual(self.call('notebook/get',base)[0],401)
        self.assertEqual(self.call('notebook/save',dict(base,revision=True,note='bad'),a)[0],400)
        self.assertEqual(self.call('notebook/get',base,a)[1]['note'],'Private')
        with patch.dict(os.environ,{'NOX_REASON_MODEL':'test-model'}),patch.object(server,'provider',return_value={'message':{'content':'ok'},'load_duration':2000000,'eval_count':9}):
            r=self.call('reason',{'prompt':'test'},a)[1];self.assertEqual(r['metrics']['model'],'test-model');self.assertEqual(r['metrics']['load_ms'],2);self.assertEqual(r['metrics']['output_tokens'],9)
    def test_v18_routing_design_and_dashboard(self):
        import io,base64
        from unittest.mock import patch
        from openpyxl import load_workbook
        from docx import Document
        from pptx import Presentation
        a=self.call('register',{'user':'v18owner','password':'owner-pass-123'})[2]
        with patch.dict(os.environ,{'NOX_FAST_MODEL':'small','NOX_REASON_MODEL':'large'}),patch.object(server,'provider',return_value={'message':{'content':'test'}}) as mock:
            self.assertEqual(self.call('reason',{'prompt':'hi','route':'fast'},a)[1]['metrics']['model'],'small')
            self.assertEqual(mock.call_args.args[1]['model'],'small')
            self.assertEqual(self.call('reason',{'prompt':'hi','route':'deep'},a)[1]['metrics']['model'],'large')
            self.assertEqual(self.call('reason',{'prompt':'hi','route':'arbitrary'},a)[0],400)
        def export(kind,spec):
            r=self.call('artifact/export',{'user':'v18owner','kind':kind,'spec':spec},a);self.assertEqual(r[0],200,r[1]);return io.BytesIO(base64.b64decode(r[1]['data']))
        w=load_workbook(export('xlsx',{'title':'Dashboard','theme':'forest','headers':['Item','Revenue'],'rows':[['=1+1',8000],['Cost',-3000]],'dashboard':{'category':1,'value':2}}))
        self.assertEqual(w['Data']['A2'].data_type,'s');self.assertEqual(w['Dashboard']['B2'].value,'=SUM(Data!B2:B3)');self.assertEqual(len(w['Dashboard']._charts),1);self.assertEqual(w['Data']['A1'].fill.fgColor.rgb,'00173E35')
        d=Document(export('docx',{'title':'Styled','theme':'forest','sections':[{'heading':'One','paragraphs':['Test']}]}));self.assertEqual(str(d.styles['Title'].font.color.rgb),'173E35')
        deck=Presentation(export('pptx',{'title':'Styled','theme':'forest','slides':[{'heading':'One','bullets':['Test']}]}));self.assertEqual(str(deck.slides[1].background.fill.fore_color.rgb),'EFF8F2')
        bad={'title':'Bad','headers':['Item','Revenue'],'rows':[['A','=1+1']],'dashboard':{'category':1,'value':2}}
        self.assertEqual(self.call('artifact/export',{'user':'v18owner','kind':'xlsx','spec':bad},a)[0],400)
if __name__=='__main__':unittest.main(verbosity=2)
