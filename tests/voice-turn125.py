"""UI regression: reviewed speech, optional automatic sending, and typed fallback.
Speech engines and AI responses are fixtures: no microphone or external providers.
"""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]/'dist'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for width in (390,1280):
  page=b.new_page(viewport={'width':width,'height':844},service_workers='block')
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u.startswith('https://nox.devs.surf/'):
    if r.request.is_navigation_request() and r.request.frame.parent_frame:return r.fulfill(body='')
    path=u.split('?',1)[0].removeprefix('https://nox.devs.surf/') or 'index.html'
    if path=='api/chat':return r.fulfill(json={'authenticated':True,'cloud':True,'version':'124'})
    f=root/path
    if f.is_file() and f.resolve().is_relative_to(root):return r.fulfill(path=f)
   return r.abort()
  page.route('**/*',route)
  page.add_init_script("""(()=>{
   window.ears=[];window.played=[];window.cancelledSpeech=0;
   class FakeEar{constructor(){ears.push(this)}start(){this.started=true}abort(){this.aborted=true;if(this.onend)this.onend()}}
   Object.defineProperty(window,'SpeechRecognition',{value:FakeEar,writable:true,configurable:true})
   Object.defineProperty(window,'webkitSpeechRecognition',{value:undefined,writable:true,configurable:true})
   Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],addEventListener(){},speak(u){played.push(u)},cancel(){cancelledSpeech++},pause(){},resume(){}},writable:true,configurable:true})
   Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}},writable:true,configurable:true})
   window.sayFixture=(t,final=true,i=ears.length-1)=>{let row=[{transcript:t}];row.isFinal=final;ears[i].onresult({results:[row]})}
  })()""")
  page.goto('https://nox.devs.surf/')
  page.evaluate("""()=>{cloudAccess=true;cloudConsent=true;cloudMode=true;select24('storm',false);document.querySelectorAll('dialog[open]').forEach(d=>d.close());
   window.modelRequests=[];const original=fetch,enc=new TextEncoder()
   window.fetch=(url,opts)=>{
    if(url!=='/api/chat'||opts?.method!=='POST'||opts.headers?.['x-nox-session-action'])return original(url,opts)
    modelRequests.push(JSON.parse(opts.body))
    const stream=new ReadableStream({start(c){for(const e of [{type:'provider',name:'Fixture',model:'demo'},{type:'chunk',text:'Verified fixture answer.'},{type:'done'}])c.enqueue(enc.encode(JSON.stringify(e)+'\\n'));c.close()}})
    return Promise.resolve(new Response(stream,{headers:{'content-type':'application/x-ndjson'}}))
   }
  }""")
  page.locator('#q').fill('Describe the fixture response.');page.locator('#q').press('Enter')
  expect(page.locator('#stop')).to_be_hidden(timeout=5000)
  assert page.evaluate('modelRequests.length')==1
  page.locator('#voiceOpen').click()
  d=page.locator('#voice');expect(d).to_be_visible()
  expect(d.locator('#autoSend125')).not_to_be_checked()
  d.locator('#listen').click();expect(d.locator('#voiceState')).to_have_text('Listening…')
  page.evaluate("sayFixture('partial transcript',false)");expect(d.locator('#transcript')).to_have_text('partial transcript')
  expect(d.locator('#sendVoice125')).to_be_disabled()
  page.evaluate("sayFixture('synthetic voice turn')")
  expect(d.locator('#voiceDraft125')).to_have_value('synthetic voice turn')
  expect(d.locator('#sendVoice125')).to_be_enabled()
  assert page.evaluate('ears[0].aborted && modelRequests.length===1')
  # Late results from the released recognition instance cannot send or replace text.
  page.evaluate("sayFixture('stale result',true,0)")
  expect(d.locator('#voiceDraft125')).to_have_value('synthetic voice turn')
  d.locator('#voiceDraft125').fill('Edited synthetic voice turn.')
  d.locator('#handsFree46').uncheck()
  d.locator('#sendVoice125').click()
  expect(d.locator('#voiceState')).to_have_text('Speaking…')
  assert page.evaluate('modelRequests.length')==2
  assert page.evaluate("active.at(-2).content")== 'Edited synthetic voice turn.'
  page.evaluate('played.at(-1).onend()')
  expect(d.locator('#voiceState')).to_contain_text('Ready for another turn')
  # Optional auto-send applies only to future recognized speech, after explicit opt-in.
  d.locator('#autoSend125').check();d.locator('#retryMic125').click()
  page.evaluate("sayFixture('Another explicit automatic voice turn.')")
  expect(d.locator('#voiceState')).to_have_text('Speaking…')
  assert page.evaluate('modelRequests.length')==3
  # Interrupt releases prior playback; stale onend must not restart mic twice.
  d.locator('#interrupt46').click();expect(d.locator('#voiceState')).to_have_text('Listening…')
  before=page.evaluate('ears.length')
  page.evaluate('played.at(-1).onend()')
  assert page.evaluate('ears.length')==before
  d.locator('#mute51').click()
  expect(d.locator('#voiceState')).to_contain_text('Microphone muted')
  expect(d.locator('#retryMic125')).to_be_disabled()
  page.evaluate("sayFixture('stale muted',true)")
  assert page.evaluate('modelRequests.length')==3
  d.locator('#voiceDraft125').fill('Unsent typed turn.')
  d.locator('#quiet').click();expect(d.locator('#voiceDraft125')).to_have_value('Unsent typed turn.')
  expect(d.locator('#autoSend125')).not_to_be_checked()
  d.locator('#listen').click();expect(d.locator('#voiceDraft125')).to_have_value('Unsent typed turn.')
  d.locator('.close').click();expect(d).not_to_be_visible()
  assert page.evaluate('modelRequests.length')==3
  # Denial transitions to a useful editable fallback and doesn't send anything.
  page.locator('#voiceOpen').click();d.locator('#listen').click()
  page.evaluate("ears.at(-1).onerror({error:'not-allowed'})")
  expect(d.locator('#voiceState')).to_contain_text('Microphone access was denied.')
  expect(d.locator('#voiceDraft125')).to_be_enabled()
  expect(d.locator('#retryMic125')).to_be_enabled()
  assert page.evaluate('modelRequests.length')==3
  d.locator('.close').click();expect(d).not_to_be_visible()
  # No recognition or synthesis: typed turn remains useful without microphones.
  page.evaluate("SpeechRecognition=undefined;speechSynthesis=undefined;SpeechSynthesisUtterance=undefined")
  page.locator('#voiceOpen').click()
  d.locator('#listen').click()
  expect(d.locator('#voiceState')).to_contain_text('Speech recognition is unavailable')
  expect(d.locator('#voiceDraft125')).to_have_value('')
  expect(d.locator('#autoSend125')).not_to_be_checked()
  d.locator('#voiceDraft125').fill('Typed fallback turn.')
  d.locator('#sendVoice125').click()
  expect(d.locator('#voiceState')).to_contain_text('Speech playback is unavailable')
  assert page.evaluate('modelRequests.length')==4
  assert page.evaluate('active.at(-2).content')=='Typed fallback turn.'
  expect(d.locator('#voiceDraft125')).to_have_value('')
  assert not [e for e in errors if 'Service worker is disabled' not in e],errors
  print(width,'PASS review/edit before send, opt-in automatic send, interruption/mute stale callbacks, unsent preservation, unsupported typed fallback, no provider or microphone calls')
  page.close()
 b.close()
