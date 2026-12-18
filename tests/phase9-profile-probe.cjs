'use strict';
// Native upgrade probe. Test-only synthetic data; never run against a personal profile.
const {app,BrowserWindow,webContents}=require('electron');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [root,profile,mode,url,record,bowlUpgrade]=process.argv.slice(2);
assert(path.isAbsolute(root)&&path.isAbsolute(profile)&&path.isAbsolute(record));
assert(['seed','verify'].includes(mode));assert(new URL(url).hostname==='127.0.0.1');
assert(path.basename(profile).startsWith('phase9-test-'),'Disposable profile required');
app.setPath('userData',profile);
require(path.join(root,'src/main.cjs'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<150;i++){const v=await fn();if(v)return v;await delay(100);}throw Error('Native profile probe timeout');}
const watchdog=setTimeout(()=>app.exit(1),60000);
app.whenReady().then(async()=>{
 const w=await until(()=>BrowserWindow.getAllWindows()[0]),ui=s=>w.webContents.executeJavaScript(s);
 await until(()=>ui('Boolean(window.zero && document.querySelector("#tabs button"))').catch(()=>false));
 assert.equal(app.getPath('userData'),profile);assert.equal(app.getPath('sessionData'),profile);
 const call=(name,...args)=>ui('window.zero.'+name+'('+args.map(x=>JSON.stringify(x)).join(',')+')');
 const ok=async line=>{const result=await call('command',line);assert.equal(result.ok,true,result.code);return result.data;};
 const workflow={version:1,name:'Phase 8 migration fixture',origin:url,steps:[{action:'extract',kind:'table'}]};
 const script={version:1,name:'Phase 8 draft fixture',origin:url,source:'// synthetic draft, never executed'};
 await ok('open '+url+'/');const page=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===url+'/'));
 await until(()=>page.executeJavaScript('document.readyState==="complete"'));
 const settings=await call('getSettings');
 if(mode==='seed'){
  await call('saveSettings',{...settings,theme:'light',terminalFontSize:15,onboardingDismissed:true});
  await call('libraryAction','toggle-bookmark');
  const flow=await call('workflowLibrary',{action:'save',id:null,workflow});
  const draft=await call('scriptLibrary',{action:'save',id:null,script});
  const review=await ok('extension install zero.link-collector');await ok(review.command);await ok('extension enable zero.link-collector');
  await call('layout',{action:'side',side:'left'});await call('layout',{action:'mode',kind:'terminal',mode:'floating'});
  await page.session.cookies.set({url,name:'phase9_fixture',value:'synthetic',expirationDate:Math.floor(Date.now()/1000)+3600});
  await page.executeJavaScript('localStorage.setItem("phase9_fixture","synthetic")');await page.session.cookies.flushStore();page.session.flushStorageData();
  fs.writeFileSync(record,JSON.stringify({workflowId:flow.id,scriptId:draft.id,appName:app.getName()}),{mode:0o600});
 }else{
  const expected=JSON.parse(fs.readFileSync(record,'utf8'));
  assert.equal(app.getName(),path.basename(root)==='phase8-baseline'?expected.appName:path.basename(root)==='phase9-withdrawn'?'0xBrowser':['phase9-approved','phase13-baseline'].includes(path.basename(root))?'0xOwl':'Bowl','Unexpected runtime identity');
  assert.equal(settings.theme,'light');assert.equal(settings.terminalFontSize,15);assert.equal(settings.onboardingDismissed,true);
  const lib=await call('getLibrary');assert(lib.bookmarks.some(x=>x.url===url+'/'));assert(lib.history.some(x=>x.url===url+'/'));
  const flows=await call('workflowLibrary',{action:'list'});assert.equal(flows.length,1);assert.equal(flows[0].id,expected.workflowId);assert.deepEqual(flows[0].workflow,workflow);
  const drafts=await call('scriptLibrary',{action:'list'});assert.equal(drafts.length,1);assert.equal(drafts[0].id,expected.scriptId);assert.deepEqual(drafts[0].script,script);
  const ext=await ok('extension info zero.link-collector');assert.equal(ext.enabled,true);assert.equal(ext.reviewRequired,false);
  const state=await call('getState');assert.equal(state.layout.side,'left');assert.equal(state.layout.terminal,'floating');assert.equal(state.tabs.find(t=>t.id===state.active).automationSession??null,null);
  await until(()=>BrowserWindow.getAllWindows().some(x=>x!==w&&x.isVisible()));
  const cookies=await page.session.cookies.get({url,name:'phase9_fixture'});assert.equal(cookies.length,1);assert.equal(cookies[0].value,'synthetic');
  assert.equal(await page.executeJavaScript('localStorage.getItem("phase9_fixture")'),'synthetic');
 }
 if(bowlUpgrade==='bowl-upgrade'){
  const p=await call('project',{action:'state'});assert.equal(p.root,null);assert.deepEqual(p.recents,[path.join(path.dirname(profile),'project')]);assert.equal(p.dirty,false);
  const owner=await until(()=>BrowserWindow.getAllWindows().find(x=>x!==w&&x.isVisible()));
  const state=await owner.webContents.executeJavaScript('window.zero.localTerminal({action:"state"})');
  assert.equal(state.preferredProfile,'bash');assert.equal(state.profile,'console');assert.equal(state.sessions.length,0);
  const a=await call('automationServer',{action:'status'});assert.equal(a.enabled,false);assert.equal(a.socketPath,null);assert.equal(a.clients.length,0);
  assert.equal(fs.readFileSync(path.join(path.dirname(profile),'project','README.md'),'utf8'),'synthetic retained project\n');
  console.log('BOWL_PROFILE_PREFS_PROJECT_AND_NO_AUTO_AUTH_VERIFIED '+mode);
 }
 const closed=new Promise(r=>w.once('closed',r));w.close();await closed;clearTimeout(watchdog);
 console.log('PHASE9_PROFILE_'+mode.toUpperCase()+'_VERIFIED');app.quit();
}).catch(e=>{console.error('PHASE9_PROFILE_FAILURE',e.message);clearTimeout(watchdog);app.exit(1);});
