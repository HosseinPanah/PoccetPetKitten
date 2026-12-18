import {spawn} from 'node:child_process';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {serve} from '../tools/serve.mjs';
const edge=process.env.EDGE_PATH||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
if(!existsSync(edge))throw Error('Set EDGE_PATH to a Chromium browser executable.');
const dir=await mkdtemp(join(process.cwd(),'.petkitten-test-'));let browser,ws,server;
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function waitFor(fn,timeout=12000){let end=Date.now()+timeout,last;while(Date.now()<end){try{let v=await fn();if(v)return v}catch(e){last=e}await delay(100)}throw Error('Timed out: '+(last?.message||fn.toString()))}
try{
 server=serve(0);await new Promise(r=>server.listening?r():server.once('listening',r));let port=server.address().port;
 browser=spawn(edge,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{windowsHide:true,stdio:['ignore','ignore','pipe']});
 let log='';browser.stderr.on('data',d=>log+=d);browser.on('exit',code=>{if(code)console.error('Browser exited',code,log.slice(-1500))});
 let active=await waitFor(async()=>{let s=await readFile(join(dir,'DevToolsActivePort'),'utf8');return s.split('\n')[0]});
 let pages=await (await fetch('http://127.0.0.1:'+active+'/json/list')).json();let page=pages.find(p=>p.type==='page');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let seq=0,pending=new Map(),errors=[];
 ws.onmessage=e=>{let m=JSON.parse(e.data);if(m.id){let p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result)}}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description||''))};
 function send(method,params={}){return new Promise((resolve,reject)=>{let id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}))})}
 async function evaluate(expression){let r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 const click=sel=>evaluate('document.querySelector('+JSON.stringify(sel)+').click()');
 const has=sel=>evaluate('!!document.querySelector('+JSON.stringify(sel)+')');
 await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'http://127.0.0.1:'+port+'/'});
 await waitFor(()=>has('[data-act=start]'));await click('[data-act=start]');
 await waitFor(()=>has('#adopt-form'));await evaluate("document.querySelector('#cat-input').value='میشا';document.querySelector('#gender').value='Male';document.querySelector('#adopt-form').requestSubmit()");
 await waitFor(()=>evaluate("document.querySelector('#pet-name').textContent==='میشا'"));
 await waitFor(()=>evaluate("navigator.serviceWorker.ready.then(()=>true)"));
 for(let [panel,act] of [['food','feed'],['water','water'],['toilet','litter'],['bed','sleep'],['bed','wake'],['play','play'],['pet','pet']]){
  await click('[data-panel='+panel+']');await waitFor(()=>has('[data-act='+act+']'));await click('[data-act='+act+']');
  if(await evaluate("document.querySelector('#modal').open"))await click('#close');
 }
 await click('#journal');await waitFor(()=>has('.journal-list'));await click('#close');
 await delay(3100);
 if(process.env.SCREENSHOT_PATH){let shot=await send('Page.captureScreenshot',{format:'png'});await writeFile(process.env.SCREENSHOT_PATH,Buffer.from(shot.data,'base64'))}
 await send('Page.reload');await waitFor(()=>evaluate("document.querySelector('#pet-name')?.textContent==='میشا'"));
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await send('Emulation.setTouchEmulationEnabled',{enabled:true});
 assert.equal(await evaluate('document.documentElement.scrollWidth<=window.innerWidth'),true);
 await click('[data-panel=water]');await waitFor(()=>has('[data-act=water]'));await click('#close');
 await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await send('Page.reload');await waitFor(()=>evaluate("document.querySelector('#pet-name')?.textContent==='میشا'"));
 await click('[data-panel=food]');await waitFor(()=>has('[data-act=feed]'));await click('#close');
 await send('Network.emulateNetworkConditions',{offline:false,latency:0,downloadThroughput:-1,uploadThroughput:-1});
 await evaluate("(async()=>{let st=await import('./src/storage.js'),sim=await import('./src/simulation.js'),d=await st.load(),c=d.cats[d.active],shift=120*3600000;for(let k of ['born','processed','saved'])c[k]-=shift;sim.advance(c,Date.now());await st.save(d);let f=new File([JSON.stringify(d)],'backup.json');await st.importFile(f);try{await st.importFile(new File(['{}'],'bad.json'));throw Error('Invalid import accepted')}catch(e){if(e.message==='Invalid import accepted')throw e}return !!c.dead})()");
 await send('Page.reload');await waitFor(()=>has('[data-act=new]'));await click('[data-act=new]');
 await waitFor(()=>has('#adopt-form'));await evaluate("document.querySelector('#cat-input').value='Milo';document.querySelector('#adopt-form').requestSubmit()");
 await waitFor(()=>evaluate("document.querySelector('#pet-name').textContent==='Milo'"));
 await click('#journal');await evaluate("document.querySelector('#journal-cat').value='0';document.querySelector('#journal-cat').dispatchEvent(new Event('change',{bubbles:true}))");
 await click('#close');assert.equal(await evaluate("document.querySelector('#pet-name').textContent"),'Milo');
 assert.deepEqual(errors,[]);console.log('Browser smoke passed: adoption, care, journal, reload, mobile, offline, memorial and backup validation.');
}finally{
 ws?.close();browser?.kill();server?.close();await delay(500);await rm(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200}).catch(()=>{});
}



