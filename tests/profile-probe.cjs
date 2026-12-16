'use strict';
// Runs in a separate Electron process, using the actual application entry point.
const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict');
const profile=process.argv[2],mode=process.argv[3],url=process.argv[4];
app.setPath('userData',profile);
require('../src/main.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let stage='startup';function report(event,extra={}){console.log('PROFILE_EVENT '+JSON.stringify({mode,event,stage,...extra}));}
async function until(fn,ms=30000){const end=Date.now()+ms;while(Date.now()<end){if(await fn())return;await delay(100);}throw Error('Profile probe timeout: '+stage);}
const watchdog=setTimeout(()=>{report('failure',{message:'watchdog expired'});app.exit(1);},120000);
app.whenReady().then(async()=>{
 // A secondary process must exit before reaching this point.
 if(mode==='secondary')throw Error('Secondary reached ready');
 let w;await until(()=>Boolean(w=BrowserWindow.getAllWindows()[0]));
 const ui=s=>w.webContents.executeJavaScript(s);
 const button=label=>'Array.from(document.querySelectorAll(".extension-workspace button")).find(b=>b.textContent==='+JSON.stringify(label)+')';
 async function clickReady(label){await until(()=>ui('Boolean('+button(label)+'&&!'+button(label)+'.disabled)'));await ui(button(label)+'.click()');}
 async function diagnostic(){return ui('({notice:document.querySelector(".extension-workspace > p[role=status]")?.textContent,buttons:Array.from(document.querySelectorAll(".extension-workspace button")).map(b=>({label:b.textContent,disabled:b.disabled}))})');}
 await until(()=>ui('Boolean(window.zero && document.querySelector("#tabs button"))').catch(()=>false));
 const ok=async line=>{const r=await ui('window.zero.command('+JSON.stringify(line)+')');assert.equal(r.ok,true,JSON.stringify(r));return r.data;};
 stage='navigation';await ok('open '+url);stage='migration';
 const rows=await ok('extension list');
 if(mode==='primary'){
  assert.equal(rows.installed.length,2);
  assert.equal(rows.installed.find(r=>r.manifest.id==='zero.table-exporter').reviewRequired,true);
  assert.equal(rows.installed.find(r=>r.manifest.id==='zero.link-collector').enabled,true);
  stage='quarantine UI';await ui('window.zero.layout({action:"mode",kind:"workspace",mode:"docked"})');await until(()=>ui('Boolean(document.querySelector("[title=Extensions]"))'));await ui('document.querySelector("[title=Extensions]").click()');
  await until(()=>ui('document.querySelector(".extension-workspace")?.textContent.includes("Quarantined")'));
  await ui('Array.from(document.querySelectorAll(".extension-workspace .library-row")).find(b=>b.textContent.includes("Quarantined")).click()');
  await until(()=>ui('document.querySelector(".extension-workspace")?.textContent.includes("Bundled definition changed")'));
  assert(await ui('Array.from(document.querySelectorAll(".extension-workspace button")).find(b=>b.textContent==="Review run").disabled'));
  assert(await ui('Array.from(document.querySelectorAll(".extension-workspace button")).find(b=>b.textContent==="Enable").disabled'));
  stage='replacement review';try{await clickReady('Review replacement package');
  await until(()=>ui('document.querySelector(".extension-workspace")?.textContent.includes("Explicit approval")'));
  stage='replacement confirmation';await clickReady('Confirm reviewed action');
  stage='replacement refresh';await until(()=>ui('Boolean('+button('Enable')+'&&!'+button('Enable')+'.disabled&&!'+button('Confirm reviewed action')+')'));}catch(e){report('failure',{message:e.message,ui:await diagnostic().catch(()=>null)});throw e;}
  assert.equal((await ok('extension info zero.table-exporter')).reviewRequired,false);
  assert.equal((await ok('extension info zero.table-exporter')).enabled,false);
  stage='execution';await ok('extension enable zero.table-exporter');
  const review=await ok('extension prepare zero.table-exporter');
  assert.equal((await ok(review.command)).status.status,'completed');
  assert.equal((await ok('extension info zero.link-collector')).enabled,true);
  stage='layout persistence';await ui('window.zero.layout({action:"side",side:"left"})');await ui('window.zero.layout({action:"mode",kind:"terminal",mode:"floating"})');await until(()=>{const terminal=BrowserWindow.getAllWindows().find(w=>w.getTitle()==='0xOwl Terminal'&&w.isVisible());if(!terminal)return false;const saved=JSON.parse(require('node:fs').readFileSync(require('node:path').join(profile,'zero-layout.json'),'utf8'));const bounds=terminal.getBounds();return saved.terminalRect&&['x','y','width','height'].every(k=>saved.terminalRect[k]===bounds[k]);});assert.equal((await ui('window.zero.getState().then(s=>s.layout)')).terminal,'floating');
  stage='peer verification';report('ready');console.log('PROFILE_PRIMARY_READY');
  await until(()=>require('node:fs').existsSync(require('node:path').join(profile,'finish-probe')),60000);
  assert.equal((await ok('extension info zero.table-exporter')).enabled,true);
 }else if(mode==='restart'){
  assert.equal(rows.installed.length,2);
  assert(rows.installed.every(r=>r.enabled&&!r.reviewRequired));
  stage='layout restore';const restored=await ui('window.zero.getState().then(s=>s.layout)');assert.equal(restored.side,'left');assert.equal(restored.terminal,'floating');await until(()=>BrowserWindow.getAllWindows().some(w=>w.getTitle()==='0xOwl Terminal'&&w.isVisible()));await ui('window.zero.layout({action:"reset"})');await until(()=>BrowserWindow.getAllWindows().length===1);assert.equal((await ui('window.zero.getState().then(s=>s.layout)')).terminal,'hidden');console.log('PHASE8_PROFILE_LAYOUT_RESTART_VERIFIED');
  console.log('PROFILE_RESTART_VERIFIED');
 }else{assert.equal(rows.installed.length,0);const layout=await ui('window.zero.getState().then(s=>s.layout)');assert.equal(layout.workspace,'hidden');assert.equal(layout.terminal,'hidden');console.log('PROFILE_INDEPENDENT_VERIFIED');}
 stage='shutdown';report('closing');w.close();
}).catch(e=>{report('failure',{message:e.message});console.error(e);app.exit(1);});
