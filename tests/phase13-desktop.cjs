'use strict';
// Actual Electron application, actual native PTY and OS Unix sockets. Only local fixture writes.
const {app,BrowserWindow,webContents,ipcMain}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http'),net=require('node:net'),{randomUUID}=require('node:crypto'),{spawn,execFileSync}=require('node:child_process');
const {Client}=require('./reference-clients/node.cjs');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'owl13-test-'));app.setPath('userData',path.join(tmp,'profile'));
const html=fs.readFileSync(path.join(__dirname,'fixtures/automation.html'));
const held={};
let redirectOrigin='',redirectHits=0;const serve=()=>http.createServer((req,res)=>{if(req.url==='/held'){held.response=res;return;}
 if(req.url==='/broken'){res.destroy();return;}
 if(req.url==='/same-redirect'){res.writeHead(302,{Location:'/'});res.end();return;}
 if(req.url==='/redirect'){res.writeHead(302,{Location:redirectOrigin+'/rejected'});res.end();return;}if(req.url==='/rejected')redirectHits++;if(req.url==='/isolated-frame'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<title>Frame</title><button>cross-origin-frame-secret</button>');return;}res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(req.url==='/next'?'<title>New fixture document</title><h1>New document</h1>':html);});
const first=serve(),second=serve(),delay=ms=>new Promise(r=>setTimeout(r,ms)),report={stages:[],timings:[],clients:[],environment:{cpu:os.availableParallelism(),ramMiB:Math.round(os.totalmem()/1048576),release:os.release()}};
let win,guest,endpoint,failed=false,verifiedShutdown=false;
app.on('before-quit',e=>{if(!failed&&!verifiedShutdown)e.preventDefault();});
async function until(fn,label,ms=15000){const end=Date.now()+ms;while(Date.now()<end){try{const v=await fn();if(v)return v;}catch{}await delay(80);}throw Error('Phase 13 timeout: '+label);}
const x=(...args)=>execFileSync('xdotool',args,{timeout:5000});
async function shot(name){await delay(250);fs.mkdirSync('test-diagnostics',{recursive:true});execFileSync('scrot',['-o',path.resolve('test-diagnostics','phase13-'+name+'.png')]);}
function dialog(mode,name){const p=spawn('node',[path.join(__dirname,'native-browser-dialog.cjs'),'Bowl external automation|Bowl automation navigation|Bowl saved program',mode,'',name?'phase13-'+name:''],{stdio:'inherit'});const promise=new Promise((resolve,reject)=>{p.once('error',reject);p.once('exit',c=>c===0?resolve():reject(Error('Native review dialog driver failed')));});promise.catch(()=>{});return promise;}
function nativeConsent(){const p=spawn('node',[path.join(__dirname,'native-browser-dialog.cjs'),'Native local execution','allow'],{stdio:'inherit'});return new Promise((r,j)=>{p.once('error',j);p.once('exit',c=>c===0?r():j(Error('Terminal consent failed')));});}
function metrics(){const rows=execFileSync('ps',['-eo','pid=,ppid=,rss=,cputimes='],{encoding:'utf8',timeout:2000}).trim().split('\n').map(x=>x.trim().split(/\s+/).map(Number));const ids=new Set([process.pid]);let changed=true;while(changed){changed=false;for(const [pid,parent] of rows)if(ids.has(parent)&&!ids.has(pid)){ids.add(pid);changed=true;}}const tree=rows.filter(x=>ids.has(x[0]));return {memoryKiB:app.getAppMetrics().reduce((n,p)=>n+(p.memory?.workingSetSize||0),0),processes:app.getAppMetrics().length,tree:{rssKiB:tree.reduce((v,x)=>v+x[2],0),cpuSeconds:tree.reduce((v,x)=>v+x[3],0),processes:tree.length}};}
async function main(){
 await Promise.all([first,second].map(s=>new Promise(r=>s.listen(0,'127.0.0.1',r))));
 const origin='http://127.0.0.1:'+first.address().port,other='http://127.0.0.1:'+second.address().port;
 redirectOrigin=other;require('../src/main.cjs');await app.whenReady();win=await until(()=>BrowserWindow.getAllWindows()[0],'main window');win.setBounds({x:20,y:20,width:1500,height:940});
 const ui=script=>win.webContents.executeJavaScript(script),call=(name,...args)=>ui('window.zero.'+name+'('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const status=()=>call('automationServer',{action:'status'}),act=q=>call('automationServer',q),layout=q=>call('layout',q),focus=async()=>{win.focus();win.webContents.focus();await until(()=>win.isFocused()&&win.webContents.isFocused(),'main focus');};
 const click=async(label)=>{await focus();await until(()=>ui('(()=>{const b=[...document.querySelectorAll("[aria-label=\\"Automation Server\\"] button")].find(x=>x.textContent.trim()==='+JSON.stringify(label)+'&&!x.disabled);if(!b)return false;b.scrollIntoView({block:"center"});b.click();return true;})()'),'button '+label);};
 const command=async(line)=>{const r=await call('command',line);assert(r.ok,JSON.stringify(r));return r.data;};
 async function stage(name,fn){console.log('PHASE13_STAGE_BEGIN '+name);await fn();report.stages.push(name);console.log('PHASE13_STAGE_PASS '+name);}
 const count=()=>guest.executeJavaScript('Number(document.body.dataset.count||0)');
 await until(()=>ui('!!window.zero&&!!document.querySelector("#tabs button")'),'renderer');await focus();await command('open '+origin+'/');guest=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/'),'local fixture guest');
 assert.deepEqual(await guest.executeJavaScript('({zero:typeof window.zero,require:typeof require,process:typeof process})'),{zero:'undefined',require:'undefined',process:'undefined'});
 await layout({action:'mode',kind:'workspace',mode:'docked'});await layout({action:'side',side:'right'});await layout({action:'tool',tool:'settings'});
 await until(()=>ui('!!document.querySelector("[aria-label=\\"Automation Server\\"]")'),'automation UI');
 await ui('document.querySelector("[aria-label=\\"Automation Server\\"]").scrollIntoView({block:"start"})');
 await stage('default-disabled-and-enable',async()=>{const s=await status();assert.equal(s.enabled,false);assert.equal(s.socketPath,null);report.disabled=metrics();await shot('disabled');await click('Enable Automation Server');const on=await until(async()=>{const s=await status();return s.enabled&&s;},'enabled');endpoint=on.socketPath;assert.equal(fs.lstatSync(endpoint).mode&0o777,0o600);assert.equal(fs.lstatSync(path.dirname(endpoint)).mode&0o777,0o700);report.enabled=metrics();await shot('enabled');});
 // Explicit user action creates a ticket; no shell environment or command line carries it.
 async function issue(){await click('Connect Application');const code=await until(()=>ui('document.querySelector("input[aria-label=\\"Pairing code\\"]")?.value'),'one-use code in trusted settings');const s=await status();return {code,socketPath:s.socketPath,instance:s.instance};}
 async function approvePending(){const pending=await until(async()=>{const s=await status();return s.pending[0];},'pending client');await ui('document.querySelector("[aria-label=\\"Pending client\\"]")?.scrollIntoView({block:"center"})');await shot('pending');await click('Approve client');await until(async()=> (await status()).clients.some(c=>c.label===pending.label),'connected client');return pending;}
 async function connect(caps){const p=await issue(),client=new Client(p.socketPath,p.instance),pending=client.connect(p.code,'Native test client',caps);pending.catch(()=>{});await approvePending();await pending;return client;}
 await stage('document-events-and-keyboard-pairing',()=>require('./navigation-events.cjs')({guest,origin,connect,until,act,focus,command,ui,x,held}));
 await stage('readonly-denials-and-revoke',async()=>{const c=await connect(['metadata','events']);try{const begin=performance.now();for(let i=0;i<8;i++)assert.equal((await c.request('page.title')).title,'Bowl protocol fixture');report.timings.push({readCount:8,totalMs:performance.now()-begin});report.connected=metrics();await shot('connected');await assert.rejects(c.request('element.click',{ref:'@0123456789abcdef-1'}),{code:'CAPABILITY_DENIED'});await assert.rejects(c.request('page.title',{tabId:999}),{code:'INVALID_REQUEST'});await assert.rejects(c.request('browser.eval',{}),{code:'UNSUPPORTED_METHOD'});assert.equal(await count(),0);await click('Revoke client');await until(()=>c.closed,'revoked');await assert.rejects(c.request('page.title'));assert.equal(await count(),0);await shot('revoked');}finally{c.closePending();}});
 await stage('native-system-terminal-reference-clients',async()=>{
  await focus();await layout({action:'mode',kind:'terminal',mode:'docked'});await call('localTerminal',{action:'view',view:'system'});const consent=nativeConsent();consent.catch(()=>{});const shell=await call('localTerminal',{action:'create',profile:'bash'});await consent;assert(shell.id);
  const output=async()=>{const r=await call('localTerminal',{action:'read',id:shell.id,after:0});return r.entries.map(x=>x.text).join('');};
  await until(async()=> (await output()).length>0,'native shell');
  async function input(text){await focus();await call('localTerminal',{action:'input',id:shell.id,text});}
  for(const [label,exe,file,marker] of [['Python','python3','python.py','PYTHON'],['Node','node','node.cjs','NODE']]){
   const pair=await issue(),script=path.join(__dirname,'reference-clients',file),before=(await output()).length;
   await input(exe+' '+JSON.stringify(script)+' '+JSON.stringify(pair.socketPath)+' '+JSON.stringify(pair.instance)+' --fixture\n');
   await until(async()=> (await output()).slice(before).includes('One-use pairing code (hidden):'),'private code prompt');
   await input(pair.code+'\n');const d=dialog('allow',label.toLowerCase()+'-review');await approvePending();await d;
   for(let i=1;i<4;i++)await dialog('allow');
   await until(async()=> (await output()).slice(before).includes(marker+'_CLIENT_PASS'),label+' native client completion',25000);
   const text=(await output()).slice(before);assert(text.includes(marker+'_TITLE'));assert(text.includes(marker+'_DISCOVERY'));assert(text.includes(marker+'_TABLE'));assert(text.includes(marker+'_PROCESSED'));assert(text.includes(marker+'_FIXTURE_PASS'));assert(!text.includes(pair.code),'Pairing credential echoed in native terminal');
   assert.equal(await count(),label==='Python'?2:4);report.clients.push({language:label,nativePty:true,fixtureOperations:4,success:true});await shot(label.toLowerCase()+'-terminal');
   await until(async()=> (await status()).clients.length===0,'client disconnect');
  }
  await focus();await call('localTerminal',{action:'close',id:shell.id});await layout({action:'mode',kind:'terminal',mode:'hidden'});
 });
 await stage('complete-method-registry',async()=>{const c=await connect(['metadata','discover','interact','extract','events','navigate']);try{
 const seen=new Set(['session.connect']);
 const req=async(method,params={})=>{const result=await c.request(method,params);seen.add(method);return result;};
 const review=async(method,params,verify)=>{const d=dialog('allow');const pending=req(method,params);pending.catch(()=>{});await d;const result=await pending;if(verify)assert(await verify(),method+' DOM effect missing');return result;};
 const js=script=>guest.executeJavaScript(script);
 assert.equal((await req('protocol.info')).version,1);assert.equal((await req('session.info')).quota.mutationsRemaining,12);assert.equal((await req('session.capabilities')).length,6);assert.equal((await req('browser.version')).version,'0.0.1');assert.equal((await req('tab.listAuthorized')).length,1);assert.equal((await req('tab.info')).origin,origin);assert.equal((await req('page.title')).title,'Bowl protocol fixture');assert.equal((await req('page.url')).url,origin);assert.equal((await req('page.info')).origin,origin);
 await req('events.subscribe');let scan=await req('page.scan',{limit:100});const find=name=>{const row=scan.elements.find(e=>e.name===name);assert(row,'Missing '+name);return row.ref;};
 const input=find('Search fixture'),box=find('Include example'),select=scan.elements.find(e=>e.role==='combobox').ref,dbl=find('Double fixture'),hover=find('Hover fixture'),dynamic=find('Dynamic fixture'),disabled=find('Disabled fixture');
 assert.equal((await req('element.list',{offset:0,limit:2})).elements.length,2);assert.equal((await req('element.find',{name:'Duplicate fixture',role:'button'})).elements.length,2);assert.equal((await req('element.find',{name:'not present'})).elements.length,0);assert.equal((await req('element.info',{ref:disabled})).enabled,false);assert.equal((await req('element.exists',{ref:input})).exists,true);
 // Rate is fixed at 20 frames per second; pace the exhaustive matrix.
 await delay(1100);assert((await req('wait.visible',{ref:input})).matched);assert((await req('wait.exists',{ref:dynamic})).matched);
 await js("document.querySelector('#dynamic').hidden=true");assert((await req('wait.hidden',{ref:dynamic})).matched);await js("document.querySelector('#dynamic').hidden=false;document.querySelector('#disabled').disabled=false");assert((await req('wait.enabled',{ref:disabled})).matched);
 await review('element.focus',{ref:input},()=>js("document.activeElement.id==='search'"));
 await review('element.fill',{ref:input,value:'matrix'},()=>js("document.querySelector('#search').value==='matrix'"));
 await review('element.clear',{ref:input},()=>js("document.querySelector('#search').value===''"));
 await review('element.press',{ref:input,value:'ArrowRight'},()=>js("document.body.dataset.key==='ArrowRight'"));
 await review('element.check',{ref:box},()=>js("document.querySelector('input[type=checkbox]').checked"));
 await review('element.uncheck',{ref:box},()=>js("!document.querySelector('input[type=checkbox]').checked"));
 await review('element.select',{ref:select,value:'Second'},()=>js("document.querySelector('select').value==='Second'"));
 await review('element.doubleClick',{ref:dbl},()=>js("document.body.dataset.double==='yes'"));
 await review('element.hover',{ref:hover},()=>js("document.body.dataset.hover==='yes'"));
 assert.equal(await review('element.highlight',{ref:hover}),'Highlighted');
 await review('page.scroll',{direction:'bottom'},()=>js('scrollY>0'));
 await review('page.scroll',{direction:'top'},()=>js('scrollY===0'));
 assert.equal((await req('session.info')).quota.mutationsRemaining,0);
 await assert.rejects(c.request('element.click',{ref:dbl}),{code:'RATE_LIMITED'});
 const text=await req('data.extractText');assert(text.includes('Local automation fixture')&&!text.includes('hidden-token-value'));
 const links=await req('data.extractLinks');assert(links.some(x=>x.text.includes('Visible fixture link')&&x.href===origin));assert(!JSON.stringify(links).includes('fixture-query-secret'));
 const images=await req('data.extractImages');assert(images.some(x=>x.alt==='Visible fixture image'));assert((await req('data.extractTable'))[0].length>=5);
 assert((await req('wait.text',{text:'Local automation fixture'})).matched);
 const old=find('Replaceable control');await js("document.querySelector('#replace').click()");await assert.rejects(c.request('element.info',{ref:old}),{code:'STALE_ELEMENT'});
 await js("const b=document.createElement('button');b.textContent='Inserted fixture';document.querySelector('#matrix').append(b)");scan=await req('page.scan',{limit:100});assert(find('Inserted fixture'));
 const started=c.events.filter(x=>x.event==='operation.started').length;await req('events.unsubscribe');await req('page.title');assert.equal(c.events.filter(x=>x.event==='operation.started').length,started);
 await req('session.disconnect');await until(()=>c.closed,'matrix disconnect');report.methods=[...seen];console.log('PHASE13_METHODS '+JSON.stringify(report.methods));await shot('method-matrix');
 }finally{c.closePending();}});
 await stage('dom-grants-and-isolation',async()=>{
  const basic=await connect(['metadata']);
  try{
   assert.equal((await basic.request('dom.support')).pageSize,20);
   await assert.rejects(basic.request('dom.read',{op:'inspect'}),{code:'CAPABILITY_DENIED'});
   await basic.disconnect();
  }finally{basic.closePending();}
  const extraction=await connect(['extract']);
  try{await assert.rejects(extraction.request('dom.data',{ref:'fixture'}),{code:'CAPABILITY_DENIED'});await extraction.disconnect();}finally{extraction.closePending();}
  const first=await connect(['dom']);
  let ref;
  try{
   const body=await first.request('dom.read',{op:'find',query:'body'});
   ref=body.rows[0].ref;
   assert.equal(body.rows[0].tag,'body');
   assert(!JSON.stringify(body).includes('fixture-hidden-value'));
   await assert.rejects(first.request('dom.style',{ref}),{code:'CAPABILITY_DENIED'});
   await assert.rejects(first.request('dom.data',{ref}),{code:'CAPABILITY_DENIED'});
   await assert.rejects(first.request('dom.read',{op:'find',query:'body:has(*)'}),{code:'INVALID_REQUEST'});
   await first.disconnect();
  }finally{first.closePending();}
  const second=await connect(['dom','styles']);
  try{
   await assert.rejects(second.request('dom.read',{op:'inspect',ref}),{code:'STALE_ELEMENT'});
   const own=(await second.request('dom.read',{op:'find',query:'body'})).rows[0];
   assert.notEqual(own.ref,ref);
   assert((await second.request('dom.style',{ref:own.ref})).details.length>0);
   await second.disconnect();
  }finally{second.closePending();}
 });
 await stage('saved-program-review',async()=>{
  const workflow={version:2,name:'Synthetic count',origin,limits:{steps:4,iterations:2,ms:20000},steps:[
   {action:'locate',target:{name:'Search fixture'},as:'found',breakpoint:true},
   {action:'assert',when:{left:{from:'found'},op:'eq',right:{literal:1}}}
  ]};
  const row=await call('workflowLibrary',{action:'save',id:null,workflow});
  const c=await connect(['metadata','discover','extract','interact']);
  try{
   const params={workflowId:row.id};
   assert.equal((await c.request('workflow.support')).version,2);
   assert.equal((await c.request('workflow.validate',params)).operations,2);
   const id='approvedProgram',d=dialog('allow','program-review'),pending=c.request('workflow.run',params,id);
   pending.catch(()=>{});await d;
   await until(async()=> (await c.request('workflow.status',{id})).status==='paused','paused program',5000);
   await assert.rejects(c.request('workflow.resume',{id:'other'}),{code:'OPERATION_BUSY'});
   await c.request('workflow.resume',{id});
   assert.equal((await pending).completedSteps,2);
   assert.equal((await c.request('session.info')).quota.mutationsRemaining,0);
   await c.disconnect();
  }finally{c.closePending();}
  await call('workflowLibrary',{action:'delete',id:row.id});
 });
 await stage('stale-reference-and-cancel-review',async()=>{const c=await connect(['metadata','discover','interact','extract','events']);try{await c.request('events.subscribe');const scan=await c.request('page.scan',{limit:50});assert(!JSON.stringify(scan).includes('fixture-hidden-value'));assert(!scan.elements.some(e=>['Sensitive fixture','Sensitive OTP label','hidden-accessible-secret'].includes(e.name)));for(const method of ['data.extractText','data.extractLinks','data.extractImages','data.extractTable'])assert(!JSON.stringify(await c.request(method)).includes('hidden-'));await assert.rejects(c.request('wait.text',{text:'hidden-text-secret',timeoutMs:300}),{code:'OPERATION_TIMEOUT'});const button=scan.elements.find(e=>e.name==='Run fixture');assert(button);const next=await c.request('page.scan',{limit:50});await assert.rejects(c.request('element.click',{ref:button.ref}),{code:'STALE_ELEMENT'});assert.equal(await count(),4);
 const fresh=next.elements.find(e=>e.name==='Run fixture');const requestId=randomUUID(),operation=c.request('element.click',{ref:fresh.ref},requestId);operation.catch(()=>{});await until(()=>execFileSync('wmctrl',['-l'],{encoding:'utf8'}).includes('Bowl external automation'),'pending native action review');await shot('operation-pending');assert((await c.request('request.cancel',{id:requestId})).requested);await assert.rejects(operation,{code:'OPERATION_CANCELLED'});assert.equal(await count(),4);assert(c.events.some(e=>e.event==='operation.started'));await until(async()=> !(await status()).clients[0]?.operation,'drained executor');const denial=dialog('cancel');const denied=c.request('element.click',{ref:fresh.ref});denied.catch(()=>{});await denial;await assert.rejects(denied,{code:'USER_DENIED'});assert.equal(await count(),4);const disconnected=c.request('element.click',{ref:fresh.ref});disconnected.catch(()=>{});await until(()=>execFileSync('wmctrl',['-l'],{encoding:'utf8'}).includes('Bowl external automation'),'pending review before disconnect');c.closePending();await assert.rejects(disconnected);await until(()=>!execFileSync('wmctrl',['-l'],{encoding:'utf8'}).includes('Bowl external automation'),'dialog cancelled on disconnect');assert.equal(await count(),4);}finally{c.closePending();}});
 await stage('multiple-clients-and-locks',async()=>{const a=await connect(['metadata','discover','extract','events']),b=await connect(['metadata','discover']);try{report.multi=metrics();const first=await a.request('page.scan',{limit:50});await b.request('page.scan',{limit:50});await assert.rejects(a.request('element.info',{ref:first.elements[0].ref}),{code:'STALE_ELEMENT'});const id=randomUUID(),pending=a.request('wait.text',{text:'never-present-owl13',timeoutMs:3000},id);pending.catch(()=>{});await until(async()=> (await status()).clients.some(c=>c.operation?.id===id),'wait lock held');await assert.rejects(b.request('page.title'),{code:'OPERATION_BUSY'});await a.request('request.cancel',{id});await assert.rejects(pending,{code:'OPERATION_CANCELLED'});const times=[],cpu=process.cpuUsage(),start=performance.now();for(let i=0;i<8;i++){const at=performance.now();assert.equal((await b.request('page.title')).title,'Bowl protocol fixture');times.push(performance.now()-at);}times.sort((x,y)=>x-y);const used=process.cpuUsage(cpu);report.timings.push({readCount:8,p50Ms:times[3],p95Ms:times[7],elapsedMs:performance.now()-start,mainCpuMicroseconds:used.user+used.system});await a.disconnect();await b.disconnect();}finally{a.closePending();b.closePending();}});
 await stage('scope-invalidation-and-navigation',async()=>{let c=await connect(['metadata','navigate','events']);await c.request('events.subscribe');await assert.rejects(c.request('page.navigate',{url:other+'/'}),{code:'ORIGIN_CHANGED'});assert.equal(guest.getURL(),origin+'/');const d=dialog('allow','navigation-review');const nav=c.request('page.navigate',{url:origin+'/next'});nav.catch(()=>{});await d;const result=await nav;assert(result.dispatched&&result.authorizationEnds);await until(()=>guest.getURL()===origin+'/next'&&!guest.isLoading(),'reviewed same-origin navigation');await until(()=>c.closed,'new document revoked');assert(c.events.some(e=>e.event==='page.navigationStarted'||e.event==='session.ended'));await assert.rejects(c.request('page.title'));await focus();await command('open '+origin+'/');await until(()=>guest.getURL()===origin+'/'&&!guest.isLoading(),'fixture restored');c=await connect(['metadata','navigate']);const rd=dialog('allow');const reload=c.request('page.reload');reload.catch(()=>{});await rd;assert((await reload).authorizationEnds);await until(()=>c.closed,'reload authorization ended');await until(()=>!guest.isLoading(),'reload drained');c=await connect(['metadata']);await focus();await command('open '+other+'/');await until(()=>c.closed,'cross-origin session invalidated');await assert.rejects(c.request('page.title'));await focus();await command('tab private');await assert.rejects(act({action:'pair'}));const s=await status();assert.equal(s.clients.length,0);});
 await stage('review-races-and-document-transitions',async()=>{
  await focus();await command('tab new');await command('open '+origin+'/race-fixture');guest=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/race-fixture'),'race fixture');
  let c=await connect(['metadata','discover','interact','events']);try{
   await c.request('events.subscribe');let scan=await c.request('page.scan',{limit:100}),ref=scan.elements.find(x=>x.name==='Pending fixture').ref;
   const review=c.request('element.click',{ref});review.catch(()=>{});await until(()=>execFileSync('wmctrl',['-l'],{encoding:'utf8'}).includes('Bowl external automation'),'review before replacement');
   await guest.executeJavaScript("const b=document.querySelector('#pending');const replacement=b.cloneNode(true);replacement.onclick=()=>document.body.dataset.pending='replacement';b.replaceWith(replacement)");await dialog('allow');await assert.rejects(review,{code:'STALE_ELEMENT'});assert.equal(await guest.executeJavaScript('document.body.dataset.pending||null'),null);
   scan=await c.request('page.scan',{limit:100});ref=scan.elements.find(x=>x.name==='Pending fixture').ref;const revoked=c.request('element.click',{ref});revoked.catch(()=>{});await until(()=>execFileSync('wmctrl',['-l'],{encoding:'utf8'}).includes('Bowl external automation'),'review before revoke');
   // Revoke through the trusted main renderer; if native modal prevents focus,
   // the existing browser Stop command is separately tested by cancellation.
   await c.request('request.cancel',{id:(await c.request('session.info')).operation.id});await assert.rejects(revoked,{code:'OPERATION_CANCELLED'});assert.equal(await guest.executeJavaScript('document.body.dataset.pending||null'),null);
   await c.disconnect();
  }finally{c.closePending();}
  c=await connect(['metadata','events']);await c.request('events.subscribe');await guest.executeJavaScript("location.hash='changed'");await until(()=>c.closed,'same-document navigation invalidates authority');await assert.rejects(c.request('page.title'));
  await focus();await command('open '+origin+'/');await until(()=>guest.getURL()===origin+'/'&&!guest.isLoading(),'fixture reload');c=await connect(['metadata','navigate','events']);await c.request('events.subscribe');const d=dialog('allow');const nav=c.request('page.navigate',{url:origin+'/redirect'});nav.catch(()=>{});await d;const result=await nav;assert(result.dispatched&&result.authorizationEnds);await until(()=>c.closed,'redirect invalidation');await until(()=>!guest.isLoading(),'redirect drained');assert.equal(redirectHits,0,'cross-origin redirect must not reach second fixture');assert(!guest.getURL().startsWith(other));await assert.rejects(c.request('page.title'));
 });
 await stage('crash-switch-close-and-disable',async()=>{
  await focus();await command('tab new');await command('open '+origin+'/switch-first');guest=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/switch-first'&&!c.isLoading()),'new guest');
  let c=await connect(['metadata','events']);await c.request('events.subscribe');await focus();await command('tab new');await until(()=>c.closed,'tab switch invalidation');await assert.rejects(c.request('page.title'));await focus();await command('open '+origin+'/switch-second');guest=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/switch-second'&&!c.isLoading()),'active guest');
  c=await connect(['metadata','events']);await c.request('events.subscribe');await focus();const info=await c.request('tab.info');await command('tab close '+info.tabId);await until(()=>c.closed,'tab close invalidation');assert(c.events.some(e=>e.event==='tab.closed'));
  await focus();await command('tab new');await command('open '+origin+'/crash-target');guest=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/crash-target'&&!c.isLoading()),'crash guest');c=await connect(['metadata','events']);await c.request('events.subscribe');guest.forcefullyCrashRenderer();await until(()=>c.closed,'crash invalidation');await assert.rejects(c.request('page.title'));assert(c.events.some(e=>e.event==='page.crashed'||e.event==='session.ended'));await focus();const challenge=await command('tab recover');assert(challenge.confirmationRequired);assert(/^tab recover [a-f0-9-]{36}$/.test(challenge.command),'Recovery confirmation command missing');await command(challenge.command);await until(()=>guest.isDestroyed(),'old renderer destroyed');await focus();await command('open '+origin+'/');await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/'&&!c.isLoading()),'settled recovery');c=await connect(['metadata']);await click('Disable Automation Server');await until(()=>c.closed,'disable live connection');assert(!fs.existsSync(endpoint));await click('Enable Automation Server');const st=await until(async()=>{const s=await status();return s.enabled&&s;},'reenabled');endpoint=st.socketPath;
 });
 await stage('bounded-soak-and-private-extraction',async()=>{
  await focus();await command('open '+origin+'/soak');guest=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/soak'),'soak target');
  await guest.executeJavaScript('(()=>{const f=document.createElement("iframe");f.src='+JSON.stringify(other+'/isolated-frame')+';document.body.append(f);})()');await until(()=>guest.mainFrame.framesInSubtree.some(f=>f.url===other+'/isolated-frame')&&!guest.isLoading(),'cross-origin frame loaded');
  report.soak={cycles:5,requests:0,latencies:[],before:metrics(),maxQueuedBytes:0};
  for(let cycle=0;cycle<5;cycle++){const c=await connect(['metadata','discover','extract','events']);try{
   await c.request('events.subscribe');for(let i=0;i<12;i++){const at=performance.now();await c.request('page.title');report.soak.latencies.push(performance.now()-at);report.soak.requests++;}const scan=await c.request('page.scan',{limit:100});assert(!JSON.stringify(scan).includes('cross-origin-frame-secret'));assert(!(await c.request('data.extractText')).includes('cross-origin-frame-secret'));report.soak.requests+=2;
   const st=await status();report.soak.maxQueuedBytes=Math.max(report.soak.maxQueuedBytes,st.resources.queuedBytes);await c.disconnect();await until(async()=> (await status()).resources.connections===0,'soak socket cleanup');
  }finally{c.closePending();}}
  const c=await connect(['metadata','extract']);try{await guest.executeJavaScript("const e=document.createElement('p');e.id='oversized';e.textContent='漢'.repeat(100000);document.body.append(e)");await assert.rejects(c.request('data.extractText'),{code:'PAYLOAD_TOO_LARGE'});assert.equal((await c.request('page.title')).title,'Bowl protocol fixture');await c.disconnect();}finally{c.closePending();}
  const values=report.soak.latencies.sort((a,b)=>a-b);report.soak.p50Ms=values[Math.floor(values.length*.5)];report.soak.p95Ms=values[Math.floor(values.length*.95)];delete report.soak.latencies;report.soak.after=metrics();await until(async()=> (await status()).resources.connections===0&& (await status()).resources.active===0,'all soak connections drained');
 });
 await stage('disable-and-cleanup',async()=>{await click('Disable Automation Server');await until(async()=> !(await status()).enabled,'disabled');assert(!fs.existsSync(endpoint));report.cleaned=metrics();await shot('shutdown-disabled');});
 await stage('shutdown-with-live-client',async()=>{await focus();await command('tab new');await command('open '+origin+'/');await click('Enable Automation Server');const s=await until(async()=>{const s=await status();return s.enabled&&s;},'server reenabled');const client=await connect(['metadata','events']);await client.request('events.subscribe');win.close();await until(()=>win.isDestroyed(),'browser closed');await until(()=>client.closed,'live socket closed');assert(!fs.existsSync(s.socketPath));});
 fs.mkdirSync('test-diagnostics',{recursive:true});fs.writeFileSync('test-diagnostics/phase13-report.json',JSON.stringify(report,null,2));console.log('PHASE13_REPORT '+JSON.stringify(report));verifiedShutdown=true;app.quit();
}
app.on('window-all-closed',()=>{first.close();second.close();if(!failed)app.quit();});
main().catch(e=>{failed=true;console.error(e.stack);try{fs.mkdirSync('test-diagnostics',{recursive:true});execFileSync('scrot',['-o',path.resolve('test-diagnostics','phase13-failure.png')]);}catch{}first.close();second.close();app.exit(1);});
