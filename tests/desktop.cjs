'use strict';
const {app,BrowserWindow,webContents,nativeImage,clipboard}=require('electron');const assert=require('node:assert/strict');const http=require('node:http');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'zero-test-'));app.setPath('userData',profile);
const fixture=fs.readFileSync(path.join(__dirname,'../demo/index.html'));const advanced=fs.readFileSync(path.join(__dirname,'../demo/advanced.html'));const frameFixture=fs.readFileSync(path.join(__dirname,'../demo/advanced-frame.html'));const securityLab=fs.readFileSync(path.join(__dirname,'../demo/zero-security-lab.html'));const server=http.createServer((req,res)=>{
 if(req.url==='/network-redirect'){res.writeHead(302,{Location:'/network-data?secret=fixture-secret-592'});res.end();return;}
 if(req.url?.startsWith('/network-data')){res.writeHead(200,{'Content-Type':'application/json','X-API-Key':'fixture-secret-592','Set-Cookie':'dummy=fixture-secret-592; HttpOnly; SameSite=Lax; Path=/'});res.end('{"fixture":"fixture-secret-592"}');return;}
 if(req.url==='/network-error'){req.socket.destroy();return;}
 if(req.url==='/network-large'){res.writeHead(200,{'Content-Type':'text/plain'});res.end('x'.repeat(128*1024));return;}
 if(req.url==='/network-delay'){setTimeout(()=>{res.writeHead(200,{'Content-Type':'text/plain'});res.end('delayed');},120);return;}
 if(req.url==='/zero-security-lab.html'){res.writeHead(200,{'Content-Type':'text/html','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'",'Referrer-Policy':'no-referrer','Set-Cookie':'lab=fixture-secret-592; HttpOnly; SameSite=Lax; Path=/'});res.end(securityLab);return;}
 res.setHeader('Content-Type','text/html');res.end(req.url==='/frame.html'?'<button>Frame button</button>':req.url==='/advanced'?advanced:req.url==='/advanced-frame.html'?frameFixture:fixture);});
const delay=ms=>new Promise(r=>setTimeout(r,ms));async function until(fn){for(let i=0;i<100;i++){const v=await fn();if(v)return v;await delay(100);}throw Error('Timed out waiting for desktop state');}
let diagnosticPage,diagnosticWindow;
async function diagnostics(){if(!diagnosticPage||diagnosticPage.isDestroyed()||diagnosticPage.isCrashed())return;const dir=path.join(process.cwd(),'test-diagnostics');fs.mkdirSync(dir,{recursive:true});if(await diagnosticPage.executeJavaScript('document.title==="Zero advanced local fixture"')){fs.writeFileSync(path.join(dir,'advanced-page.png'),(await diagnosticPage.capturePage()).toPNG());fs.writeFileSync(path.join(dir,'advanced-state.json'),JSON.stringify(await diagnosticPage.executeJavaScript('({scrollY,edit:document.querySelector("#edit")?.innerHTML,key:document.querySelector("#key-result")?.textContent,title:document.title})'),null,2));return;}const data=await diagnosticPage.executeJavaScript(`(()=>{const b=document.getElementById('submit');const r=b.getBoundingClientRect();return {events:window.pointerTrace,result:document.getElementById('result').textContent,rect:r.toJSON(),hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML,viewport:{width:innerWidth,height:innerHeight,dpr:devicePixelRatio},focused:document.hasFocus()}})()`);data.bounds=diagnosticWindow.contentView.children.map(v=>v.getBounds());data.windowFocused=diagnosticWindow.isFocused();data.windowVisible=diagnosticWindow.isVisible();data.pageFocused=diagnosticPage.isFocused();data.uiPointerTrace=await diagnosticWindow.webContents.executeJavaScript('window.uiPointerTrace||[]');console.log('SUBMIT_DIAGNOSTICS',JSON.stringify(data));fs.writeFileSync(path.join(dir,'submit.json'),JSON.stringify(data,null,2));fs.writeFileSync(path.join(dir,'page.png'),(await diagnosticPage.capturePage()).toPNG());}
async function physicalProbe(){
  if(!diagnosticPage||diagnosticPage.isDestroyed()||diagnosticPage.isCrashed()||!diagnosticWindow)return;
  const {execFile}=require('node:child_process');
  const {promisify}=require('node:util');
  const execute=promisify(execFile);
  const view=diagnosticWindow.contentView.children.find(v=>v.webContents===diagnosticPage);
  if(!view)return;
  const rect=await diagnosticPage.executeJavaScript('document.getElementById("submit").getBoundingClientRect().toJSON()');
  const b=diagnosticWindow.getContentBounds(),v=view.getBounds();
  const x=Math.round(b.x+v.x+rect.x+rect.width/2),y=Math.round(b.y+v.y+rect.y+rect.height/2);
  // Diagnostic only, AFTER the application's original assertion failed. Never turn failure into a pass.
  await execute('xdotool',['mousemove','--sync',String(x),String(y),'click','1'],{timeout:3000});
  try{await until(()=>diagnosticPage.executeJavaScript('document.getElementById("result").textContent==="Submitted"'));}catch{}
  const data=await diagnosticPage.executeJavaScript('({events:window.pointerTrace,result:document.getElementById("result").textContent})');
  console.log('PHYSICAL_POINTER_DIAGNOSTICS',JSON.stringify({x,y,...data}));
  fs.writeFileSync(path.join(process.cwd(),'test-diagnostics','physical-pointer.json'),JSON.stringify({x,y,...data},null,2));
}

// Phase 7.1: real child Electron processes share or isolate profiles.
async function profileRegression(url){
 const {spawn}=require('node:child_process');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zero-profile-regression-'));
 const shared=path.join(root,'shared'),independent=path.join(root,'independent');
 fs.mkdirSync(shared);fs.mkdirSync(independent);
 const file=path.join(shared,'zero-extensions.json');
 const catalog=require('../src/core/extensions/catalog.cjs').catalog();
 const legacy=JSON.stringify([{manifest:{...catalog[0],description:'Historical bundled definition'},source:'bundled',enabled:true},{manifest:catalog[1],source:'bundled',enabled:true}]);
 fs.writeFileSync(file,legacy);
 const children=[];
 function launch(profile,mode){
  const child=spawn(process.execPath,[path.join(__dirname,'profile-probe.cjs'),profile,mode,url],{stdio:['ignore','pipe','pipe']});
  let stdout='',stderr='';child.stdout.on('data',b=>{stdout=(stdout+b).slice(-65536);});child.stderr.on('data',b=>{stderr=(stderr+b).slice(-65536);});
  const done=new Promise(resolve=>{child.once('error',e=>resolve({error:e}));child.once('exit',(code,signal)=>resolve({code,signal}));});
  const entry={child,done,output:()=>stdout+'\nSTDERR:\n'+stderr,ready:()=>stdout.split('\n').some(line=>{if(!line.startsWith('PROFILE_EVENT '))return false;try{return JSON.parse(line.slice(14)).event==='ready';}catch{return false;}})};children.push(entry);return entry;
 }
 async function bounded(p,condition,ms){let timer;try{return await Promise.race([condition,p.done.then(result=>{throw Error('Child exited before readiness: '+JSON.stringify(result)+'\n'+p.output());}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Child readiness deadline\n'+p.output())),ms);})]);}finally{clearTimeout(timer);}}
 async function finished(p){let timer;try{const result=await Promise.race([p.done,new Promise(resolve=>{timer=setTimeout(()=>resolve({timeout:true}),45000);})]);assert.equal(result.code,0,JSON.stringify(result)+' '+p.output());}finally{clearTimeout(timer);}}
 async function ready(p){let stopped=false;try{await bounded(p,(async()=>{while(!stopped){if(p.ready())return;await delay(100);}})(),60000);}finally{stopped=true;}}
 try{
  const primary=launch(shared,'primary');
  await ready(primary);
  assert.equal(fs.readFileSync(file+'.phase6.bak','utf8'),legacy);
  const snapshot=fs.readFileSync(file,'utf8'),layoutFile=path.join(shared,'zero-layout.json'),layoutSnapshot=fs.readFileSync(layoutFile,'utf8');
  const secondary=launch(shared,'secondary');await finished(secondary);
  assert.equal(fs.readFileSync(file,'utf8'),snapshot);assert.equal(fs.readFileSync(layoutFile,'utf8'),layoutSnapshot);
  const separate=launch(independent,'independent');await finished(separate);assert(separate.output().includes('PROFILE_INDEPENDENT_VERIFIED'));
  fs.writeFileSync(path.join(shared,'finish-probe'),'done');await finished(primary);
  const restart=launch(shared,'restart');await finished(restart);assert(restart.output().includes('PROFILE_RESTART_VERIFIED'));assert(restart.output().includes('PHASE8_PROFILE_LAYOUT_RESTART_VERIFIED'));
  console.log('PHASE7_PROFILE_REGRESSION migration quarantine recovery secondary exit independent profile restart verified');
 }catch(e){for(const p of children)console.error('PROFILE_CHILD_DIAGNOSTIC',p.output());throw e;}finally{for(const p of children)if(p.child.exitCode===null&&p.child.signalCode===null)p.child.kill('SIGKILL');await Promise.all(children.map(p=>p.done));fs.rmSync(root,{recursive:true,force:true});}
}

let testTeardownReady=false;
app.on('before-quit',e=>{if(!testTeardownReady)e.preventDefault();});
const watchdog=setTimeout(()=>{console.error('Desktop watchdog timed out');app.exit(1);},300000);
async function main(){await new Promise(r=>server.listen(0,'127.0.0.1',r));require('../src/main.cjs').authorizeFixture('http://127.0.0.1:'+server.address().port);await app.whenReady();const w=await until(()=>BrowserWindow.getAllWindows()[0]);await until(()=>w.webContents.executeJavaScript('Boolean(window.zero && document.querySelector("#tabs button"))').catch(()=>false));
assert(await w.webContents.executeJavaScript('Boolean(document.querySelector("[data-renderer=react]")&&!document.querySelector(".xterm")&&!document.querySelector(".activity"))'),'Fresh installation must be browser first');
const ui=async script=>{try{return await w.webContents.executeJavaScript(script);}catch(e){console.error('DESKTOP_UI_FAILURE',script.slice(0,180),e.message);throw e;}};
const {execFileSync}=require('node:child_process');
const nativeKey=(...keys)=>execFileSync('xdotool',['key',...keys],{timeout:3000});
const focusTerminal=async()=>{
  w.focus();w.webContents.focus();
  const rect=await ui('document.querySelector("#terminal").getBoundingClientRect().toJSON()');
  const b=w.getContentBounds();
  execFileSync('xdotool',['mousemove',String(Math.round(b.x+rect.x+30)),String(Math.round(b.y+rect.y+20)),'click','1'],{timeout:3000});
  await ui('document.querySelector("#terminal textarea").focus()');
  await until(()=>w.webContents.isFocused()&&ui('document.activeElement===document.querySelector("#terminal textarea")'));
};
async function screenshot(name){
  fs.mkdirSync('test-diagnostics',{recursive:true});
  if(process.env.CI)execFileSync('scrot',['-o','-u',path.resolve('test-diagnostics',name+'.png')],{timeout:5000});
  else fs.writeFileSync(path.join('test-diagnostics',name+'.png'),(await w.webContents.capturePage()).toPNG());
}
async function viewMatches(){
  const rect=await ui('(()=>{const r=document.getElementById("viewport").getBoundingClientRect();return {x:Math.floor(r.x),y:Math.floor(r.y),width:Math.floor(r.width),height:Math.floor(r.height)}})()');
  const view=w.contentView.children.find(v=>v.webContents===page);
  return view&&JSON.stringify(view.getBounds())===JSON.stringify(rect);
}
const run=line=>w.webContents.executeJavaScript('window.zero.command('+JSON.stringify(line)+')');const ok=async line=>{const r=await run(line);assert.equal(r.ok,true,JSON.stringify(r));return r.data;};const url='http://127.0.0.1:'+server.address().port;
await until(()=>ui('Boolean(document.querySelector(".onboarding-banner"))'));
await screenshot('zero-phase8-new-tab');await screenshot('zero-phase75-first-run');
await ui('Array.from(document.querySelectorAll(".onboarding-banner button")).find(b=>b.textContent==="Dismiss").click()');
await until(()=>ui('!document.querySelector(".onboarding-banner")'));assert.equal((await ui('window.zero.getSettings()')).onboardingDismissed,true);
await ui('document.querySelector("#toggle-inspector").click()');await until(()=>ui('Boolean(document.querySelector(".activity"))'));await ui('document.querySelector("#toggle-terminal").click()');await until(()=>ui('Boolean(document.querySelector(".xterm"))'));await ui('Array.from(document.querySelectorAll("button")).find(b=>b.title==="Expand workspace").click()');await ui('document.querySelector("[title=Help]").click()');await until(()=>ui('Boolean(document.querySelector(".help-workspace")&&document.querySelector(".help-steps li"))'));
await screenshot('zero-phase75-help');
await ui(`(()=>{const f=document.querySelector('#command-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(f,'data.read');f.dispatchEvent(new Event('input',{bubbles:true}));})()`);await until(()=>ui('document.querySelectorAll(".help-group article").length>0&&Array.from(document.querySelectorAll(".help-group article")).every(e=>e.textContent.includes("data.read"))'));
const registrySpecs=await ui('window.zero.getCommands()');for(const name of ['page info','page scan','element list','extract table','data list','data preview','extension list'])assert(registrySpecs.some(c=>c.name===name&&c.min===0),name);
await ui('Array.from(document.querySelectorAll(".help-workspace button")).find(b=>b.textContent==="Open local demo").click()');await until(async()=> (await run('page title')).data==='Bowl onboarding demo');
assert((await ok('extract table')).length>0);assert.equal((await ok('network status')).mode,'stopped');
console.log('PHASE7_ONBOARDING_REGRESSION first run, persisted dismissal, reopened help, registry examples and local demo verified');
await ok('open '+url);assert.equal(await ok('page title'),'Zero local demo');const page=await until(()=>webContents.getAllWebContents().find(c=>c.getURL().startsWith(url)));assert.equal(await page.executeJavaScript('typeof require'),'undefined');assert.equal(await page.executeJavaScript('typeof window.zero'),'undefined');const prefs=page.getLastWebPreferences();assert.equal(prefs.sandbox,true);assert.equal(prefs.nodeIntegration,false);assert.equal(prefs.contextIsolation,true);assert.equal(prefs.webSecurity,true);
const outsider=new BrowserWindow({show:false,webPreferences:{preload:path.join(__dirname,'unauthorized-preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}});await outsider.loadURL('data:text/html,<title>IPC negative test</title>');assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorized()'),/Untrusted IPC sender/);assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedSettings()'),/Untrusted IPC sender/);assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedClipboard()'),/Untrusted IPC sender/);assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedWorkflowLibrary()'),/Untrusted IPC sender/);assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedNetwork()'),/Untrusted IPC sender/);assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedSecurity()'),/Untrusted IPC sender/);assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedExtension()'),/Untrusted IPC sender/);const exactBrowserContext=await ui('window.zero.getState().then(s=>({tabId:s.active,documentId:s.tabs.find(t=>t.id===s.active).document}))');assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedPrint('+JSON.stringify(exactBrowserContext)+')'),/Main window required/);assert.match(await outsider.webContents.executeJavaScript('window.attemptUnauthorizedSiteReset('+JSON.stringify(exactBrowserContext)+')'),/Main window required/);outsider.destroy();
diagnosticPage=page;diagnosticWindow=w;
await w.webContents.executeJavaScript(`window.uiPointerTrace=[];for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>window.uiPointerTrace.push({type,x:e.clientX,y:e.clientY,target:e.target.id||e.target.tagName}),true)`);
w.show();w.focus();page.focus();await until(()=>w.isFocused()&&page.isFocused());await until(viewMatches);
page.on('before-mouse-event',(_event,input)=>console.log('NATIVE_MOUSE',JSON.stringify(input)));
const first=(await ok('page scan')).elements;assert(first.some(r=>r.name==='Name'));assert.equal((await run('click "Duplicate"')).code,'AMBIGUOUS');const pending=run('wait "Disabled"');await until(async()=> (await run('page title')).code==='BUSY');assert.equal((await ok('stop')).requested,true);assert.equal((await pending).code,'CANCELLED');await ok('element highlight '+first.find(r=>r.name==='Name').id);await ok('fill "Name" "Example User"');assert.equal(await page.executeJavaScript('document.getElementById("name").value'),'Example User');await ok('click "Submit"');try{await until(async()=>await page.executeJavaScript('document.getElementById("result").textContent')==='Submitted');}finally{await diagnostics();}assert.equal(await page.executeJavaScript('document.getElementById("result").textContent'),'Submitted');assert(await page.executeJavaScript('window.pointerTrace.some(e=>e.type==="click"&&e.target==="submit"&&e.trusted)'),'Submit must receive a trusted native click');
await ok('clear "Name"');assert.equal(await page.executeJavaScript('document.getElementById("name").value'),'');
await ok('check "Remember me"');await until(()=>page.executeJavaScript('document.getElementById("remember").checked'));await ok('uncheck "Remember me"');assert.equal(await page.executeJavaScript('document.getElementById("remember").checked'),false);
await ok('double-click "Double target"');
await until(()=>page.executeJavaScript('document.getElementById("double").dataset.done==="yes"'));
assert(await page.executeJavaScript('window.pointerTrace.some(e=>e.type==="dblclick"&&e.target==="double"&&e.trusted&&e.detail===2)'),'Double-click must be a trusted dblclick event');
await ok('focus "Name"');
assert.equal(await page.executeJavaScript('document.activeElement.id'),'name','Focus must reach the named field');
await ok('hover "Hover target"');
await until(()=>page.executeJavaScript('document.getElementById("hover").dataset.done==="yes"'));
console.log('Native focus, hover and double-click verified');
assert.equal((await run('click "Disabled"')).code,'UNAVAILABLE');assert.equal((await run('fill "Read only" "Change"')).code,'UNAVAILABLE');
const hidden=first.find(row=>row.tag==='button'&&!row.visible);
assert(hidden,'Hidden button must be represented as invisible');
assert.equal((await run('click '+hidden.id)).code,'UNAVAILABLE');
assert.equal((await run('fill "Password" "blocked"')).code,'UNAVAILABLE');
const second=(await ok('page scan')).elements;assert.notEqual(first[0].id,second[0].id);assert.equal((await run('click '+first[0].id)).code,'STALE');await ok('click "Insert element"');const third=(await ok('page scan')).elements;assert(third.some(r=>r.name==='Dynamic'));await ok('click "Dynamic"');assert.equal((await run('click '+third.find(r=>r.name==='Dynamic').id)).ok,false);assert((await ok('extract text')).includes('Submitted'));assert((await ok('extract table')).length>0);
// Exercise actual renderer snapshots, not only direct IPC result objects.
await w.webContents.executeJavaScript('document.querySelector("#inspector button[data-command]").click()');
await until(()=>w.webContents.executeJavaScript('document.querySelectorAll("#elements code").length>0'));
// Actual UI filters, native terminal completion and cancellation.
await ui(`(()=>{const field=document.querySelector('#element-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'Name');field.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await until(()=>ui('document.querySelectorAll("#elements article").length===1'));
assert.match(await ui('document.querySelector("#elements article strong").textContent'),/Name/);
await ui(`(()=>{const field=document.querySelector('#element-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(field,'');field.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await until(()=>ui('document.querySelectorAll("#elements article").length>1'));
// Phase 16 uses the real guest and existing IPC boundary.
const inspected=(await ok('dom find #submit')).rows[0];
assert.equal(inspected.tag,'button');
const control16=await ok("dom control "+inspected.ref);assert(control16.actions.includes("click"));assert.equal((await ok("element info "+control16.id)).tag,"button");
// Exercise the native page input path, with no page listener used by the picker.
await page.executeJavaScript('window.pickerEffects=0;document.querySelector("#submit").addEventListener("click",()=>window.pickerEffects++,{once:true})');
const screen16=await page.executeJavaScript('document.querySelector("#submit").getBoundingClientRect().toJSON()');
const pos16={x:Math.round(screen16.x+screen16.width/2),y:Math.round(screen16.y+screen16.height/2)};
const before16=page.debugger.listenerCount('message');
const picking16=run('dom picker');
await until(()=>page.debugger.listenerCount('message')>before16);
await page.debugger.sendCommand('Page.getLayoutMetrics');
page.sendInputEvent({type:'mouseMove',...pos16});
// HOVER161
const view161=w.contentView.children.find(v=>v.webContents===page).getBounds();
const bounds161=w.getContentBounds();
execFileSync('xdotool',['mousemove',String(bounds161.x+view161.x+pos16.x),String(bounds161.y+view161.y+pos16.y)]);
const tip161=await until(()=>BrowserWindow.getAllWindows().find(win=>win.getTitle()==='Bowl picker'&&win.isVisible()));
await until(async()=> (await tip161.webContents.executeJavaScript('document.body.innerText')).includes('button#submit'));
assert.match(await tip161.webContents.executeJavaScript('document.body.innerText'),/button#submit/);
if(process.env.CI)execFileSync('scrot',['-o',path.resolve('test-diagnostics/bowl-phase161-tooltip.png')]);
await screenshot('bowl-phase16-pick');
for(const type of ['mouseDown','mouseUp'])page.sendInputEvent({type,button:'left',clickCount:1,...pos16});
const picked16=await picking16;
assert(picked16.ok,JSON.stringify(picked16));
assert.equal(picked16.data.rows[0].ref,inspected.ref);
assert(tip161.isDestroyed());
const escape161=run('dom picker');
await until(()=>page.debugger.listenerCount('message')>before16);
page.focus();page.sendInputEvent({type:'keyDown',keyCode:'Escape'});page.sendInputEvent({type:'keyUp',keyCode:'Escape'});
assert.equal((await escape161).code,'CANCELLED');
assert.equal(page.debugger.listenerCount('message'),before16);
const ax161=(await ok('dom accessibility '+inspected.ref)).details;
assert.equal(ax161.find(d=>d.key==='computedRole')?.value,'button');
assert.equal(ax161.find(d=>d.key==='computedName')?.value,'Submit');
assert.equal(await page.executeJavaScript('window.pickerEffects'),0);
assert.equal(page.debugger.listenerCount('message'),before16);
assert.equal((await ok('dom find "interactive:text~i=subMIT"')).rows[0].ref,inspected.ref);
assert.equal((await ok('dom find "visible:label=Name"')).rows[0].tag,'input');
assert.equal((await ok('dom find "//table"')).rows[0].tag,'table');
await page.executeJavaScript('(()=>{const holder=document.createElement("div");holder.id="roots16";for(const mode of ["open","closed"]){const host=document.createElement("aside"),root=host.attachShadow({mode});const child=document.createElement("span");child.id=mode+"16";root.append(child);holder.append(host)}document.body.append(holder)})()');
const inside16=(await ok('dom find #open16')).rows[0];
assert.equal((await ok('dom parent '+inside16.ref)).rows[0].tag,'#shadow-root');
assert.equal((await ok('dom find #closed16')).rows.length,0);
await page.executeJavaScript('document.querySelector("#roots16").remove()');
assert.equal((await run('dom inspect '+inside16.ref)).code,'STALE');
assert.equal((await ok('dom find #password')).rows.length,0);
assert.equal((await run('dom find "body:has(a)"')).code,'INVALID_ARGUMENTS');
assert.equal((await ok('dom parent '+inspected.ref)).rows[0].tag,'form');
assert((await ok('dom style '+inspected.ref)).details.some(x=>x.key==='display'));
assert((await ok('dom accessibility '+inspected.ref)).details.some(x=>x.value==='button'));
assert(!(JSON.stringify(await ok('dom html '+inspected.ref))).includes('onclick'));
await ok('dom highlight '+inspected.ref);await screenshot('bowl-phase161-highlight');await ok('dom highlight clear');
await ok('dom watch '+inspected.ref);
await page.executeJavaScript('document.querySelector("#submit").classList.toggle("measurement")');
assert(Number((await ok('dom changes')).details[1].value)>0);await ok('dom watch stop');
await page.executeJavaScript('document.querySelector("#submit").classList.toggle("measurement");document.body.appendChild(document.createElement("div")).id="discard16"');
const discard16=(await ok('dom find #discard16')).rows[0].ref;
await page.executeJavaScript('document.querySelector("#discard16").remove()');
assert.equal((await run('dom inspect '+discard16)).code,'STALE');
// Resolve outside the synthetic subtree. The 50k traversal cap deliberately excludes later siblings.
const measuredTable=(await ok('dom tables')).rows[0];assert.equal(measuredTable.tag,'table');
for(const size of [100,1000,10000,50000]){
 await page.executeJavaScript('(()=>{const host=document.createElement("div");host.id="size16";host.hidden=true;host.innerHTML="<span></span>".repeat('+size+');document.body.prepend(host)})()');
 const times={size};
 const measure=async(label,line)=>{const start=performance.now(),result=await ok(line);times[label]=performance.now()-start;times[label+'Bytes']=Buffer.byteLength(JSON.stringify(result));return result;};
 try{
  const top=await measure('initial','dom children');
  assert(top.rows.some(x=>x.tag==='html'));
  const host=(await measure('search','dom find #size16')).rows[0];
  assert.equal(host.children,size);
  const children=await measure('expand','dom children '+host.ref);
  assert.equal(children.rows.length,20);assert(children.more);
  await measure('select','dom inspect '+children.rows[0].ref);
  await measure('highlight','dom highlight '+inspected.ref);await ok('dom highlight clear');
  await measure('locator','dom selector '+inspected.ref);
  const dataPreview=await measure('data','dom data '+measuredTable.ref);assert.deepEqual(dataPreview.records,[['Demo','10']]);
  await ok('dom watch '+inspected.ref);
  await page.executeJavaScript('document.querySelector("#submit").classList.toggle("load-sample")');
  await measure('mutation','dom changes');await ok('dom watch stop');
  console.log('DOM_BENCH '+JSON.stringify(times));
 }finally{await page.executeJavaScript('document.getElementById("size16").remove()');}
}
await ui('document.querySelector("#explore-dom").click()');
const explore16='[aria-label="Explore document"]';
async function reveal16(selector,needle){
 console.log("Awaiting visible detail",selector,needle);
 await until(()=>ui('Array.from(document.querySelectorAll('+JSON.stringify(selector)+')).some(n=>n.textContent.includes('+JSON.stringify(needle)+'))'));
 await ui('new Promise(resolve=>{const el=Array.from(document.querySelectorAll('+JSON.stringify(selector)+')).find(n=>n.textContent.includes('+JSON.stringify(needle)+'));el.scrollIntoView({block:"center",behavior:"instant"});requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))})');
}
const button16=async name=>until(()=>ui('(()=>{const b=[...document.querySelectorAll(\''+explore16+' button\')].find(v=>!v.disabled&&v.textContent.trim().startsWith('+JSON.stringify(name)+'));if(!b)return false;b.click();return true})()'));
await button16('Find');await button16('▸ button Submit');await button16('selector');await button16('Preview');
await until(()=>ui('document.querySelector(\''+explore16+' pre\')?.textContent.includes("Submit")'));
await reveal16(explore16+' pre','Submit');
await screenshot('bowl-phase16-locator-preview');
await button16('style');await until(()=>ui('document.querySelector(\''+explore16+'\').textContent.includes("box-sizing")'));
await reveal16(explore16+' article > div','box-sizing');
await screenshot('bowl-phase16-style');
for(const [op,needle] of [['html','opening'],['accessibility','computedName'],['box','Margin']]){
 await button16(op);await reveal16(explore16+' article > div',needle);await screenshot('bowl-phase16-'+op);
}
await button16('watch');
await until(()=>ui('document.querySelector(\x27'+explore16+' [role=status]\x27).textContent.includes("Watching")'));
await page.executeJavaScript('document.querySelector("#submit").classList.toggle("observed")');
await reveal16(explore16+' [role=status]','attributes 1');
await screenshot('bowl-phase16-live');
await button16('Stop watching');
await page.executeJavaScript('document.querySelector("#submit").classList.toggle("observed")');
await until(()=>ui('!document.querySelector(\''+explore16+' [role=status]\').textContent'));
const setFind161=async q=>{
 await ui('(()=>{const field=document.querySelector(\'[aria-label="DOM query"]\');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(field,'+JSON.stringify(q)+');field.dispatchEvent(new Event("input",{bubbles:true}));})()');
 await button16('Find');
};
await page.executeJavaScript('(()=>{const div=document.createElement("section");div.id="cards161";div.innerHTML="<article><h3>North</h3><span>15</span></article><article><h3>South</h3><span>22</span></article>";document.body.prepend(div)})()');
assert.equal((await ok('dom find "#cards161 > article[2]"')).rows.length,1);
const card161=(await ok('dom find #cards161')).rows[0];
assert.equal((await ok('dom within '+card161.ref+' "article span"')).rows.length,2);
const preview161=await ok('dom data '+card161.ref);
assert.deepEqual(preview161.records,[['North','15'],['South','22']]);
await setFind161('#cards161');await button16('▸ section');await button16('Tree');
await reveal16('[role=treeitem]','article');await screenshot('bowl-phase161-tree');
await button16('watch');
await until(()=>ui('document.querySelector(\''+explore16+' [role=status]\').textContent.includes("Watching")'));
await page.executeJavaScript('(()=>{const region=document.querySelector("#cards161");for(let i=0;i<200;i++)region.className="row"+i;region.appendChild(document.createElement("aside")).textContent="New item"})()');
await reveal16('[role=treeitem]','New item');await screenshot('bowl-phase161-updates');
await button16('Stop watching');
await until(()=>ui('!document.querySelector(\''+explore16+' [role=status]\').textContent'));
assert.equal((await run('dom dataset '+card161.ref+' 0 bad "[]"')).code,'STALE');
await button16('Data');await reveal16('[aria-label="Data preview"] table','South');await screenshot('bowl-phase161-repeated');
await setFind161('table');await button16('▸ table');await button16('Data');
await reveal16('[aria-label="Data preview"] table','Demo');await screenshot('bowl-phase161-table');
await page.executeJavaScript('document.querySelector("#cards161").remove()');
await setFind161('#submit');await button16('▸ button Submit');await button16('selector');await button16('Add to Workflow');
await reveal16('[aria-label="Add to Workflow"]','identity verified');
await screenshot('bowl-phase161-insert');
await button16('Insert into editor');
await until(()=>ui('document.querySelector(".workflow-editor")?.value.includes("Inspected controls")'));
const draft161=JSON.parse(await ui('document.querySelector(".workflow-editor").value'));
assert.equal(draft161.steps[0].action,'locate');assert.equal(draft161.steps[0].target.id,'submit');
await ui('document.querySelector(".workflow-editor").scrollIntoView({block:"center"})');await screenshot('bowl-phase161-editor');
// Exercise the rendered component with real library, DOM IPC and browser compiler.
const started17=performance.now();
const studio17=async (selector)=>until(()=>ui('!!document.querySelector('+JSON.stringify(selector)+')'));
const click17=async name=>until(()=>ui('(()=>{const el=Array.from(document.querySelectorAll(".workflow-workspace button")).find(b=>b.textContent.trim()==='+JSON.stringify(name)+'&&!b.disabled);if(el)el.click();return !!el})()'));
const shot17=async (name,selector='.studio-layout')=>{
 await studio17(selector);await ui('new Promise(done=>{document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center"});requestAnimationFrame(()=>requestAnimationFrame(()=>done(true)))})');await screenshot('bowl-phase17-'+name);
};
await studio17('[data-vertex="steps.0"]');
console.log('STUDIO_MOUNTED_AFTER_INSERT_MS',performance.now()-started17);
await shot17('locator');
// Preserve the first unsaved insertion while adding a separate reviewed interaction.
await ui('window.zero.layout({action:"tool",tool:"browser"})');
await studio17('#explore-dom');
await ui('document.querySelector("#explore-dom").click()');
await studio17('[aria-label="DOM query"]');
await until(()=>ui('document.querySelector(\'[aria-label="Explore document"]\')?.textContent.includes("html")'));
await setFind161('#submit');await button16('▸ button Submit');await button16('selector');await button16('Add to Workflow');
await reveal16('[aria-label="Add to Workflow"]','identity verified');
await ui(`(()=>{
 const dialog=document.querySelector('[aria-label="Add to Workflow"]');
 const control=Array.from(dialog.querySelectorAll('select')).find(s=>Array.from(s.options).some(o=>o.value==='click'));
 control.value='click';control.dispatchEvent(new Event('change',{bubbles:true}));
})()`);
await button16('Insert into editor');
await studio17('[data-vertex="steps.1"]');
const twice17=JSON.parse(await ui('document.querySelector(".workflow-editor").value'));
assert.deepEqual(twice17.steps[0],draft161.steps[0]);
assert.equal(twice17.steps[1].action,'click');
assert.equal(twice17.steps[1].target.id,'submit');
await shot17('interaction');
await click17('Undo insertion');
await until(()=>ui('JSON.parse(document.querySelector(".workflow-editor").value).steps.length===1'));
await click17('Blank workflow');await click17('Open editable copy');
await until(()=>ui('document.querySelector(".studio-board")?.textContent.includes("Add a node")'));
await shot17('blank');
const add17=async a=>ui('document.querySelector('+JSON.stringify('[data-add="'+a+'"]')+').click()');
await add17('if');await studio17('[data-vertex="steps.0.then.0"]');
await shot17('branches');
await add17('repeat');await studio17('[data-vertex="steps.1.steps.0"]');
await shot17('loop');
await click17('Undo');await until(()=>ui('!document.querySelector(\'[data-vertex="steps.1"]\')'));
await click17('Redo');await studio17('[data-vertex="steps.1.steps.0"]');
const drag17=await ui(`(()=>{
 const source=document.querySelector('[data-add="scan"]'),board=document.querySelector('.studio-board'),dataTransfer=new DataTransfer()
 for(const [el,action] of [[source,'dragstart'],[board,'dragover'],[board,'drop'],[source,'dragend']])el.dispatchEvent(new DragEvent(action,{dataTransfer,bubbles:true,cancelable:true}))
 return true
})()`);assert(drag17);
await studio17('[data-vertex="steps.2"]');
await ui('document.querySelector(".studio-vars").open=true');
await shot17('variables','.studio-vars');
await click17('Validate');await until(()=>ui('document.querySelector(".workflow-workspace").textContent.includes("Schema valid.")'));
await click17('JSON');
await shot17('json','.workflow-editor');
const source17=await ui('document.querySelector(".workflow-editor").value');
assert.equal(JSON.parse(source17).steps[2].action,'scan');
await ui(`(()=>{const el=document.querySelector(".workflow-editor");Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,'{');el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await until(()=>ui('document.querySelector(".workflow-workspace").textContent.includes("Invalid JSON")'));
await shot17('invalid-json','.workflow-editor');
await click17('Undo');await until(()=>ui('document.querySelector(".workflow-editor").value==='+JSON.stringify(source17)));
await click17('Visual');
await studio17('[data-vertex="steps.2"]');
await ui('Array.from(document.querySelectorAll(".studio aside details")).at(-1).open=true');
await shot17('templates','.studio aside details:last-child');
await click17('Blank workflow');await click17('Open editable copy');
await studio17('.studio aside input');
await ui(`(()=>{const el=document.querySelector('.studio aside input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'assert');el.dispatchEvent(new Event('input',{bubbles:true}));})()`);
await until(()=>ui('document.querySelectorAll("[data-add]").length===1'));
await ui(`document.querySelector('.studio aside input').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))`);
await studio17('[data-vertex="steps.0"]');
assert.equal(JSON.parse(await ui('document.querySelector(".workflow-editor").value')).steps[0].action,'assert');
await shot17('keyboard');
for(const size of [5,10,20,30,90]){
 const render=await ui(`(async()=>{
 const frame=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 const el=document.querySelector('.workflow-editor');
 const plan=JSON.parse(el.value);
 plan.steps=Array.from({length:${size}},()=>({action:'log'}));
 const text=JSON.stringify(plan);
 const start=performance.now();
 Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,text);
 el.dispatchEvent(new Event('input',{bubbles:true}));await frame();
 const board=document.querySelector('.studio-board'),load=performance.now()-start;
 const scroll=performance.now();board.scrollTo(0,board.scrollHeight);await frame();
 return {load,scroll:performance.now()-scroll,n:board.querySelectorAll('[data-vertex]').length}
 })()`);
 assert.equal(render.n,size);
 console.log('STUDIO_RENDER',JSON.stringify(render));
}
await click17('Blank workflow');await click17('Open editable copy');
console.log('STUDIO_INTERACTIONS_PASS');
await ui('window.zero.layout({action:"tool",tool:"browser"})');
await until(()=>ui('!!document.querySelector("#explore-dom")'));
await ui('document.querySelector(".inspector-mode button").click()');
await until(()=>ui('!!document.querySelector("#element-search")'));
await until(async()=>!(await ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active).busy)')));
await ui('window.terminalKeyTrace=[];document.addEventListener("keydown",e=>window.terminalKeyTrace.push({key:e.ctrlKey?e.key:"[key]",ctrl:e.ctrlKey,target:e.target.className}),true)');
const generationBeforeCompletion=await ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active).scanGeneration)');
await focusTerminal();
execFileSync('xdotool',['type','--clearmodifiers','page s'],{timeout:3000});
nativeKey('Tab','Return');
await until(()=>ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active).scanGeneration>'+generationBeforeCompletion+')'));
await until(()=>ui('document.querySelector("#element-count")?.textContent.includes("of")&&document.querySelectorAll("#elements code").length>0'));
await until(()=>ui('document.querySelector(".statusbar").textContent.includes("Completed: page scan")'));
// Scan generation advances before the native scan resolves. The status bar may
// still display the previous scan's completion, so wait for the actual lock.
await until(()=>ui('window.zero.getState().then(s=>{const t=s.tabs.find(t=>t.id===s.active);return t.scanGeneration>'+generationBeforeCompletion+'&&!t.busy;})'));
const cancelViaTerminal=run('wait "Disabled"');
await until(async()=> (await run('page title')).code==='BUSY');
await focusTerminal();nativeKey('ctrl+c');
const cancelled=await cancelViaTerminal;
console.log('TERMINAL_KEY_DIAGNOSTICS',JSON.stringify({keys:await ui('window.terminalKeyTrace'),status:await ui('document.querySelector(".statusbar").textContent')}));
assert.equal(cancelled.code,'CANCELLED','Native terminal Ctrl+C cancels pending operation');
await until(viewMatches);
const oldBounds=w.contentView.children.find(v=>v.webContents===page).getBounds();
await ui(`document.querySelector('[aria-label="Resize workspace"]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}))`);
await until(()=>{const b=w.contentView.children.find(v=>v.webContents===page).getBounds();return b.width<oldBounds.width;});
await until(viewMatches);
const oldHeight=w.contentView.children.find(v=>v.webContents===page).getBounds().height;
await ui(`document.querySelector('[aria-label="Resize terminal"]').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))`);
await until(()=>w.contentView.children.find(v=>v.webContents===page).getBounds().height<oldHeight);
await until(viewMatches);
await screenshot('zero-dark');
await ui(`document.querySelector('[title="Settings"]').click()`);
await until(()=>ui('Boolean(document.querySelector("[aria-label=Theme]"))'));
await until(()=>w.contentView.children.find(v=>v.webContents===page).getBounds().width===0);
await ui(`(()=>{const s=document.querySelector('[aria-label=Theme]');s.value='light';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
await ui('document.querySelector("[aria-label=Theme]").closest("form").requestSubmit()');
await until(()=>ui('document.documentElement.dataset.theme==="light"'));
assert.equal(JSON.parse(fs.readFileSync(path.join(profile,'zero-settings.json'),'utf8')).theme,'light');
await screenshot('zero-settings-light');
await ui('window.zero.layout({action:"tool",tool:"workflows"})');
await shot17('light');
await ui(`document.querySelector('[title="Browser"]').click()`);await until(viewMatches);
// Bounds alone do not prove the compositor has painted the restored page.
await until(async()=>{
  await screenshot('zero-light');
  if(!process.env.CI)return true;
  const capture=nativeImage.createFromPath(path.resolve('test-diagnostics','zero-light.png'));
  const {width,height}=capture.getSize(),bitmap=capture.toBitmap();
  const rect=w.contentView.children.find(v=>v.webContents===page).getBounds();
  // The controlled fixture has a white document; the local light shell is #F6F8FA.
  let white=0;
  for(const a of [.55,.7,.85])for(const b of [.55,.7,.85]){
    const x=Math.floor(rect.x+rect.width*a),y=Math.floor(rect.y+rect.height*b);
    if(x<0||y<0||x>=width||y>=height)continue;
    const i=(y*width+x)*4;
    if(bitmap[i]===255&&bitmap[i+1]===255&&bitmap[i+2]===255)white++;
  }
  return white>=3;
});
console.log('Restored browser surface visually verified in light theme');
await ui(`document.querySelector('[title="Settings"]').click()`);
await until(()=>ui('Boolean(document.querySelector("[aria-label=Theme]"))'));
await ui(`(()=>{const s=document.querySelector('[aria-label=Theme]');s.value='dark';s.dispatchEvent(new Event('change',{bubbles:true}));})()`);
await ui('document.querySelector("[aria-label=Theme]").closest("form").requestSubmit()');
await until(()=>ui('document.documentElement.dataset.theme==="dark"'));
await ui(`document.querySelector('[title="Browser"]').click()`);await until(viewMatches);
assert.equal(await ui('window.zero.saveSettings({theme:"bad"}).then(()=>false,()=>true)'),true);
console.log('React, xterm completion/cancellation, inspector filters, resizing and persisted theme verified');
const shownRef=await w.webContents.executeJavaScript('document.querySelector("#elements code").textContent');
assert(shownRef);
const waiting=run('wait "Disabled"');
await until(async()=> (await run('page title')).code==='BUSY');
assert.equal((await run('tab close 1')).code,'BUSY','Closing a busy tab must not release its lock');
await page.loadURL(url+'?navigation=1');
assert.equal((await waiting).code,'CANCELLED','External navigation must cancel an active wait');
assert.equal((await run('click '+shownRef)).code,'STALE','Previous document reference must never resolve');
await until(()=>w.webContents.executeJavaScript('document.querySelectorAll("#elements code").length===0'));
await ok('page scan');
assert.equal((await run('wait "Disabled"')).code,'TIMEOUT','Real desktop wait must time out');
await w.webContents.executeJavaScript('document.querySelector("#inspector button[data-command]").click()');
await until(()=>w.webContents.executeJavaScript('document.querySelectorAll("#elements code").length>0'));
const activeRef=await w.webContents.executeJavaScript('document.querySelector("#elements code").textContent');
await ok('tab new');
await until(()=>w.webContents.executeJavaScript('document.querySelectorAll("#elements code").length===0'));
assert.equal((await run('click '+activeRef)).code,'STALE','A different tab must reject the prior reference');
console.log('Navigation, operation timeout and real inspector invalidation verified');
assert.equal((await ok('tab list')).length,2);await ok('tab switch 1');assert.equal(await ok('page title'),'Zero local demo');await ok('tab close 2');await ok('tab private');await ok('open '+url);const privatePage=webContents.getAllWebContents().find(c=>c.id!==page.id&&c.getURL().startsWith(url));assert(privatePage);assert.notEqual(privatePage.session,page.session);assert.equal(privatePage.session.isPersistent(),false);await ok('open '+url+'/private-only');const saved=await ui('window.zero.getLibrary()');assert(!saved.history.some(e=>e.url.includes('/private-only')),'Private page must not enter persistent history');assert(saved.history.some(e=>e.url.startsWith(url)),'Normal history must persist');assert.equal(await ui('window.zero.libraryAction("toggle-bookmark").then(()=>false,()=>true)'),true);await ok('tab switch 1');w.setSize(1000,700);await delay(300);assert(w.contentView.children.some(v=>v.webContents===page&&v.getBounds().width>0));await until(viewMatches);
await ui('document.querySelector("#inspector button[data-command]").click()');await until(()=>ui('document.querySelectorAll("#elements code").length>0'));
const detachRef=await ui('document.querySelector("#elements code").textContent');
const detachWait=run('wait "Disabled"');await until(async()=> (await run('page title')).code==='BUSY');page.debugger.detach();assert.equal((await detachWait).code,'CANCELLED');assert.equal((await run('click '+detachRef)).code,'STALE');await until(()=>ui('document.querySelectorAll("#elements code").length===0'));
await ui('document.querySelector("#inspector button[data-command]").click()');await until(()=>ui('document.querySelectorAll("#elements code").length>0'));
await ok('network start');page.forcefullyCrashRenderer();await until(()=>ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active)?.crashed)'));await until(()=>ui('document.querySelectorAll("#elements code").length===0'));await ok('reload');await until(()=>ui('window.zero.getState().then(s=>{const t=s.tabs.find(t=>t.id===s.active);return t&&!t.crashed&&!t.loading})'));assert.equal(await ok('page title'),'Zero local demo');assert.equal((await ok('network status')).mode,'stopped');await ok('network clear');
console.log('Debugger detachment and renderer crash recovery verified');
console.log('Phase 2.2 desktop assertions preserved');
await ok('open '+url+'/advanced');await until(()=>page.executeJavaScript('document.title==="Zero advanced local fixture"'));
let advancedRows=(await ok('page scan')).elements;
const ref=name=>{const row=advancedRows.find(x=>x.name===name);assert(row,'Missing '+name);return row.id;};
assert(advancedRows.some(x=>x.name==='Nested shadow'&&x.shadow));
assert.equal((await run('click "Duplicate shadow"')).code,'AMBIGUOUS');
assert.equal((await run('click "Disabled shadow"')).code,'UNAVAILABLE');
assert(advancedRows.some(x=>x.tag==='button'&&x.shadow&&!x.visible),'Hidden shadow discovered');
await ok('click '+ref('Single shadow'));await until(()=>page.executeJavaScript('document.querySelector("#shadow-host").shadowRoot.querySelector("#single").dataset.clicked==="true"'));
await ok('click '+ref('Nested shadow'));await until(()=>page.executeJavaScript('document.querySelector("#shadow-host").shadowRoot.querySelector("#nested").shadowRoot.querySelector("#deep").dataset.clicked==="true"'));
const oldShadow=ref('Nested shadow');await ok('click "Replace shadow"');assert.equal((await run('click '+oldShadow)).ok,false,'Replaced shadow reference rejected');
advancedRows=(await ok('page scan')).elements;
await ok('select "Advanced country" "Japan"');assert.equal(await page.executeJavaScript('document.querySelector("#country").value'),'Japan');
await ok('press "Keyboard target" Enter');await until(()=>page.executeJavaScript('document.querySelector("#key-result").textContent==="true"'));
await ok('fill "Editable note" "Updated note"');assert.equal(await page.executeJavaScript('document.querySelector("#edit").innerText'),'Updated note');
const cleared=await run('clear "Editable note"');console.log('CONTENTEDITABLE_CLEAR',JSON.stringify({result:cleared,dom:await page.executeJavaScript('({text:document.querySelector("#edit").textContent,html:document.querySelector("#edit").innerHTML})')}));assert.equal(cleared.ok,true,JSON.stringify(cleared));assert.equal(await page.executeJavaScript('document.querySelector("#edit").textContent'),'');
await ok('page watch start');const old=ref('Keyboard target');await page.executeJavaScript('document.querySelector("#key").setAttribute("aria-label","Changed keyboard")');
await until(async()=>{const r=await run('page watch status');return r.ok&&r.data.dirty;});
assert.equal((await run('click '+old)).code,'STALE');await ok('page watch stop');
await ok('element refresh');await ok('click "Insert delayed"');assert.equal((await ok('wait visible "role=button;name=Delayed control" 4000')).matched,true);
assert.equal((await run('wait exists "Never appears" 200')).code,'TIMEOUT');
const waitAdvanced=run('wait exists "Never appears" 10000');await until(async()=> (await run('page title')).code==='BUSY');await ok('stop');assert.equal((await waitAdvanced).code,'CANCELLED');
const filtered=await ok('element filter role=button visible=true');assert(filtered.total>0&&filtered.elements.every(x=>x.type==='button'&&x.visible));
await ok('scroll bottom');assert(await page.executeJavaScript('scrollY>0'));await ok('scroll top');assert.equal(await page.executeJavaScript('scrollY'),0);
await ok('scroll to "Bottom target"');assert(await page.executeJavaScript('scrollY>0'));await ok('scroll top');
const frameRows=await ok('frame list');console.log('PHASE3_FRAME_LIST',JSON.stringify(frameRows));
const same=frameRows.find(f=>!f.main&&f.supported);assert(same,'Same-origin frame discovered');
const cross=frameRows.find(f=>!f.supported);assert(cross,'Cross-origin frame reported');assert.equal((await run('frame select '+cross.id)).code,'UNSUPPORTED_FRAME');
await ok('frame select '+same.id);const frameScan=(await ok('page scan')).elements;assert(frameScan.some(x=>x.name==='Frame action'&&x.frameOrigin===url));
await ok('click "Frame action"');await until(()=>page.executeJavaScript('document.querySelector("#same").contentDocument.querySelector("#result").textContent==="true"'));
const frameRef=frameScan.find(x=>x.name==='Frame action').id;
await page.executeJavaScript('document.querySelector("#same").src="/advanced-frame.html?next=1"');
await until(()=>page.executeJavaScript('document.querySelector("#same").contentDocument?.location.search==="?next=1"&&document.querySelector("#same").contentDocument.readyState==="complete"'));
assert.equal((await run('click '+frameRef)).code,'STALE','Frame navigation invalidates its old reference');
await ok('frame reset');assert.equal((await run('click '+frameRef)).code,'STALE');
await page.executeJavaScript('(()=>{const d=document.createElement("div");d.id="limit-fixture";d.hidden=true;for(let i=0;i<510;i++){const b=document.createElement("button");b.textContent="Bound "+i;d.append(b);}document.body.append(d);})()');
const limited=await run('wait hidden "Missing beyond scan limit" 3000');assert.equal(limited.code,'DISCOVERY_LIMIT','Bounded discovery cannot assert absence');
await page.executeJavaScript('document.querySelector("#limit-fixture").remove()');
await ok('extract links');assert.equal((await ok('data deduplicate')).rowCount,2);await ok('data sort text desc');assert.equal((await ok('data preview')).rows[0].text,'Beta');await ok('data filter text Alpha');assert.equal((await ok('data preview')).rowCount,1);await ok('data clear');
await ok('extract table');assert((await ok('data preview')).rowCount>=3);
async function nativeExport(format){
 const target=path.join(profile,'phase3-export.'+format);
 const pendingExport=run('export '+format);
 try{
  await until(()=>{try{return /Export .*dataset/i.test(execFileSync('xdotool',['getactivewindow','getwindowname'],{timeout:1000}).toString());}catch{return false;}});
  nativeKey('ctrl+l','ctrl+a');
  execFileSync('xdotool',['type','--clearmodifiers',target],{timeout:3000});
  const windowId=execFileSync('xdotool',['getactivewindow'],{timeout:1000}).toString().trim();
  const geometry=execFileSync('xdotool',['getwindowgeometry','--shell',windowId],{timeout:1000}).toString();
  const width=Number(/WIDTH=(\d+)/.exec(geometry)?.[1]),height=Number(/HEIGHT=(\d+)/.exec(geometry)?.[1]);
  assert(width>100&&height>100,'Native save dialog geometry unavailable');
  execFileSync('xdotool',['mousemove','--window',windowId,String(width-50),String(height-25),'click','1'],{timeout:3000});
  await until(()=>fs.existsSync(target));
  const result=await pendingExport;assert.equal(result.ok,true,JSON.stringify(result));
  return fs.readFileSync(target,'utf8');
 }catch(e){await screenshot('zero-export-failure').catch(()=>{});nativeKey('Escape');await pendingExport.catch(()=>{});throw e;}
}
const json=JSON.parse(await nativeExport('json'));assert.equal(json.rows[1].column2,'=1+1');assert.equal(json.origin,url);
const csv=await nativeExport('csv');assert(csv.includes('"Unicode café","\'=1+1"'));assert(csv.includes('"Comma, ""quote"""'));console.log('Native JSON and CSV save dialogs and on-disk bytes verified');
await ok('page scan');await ui('document.querySelector("[title=Settings]").click()');await until(()=>w.contentView.children.find(v=>v.webContents===page).getBounds().width===0);assert.equal((await run('click "Changed keyboard"')).code,'DENIED');await ui('document.querySelector("[title=Browser]").click()');await until(viewMatches);
await ui('document.querySelector("#inspector button[data-command]").click()');await until(()=>ui('document.querySelectorAll("#elements code").length>0'));
await ui('Array.from(document.querySelectorAll("#inspector button")).find(b=>b.textContent==="Watch DOM").click()');
await until(()=>ui('document.querySelector("#inspector").textContent.includes("Live · monitoring")'));
await ui('Array.from(document.querySelectorAll("#inspector label")).find(l=>l.textContent.includes("Auto-refresh")).querySelector("input").click()');
await page.executeJavaScript('document.querySelector("#key").setAttribute("aria-label","Live updated control")');
await until(()=>ui('Array.from(document.querySelectorAll("#elements article strong")).some(e=>e.textContent==="Live updated control")'));
await ui('Array.from(document.querySelectorAll("#inspector button")).find(b=>b.textContent==="Stop watch").click()');
await until(()=>ui('document.querySelector("#inspector").textContent.includes("Static snapshot")'));
await screenshot('zero-phase3');
assert.equal((await run('tab recover')).code,'UNAVAILABLE','Healthy target cannot be discarded via recovery');
const normalRecoverySession=page.session;
const crashedId=await ui('window.zero.getState().then(s=>s.active)');
console.log('RECOVERY_TEST: forcing crash');
page.forcefullyCrashRenderer();await until(()=>ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active)?.crashed)'));
console.log('RECOVERY_TEST: requesting confirmation');
const challenge=await ok('tab recover');assert.equal(challenge.confirmationRequired,true);
assert.match(challenge.command,/^tab recover [0-9a-f-]{36}$/);assert.equal(await ui('window.zero.getState().then(s=>s.active)'),crashedId);
assert.equal((await run('tab recover invalid')).code,'DENIED');
assert(!page.isDestroyed(),'Invalid confirmation must not destroy target');
const switchedRecovery=await ok('tab recover');
const availableTabs=await ok('tab list');const otherTab=availableTabs.find(id=>id!==crashedId);assert(otherTab);
await ok('tab switch '+otherTab);await ok('tab switch '+crashedId);
assert.equal((await run(switchedRecovery.command)).code,'DENIED','Tab switching revokes recovery confirmation');
const cancelledRecovery=await ok('tab recover');await ok('stop');
assert.equal((await run(cancelledRecovery.command)).code,'DENIED','Stop revokes pending confirmation');
const navRecovery=await ok('tab recover');await ok('reload');
await until(()=>ui('window.zero.getState().then(s=>{const t=s.tabs.find(t=>t.id===s.active);return t&&!t.crashed&&!t.loading})'));
assert.equal((await run(navRecovery.command)).code,'DENIED','Navigation revokes recovery confirmation');
page.forcefullyCrashRenderer();await until(()=>ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active)?.crashed)'));
const confirmed=await ok('tab recover');console.log('RECOVERY_TEST: confirming disposal');
const recovered=await run(confirmed.command);console.log('RECOVERY_TEST: disposal result received');assert.equal(recovered.ok,true,JSON.stringify(recovered));assert.equal(recovered.data.discardedTabId,crashedId);assert.notEqual(recovered.data.newTabId,crashedId);
await until(()=>page.isDestroyed());assert.equal(await ui('window.zero.getState().then(s=>s.active)'),recovered.data.newTabId);
assert.equal((await ok('data list')).rowCount,0,'Fresh recovery target has no prior dataset');
assert.equal((await run(confirmed.command)).ok,false,'Confirmation cannot be replayed on a different tab');
console.log('Explicit crashed-target recreation and data disposal verified');
console.log('RECOVERY_TEST: private target isolation');
await ok('tab switch '+otherTab);
const oldPrivateSession=privatePage.session;assert.equal(oldPrivateSession.isPersistent(),false);
await oldPrivateSession.cookies.set({url,name:'zero_private_recovery_fixture',value:'dummy'});
await normalRecoverySession.cookies.set({url,name:'zero_persistent_recovery_fixture',value:'dummy'});
assert.equal((await oldPrivateSession.cookies.get({name:'zero_private_recovery_fixture'})).length,1);
privatePage.forcefullyCrashRenderer();
await until(()=>ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active)?.crashed)'));
const privateChallenge=await ok('tab recover');const privateRecovery=await ok(privateChallenge.command);
assert.equal(privateRecovery.private,true);assert.equal(privateRecovery.discardedTabId,otherTab);
assert(privatePage.isDestroyed(),'Old private target destroyed before replacement');
const freshPrivate=w.contentView.children.find(v=>v.webContents&&!v.webContents.isDestroyed()&&v.webContents.session!==oldPrivateSession&&!v.webContents.session.isPersistent())?.webContents;
assert(freshPrivate,'Fresh isolated private view exists');
assert.notEqual(freshPrivate.session,oldPrivateSession);
assert.equal((await oldPrivateSession.cookies.get({name:'zero_private_recovery_fixture'})).length,0);
assert.equal((await freshPrivate.session.cookies.get({name:'zero_private_recovery_fixture'})).length,0);
assert.equal((await normalRecoverySession.cookies.get({name:'zero_persistent_recovery_fixture'})).length,1,'Recovery must never purge persistent session');
console.log('Private recovery disposal, cookie purge and persistent-session preservation verified');
assert.equal(await ui('window.zero.workflowLibrary({action:"list"}).then(()=>false,()=>true)'),true,'Private tab cannot access workflow library');
await ok('tab switch '+recovered.data.newTabId);
const flow={version:1,name:'Phase 4 local fixture',origin:url,steps:[{action:'open',url},{action:'fill',target:{role:'textbox',name:'Name'},value:'Workflow sample'},{action:'click',target:{role:'button',name:'Submit'}},{action:'waitText',value:'Submitted',timeoutMs:4000}]};
const savedFlow=await ui('window.zero.workflowLibrary('+JSON.stringify({action:'save',id:null,workflow:flow})+')');
assert((await ok('workflow list')).some(x=>x.id===savedFlow.id));assert.equal((await ok('workflow validate '+savedFlow.id)).operationCount,6);
assert.equal((await run('workflow run '+savedFlow.id+' invalid')).code,'DENIED');
const preparedFlow=await ok('workflow prepare '+savedFlow.id);assert(preparedFlow.approvalRequired);
const executedFlow=await run(preparedFlow.command);assert.equal(executedFlow.ok,true,JSON.stringify(executedFlow));assert.equal(executedFlow.data.completedSteps,4);
const workflowPage=w.contentView.children.find(v=>v.webContents&&!v.webContents.isDestroyed()&&v.webContents.getURL().startsWith(url)&&v.webContents.session.isPersistent())?.webContents;
assert(workflowPage,'Workflow rendered actual local webpage');assert.equal(await workflowPage.executeJavaScript('document.querySelector("#result").textContent'),'Submitted');
assert.equal((await ok('workflow status')).status,'completed');assert.equal((await run(preparedFlow.command)).code,'DENIED');
const program15={version:2,name:'Program checkpoint',origin:url,limits:{steps:8,iterations:2,ms:20000},steps:[
 {action:'locate',as:'buttons',target:{name:'Submit',role:'button'},breakpoint:true},
 {action:'assert',when:{left:{from:'buttons'},op:'eq',right:{literal:1}}},
 {action:'wait',when:{all:[{is:'text',value:'Submitted'},{is:'ready',value:'complete'}]},timeoutMs:3000}
]};
const saved15=await ui('window.zero.workflowLibrary('+JSON.stringify({action:'save',id:null,workflow:program15})+')');
const review15=await ok('workflow prepare '+saved15.id);
const pending15=run(review15.command);
await until(async()=> (await ok('workflow status')).status==='paused');
await ok('workflow step');
await until(async()=>{const st=await ok('workflow status');return st.status==='paused'&&st.currentStep===2;});
await until(()=>ui('document.querySelector(".operation-compact")?.textContent.includes("buttons")'));
await screenshot('bowl-phase15-debugger');
await reveal16(".operation-compact code","buttons");await screenshot("bowl-phase16-masked-variables");
await ok('workflow resume');
const result15=await pending15;
assert.equal(result15.ok,true,JSON.stringify(result15));assert.equal(result15.data.completedSteps,3);
await ui('window.zero.workflowLibrary('+JSON.stringify({action:'delete',id:saved15.id})+')');
console.log('PHASE15_NATIVE_PASS');
const waitFlow={...flow,name:'Cancellation fixture',steps:[{action:'waitText',value:'Never appears',timeoutMs:15000}]};
const waitSaved=await ui('window.zero.workflowLibrary('+JSON.stringify({action:'save',id:null,workflow:waitFlow})+')');
const waitPrepared=await ok('workflow prepare '+waitSaved.id);const pendingWorkflow=run(waitPrepared.command);
await until(async()=> (await ok('workflow status')).status==='running');
await ok('workflow stop');assert.equal((await pendingWorkflow).code,'CANCELLED');
assert.equal((await ok('workflow status')).status,'cancelled');
await ui('document.querySelector("[title=Settings]").click()');await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width===0);
assert.equal((await run('workflow prepare '+savedFlow.id)).code,'DENIED');
await ui('document.querySelector("[title=Browser]").click()');await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width>0);
console.log('Phase 4 workflow real form replay, cancellation, private and hidden scope verified');
await ui('document.querySelector("[title=Workflows]").click()');
await until(()=>ui('Boolean(document.querySelector(".workflow-editor"))'));
await until(()=>ui('Array.from(document.querySelectorAll(".workflow-workspace .library-row")).some(b=>b.textContent.includes("Phase 4 local fixture"))'));
await ui('Array.from(document.querySelectorAll(".workflow-workspace .library-row")).find(b=>b.textContent.includes("Phase 4 local fixture")).click()');
await until(()=>ui('document.querySelector(".workflow-editor").value.includes("Phase 4 local fixture")'));
await screenshot('zero-phase4-workflows');
await ui('Array.from(document.querySelectorAll(".workflow-workspace button")).find(b=>b.textContent==="Prepare run").click()');
await until(()=>ui('Boolean(document.querySelector(".operation-compact button.primary"))'));
await screenshot('zero-phase4-approval');
await ui('Array.from(document.querySelectorAll("button")).find(b=>b.textContent==="Run approved workflow").click()');
await until(()=>ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active)?.workflowStatus?.status==="completed")'));
await until(()=>ui('document.querySelector(".operation-compact")?.textContent.includes("COMPLETED")'));
await screenshot('zero-phase4-operations');
console.log('Workflow editor and explicit UI approval replay verified');
await ok('record start');
await until(()=>ui('document.querySelector(".recorder-strip")?.textContent.includes("RECORDING")'));
async function manualClick(selector){
 const rect=await workflowPage.executeJavaScript('document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect().toJSON()');
 const view=w.contentView.children.find(v=>v.webContents===workflowPage);assert(view);
 const b=w.getContentBounds(),v=view.getBounds();
 execFileSync('xdotool',['mousemove',String(Math.round(b.x+v.x+rect.x+rect.width/2)),String(Math.round(b.y+v.y+rect.y+rect.height/2)),'click','1'],{timeout:3000});
}
await manualClick('#name');nativeKey('ctrl+a');execFileSync('xdotool',['type','--clearmodifiers','Recorder sample value'],{timeout:3000});
await manualClick('#password');execFileSync('xdotool',['type','--clearmodifiers','dummy-secret-927'],{timeout:3000});
await manualClick('#remember');await manualClick('#submit');
await until(()=>ui('window.zero.getState().then(s=>s.tabs.find(t=>t.id===s.active)?.recorderStatus?.steps>=4)'));
const recording=await ok('record stop');assert(recording.workflow.steps.some(s=>s.action==='click'&&s.target.name==='Submit'));
assert(recording.workflow.steps.some(s=>s.action==='fill'&&s.value==='REPLACE_WITH_NON_SECRET_VALUE'));
assert(recording.workflow.steps.some(s=>['check','uncheck'].includes(s.action)));
assert(!JSON.stringify(recording).includes('dummy-secret-927'));assert(!JSON.stringify(recording).includes('Recorder sample value'));assert(!JSON.stringify(recording).includes('Password'));
await ui('document.querySelector("[title=Workflows]").click()');await until(()=>ui('Boolean(document.querySelector(".workflow-editor"))'));
await ui('Array.from(document.querySelectorAll(".workflow-workspace button")).find(b=>b.textContent==="Load recording draft").click()');
await until(()=>ui('document.querySelector(".workflow-editor").value.includes("REPLACE_WITH_NON_SECRET_VALUE")'));
await screenshot('zero-phase4-recording');
await click17('Convert actions only · omit initial navigation and mask inputs');
await studio17('[data-vertex="steps.0"]');
const converted17=JSON.parse(await ui('document.querySelector(".workflow-editor").value'));
assert.equal(converted17.version,2);
assert.deepEqual(converted17.steps.map(x=>x.action),recording.workflow.steps.slice(1).map(x=>x.action));
assert(converted17.inputs.includes(converted17.steps.find(x=>x.action==='fill').value.from));
assert(!JSON.stringify(converted17).includes('Recorder sample value'));
await click17('Validate');
await until(()=>ui('document.querySelector(".workflow-workspace").textContent.includes("Schema valid.")'));
await shot17('converted');
await click17('Undo');
await until(()=>ui('document.querySelector(".workflow-editor").value.includes("REPLACE_WITH_NON_SECRET_VALUE")'));
console.log('Opt-in manual recording and sensitive value exclusion verified');
await ui('document.querySelector("[title=Browser]").click()');await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width>0);
await ok('record discard');
const dataFlow={version:1,name:'Bounded data fixture',origin:url,steps:[{action:'extract',kind:'table'},{action:'dataFilter',column:'column1',value:'Demo'},{action:'forEachRow',column:'column2',contains:'10',maxRows:3},{action:'ifText',value:'Registration',timeoutMs:1000,then:[{action:'assertText',value:'Demo'}],otherwise:[{action:'assertText',value:'Never appears'}]}]};
const dataSaved=await ui('window.zero.workflowLibrary('+JSON.stringify({action:'save',id:null,workflow:dataFlow})+')');
const dataPrepared=await ok('workflow prepare '+dataSaved.id),dataResult=await run(dataPrepared.command);
assert.equal(dataResult.ok,true,JSON.stringify(dataResult));assert.equal(dataResult.data.completedSteps,4);assert(dataResult.data.events.some(e=>e.status==='then'));
console.log('Native workflow conditional branch and bounded dataset assertion verified');
const revokedApproval=await ok('workflow prepare '+dataSaved.id);
await ui('document.querySelector("[title=Settings]").click()');
await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width===0);
await ui('document.querySelector("[title=Browser]").click()');
await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width>0);
assert.equal((await run(revokedApproval.command)).code,'DENIED','Hidden workspace revokes approval');
const workflowFile=path.join(profile,'phase4-workflow.json');
async function workflowDialog(title,file,save){
 await until(()=>{try{return title.test(execFileSync('xdotool',['getactivewindow','getwindowname'],{timeout:1000}).toString());}catch{return false;}});
 nativeKey('ctrl+l','ctrl+a');
 execFileSync('xdotool',['type','--clearmodifiers',file],{timeout:3000});
 if(save){
  const id=execFileSync('xdotool',['getactivewindow'],{timeout:1000}).toString().trim();
  const geometry=execFileSync('xdotool',['getwindowgeometry','--shell',id],{timeout:1000}).toString();
  const width=Number(/WIDTH=(\d+)/.exec(geometry)?.[1]),height=Number(/HEIGHT=(\d+)/.exec(geometry)?.[1]);
  assert(width>100&&height>100);
  execFileSync('xdotool',['mousemove','--window',id,String(width-50),String(height-25),'click','1'],{timeout:3000});
 }else{
  // GTK open dialog: explicit visible Open/Import confirmation, not Return in location entry.
  await delay(250);
  const id=execFileSync('xdotool',['getactivewindow'],{timeout:1000}).toString().trim();
  const geometry=execFileSync('xdotool',['getwindowgeometry','--shell',id],{timeout:1000}).toString();
  const width=Number(/WIDTH=(\d+)/.exec(geometry)?.[1]),height=Number(/HEIGHT=(\d+)/.exec(geometry)?.[1]);
  assert(width>100&&height>100);await screenshot('zero-workflow-import-dialog');
  execFileSync('xdotool',['mousemove','--window',id,String(width-50),String(height-25),'click','1'],{timeout:3000});
 }
}
const exportWorkflow=ui('window.zero.workflowLibrary('+JSON.stringify({action:'export',id:dataSaved.id})+')');
try{await workflowDialog(/Export workflow definition/i,workflowFile,true);await until(()=>fs.existsSync(workflowFile));assert.equal(await exportWorkflow,true);}catch(e){nativeKey('Escape');await exportWorkflow.catch(()=>{});throw e;}
assert.deepEqual(JSON.parse(fs.readFileSync(workflowFile,'utf8')),dataFlow);
const priorWorkflowStatus=await ok('workflow status');
const importWorkflow=ui('window.zero.workflowLibrary({action:"import"})');
let importedWorkflow;
try{await workflowDialog(/Import workflow JSON/i,workflowFile,false);importedWorkflow=await importWorkflow;}catch(e){nativeKey('Escape');await importWorkflow.catch(()=>{});throw e;}
assert(importedWorkflow?.id&&importedWorkflow.id!==dataSaved.id,'Native import must return a distinct persisted workflow');
assert.deepEqual(importedWorkflow.workflow,dataFlow);
assert.equal((await ok('workflow status')).operationId,priorWorkflowStatus.operationId,'Import must not execute');
assert.deepEqual(require('../src/main/settings/workflow-store.cjs').createWorkflowStore(profile).get(importedWorkflow.id),dataFlow);
const beforeImport=await ok('workflow list');
const cancelledImport=ui('window.zero.workflowLibrary({action:"import"})');
await until(()=>/Import workflow JSON/i.test(execFileSync('xdotool',['getactivewindow','getwindowname'],{timeout:1000}).toString()));
nativeKey('Escape');assert.equal(await cancelledImport,null);assert.deepEqual(await ok('workflow list'),beforeImport);
console.log('Native workflow export/import round trip, persistence reopen, cancellation and hidden approval revocation verified');
const paramDefinition={version:1,name:'Parameter fixture',origin:url,steps:[{action:'fill',target:{role:'textbox',name:'Name'},valueFrom:'customerName'}]};
const paramRow=await ui('window.zero.workflowLibrary('+JSON.stringify({action:'save',id:null,workflow:paramDefinition})+')');
assert.equal((await run('workflow prepare '+paramRow.id)).code,'INVALID_ARGUMENTS');
const parameterValue='Runtime sample "quoted"';
const paramApproval=await ok('workflow prepare '+paramRow.id+' '+JSON.stringify(JSON.stringify({customerName:parameterValue})));
assert(!JSON.stringify(paramApproval).includes(parameterValue));assert(paramApproval.steps[0].includes('textbox / Name'));
await ok(paramApproval.command);
assert.equal(await workflowPage.executeJavaScript('document.querySelector("#name").value'),parameterValue);
assert(!JSON.stringify(await ok('workflow status')).includes(parameterValue));
assert(!fs.readFileSync(path.join(profile,'zero-workflows.json'),'utf8').includes(parameterValue));
console.log('Native runtime parameter substitution and redaction verified');
const beforeInvalid=await ok('workflow list');
for(const [name,content] of [['malformed.json','{"broken":'],['oversized.json',' '.repeat(65537)]]){
 const file=path.join(profile,name);fs.writeFileSync(file,content);
 const pending=ui('window.zero.workflowLibrary({action:"import"}).then(()=>false,()=>true)');
 try{await workflowDialog(/Import workflow JSON/i,file,false);assert.equal(await pending,true,'Reject '+name);}catch(e){nativeKey('Escape');await pending.catch(()=>{});throw e;}
 assert.deepEqual(await ok('workflow list'),beforeInvalid);
}
const reopened=execFileSync('node',['-e','const s=require("./src/main/settings/workflow-store.cjs").createWorkflowStore(process.argv[1]);process.stdout.write(JSON.stringify(s.get(process.argv[2])))',profile,importedWorkflow.id],{cwd:process.cwd(),timeout:5000}).toString();
assert.deepEqual(JSON.parse(reopened),dataFlow,'Fresh process must reopen imported definition');
console.log('Native malformed/oversized import rejection and fresh-process persistence verified');
const scriptDraft={version:1,name:'Desktop script draft',origin:url,source:'process.exit(42); while(true){}'};
const scriptFile=path.join(profile,'script-draft.json');fs.writeFileSync(scriptFile,JSON.stringify(scriptDraft));
const importScript=ui('window.zero.scriptLibrary({action:"import"})');
let savedScript;
try{await workflowDialog(/Import Bowl Script draft JSON/i,scriptFile,false);savedScript=await importScript;}catch(e){nativeKey('Escape');await importScript.catch(()=>{});throw e;}
assert(savedScript?.id);assert.deepEqual(savedScript.script,scriptDraft);
assert((await ok('script list')).some(x=>x.id===savedScript.id));assert.equal((await ok('script validate '+savedScript.id)).valid,true);
assert.equal((await run('script run '+savedScript.id)).code,'UNAVAILABLE');
assert.equal((await ok('script status')).executionEnabled,false);
assert.equal((await run('script prepare '+savedScript.id)).code,'UNAVAILABLE');
await ui('document.querySelector("[title=Scripts]").click()');
await until(()=>ui('Boolean(document.querySelector(".workflow-editor"))'));
await until(()=>ui('Array.from(document.querySelectorAll(".workflow-workspace .library-row")).some(b=>b.textContent.includes("Desktop script draft"))'));
await screenshot('zero-phase41-script-drafts');
await ui('document.querySelector("[title=Browser]").click()');
await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width>0);
console.log('Script draft library, compile-only validation and disabled execution verified');
// Phase 5: observe genuine Chromium network events from a local HTTP fixture.
assert.equal((await run('security scope')).code,'DENIED','Non-lab active test denied');
await ok('network start');await ok('open '+url+'/zero-security-lab.html');
await workflowPage.executeJavaScript("Promise.allSettled([fetch('/network-redirect',{headers:{Authorization:'Bearer fixture-secret-592'}}),fetch('/network-error'),fetch('/network-delay'),fetch('/network-large'),fetch('/network-data?secret=fixture-secret-592'),fetch('/network-data?secret=fixture-secret-592')])");
const requests=await until(async()=>{const rows=await ok('network list');return rows.some(r=>r.state==='redirect')&&rows.some(r=>r.state==='failed')&&rows.some(r=>r.type==='Fetch'&&r.state==='finished')?rows:false;});
assert(requests.some(r=>r.redirectFrom!==null));assert(requests.some(r=>r.bytes>100000));assert(requests.filter(r=>r.type==='Fetch'&&r.status===200).length>=4);assert((await ok('network filter type=Fetch sort=duration')).every(r=>r.type==='Fetch'));assert.equal((await ok('network info '+requests[0].id)).id,requests[0].id);assert(requests.some(r=>r.durationMs!==null&&r.bytes!==null));assert(!JSON.stringify(requests).includes('fixture-secret-592'));assert(requests.every(r=>!Object.hasOwn(r,'postData')));
const headerReport=await ok('security headers');assert(headerReport.available);assert(headerReport.findings.some(f=>f.evidence==='x-content-type-options: nosniff'));assert(headerReport.findings.some(f=>f.verification==='not-applicable'));
const cookieReport=await ok('security cookies');assert(cookieReport.rows.some(c=>c.httpOnly&&c.sameSite==='lax'));assert(!JSON.stringify(cookieReport).includes('fixture-secret-592'));
const forms=await ok('security forms');assert(forms.forms.some(f=>f.password));assert(forms.findings.some(f=>f.category==='forms'));assert.equal((await ok('security storage')).localStorageEntries>=0,true);
assert.equal((await ok('security transport')).origin,url);
const scope=await ok('security scope');assert.equal(scope.origin,url);const validated=await ok(scope.command);assert.equal(validated.findings.length,3);assert.equal(validated.findings.filter(f=>f.verification==='observed-text-only').length,2);assert(validated.findings.some(f=>f.verification==='observed-required'));assert.equal((await run(scope.command)).code,'DENIED');
assert((await ok('network list')).every(r=>r.method!=='POST'),'Local test must not submit');
const captured=await ok('network status');assert(captured.count>=5);
const activeBefore=(await ui('window.zero.getState()')).active;const other=await ok('tab new');assert.equal((await ok('network status')).count,0);await ok('tab close '+other);await ok('tab switch '+activeBefore);
assert.equal((await ok('network status')).count,captured.count);
const priv=await ok('tab private');await ok('open '+url+'/private-fixture-7-4');await ui('document.querySelector("#terminal").dataset.privateProbe="private-session-marker"');assert.equal((await run('network start')).code,'DENIED');assert.equal((await run('security cookies')).code,'DENIED');assert.equal((await run('extension list')).code,'DENIED');assert.equal((await run('extension install zero.table-exporter')).code,'DENIED');await ok('tab close '+priv);await ok('tab switch '+activeBefore);await until(()=>ui('!document.querySelector("#terminal").dataset.privateProbe'));assert(!(await ui('window.zero.getLibrary()')).history.some(x=>x.url.includes('private-fixture-7-4')));console.log('PHASE7_PRIVACY_REGRESSION private terminal session discarded and history excluded');
await ok('network pause');const beforePause=(await ok('network status')).count;await workflowPage.executeJavaScript("fetch('/network-delay').then(r=>r.text())");assert.equal((await ok('network status')).count,beforePause);
await ui('document.querySelector("[title=Network]").click()');await until(()=>ui('document.querySelector(".network-workspace tbody")?.rows.length>0'));await screenshot('zero-phase5-network');
await ui('document.querySelector("[title=Security]").click()');await until(()=>ui('document.querySelector(".security-workspace")?.textContent.includes("Reviewed findings")'));await until(()=>ui('document.querySelectorAll(".security-workspace .finding").length>0'));await screenshot('zero-phase5-security');
assert.equal((await run('security scope')).code,'DENIED','Hidden active scope rejected');
const networkFile=path.join(profile,'network-export.json');const networkExport=run('network export');
try{await workflowDialog(/Export redacted network metadata/i,networkFile,true);await until(()=>fs.existsSync(networkFile));assert((await networkExport).ok);}catch(e){nativeKey('Escape');await networkExport.catch(()=>{});throw e;}
const exportedNetwork=JSON.parse(fs.readFileSync(networkFile,'utf8'));assert.equal(exportedNetwork.format,'zero-network');assert(!JSON.stringify(exportedNetwork).includes('fixture-secret-592'));
const reportFile=path.join(profile,'security-report.html');const reportExport=run('security report html');
try{await workflowDialog(/Export reviewed security observations/i,reportFile,true);await until(()=>fs.existsSync(reportFile));assert((await reportExport).ok);}catch(e){nativeKey('Escape');await reportExport.catch(()=>{});throw e;}
const markdownFile=path.join(profile,'security-report.md'),markdownExport=run('security report md');
try{await workflowDialog(/Export reviewed security observations/i,markdownFile,true);await until(()=>fs.existsSync(markdownFile));assert((await markdownExport).ok);}catch(e){nativeKey('Escape');await markdownExport.catch(()=>{});throw e;}
const markdown=fs.readFileSync(markdownFile,'utf8');assert(markdown.startsWith('# Bowl Security observations\n'));assert(markdown.includes('Evidence&#58;'));assert(markdown.includes('x&#45;content&#45;type&#45;options&#58; nosniff'));assert(!markdown.includes('const json='));assert(!markdown.includes('fixture-secret-592'));
assert(fs.readFileSync(reportFile,'utf8').includes('Bowl Security observations'));assert(!fs.readFileSync(reportFile,'utf8').includes('fixture-secret-592'));
// Phase 6: all six bundled declarative packages use real browser handlers.
const initialExtensions=await ok('extension list');assert.equal(initialExtensions.catalog.length,6);assert.equal(initialExtensions.installed.length,0);
assert.equal((await run('extension prepare zero.table-exporter')).code,'UNAVAILABLE');
for(const m of initialExtensions.catalog){
 const review=await ok('extension install '+m.id);assert.deepEqual(review.manifest.permissions,m.permissions);assert.equal(review.manifest.id,m.id);assert(!(await ok('extension list')).installed.some(x=>x.manifest.id===m.id));
 const row=await ok(review.command);assert.equal(row.enabled,false);assert.equal((await run(review.command)).code,'DENIED');assert.equal((await run('extension prepare '+m.id)).code,'DENIED');await ok('extension enable '+m.id);
}
assert.equal((await run('extension install zero.table-exporter')).code,'DENIED');
const runExtension=async id=>{const preview=await ok('extension prepare '+id);assert.equal(preview.origin,url);assert(preview.capabilities.length>0);const result=await ok(preview.command);assert.equal(result.status.executionType,'extension');assert.equal(result.status.status,'completed');assert.equal((await run(preview.command)).code,'DENIED');return result;};
const tableResult=await runExtension('zero.table-exporter');assert(tableResult.outputs.some(o=>o.operation==='extract table'&&o.data.rowCount>=4));const tablePreview=await ok('extension preview zero.table-exporter');assert(tablePreview.rows.some(row=>row.column1==='Alpha'));assert(tablePreview.rows.some(row=>row.column1==='मराठी'));
await ok('extension filter zero.table-exporter column1 Alpha');await ok('extension sort zero.table-exporter column2 asc');assert.equal((await ok('extension preview zero.table-exporter')).rowCount,1);
const extensionCSV=path.join(profile,'extension-table.csv'),csvPromise=run('extension export zero.table-exporter csv');
try{await workflowDialog(/Export dataset/i,extensionCSV,true);await until(()=>fs.existsSync(extensionCSV));assert((await csvPromise).ok);}catch(e){nativeKey('Escape');await csvPromise.catch(()=>{});throw e;}
assert(fs.readFileSync(extensionCSV,'utf8').includes('Alpha'));assert(!fs.readFileSync(extensionCSV,'utf8').includes('Beta'));
// Phase 7.2: equal-content replacement is not extension authorization.
await runExtension('zero.table-exporter');
const reviewedRows=(await ok('extension preview zero.table-exporter')).rows;
const reviewedData=await ok('data list');assert.equal(reviewedData.producer,'extension');
await ok('extract table');const manualData=await ok('data list');
assert.equal(manualData.producer,'manual');assert.notEqual(manualData.datasetId,reviewedData.datasetId);
assert.deepEqual((await ok('data preview')).rows,reviewedRows);
assert.equal((await run('extension export zero.table-exporter csv')).code,'UNAVAILABLE');
await ui('document.querySelector("[title=Datasets]").click()');await until(()=>ui('Boolean(document.querySelector(".dataset-workspace .dataset-table")&&document.querySelector(".dataset-workspace").textContent.includes("manual"))'));
await screenshot('zero-phase7-dataset-workspace');await ui('document.querySelector("[title=Browser]").click()');await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width>0);
await runExtension('zero.table-exporter');const ownershipDefinition={version:1,name:'Ownership replacement fixture',origin:url,steps:[{action:'extract',kind:'table'}]};const ownershipRow=await ui('window.zero.workflowLibrary('+JSON.stringify({action:'save',id:null,workflow:ownershipDefinition})+')');
await ok((await ok('workflow prepare '+ownershipRow.id)).command);assert.equal((await ok('data list')).producer,'workflow');assert.equal((await run('extension export zero.table-exporter csv')).code,'UNAVAILABLE');
await ui('window.zero.workflowLibrary('+JSON.stringify({action:'delete',id:ownershipRow.id})+')');
console.log('PHASE7_DATASET_REGRESSION manual and workflow replacement revoke extension export; dataset workspace verified');
const linkResult=await runExtension('zero.link-collector');assert(linkResult.outputs.some(o=>o.operation==='data deduplicate'));const linkPreview=await ok('extension preview zero.link-collector');assert.equal(linkPreview.rows.filter(row=>row.text==='Sample data').length,1);assert(linkPreview.rows.every(row=>row.href===url));
assert.equal((await run('extension export zero.table-exporter json')).code,'UNAVAILABLE');
const headersExt=await runExtension('zero.header-analyzer');assert(headersExt.outputs[0].data.available);assert(headersExt.outputs[0].data.findings.some(f=>f.evidence==='x-content-type-options: nosniff'));
const formsExt=await runExtension('zero.form-inspector');assert(formsExt.outputs[0].data.forms.some(f=>f.password));assert.equal((await run('extension export zero.form-inspector json')).ok,false);
const networkExt=await runExtension('zero.network-summary');assert(networkExt.outputs[0].data.count>0);assert(networkExt.outputs[0].data.encodedBytes>0);assert(!JSON.stringify(networkExt).includes('fixture-secret-592'));
const auditor=await runExtension('zero.page-auditor');assert.equal(auditor.status.completedSteps,4);assert(auditor.outputs.some(o=>o.operation==='security transport'));
const staleApproval=await ok('extension prepare zero.page-auditor');await ok('extension disable zero.page-auditor');assert.equal((await run(staleApproval.command)).code,'DENIED');await ok('extension enable zero.page-auditor');
// Real local file chooser, permission increase review, no installation on preview.
const localPackage={manifestVersion:1,id:'local.desktop-demo',name:'Local desktop demo',version:'1.0.0',description:'Controlled passive inspection',author:'Local test',category:'developer',appVersion:'0.0.1',permissions:['page.read'],entry:{type:'declarative',steps:Array.from({length:12},()=>({action:'pageInfo'}))}};
const extensionFile=path.join(profile,'local-extension.json');fs.writeFileSync(extensionFile,JSON.stringify(localPackage));
async function chooseExtension(command,title){const pending=run(command);try{await workflowDialog(title,extensionFile,false);const result=await pending;assert.equal(result.ok,true,JSON.stringify(result));return result.data;}catch(e){nativeKey('Escape');await pending.catch(()=>{});throw e;}}
const beforeLocal=(await ok('extension list')).installed.length;
const cancelInstall=run('extension install');
await until(()=>/Install Bowl extension JSON/i.test(execFileSync('xdotool',['getactivewindow','getwindowname'],{timeout:1000}).toString()));nativeKey('Escape');assert.equal((await cancelInstall).data.cancelled,true);assert.equal((await ok('extension list')).installed.length,beforeLocal);
fs.writeFileSync(extensionFile,'{"bad":');
const badInstall=run('extension install');try{await workflowDialog(/Install Bowl extension JSON/i,extensionFile,false);assert.equal((await badInstall).code,'INVALID_EXTENSION');}catch(e){nativeKey('Escape');await badInstall.catch(()=>{});throw e;}
assert.equal((await ok('extension list')).installed.length,beforeLocal);fs.writeFileSync(extensionFile,JSON.stringify(localPackage));
const installReview=await chooseExtension('extension install',/Install Bowl extension JSON/i);assert.deepEqual(installReview.manifest,localPackage);assert(!(await ok('extension list')).installed.some(x=>x.manifest.id===localPackage.id));await ok(installReview.command);await ok('extension enable '+localPackage.id);
const cancelReview=await ok('extension prepare '+localPackage.id),cancelRun=run(cancelReview.command);
await until(async()=>{const s=await ok('extension status');return s.status==='running'&&s.operations>=1;});
assert.equal((await ok('extension stop')).requested,true);assert.equal((await cancelRun).code,'CANCELLED');assert.equal((await ok('extension status')).status,'cancelled');
const oldApproval=await ok('extension prepare '+localPackage.id);
const nextPackage={...localPackage,version:'1.1.0',permissions:['page.read','security.read'],entry:{type:'declarative',steps:[{action:'pageInfo'},{action:'forms'}]}};
fs.writeFileSync(extensionFile,JSON.stringify(nextPackage));
const updateReview=await chooseExtension('extension update',/Update Bowl extension JSON/i);assert.deepEqual(updateReview.added,['security.read']);assert.equal((await ok('extension info '+localPackage.id)).manifest.version,'1.0.0');await ok(updateReview.command);assert.equal((await ok('extension info '+localPackage.id)).enabled,false);assert.equal((await run(oldApproval.command)).code,'DENIED');await ok('extension enable '+localPackage.id);assert.equal((await runExtension(localPackage.id)).status.completedSteps,2);
assert.equal((await run('extension confirm wrong')).code,'DENIED');
const freshStore=require('../src/main/extensions/store.cjs').createExtensionStore(profile);assert.equal(freshStore.get(localPackage.id).manifest.version,'1.1.0');
await ok('extension remove '+localPackage.id);assert.equal((await run('extension info '+localPackage.id)).code,'UNAVAILABLE');
await ui('document.querySelector("[title=Extensions]").click()');await until(()=>ui('document.querySelectorAll(".extension-workspace .library-row").length===6'));
await ui('Array.from(document.querySelectorAll(".extension-workspace .library-row")).find(b=>b.textContent.includes("Page Auditor")).click()');
await ui('Array.from(document.querySelectorAll(".extension-workspace button")).find(b=>b.textContent==="Review run").click()');await until(()=>ui('document.querySelector(".extension-workspace")?.textContent.includes("Explicit approval")'));await screenshot('zero-phase6-extension-approval');
await until(()=>ui('Array.from(document.querySelectorAll(".extension-workspace button")).some(b=>b.textContent==="Confirm reviewed action"&&!b.disabled)'));await ui('Array.from(document.querySelectorAll(".extension-workspace button")).find(b=>b.textContent==="Confirm reviewed action").click()');await until(()=>ui('document.querySelector(".extension-workspace")?.textContent.includes("Result preview")'));await screenshot('zero-phase6-extension-manager');
const tabApproval=await ok('extension prepare zero.page-auditor');const extTab=await ok('tab new');await ok('open '+url);assert.equal((await run(tabApproval.command)).code,'DENIED');await ok('tab close '+extTab);await ok('tab switch '+activeBefore);assert.equal((await run(tabApproval.command)).code,'DENIED');
await ui('document.querySelector("[title=Browser]").click()');await until(()=>w.contentView.children.find(v=>v.webContents===workflowPage)?.getBounds().width>0);
const detachApproval=await ok('extension prepare zero.page-auditor');workflowPage.debugger.detach();assert.equal((await run(detachApproval.command)).code,'DENIED');
console.log('Phase 6 six real built-in extensions, local native install/update, permission review, cancellation, tab scope, export and manager UI verified');
await ok('network start');workflowPage.debugger.detach();await until(async()=> (await ok('network status')).mode==='stopped');await ok('network start');await ok('network stop');console.log('Phase 5 native network capture, redirects, failure, redaction, tab privacy, passive findings, authorized markers and report exports verified');
// Native stale-export regression: navigation invalidates data while save dialog is open.
await runExtension('zero.table-exporter');
const staleDatasetPath=path.join(profile,'stale-extension-export.csv'),staleDatasetExport=run('extension export zero.table-exporter csv');
try{
 await until(()=>{try{return /Export dataset/i.test(execFileSync('xdotool',['getactivewindow','getwindowname'],{timeout:1000}).toString());}catch{return false;}});
 await workflowPage.loadURL(url);
 await workflowDialog(/Export dataset/i,staleDatasetPath,true);
 const rejected=await staleDatasetExport;assert.equal(rejected.ok,false);assert(['CANCELLED','STALE','UNAVAILABLE','DENIED'].includes(rejected.code));assert(!fs.existsSync(staleDatasetPath));
 assert.equal((await ok('data list')).rowCount,0);
 console.log('PHASE7_EXPORT_DIALOG_REGRESSION navigation during native save rejects write');
}catch(e){nativeKey('Escape');await staleDatasetExport.catch(()=>{});throw e;}
// Phase 7.3: actual IPC denies an obsolete renderer context after switching and navigation.
const uiScopeState=await ui('window.zero.getState()');const uiScopeTab=uiScopeState.tabs.find(t=>t.id===uiScopeState.active);const oldUiScope={tabId:uiScopeTab.id,documentId:uiScopeTab.document};
const newUiTab=await ok('tab new');assert.notEqual(newUiTab,oldUiScope.tabId);
await assert.rejects(ui('window.zero.command("page title",'+JSON.stringify(oldUiScope)+')'),/Active document changed/);
await ok('tab close '+newUiTab);await ok('tab switch '+oldUiScope.tabId);await workflowPage.loadURL(url+'/zero-security-lab.html');
await assert.rejects(ui('window.zero.command("page title",'+JSON.stringify(oldUiScope)+')'),/Active document changed/);
await ui('document.querySelector("[title=Extensions]").click()');await until(()=>ui('document.querySelectorAll(".extension-workspace .library-row").length===6'));
await ui('Array.from(document.querySelectorAll(".extension-workspace .library-row")).find(b=>b.textContent.includes("Table Exporter")).click()');assert(await ui('Array.from(document.querySelectorAll(".extension-workspace button")).find(b=>b.textContent==="Review result").disabled'));
await ui('document.querySelector("[title=Network]").click();document.querySelector("[title=Security]").click();document.querySelector("[title=Browser]").click()');
await until(()=>ui('document.querySelector("[title=Browser]").getAttribute("aria-pressed")==="true" && !document.querySelector(".security-workspace")'));
await screenshot('zero-phase7-context-ui');console.log('PHASE7_UI_CONTEXT_REGRESSION stale tab and document dispatch denied; stale result disabled; rapid workspace switch verified');
// About information and native compact-window controls are measured from the actual renderer.
const about=(await ui('window.zero.getState()')).about;assert.equal(about.version,require('../package.json').version);assert.equal(about.electron,process.versions.electron);assert.equal(about.chromium,process.versions.chrome);
await ui('document.querySelector("[title=Help]").click()');await until(()=>ui('document.querySelector(".help-workspace")?.textContent.includes("About Bowl")'));
for(const [width,height] of [[1024,768],[1280,720],[1366,768],[1920,1080]]){
 w.setContentSize(width,height);await delay(180);
 const layout=await ui('(()=>({width:innerWidth,height:innerHeight,sidebar:!!document.querySelector(".activity"),terminal:document.querySelector("#terminal").getBoundingClientRect().height,workspace:document.querySelector("#viewport").getBoundingClientRect().height,controls:[...document.querySelectorAll(".activity button")].every(b=>b.textContent.trim()||b.title)}))()');
 assert(layout.sidebar&&layout.controls&&layout.terminal>0&&layout.workspace>0);console.log('PHASE7_LAYOUT '+JSON.stringify({requested:[width,height],actual:layout}));await screenshot('zero-release-help-'+width+'x'+height);
}
w.setSize(1000,700);
const accessibility=[];
for(const title of ['Browser','Workflows','Scripts','Operations','Network','Security','Extensions','Datasets','History and bookmarks','Settings','Help']){
 await ui('document.querySelector('+JSON.stringify('[title="'+title+'"]')+').click()');
 await until(()=>ui('document.querySelector('+JSON.stringify('[title="'+title+'"]')+').getAttribute("aria-pressed")==="true"'));
 await delay(100);w.webContents.focus();
 const observation=await ui(`(()=>{const visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';const name=e=>(e.getAttribute('aria-label')||[...(e.labels||[])].map(l=>l.textContent).join(' ')||e.getAttribute('title')||e.textContent||e.getAttribute('placeholder')||'').trim();const controls=[...document.querySelectorAll('#viewport button,#viewport input,#viewport select,#viewport textarea,.activity button,.activity select')].filter(visible);const missing=controls.filter(e=>!name(e)).map(e=>({tag:e.tagName,type:e.type}));const compact=document.querySelector('.compact-tool-select');const button=compact&&visible(compact)?compact:document.querySelector('.activity button[aria-pressed=true]');if(!button||!visible(button))throw Error('No visible workspace navigation control');button.focus();const focus=getComputedStyle(button).outlineStyle!=='none';return {heading:document.querySelector('#viewport h1')?.textContent||'',controls:controls.length,missing,focus,active:document.activeElement===button};})()`);
 accessibility.push({workspace:title,...observation});console.log('PHASE7_ACCESSIBILITY_SCOPE '+JSON.stringify({workspace:title,...observation}));assert(observation.active&&observation.focus,'Workspace control focus must be visible: '+title);await screenshot('zero-release-workspace-'+title.toLowerCase().replaceAll(' ','-'));
}
fs.writeFileSync(path.join('test-diagnostics','accessibility-observations.json'),JSON.stringify(accessibility,null,2));console.log('PHASE7_ACCESSIBILITY '+JSON.stringify(accessibility));
await ui('document.querySelector("[title=Browser]").click()');await until(()=>ui('document.querySelector("[title=Browser]").getAttribute("aria-pressed")==="true"'));
console.log('PHASE7_ABOUT_LAYOUT_REGRESSION runtime versions and responsive workspace checked');
await profileRegression(url);
await ok('network start'); // Teardown must dispose active capture as well.
await ok('page watch start');
const pendingAtShutdown=run('wait text "Never appears during shutdown" 15000').catch(()=>null);
await until(async()=> (await run('page title')).code==='BUSY');
console.log('Shutdown regression armed with active watch and pending wait');
void pendingAtShutdown;

console.log('Phase 3 native shadow, frame, keyboard, watch, waits, datasets and guards verified');
console.log('Desktop integration assertions passed');}
main().then(async()=>{
 console.log('TEST_SHUTDOWN begin',webContents.getAllWebContents().length);
 const win=BrowserWindow.getAllWindows()[0];assert(win);
 const closed=new Promise(resolve=>win.once('closed',resolve));
 win.close();await closed;
 assert.equal(webContents.getAllWebContents().filter(c=>!c.isDestroyed()).length,0,'All WebContents must be destroyed');
 server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
 console.log('TEST_SHUTDOWN fixture-closed');testTeardownReady=true;clearTimeout(watchdog);app.quit();
 // window-all-closed triggers normal app.quit, no forced success exit.
}).catch(async e=>{console.error(e);await Promise.race([(async()=>{await diagnostics().catch(console.error);await physicalProbe().catch(console.error);})(),delay(12000)]);clearTimeout(watchdog);server.close();app.exit(1);});