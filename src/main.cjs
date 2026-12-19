'use strict';
const {app,BrowserWindow,WebContentsView,ipcMain,session,dialog,Menu,clipboard,screen,nativeImage,shell}=require('electron');
// Fail closed if an external launcher attempts to disable Chromium's sandbox.
if(['no-sandbox','disable-setuid-sandbox'].some(flag=>app.commandLine.hasSwitch(flag)||process.argv.includes('--'+flag))){
  console.error('Bowl refuses to run without Chromium sandboxing.');
  app.exit(1);
}
app.enableSandbox();
// Capture the legacy Electron paths before changing the visible runtime name.
// The source and staged package productName aliases intentionally differ; Electron
// resolves the existing default or explicit --user-data-dir path before this code.
const fsProfile=require('node:fs');
const legacyPaths=['userData','sessionData'].map(key=>[key,app.getPath(key)]);
for(const [key,dir] of legacyPaths){fsProfile.mkdirSync(dir,{recursive:true,mode:0o700});app.setPath(key,dir);}
// Electron owns the profile lock for the entire process lifetime.
// Tests set their isolated userData path before loading this module.
const ownsProfile=app.requestSingleInstanceLock();
if(!ownsProfile){app.exit(0);}else{app.setName('Bowl');}

const path=require('node:path');
const demo=require('./main/onboarding-demo.cjs').createDemoServer();app.on('will-quit',()=>demo.close());
const {createStore}=require('./main/settings/store.cjs');
const {restoreURL,createSessionStore}=require('./main/browser/session-restore.cjs');
const {createDownloads}=require('./main/browser/downloads.cjs');
const {createPermissions}=require('./main/browser/site-permissions.cjs');
const {createPrinting}=require('./main/browser/printing.cjs');
const {secureSession}=require('./main/sessions/security.cjs');
const {registerIpc}=require('./main/ipc/handlers.cjs');
const {registerLocal}=require('./main/local/ipc.cjs');
const {createServer:createAutomationServer}=require('./main/automation/server.cjs');
const {createAdapter:createAutomationAdapter}=require('./main/automation/adapter.cjs');
const {registerAutomation}=require('./main/automation/ipc.cjs');
const {createAuthorization}=require('./main/permissions/authorization.cjs');
const {safeURL}=require('./core.cjs');
const {Registry,Executor,CommandError,guard}=require('./core/commands.cjs');
const {References}=require('./core/references.cjs');
const elements=require('./core/elements.cjs');
const domTree=require('./core/dom-tree.cjs');
const discovery=require('./core/discovery.cjs');
const monitoring=require('./core/monitor.cjs');
const waiting=require('./core/waiting.cjs');
const {Dataset}=require('./core/datasets.cjs');
const {createDatasetOperations}=require('./main/dataset-operations.cjs');
const {exportDataset}=require('./main/dataset-export.cjs');
const extraction=require('./core/extraction.cjs');
const fs=require('node:fs/promises');
const {safeExport}=require('./main/safe-export.cjs');
const recovery=require('./core/recovery.cjs');
const {shutdownTargets,bounded}=require('./main/browser/shutdown.cjs');
const workflows=require('./core/workflows.cjs');
const network=require('./core/network/capture.cjs');
const security=require('./core/security/analysis.cjs');
const localTest=require('./core/security/local-test.cjs');
const {createExtensionStore}=require('./main/extensions/store.cjs');
const {registerExtensions}=require('./main/extensions/manager.cjs');
const {syntaxCheck}=require('./core/script-drafts.cjs');
const {createScriptStore}=require('./main/settings/script-store.cjs');
const {registerScriptLibrary}=require('./main/ipc/script-library.cjs');
const recorder=require('./core/recorder.cjs');
const {createWorkflowStore}=require('./main/settings/workflow-store.cjs');
const {createGateway}=require('./main/permissions/workflow-gateway.cjs');
const {registerWorkflowLibrary}=require('./main/ipc/workflow-library.cjs');
const {isTrustedSender}=require('./main/ipc/handlers.cjs');
const {createLayout}=require('./main/browser/layout.cjs');
const {clearFind}=require('./main/browser/find.cjs');
const {installEditing,installPageShortcuts}=require('./main/browser/editing.cjs');
const {iconData}=require('./main/browser/favicon.cjs');
const {clampBounds}=require('./main/browser/viewport.cjs');
let layout,terminalSync=()=>{},terminalClose=()=>false;
let libraryRequest,automation,win,downloads,permissions,printing,sessionStore,store,workflowStore,scriptStore,extensionStore,gateway,active=0,next=1,revision=0,closing=false;const tabs=new Map(),closedTabs=[],privatePurges=new Set();let bounds={x:0,y:0,width:0,height:0};
function dialogWindow(){const focused=BrowserWindow.getFocusedWindow();return focused&&layout&&[...layout.windows.values()].includes(focused)?focused:win;}
const eligible=t=>!!t&&!closing&&!t.retiring&&!t.contents.isDestroyed()&&t.isInteractive()&&!executor.jobs.has(t.id)&&!executor.recoveries.has(t.id);
function current(){const t=tabs.get(active);if(!t)throw Error('No active tab');return t;}
function redactedURL(value){try{const u=new URL(value);return u.origin+u.pathname.replace(/[^/]+/g,'[path]');}catch{return '';}}
function snapshot(){
  return {layout:layout?.snapshot(),about:{version:require('../package.json').version,electron:process.versions.electron,chromium:process.versions.chrome,license:'MIT'},revision,active,tabs:[...tabs].filter(([,t])=>t.retiring||!t.contents.isDestroyed()).map(([id,t])=>{
    const identity={id,document:t.refs.document,scanGeneration:t.refs.generation,private:t.private,busy:executor.jobs.has(id)||executor.recoveries.has(id),blocked:!!t.retiring||!!executor.jobs.get(id)?.controller.signal.aborted,watch:monitoring.status(t),frameOrigin:t.frameSelection?.origin||null,workflowStatus:t.workflowStatus||null,recorderStatus:recorder.status(t),automationSession:authorization.status(t),protocolClients:automation?.clientCount(id)||0,datasetState:{datasetId:t.dataset.identity()?.datasetId||null,revision:t.dataset.identity()?.revision??null,producer:t.dataset.identity()?.producer||null,collecting:!!executor.jobs.get(id)?.datasetOwner||!!executor.jobs.get(id)?.name.startsWith('extract ')}};
    // Electron callbacks can be reentrant during close. Never query a native
    // WebContents or its view while destruction is in progress.
    if(t.retiring)return {...identity,title:'Recovering browser target',url:'',loading:false,crashed:!!t.recoveryWasCrashed};
    const w=t.contents;
    if(t.pendingRestore)return {...identity,title:new URL(t.pendingRestore).hostname,url:t.pendingRestore,loading:false,crashed:false};
    return {...identity,title:w.getTitle()||'New tab',favicon:t.private?undefined:t.favicon,connection:t.connection||'none',url:w.getURL(),loading:w.isLoading(),audible:w.isCurrentlyAudible(),muted:w.isAudioMuted(),crashed:w.isCrashed(),canGoBack:w.navigationHistory.canGoBack(),canGoForward:w.navigationHistory.canGoForward()};
  })};
}
function state(){automation?.sweep();terminalSync();revision++;if(!closing&&win&&!win.isDestroyed()&&!win.webContents.isDestroyed()){const value=snapshot();win.webContents.send('zero:state',value);layout?.broadcast('zero:state',value);}}
// The shell owns the available viewport, even when a new tab has no website.
// Suppress only the blank native surface; a reviewed workflow may navigate from a visible blank tab.
function displayPage(t,b=bounds){if(t.retiring||t.contents.isDestroyed())return;const url=t.contents.getURL();t.view.setBounds(b);t.view.setVisible(b.width>0&&b.height>0&&!!url&&url!=='about:blank');}
function show(id){if(tabs.get(active)?.retiring||tabs.get(id)?.retiring)throw new CommandError('RECOVERY_BLOCKED','Tab topology locked during target disposal; close the application if blocked');if(!tabs.has(id))throw new CommandError('INVALID_ARGUMENTS','Unknown tab');if(tabs.has(active)){if(active!==id){current().browserGesture=null;permissions.revoke(current());clearFind(current());current().terminalHistory=null;authorization.revoke(current());recovery.revokeChallenge(current());current().workflowChallenge=null;current().securityChallenge=null;current().extensionChallenge=null;current().extensionInstall=null;void recorder.pause(current());}if(active!==id&&!['tab new','tab private','tab switch','tab close'].includes(executor.jobs.get(active)?.name))executor.abort(current());win.contentView.removeChildView(current().view);}active=id;win.contentView.addChildView(current().view);layout?.raiseOverlays();const target=current();if(target.pendingRestore){const url=target.pendingRestore;target.pendingRestore=null;target.restoreInitial=true;void target.contents.loadURL(url).catch(()=>{target.restoreInitial=false;});}displayPage(target);state();}
function add(isPrivate=false,activate=true){if(tabs.size>=24)throw new CommandError('LIMIT','Maximum 24 tabs; close one first');if(closing||tabs.get(active)?.retiring)throw new CommandError('RECOVERY_BLOCKED','Cannot create tab while disposing target');const id=next++,partition=isPrivate?'zero-private-'+id:'persist:zero';secureSession(session.fromPartition(partition),{downloads,permissions});const view=new WebContentsView({webPreferences:{partition,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});const t={id,view,inspectionWindow:()=>win,contents:view.webContents,session:view.webContents.session,refs:new References(id),private:isPrivate,network:new network.Capture(),findings:[],dataset:new Dataset(),isInteractive:()=>!closing&&!t.retiring&&active===id&&bounds.width>0&&bounds.height>0,screenOrigin:()=>{const b=win.getContentBounds(),v=view.getBounds();return {x:b.x+v.x,y:b.y+v.y};}};t.revokeAutomation=()=>authorization.revoke(t);tabs.set(id,t);const w=view.webContents;
w.setZoomFactor(store.settings().defaultZoom);
const rememberGesture=()=>{if(!closing&&!t.retiring&&active===t.id&&!executor.jobs.has(t.id)&&!executor.recoveries.has(t.id))t.browserGesture={document:t.refs.document,expires:Date.now()+10000};};
w.on('before-mouse-event',(_e,input)=>{if(input.type==='mouseDown'&&input.button==='left')rememberGesture();});w.on('before-input-event',(_e,input)=>{if(input.type==='keyDown'&&!input.control&&!input.alt&&!input.meta&&['Enter',' '].includes(input.key))rememberGesture();});
installEditing(w,Menu,()=>win,{canUse:()=>t.isInteractive()&&!executor.jobs.has(id)&&!executor.recoveries.has(id),context:()=>t.refs.document,copyLink:url=>{if(eligible(t))void clipboard.writeText(url,'clipboard');},saveLink:url=>{if(eligible(t))try{downloads.explicit(t,url);}catch{}},navigate:label=>{if(!eligible(t))return;if(label==='Back'&&w.navigationHistory.canGoBack())w.navigationHistory.goBack();else if(label==='Forward'&&w.navigationHistory.canGoForward())w.navigationHistory.goForward();else if(label==='Reload')w.reload();},openLink:url=>{if(!t.isInteractive()||executor.jobs.has(id)||executor.recoveries.has(id)||tabs.size>=24)return;const target=safeURL(url);const newId=add(t.private);const nextTab=tabs.get(newId);void nextTab.contents.loadURL(target).catch(()=>{});}});installPageShortcuts(w,action=>{if(closing||active!==id)return;if(action==='print'){const doc=t.refs.document;setImmediate(()=>{if(eligible(t)&&t.refs.document===doc&&w.isFocused()&&win.isFocused())void printing.request(t).catch(()=>{});});return;}win.webContents.focus();win.webContents.send('zero:chrome-shortcut',action);});
w.on('page-favicon-updated',async(_event,urls)=>{if(t.retiring||closing||t.private||active!==id)return;let origin;try{origin=new URL(w.getURL()).origin;}catch{return;}const input=urls.find(u=>typeof u==='string'&&u.startsWith('data:image/png;base64,'))||urls[0];if(!input||t.faviconSource===input)return;t.faviconFetch?.abort();const controller=new AbortController(),doc=t.refs.document;t.faviconSource=input;t.faviconFetch=controller;const timeout=setTimeout(()=>controller.abort(),2000);try{const data=await iconData(input,origin,t.session,nativeImage,controller.signal);if(data&&!closing&&!t.retiring&&!controller.signal.aborted&&t.refs.document===doc&&t.faviconFetch===controller){t.favicon=data;state();}}catch{}finally{clearTimeout(timeout);if(t.faviconFetch===controller)t.faviconFetch=null;}});
w.on('did-start-navigation',(e,_url,_same,isMain)=>{if((e.isMainFrame??isMain)!==false&&!(e.isInPlace??_same)){t.connection='pending';t.faviconFetch?.abort();t.faviconSource=null;t.favicon=undefined;}});
w.on('did-finish-load',()=>{if(t.retiring||closing||t.connection==='failed')return;try{const p=new URL(w.getURL()).protocol;t.connection=p==='https:'?'https':p==='http:'?'http':'none';}catch{t.connection='none';}try{store.updateHistoryTitle({private:t.private,url:w.getURL(),title:w.getTitle()});}catch{console.warn('Browsing history title update failed');}state();});
w.on('did-fail-load',(_e,code,_description,_url,isMain)=>{if(isMain&&code!==-3&&!t.retiring&&!closing){t.connection='failed';state();}});
w.on('did-navigate',(_event,url)=>{if(t.retiring||closing)return;recorder.navigation(t,url);try{if(t.restoreInitial)t.restoreInitial=false;else store.record({private:t.private,url,title:w.getTitle()});}catch{console.warn('Browsing history write failed');}});
w.setWindowOpenHandler(()=>({action:'deny'}));const navigationGuard=(e,url)=>{const destination=e.url||url;try{safeURL(destination);if(t.protocolNavigationOrigin&&e.isMainFrame!==false&&new URL(destination).origin!==t.protocolNavigationOrigin){e.preventDefault();executor.abort(t);return;}if(gateway&&!gateway.navigationAllowed(t,destination,e.isMainFrame!==false)){e.preventDefault();executor.abort(t);}}catch{e.preventDefault();if(t.workflowScope)executor.abort(t);}};
w.on('will-navigate',navigationGuard);w.on('will-redirect',navigationGuard);
w.on('did-start-navigation',(e,url,_same,isMain)=>{if(t.workflowScope&&(e.isMainFrame??isMain)!==false&&!gateway.navigationAllowed(t,e.url||url,true))executor.abort(t);});
for(const event of ['did-start-navigation','render-process-gone','did-navigate-in-page'])w.on(event,()=>{if(t.retiring||closing)return;if(event==='render-process-gone'||event==='did-start-navigation')automation?.targetEvent(t.id,event==='render-process-gone'?'page.crashed':'page.navigationStarted');t.browserGesture=null;permissions.revoke(t);clearFind(t);authorization.revoke(t);t.terminalHistory=null;t.faviconFetch?.abort();t.faviconSource=null;t.favicon=undefined;if(event==='render-process-gone')t.network.pause('stopped');void recorder.pause(t);monitoring.invalidate(t);recovery.revokeChallenge(t);t.workflowChallenge=null;t.securityChallenge=null;t.extensionChallenge=null;t.extensionInstall=null;t.extensionResult=null;t.dataset.clear();const dataJob=executor.jobs.get(t.id);if(dataJob)dataJob.datasetStage=null;t.findings=[];t.frameSelection=null;t.frameCatalog=null;t.refs.invalidate();executor.abort(t,{navigation:event!=='render-process-gone'});state();});
w.debugger.on('message',(_event,method,params)=>{if(t.retiring||closing)return;t.network.event(method,params);recorder.event(t,method,params,t.isInteractive()&&!executor.jobs.has(t.id),state);monitoring.event(t,method,params,state);if(method==='Page.frameDetached'){monitoring.invalidate(t);recovery.revokeChallenge(t);t.workflowChallenge=null;t.securityChallenge=null;t.extensionChallenge=null;t.extensionInstall=null;t.extensionResult=null;t.dataset.clear();const dataJob=executor.jobs.get(t.id);if(dataJob)dataJob.datasetStage=null;t.findings=[];t.frameSelection=null;t.frameCatalog=null;t.refs.invalidate();executor.abort(t,{navigation:true});state();}});
w.debugger.on('detach',()=>{if(t.retiring||closing)return;t.network.pause('stopped');void recorder.pause(t);monitoring.invalidate(t);recovery.revokeChallenge(t);t.workflowChallenge=null;t.securityChallenge=null;t.extensionChallenge=null;t.extensionInstall=null;t.extensionResult=null;t.dataset.clear();const dataJob=executor.jobs.get(t.id);if(dataJob)dataJob.datasetStage=null;t.findings=[];t.frameSelection=null;t.frameCatalog=null;t.refs.invalidate();executor.abort(t);state();});
const loading=require('./main/automation/loading.cjs').loadingTracker();
w.on('did-start-loading',()=>loading.start(t.refs.document));
for(const event of ['did-navigate','page-title-updated','did-start-loading','did-stop-loading','did-fail-load','media-started-playing','media-paused','audio-state-changed'])w.on(event,()=>{if(!t.retiring&&!closing){if(event==='did-stop-loading'&&loading.stop(t.refs.document))automation?.targetEvent(t.id,'page.loaded');if(active===id)displayPage(t);state();}});
if(activate)show(id);return id;}
async function close(id){const old=tabs.get(id);if(!old)throw new CommandError('INVALID_ARGUMENTS','Unknown tab');if(old.retiring||executor.recoveries.has(id))throw new CommandError('BUSY','Target recovery is in progress');if(executor.jobs.has(id)&&executor.jobs.get(id).name!=='tab close')throw new CommandError('BUSY','Tab has pending operation; cancel and wait for it to drain before closing');if(id===active)win.contentView.removeChildView(old.view);if(!old.private&&!old.contents.isDestroyed()&&!old.contents.isCrashed()){const url=restoreURL(old.pendingRestore||old.contents.getURL());if(url){closedTabs.push(url);if(closedTabs.length>10)closedTabs.shift();}}permissions.revoke(old);downloads.disposeTab(old);clearFind(old);old.faviconFetch?.abort();old.network.pause('stopped');old.network.clear();old.dataset.clear();old.extensionResult=null;void recorder.discard(old);monitoring.invalidate(old);automation?.targetEvent(id,'tab.closed');tabs.delete(id);automation?.sweep();let purge;if(old.private){const ses=old.session;if(ses.isPersistent())throw Error('Refusing to clear persistent session');purge=(async()=>{if(!await recovery.awaitDestruction(old.contents,()=>old.contents.close({waitForBeforeUnload:false}),5000))throw Error('Private tab destruction not confirmed');await downloads.drainPrivate(old);await bounded((async()=>{await ses.clearData();await ses.clearAuthCache();await ses.closeAllConnections();})(),5000,'Private tab cleanup');})();privatePurges.add(purge);purge.then(()=>privatePurges.delete(purge),()=>privatePurges.delete(purge));}else old.view.webContents.close();if(id===active){active=0;if(tabs.size)show(tabs.keys().next().value);else add();}state();if(purge)await purge;return 'Closed';}
async function recoverTarget(t,signal,confirmation){
  const w=t.contents,job=executor.jobs.get(t.id);
  guard(signal);
  if(closing||active!==t.id||tabs.get(t.id)!==t||w.isDestroyed())throw new CommandError('CANCELLED','Recovery target changed');
  // Consume first so stale/replayed confirmation is denied even after a reload.
  if(confirmation)recovery.consumeChallenge(t,confirmation);
  const crashed=w.isCrashed();
  if(!crashed&&!job?.controller.signal.aborted)throw new CommandError('UNAVAILABLE','Recovery requires a crashed target or cancelled operation still draining');
  if(!confirmation)return recovery.issueChallenge(t);
  t.recoveryWasCrashed=crashed;
  permissions.revoke(t);downloads.disposeTab(t);const discardedSession=t.private?w.session:null;
  // Leave the IPC dispatch stack before initiating native teardown.
  await new Promise(resolve=>setImmediate(resolve));
  guard(signal);
  if(active!==t.id||tabs.get(t.id)!==t||closing)throw new CommandError('CANCELLED','Recovery target changed');
  const result=await recovery.retireTarget(t,signal,{
    owns:target=>tabs.get(target.id)===target,
    isActive:target=>active===target.id,
    windowOpen:()=>!closing&&!!win&&!win.isDestroyed(),
    dispatchClose:target=>{
      // The old job is already aborted or absent; do not send additional
      // browser/CDP requests into a target being retired.
      target.network.pause('stopped');target.network.clear();target.watch=null;target.recorder=null;target.refs.invalidate();target.dataset.clear();target.extensionResult=null;if(job)job.datasetStage=null;
      console.info('RECOVERY_STAGE',target.id,'detach-view');
      win.contentView.removeChildView(target.view);
      console.info('RECOVERY_STAGE',target.id,'close-contents');
      w.close({waitForBeforeUnload:false});
      console.info('RECOVERY_STAGE',target.id,'close-returned');
    },
    cleanup:async()=>{console.info('RECOVERY_STAGE',t.id,'destroyed-confirmed');if(discardedSession){if(discardedSession.isPersistent())throw Error('Refusing to clear persistent session');await downloads.drainPrivate(t);await discardedSession.clearData();await discardedSession.clearAuthCache();await discardedSession.closeAllConnections();}},
    remove:target=>{tabs.delete(target.id);if(active===target.id)active=0;},
    replace:(privateSession)=>{console.info('RECOVERY_STAGE',t.id,'create-replacement');return add(privateSession);}
  });
  state();
  return result;
}
function tabId(value){if(!/^[1-9]\d*$/.test(value)||!Number.isSafeInteger(Number(value)))throw new CommandError('INVALID_ARGUMENTS','Invalid tab ID');return Number(value);}
const authorization=createAuthorization({dialog,getWindow:dialogWindow,isActive:id=>id===active,onChanged:state});
const {authorizeFixture,approve}=authorization;
module.exports={authorizeFixture};
const registry=new Registry();
const readOnly=new Set(['help','version','page title','page url','page info','page scan','dom tree','element list','element info','element highlight','wait','tab list']);
const commandDescriptions={"help":["List commands or inspect a quoted command name","help \"page scan\""],"open":["Navigate to an HTTP(S) URL","open https://example.com"],"page scan":["Create a scoped element snapshot","page scan 100"],"fill":["Fill a supported text field","fill <reference> \"value\""],"click":["Dispatch a trusted native click","click <reference>"],"double-click":["Dispatch a native double click","double-click <reference>"],"clear":["Clear an editable field","clear <reference>"],"check":["Check and verify a checkbox","check <reference>"],"uncheck":["Uncheck and verify a checkbox","uncheck <reference>"],"hover":["Dispatch native pointer movement","hover <reference>"],"focus":["Focus a supported element","focus <reference>"],"wait":["Wait until a scanned element is ready","wait <reference>"],"stop":["Request cancellation; dispatched effects cannot be undone","stop"],"tab new":["Create a persistent tab","tab new"],"tab private":["Create an isolated private session","tab private"],"element highlight":["Highlight a scanned element","element highlight <reference>"],"extract text":["Extract visible page text","extract text"]};
const cmd=(name,min,max,fn,opts={})=>registry.add(name,min,max,fn,{description:commandDescriptions[name]?.[0]||name,example:commandDescriptions[name]?.[1]||name,capabilities:[readOnly.has(name)?'page.read':name.startsWith('extract ')?'data.read':name.startsWith('tab ')?'tab.manage':['open','back','forward','reload','stop'].includes(name)?'browser.navigate':'page.interact'],...opts});
cmd('help',0,1,(_t,[name])=>{const specs=registry.help();if(!name)return specs;const match=specs.find(c=>c.name===name);if(!match)throw new CommandError('UNKNOWN_COMMAND','Unknown help topic');return [match];});cmd('stop',0,0,()=>null);cmd('version',0,0,()=>require('../package.json').version);cmd('automation revoke',0,0,t=>{authorization.revoke(t);if(executor.jobs.get(t.id)?.name==="dom picker")executor.abort(t);t.workflowChallenge=null;if(executor.jobs.get(t.id)?.name==='workflow run')executor.abort(t);return {revoked:true};},{capabilities:['page.interact'],observation:true});
cmd('open',1,1,async(t,[url],s)=>{guard(s);await t.view.webContents.loadURL(safeURL(url));return 'Loaded';},{timeout:30000,sensitive:true});
cmd('back',0,0,t=>{const n=t.view.webContents.navigationHistory;if(n.canGoBack())n.goBack();return 'Back requested';});
cmd('forward',0,0,t=>{const n=t.view.webContents.navigationHistory;if(n.canGoForward())n.goForward();return 'Forward requested';});
cmd('navigation stop',0,0,t=>{const stopped=executor.stop(t);if(!t.retiring&&!t.contents.isDestroyed()&&!t.contents.isCrashed()&&t.contents.isLoading())t.contents.stop();return stopped;},{capabilities:['browser.navigate'],observation:true});
cmd('reload',0,0,t=>{t.view.webContents.reload();return 'Reload requested';});
cmd('demo open',0,0,async(t,_,s)=>{if(t.private)throw new CommandError('DENIED','Demo unavailable in private tabs');guard(s);const url=await demo.open();guard(s);await t.view.webContents.loadURL(url);return 'Loaded local practice page';},{capabilities:['browser.navigate'],description:'Open fixed local practice page',timeout:30000});
cmd('page title',0,0,t=>t.view.webContents.getTitle());cmd('page url',0,0,t=>redactedURL(t.view.webContents.getURL()));cmd('page info',0,0,t=>({title:t.view.webContents.getTitle(),url:redactedURL(t.view.webContents.getURL())}));
const inspection=require('./core/inspection.cjs');
cmd('dom cancel',0,0,t=>{const job=executor.jobs.get(t.id);if(job?.name==='dom picker')job.controller.abort();return {cancelled:job?.name==='dom picker'};},{observation:true,capabilities:['page.read']});
function inspectCommand(op,t,[arg,offset],signal){
 if(op==='highlight'&&arg==='clear')return inspection.inspect(t,'clear',{},signal);
 if(op==='watch'&&arg==='stop')return inspection.inspect(t,'unwatch',{},signal);
 const input=op==='find'||op==='search'?{query:arg}:{ref:arg};
 return inspection.inspect(t,op,{...input,offset:Number(offset||0)},signal);
}
for(const op of ['refresh', 'picker', 'changes', 'tables', 'lists', 'links', 'forms'])cmd('dom '+op,0,0,(t,args,signal)=>inspectCommand(op,t,args,signal),{capabilities:['page.read'],timeout:25000});
for(const op of ['children'])cmd('dom '+op,0,2,(t,args,signal)=>inspectCommand(op,t,args,signal),{capabilities:['page.read'],timeout:25000});
for(const op of ['find', 'search', 'siblings', 'ancestors'])cmd('dom '+op,1,2,(t,args,signal)=>inspectCommand(op,t,args,signal),{capabilities:['page.read'],timeout:25000});
for(const op of ['inspect', 'parent', 'text', 'attributes', 'html', 'style', 'box', 'accessibility', 'highlight', 'selector', 'control', 'watch'])cmd('dom '+op,1,1,(t,args,signal)=>inspectCommand(op,t,args,signal),{capabilities:['page.read'],timeout:25000});
cmd('dom tree',0,1,(t,[limit='300'],signal)=>{if(!/^\d+$/.test(limit)||Number(limit)<1||Number(limit)>500)throw new CommandError('INVALID_ARGUMENTS','DOM node limit must be 1–500');return domTree.tree(t,Number(limit),signal);},{description:'Read a bounded tag-only DOM structure in the selected same-origin frame',capabilities:['page.read']});
const locators=require('./core/locators.cjs');
function queryJSON(raw){try{return JSON.parse(raw);}catch{throw new CommandError('INVALID_ARGUMENTS','Expected quoted JSON');}}
cmd('dom data',1,2,async(t,[ref,offset],signal)=>{
 const table=await inspection.inspect(t,'data',{ref,offset:Number(offset||0)},signal);
 return {...table,digest:require('node:crypto').createHash('sha256').update(JSON.stringify(table)).digest('hex')};
},{capabilities:['data.read'],sensitive:true});
cmd('dom dataset',4,4,(t,[ref,offset,digest,fields],signal)=>datasetOps.capture(t,signal,'selection',async()=>{
 const table=await inspection.inspect(t,'data',{ref,offset:Number(offset)},signal);
 if(require('node:crypto').createHash('sha256').update(JSON.stringify(table)).digest('hex')!==digest)throw new CommandError('STALE','Preview changed. Review the new rows first');
 return inspection.project(table,queryJSON(fields));
}),{capabilities:['data.read'],sensitive:true});
cmd('dom within',2,3,(t,[ref,query,offset],s)=>inspection.inspect(t,'find',{ref,query,offset:Number(offset||0)},s),{capabilities:['page.read'],sensitive:true});
cmd('dom bind',2,2,async(t,[ref,raw],signal)=>{
 if(t.frameSelection||t.private)throw new CommandError('DENIED','Workflow insertion requires the regular main document');
 const target=queryJSON(raw);
 if(!target||target.ref!==undefined||target.pick!==undefined)throw new CommandError('INVALID_ARGUMENTS','Choose a durable unique locator');
 const control=await inspection.inspect(t,'control',{ref},signal);
 const original=t.refs.resolve(control.id);
 const hits=await locators.resolve(t,target,signal);
 const match=hits.length===1&&hits[0].backendNodeId===original.backendNodeId&&hits[0].frameDocument===original.frameDocument&&!hits[0].sensitive&&hits[0].visible&&hits[0].enabled;
 if(match)t.workflowChallenge=null;
 return {count:hits.length,match,actions:match?control.actions:[],origin:new URL(t.contents.getURL()).origin,tag:original.tag};
},{capabilities:['page.read'],sensitive:true});
for(const mode of ['find','count','preview'])cmd('locator '+mode,1,1,(t,[raw],s)=>locators.preview(t,queryJSON(raw),s,mode),{capabilities:['page.read'],sensitive:true,description:'Match a quoted JSON locator in the active document'});
cmd('locator read',2,2,(t,[raw,key],s)=>{
 if(!t.workflowScope||!t.programControl)throw new CommandError('DENIED','Reads require a reviewed program');
 return locators.read(t,queryJSON(raw),key,s);
},{capabilities:['page.read'],sensitive:true,description:'Read a bounded property during reviewed execution'});
cmd('wait condition',1,2,(t,[raw,ms],s)=>locators.wait(t,queryJSON(raw),waiting.timeout(ms),s),{capabilities:['page.read'],sensitive:true,timeout:35000});
cmd('page scan',0,1,(t,[limit='200'],s)=>{if(!/^\d+$/.test(limit)||Number(limit)<1||Number(limit)>500)throw new CommandError('INVALID_ARGUMENTS','Scan limit must be 1–500');const pending=elements.scan(t,Number(limit),s);state();return pending;},{timeout:60000});
cmd('element list',0,2,(t,[offset='0',limit='50'])=>{if(!/^\d+$/.test(offset)||!/^\d+$/.test(limit)||Number(limit)<1||Number(limit)>500)throw new CommandError('INVALID_ARGUMENTS','Use offset and limit (1–500)');return t.refs.list().slice(Number(offset),Number(offset)+Number(limit));});
cmd('element info',1,1,(t,[target])=>{const {backendNodeId,contextId,...r}=t.refs.resolve(target);return r;},{sensitive:true});
for(const name of ['click','double-click','clear','check','uncheck','hover','focus','element highlight'])cmd(name,1,1,(t,[target],s)=>elements.action(t,name==='element highlight'?'highlight':name,target,undefined,s,approve),{sensitive:true});
cmd('select',2,2,(t,[target,value],s)=>elements.action(t,'select',target,value,s,approve),{sensitive:true});
cmd('press',2,2,(t,[target,value],s)=>elements.action(t,'press',target,value,s,approve),{sensitive:true});
cmd('frame list',0,0,(t,_,s)=>discovery.listFrames(t,t.refs.document,s,elements.send),{capabilities:['page.read']});
cmd('frame select',1,1,(t,[id])=>{if(t.watch)throw new CommandError('BUSY','Stop monitoring before changing frame');const result=discovery.selectFrame(t,id);state();return result;},{capabilities:['page.read']});
cmd('frame reset',0,0,t=>{if(t.watch)throw new CommandError('BUSY','Stop monitoring before changing frame');const result=discovery.resetFrame(t);state();return result;},{capabilities:['page.read']});
cmd('element refresh',0,0,(t,_,s)=>{const pending=elements.scan(t,200,s);state();return pending;},{capabilities:['page.read'],timeout:60000});
cmd('page watch start',0,0,(t,_,s)=>monitoring.start(t,s),{capabilities:['page.read']});
cmd('page watch stop',0,0,t=>monitoring.stop(t),{capabilities:['page.read']});
cmd('page watch status',0,0,t=>monitoring.status(t),{capabilities:['page.read']});
for(const condition of ['visible','enabled','hidden','exists','text','url'])cmd('wait '+condition,1,2,(t,[target,ms],s)=>waiting.waitFor(t,condition,target,waiting.timeout(ms),s),{capabilities:['page.read'],timeout:35000,sensitive:true});
for(const direction of ['up','down','top','bottom'])cmd('scroll '+direction,0,0,(t,_,s)=>elements.scroll(t,direction,s,approve));
cmd('scroll to',1,1,(t,[target],s)=>elements.action(t,'scroll to',target,undefined,s,approve),{sensitive:true});
cmd('extract element',1,1,async(t,[target],s)=>{const row=t.refs.resolve(target);return datasetOps.capture(t,s,'element',doc=>elements.withNode(t,row,doc,s,async id=>{const meta=await elements.call(t,doc,s,id,elements.inspect,[false]);if(!meta.connected||meta.sensitive||['input','textarea','select','form'].includes(meta.tag)||meta.editable)throw new CommandError('UNAVAILABLE','Restricted or editable element extraction');return elements.call(t,doc,s,id,'function(){if(this.querySelector("input,textarea,select,[contenteditable],[autocomplete],[role=textbox]"))return "";return (this.innerText||"").slice(0,4096)}');}));},{capabilities:['data.read'],sensitive:true});
cmd('wait',1,1,(t,[target],s)=>elements.wait(t,target,s),{timeout:10000,sensitive:true});
cmd('fill',2,2,(t,[target,value],s)=>elements.action(t,'fill',target,value,s,approve),{sensitive:true});
cmd('record start',0,0,(t,_,s)=>recorder.start(t,s),{capabilities:['page.read'],description:'Opt in to manual main-frame recording; typed values omitted'});
cmd('record resume',0,0,(t,_,s)=>recorder.resume(t,s),{capabilities:['page.read']});
cmd('record pause',0,0,t=>recorder.pause(t),{capabilities:['page.read']});
cmd('record stop',0,0,t=>recorder.stop(t),{capabilities:['page.read']});
cmd('record discard',0,0,t=>recorder.discard(t),{capabilities:['page.read']});
cmd('script list',0,0,t=>{if(t.private)throw new CommandError('DENIED','Script library unavailable in private tabs');return scriptStore.summary();},{capabilities:['page.read'],description:'List saved JavaScript drafts (execution disabled)'});
cmd('script validate',1,1,(t,[id])=>{if(t.private)throw new CommandError('DENIED','Script library unavailable in private tabs');return syntaxCheck(scriptStore.get(id));},{capabilities:['page.read'],description:'Compile-only syntax validation; no execution'});
for(const name of ['script prepare','script run'])cmd(name,1,1,()=>{throw new CommandError('UNAVAILABLE','Executable JavaScript disabled pending verified isolation');},{capabilities:['page.read'],description:'Unavailable until runtime isolation is verified'});
cmd('script stop',0,0,()=>({requested:false,status:'disabled',message:'No executable script runtime'}),{capabilities:['page.read'],observation:true,description:'Report that no script is running'});
cmd('script status',0,0,()=>({status:'disabled',executionEnabled:false}),{capabilities:['page.read'],observation:true,description:'Report script runtime availability'});
for(const action of ['import','export'])cmd('workflow '+action,0,1,async(t,args,_signal,sender)=>{
 if(!sender)throw new CommandError('DENIED','Requires trusted console');
 if((action==='export')!==Boolean(args.length))throw new CommandError('INVALID_ARGUMENTS','Import takes no arguments. Export takes a saved ID.');
 const req=action==='import'?{action}:{action,id:args[0]};
 const result=await libraryRequest(sender,req,{tabId:t.id,documentId:t.refs.document});
 return result?{completed:true,id:result.id||args[0]}:{completed:false};
},{capabilities:['page.interact'],observation:true});
cmd('studio',0,0,t=>{if(t.private)throw new CommandError('DENIED','Studio requires a regular tab');return 'Automation Studio';},{capabilities:['page.read'],description:'Open Automation Studio'});
cmd('workflow list',0,0,t=>{if(t.private)throw new CommandError('DENIED','Workflow library unavailable in private tabs');return workflowStore.summary();},{capabilities:['page.read']});
cmd('workflow validate',1,1,(t,[id])=>{if(t.private)throw new CommandError('DENIED','Workflow library unavailable in private tabs');const p=workflows.plan(workflowStore.get(id));return {name:p.workflow.name,origin:p.workflow.origin,steps:p.workflow.steps.length,operationCount:p.operationCount,capabilities:p.capabilities,parameters:p.parameters};},{capabilities:['page.read']});
cmd('workflow prepare',1,2,(t,[id,raw='{}'])=>{let params;try{params=JSON.parse(raw);}catch{throw new CommandError('INVALID_ARGUMENTS','Invalid runtime parameter JSON');}return gateway.prepare(t,id,params);},{capabilities:['page.read'],sensitive:true,description:'Review and request a one-use execution approval'});
cmd('workflow run',2,2,(t,[id,token],s)=>gateway.run(t,id,token,s),{capabilities:['page.read'],timeout:90000,sensitive:true,description:'Execute an approved saved workflow on the active visible tab'});
cmd('workflow stop',0,0,()=>null,{capabilities:['page.read'],interrupt:true});

cmd('workflow logs',0,0,t=>t.workflowStatus?.events||[],{capabilities:['page.read'],observation:true});
cmd('workflow show',1,1,(t,[id])=>{
 if(t.private)throw new CommandError('DENIED','Private tab');
 const plan=workflows.plan(workflowStore.get(id));
 return {steps:plan.review||plan.workflow.steps.map(s=>s.action),capabilities:plan.capabilities};
},{capabilities:['page.read'],observation:true});
for(const action of ['pause','step','resume'])cmd('workflow '+action,0,0,t=>{
 const ctl=t.programControl;
 if(!ctl||t.private||executor.jobs.get(t.id)?.name!=='workflow run')throw new CommandError('UNAVAILABLE','No active programmable workflow');
 if(action!=='pause'&&t.workflowStatus?.status!=='paused')throw new CommandError('BUSY','Wait for a paused checkpoint');
 ctl.pause=action==='pause';ctl.step=action==='step';
 if(ctl.pause&&t.workflowStatus.status!=='paused'){t.workflowStatus.status='pausing';state();}
 return {requested:action};
},{capabilities:['page.interact'],observation:true});
cmd('automation stop',0,0,()=>{
 automation?.stopAll();
 for(const t of tabs.values()){
  t.workflowChallenge=null;
  if(executor.jobs.get(t.id)?.name==='workflow run')executor.abort(t);
 }
 return {stopped:true};
},{capabilities:['page.interact'],observation:true});
cmd('automation status',0,0,t=>({clients:automation?.clientCount(t.id)||0,workflow:t.workflowStatus?.status||'idle'}),{capabilities:['page.read'],observation:true});
cmd('workflow status',0,0,t=>t.workflowStatus||{status:'idle'},{capabilities:['page.read'],observation:true});
cmd('tab recover',0,1,(t,[confirmation],s)=>recoverTarget(t,s,confirmation),{recovery:true,timeout:120000,capabilities:['tab.manage'],description:'Request or confirm disposal of a crashed or cancellation-blocked target',sensitive:true,example:'tab recover'});
cmd('tab new',0,0,()=>add());cmd('tab private',0,0,()=>add(true));cmd('tab list',0,0,()=>[...tabs.keys()]);cmd('tab reorder',2,2,(_t,[from,to])=>{const a=tabId(from),b=tabId(to);if(!tabs.has(a)||!tabs.has(b))throw new CommandError('INVALID_ARGUMENTS','Unknown tab');if(a!==b){const items=[...tabs].filter(([id])=>id!==a),index=items.findIndex(([id])=>id===b);items.splice(index,0,[a,tabs.get(a)]);tabs.clear();for(const [id,t] of items)tabs.set(id,t);state();}return [...tabs.keys()];});cmd('tab switch',1,1,(_t,[id])=>{show(tabId(id));return 'Switched';});cmd('tab close',1,1,(_t,[id])=>close(tabId(id)));
async function extract(t,s,expression){const doc=t.refs.document,{contextId}=await elements.world(t,doc,s);const r=await elements.send(t,doc,s,'Runtime.evaluate',{expression,contextId,returnByValue:true});if(r.exceptionDetails)throw new CommandError('BROWSER_ERROR','Extraction failed');return r.result.value;}
for(const kind of ['text','links','images','table'])cmd('extract '+kind,0,0,(t,_,s)=>collect(t,s,kind,extraction.expression(kind)));
// Per-tab bounded data, never stored automatically (including private tabs).
async function collect(t,s,kind,expression){return datasetOps.capture(t,s,kind,()=>extract(t,s,expression));}
cmd('data list',0,0,t=>datasetOps.summary(t),{capabilities:['data.read']});
cmd('dataset view',0,2,(t,[offset='0',limit='20'])=>{const view=datasetOps.committedPreview(t,Number(offset),Number(limit));return {...view,exportAvailable:view.manualExportAvailable||!!view.extensionId&&extensionManager.canExportDataset(t)};},{capabilities:['data.read'],observation:true,description:'Read only committed dataset metadata and bounded preview'});
cmd('data preview',0,2,(t,[offset='0',limit='20'])=>datasetOps.read(t).preview(Number(offset),Number(limit)),{capabilities:['data.read']});
cmd('data filter',2,2,(t,[key,value])=>datasetOps.transform(t,d=>d.filter(key,value)),{capabilities:['data.read'],sensitive:true});
cmd('data sort',1,2,(t,[key,direction])=>datasetOps.transform(t,d=>d.sort(key,direction)),{capabilities:['data.read']});
cmd('data deduplicate',0,0,t=>datasetOps.transform(t,d=>d.deduplicate()),{capabilities:['data.read']});
cmd('data columns',1,10,(t,args)=>datasetOps.transform(t,d=>d.select(args)),{capabilities:['data.read']});
cmd('data clear',0,0,t=>{t.extensionResult=null;return t.dataset.clear();},{capabilities:['data.read']});
for(const format of ['json','csv'])cmd('export '+format,0,0,(t,_,signal)=>exportDataset({
 tab:t,format,signal,isActive:id=>!closing&&active===id&&tabs.get(id)===t,
 authorize:executor.jobs.get(t.id)?.validateDatasetExport,
 selectDestination:({rowCount,privateTab})=>dialog.showSaveDialog(dialogWindow(),{title:'Export '+(privateTab?'private ':'')+'dataset ('+rowCount+' rows)',message:'Review extracted data for sensitive content before sharing.',defaultPath:'bowl-data.'+format,buttonLabel:'Export',filters:[{name:format.toUpperCase(),extensions:[format]}]}),
 write:safeExport
}),{capabilities:['data.export'],timeout:120000,sensitive:true});
cmd('element search',1,1,async(t,[query])=>{const {filterElements}=await import('./shared/element-filter.mjs');return filterElements(t.refs.list(),{query});},{capabilities:['page.read'],sensitive:true});
cmd('element filter',1,8,async(t,args)=>{const {filterElements,parseFilters}=await import('./shared/element-filter.mjs');let opts;try{opts=parseFilters(args);}catch(e){throw new CommandError('INVALID_ARGUMENTS',e.message);}const rows=filterElements(t.refs.list(),opts.filters);return {total:rows.length,offset:opts.offset,elements:rows.slice(opts.offset,opts.offset+opts.limit)};},{capabilities:['page.read'],sensitive:true});
const netOpts={capabilities:['network.read'],description:'Inspect bounded redacted per-tab capture'};
cmd('network start',0,0,(t,_,s)=>network.start(t,s),{capabilities:['network.capture'],description:'Opt in to tab network metadata capture'});
cmd('network pause',0,0,(t,_,s)=>network.stop(t,s,'paused'),{capabilities:['network.capture']});
cmd('network stop',0,0,(t,_,s)=>network.stop(t,s),{capabilities:['network.capture']});
cmd('network status',0,0,t=>network.check(t).status(),{...netOpts,observation:true});
cmd('network list',0,0,t=>network.check(t).list(),{...netOpts,observation:true});
cmd('network clear',0,0,t=>{const c=network.check(t);c.clear();return c.status();},{capabilities:['network.capture']});
cmd('network summary',0,0,t=>{const c=network.check(t),origin=security.origin(t),rows=c.list().filter(r=>r.documentOrigin===origin&&r.origin===origin);const statuses={},types={};let bytes=0,knownBytes=0,duration=0,knownDuration=0;for(const r of rows){const key=String(r.status??r.state);statuses[key]=(statuses[key]||0)+1;types[r.type]=(types[r.type]||0)+1;if(r.bytes!==null){bytes+=r.bytes;knownBytes++;}if(r.durationMs!==null){duration+=r.durationMs;knownDuration++;}}return {origin,count:rows.length,statuses,types,encodedBytes:bytes,knownBytes,meanDurationMs:knownDuration?duration/knownDuration:null,knownDuration,limitations:'Retained same-origin requests only; unknown metrics excluded, not total page traffic.'};},netOpts);
cmd('network info',1,1,(t,[id])=>network.check(t).info(id),netOpts);
cmd('network filter',1,5,(t,args)=>{const filter={};for(const arg of args){const i=arg.indexOf('=');const k=arg.slice(0,i),v=arg.slice(i+1);if(i<1||!['query','method','status','type','sort'].includes(k)||v.length>100||Object.hasOwn(filter,k))throw new CommandError('INVALID_ARGUMENTS','Use query=, method=, status=, type=, sort=');filter[k]=v;}if(filter.sort&&!['newest','duration','size'].includes(filter.sort))throw new CommandError('INVALID_ARGUMENTS','Unsupported sort');return network.check(t).list(filter);},netOpts);
cmd('network export',0,0,async(t,_,signal)=>{
 const c=network.check(t),payload=c.export(),doc=t.refs.document,origin=security.origin(t);
 const selected=await dialog.showSaveDialog(dialogWindow(),{title:'Export redacted network metadata (review capture first)',defaultPath:'bowl-network.json',buttonLabel:'Export',filters:[{name:'Bowl Network JSON',extensions:['json']}]});
 guard(signal);if(selected.canceled||!selected.filePath)throw new CommandError('CANCELLED','Export cancelled');
 const validate=()=>{guard(signal);if(active!==t.id||t.private||t.retiring||closing||t.refs.document!==doc||security.origin(t)!==origin||network.check(t)!==c)throw new CommandError('DENIED','Export scope changed');};
 await safeExport(selected.filePath,payload,validate);return {exported:true,bytes:Buffer.byteLength(payload)};
},{capabilities:['data.export','network.read'],timeout:120000,sensitive:true,description:'Export reviewed redacted Bowl Network JSON through native dialog'});
const secOpts={capabilities:['security.read'],description:'Passive bounded security observations; not a vulnerability scan'};
for(const kind of ['headers','cookies','forms','storage','transport'])cmd('security '+kind,0,0,(t,_,s)=>security.inspect(t,kind,s),secOpts);
cmd('security overview',0,0,t=>{network.check(t);const origin=security.origin(t);return {origin,capture:t.network.status(),findings:(t.findings||[]).filter(f=>f.origin===origin).length,warning:'Observations only; begin capture before navigation for document headers.'};},secOpts);
cmd('security findings',0,0,t=>{network.check(t);return (t.findings||[]).filter(f=>f.origin===security.origin(t));},secOpts);
cmd('security delete',1,1,(t,[id])=>{network.check(t);const before=t.findings.length;t.findings=t.findings.filter(f=>f.id!==id);return {deleted:before!==t.findings.length};},secOpts);
cmd('security scope',0,0,t=>localTest.prepare(t),{capabilities:['security.test'],sensitive:true,description:'Review and prepare one-use local lab scope'});
cmd('security test',1,1,(t,[token],s)=>localTest.execute(t,token,s,executor),{capabilities:['security.test'],sensitive:true,timeout:15000,description:'Execute approved inert local marker checks, never submit'});
cmd('security report',1,1,async(t,[format],signal)=>{
 const payload=security.report(t,format,process.versions.chrome||'unknown'),scope=security.origin(t),doc=t.refs.document;
 const selected=await dialog.showSaveDialog(dialogWindow(),{title:'Export reviewed security observations (sanitized, not a certification)',defaultPath:'bowl-security.'+format,buttonLabel:'Export',filters:[{name:format.toUpperCase(),extensions:[format]}]});
 guard(signal);if(selected.canceled||!selected.filePath)throw new CommandError('CANCELLED','Export cancelled');
 const validate=()=>{guard(signal);if(active!==t.id||t.private||t.retiring||closing||t.refs.document!==doc||security.origin(t)!==scope)throw new CommandError('DENIED','Report scope changed');};
 await safeExport(selected.filePath,payload,validate);return {exported:true,format,bytes:Buffer.byteLength(payload)};
},{capabilities:['security.read','data.export'],timeout:120000,sensitive:true});
const granted=new Set(['page.read','data.read','tab.manage','browser.navigate','page.interact','data.export','network.read','network.capture','security.read','security.test','extension.manage']);
const executor=new Executor(registry,caps=>caps.every(c=>granted.has(c)));
const datasetOps=createDatasetOperations(executor);
const extensionManager=registerExtensions({cmd,store:{list:()=>extensionStore.list(),get:id=>extensionStore.get(id),candidate:(...args)=>extensionStore.candidate(...args),install:x=>extensionStore.install(x),setEnabled:(...args)=>extensionStore.setEnabled(...args),remove:id=>extensionStore.remove(id)},executor,tabs,isActive:id=>!closing&&id===active&&tabs.has(id),getWindow:dialogWindow,dialog,state});
if(ownsProfile)app.on('second-instance',()=>{if(win&&!win.isDestroyed()&&!closing){if(win.isMinimized())win.restore();win.show();win.focus();}});
if(ownsProfile)app.whenReady().then(()=>{store=createStore(app.getPath('userData'));sessionStore=createSessionStore(app.getPath('userData'));workflowStore=createWorkflowStore(app.getPath('userData'));scriptStore=createScriptStore(app.getPath('userData'));extensionStore=createExtensionStore(app.getPath('userData'));gateway=createGateway({executor,store:workflowStore,isActive:id=>!closing&&id===active&&tabs.has(id),state});Menu.setApplicationMenu(null);win=new BrowserWindow({title:'Bowl',width:1200,height:850,icon:path.join(__dirname,'assets','zero-icon.png'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
secureSession(win.webContents.session); // Trusted chrome and floating tools do not need website permissions or native downloads.
installEditing(win.webContents,Menu,()=>win);
win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());win.webContents.on('will-redirect',e=>e.preventDefault());
layout=createLayout({root:app.getPath('userData'),win,BrowserWindow,WebContentsView,screen,preload:path.join(__dirname,'preload.cjs'),html:path.join(__dirname,'renderer-dist','index.html'),readDimensions:()=>{const s=store.settings();return {workspaceSize:s.inspectorWidth,terminalSize:s.terminalHeight};},writeDimensions:d=>{store.saveSettings({...store.settings(),inspectorWidth:d.workspaceSize,terminalHeight:d.terminalSize});},changed:()=>{if(tabs.has(active)){const t=current();authorization.revoke(t);if(executor.jobs.get(t.id)?.name==="dom picker")executor.abort(t);t.workflowChallenge=null;t.extensionChallenge=null;t.extensionInstall=null;t.securityChallenge=null;}state();},onWindow:w=>installEditing(w.webContents,Menu,()=>w.embedded?win:w),onTerminalClose:w=>terminalClose(w)});
const lookup=c=>[...tabs.values()].find(t=>t.contents===c);

const chromeAction=(t,action)=>{if(closing||t.retiring||executor.jobs.has(t.id)||executor.recoveries.has(t.id))throw Error('Browser action unavailable');if(action==='print')return printing.request(t);if(action==='fullscreen'){win.setFullScreen(!win.isFullScreen());return true;}if(action==='mute'){t.contents.setAudioMuted(!t.contents.isAudioMuted());state();return true;}if(action==='reopen'){if(tabs.size>=24||!closedTabs.length)return false;const url=closedTabs.pop(),id=add(false);void tabs.get(id).contents.loadURL(url).catch(()=>{});return true;}throw Error('Unknown browser action');};
const focused=t=>t.contents.isFocused()&&win.isFocused();
const gesture=t=>{const g=t.browserGesture;t.browserGesture=null;return !!g&&g.document===t.refs.document&&Date.now()<=g.expires;};
downloads=createDownloads({dialog,shell,window:()=>win,lookup,eligible,focused,gesture,changed:()=>{if(!closing&&!win.isDestroyed())win.webContents.send('zero:downloads-changed');},downloadDir:()=>app.getPath('downloads')});
permissions=createPermissions({dialog,window:()=>win,lookup,eligible,focused,gesture});
printing=createPrinting({dialog,window:()=>win,eligible});
const terminalIpc=registerIpc({ipcMain,win,layout,Menu,clipboard,store,downloads,permissions,sessionStore,chromeAction,dialog,registry,executor,tabs,current,snapshot,state,hasActive:()=>tabs.has(active),isClosing:()=>closing,applyBounds:value=>{if((!value.width||!value.height)&&(bounds.width>0&&bounds.height>0)){clearFind(current());authorization.revoke(current());current().workflowChallenge=null;current().securityChallenge=null;current().extensionChallenge=null;current().extensionInstall=null;executor.abort(current());void recorder.pause(current());}bounds=value;displayPage(current());layout?.setViewport(value);}});terminalSync=terminalIpc.sync;terminalClose=terminalIpc.closeTerminal;
automation=createAutomationServer({adapter:createAutomationAdapter({gateway,workflowStore,tabs,current,isActive:id=>active===id,isClosing:()=>closing,executor,dialog,window:()=>win,state,version:require('../package.json').version}),changed:state});
registerAutomation({ipcMain,win,server:automation,isClosing:()=>closing});
const local=registerLocal({ipcMain,win,layout,dialog,shell,html:path.join(__dirname,'renderer-dist','index.html'),profileDir:app.getPath('userData'),isClosing:()=>closing});
libraryRequest=registerWorkflowLibrary({ipcMain,win,getDialogWindow:dialogWindow,requireExpected:e=>!isTrustedSender(win.webContents,e),dialog,executor,current,store:workflowStore,recording:recorder.preview,isTrusted:e=>!closing&&(isTrustedSender(win.webContents,e)||layout.role(e)==='workspace'&&layout.visible('workspace')||layout.groupToolVisible(layout.role(e),'workflows'))});
registerScriptLibrary({ipcMain,win,getDialogWindow:dialogWindow,requireExpected:e=>!isTrustedSender(win.webContents,e),dialog,executor,current,store:scriptStore,isTrusted:e=>!closing&&(isTrustedSender(win.webContents,e)||layout.role(e)==='workspace'&&layout.visible('workspace')||layout.groupToolVisible(layout.role(e),'scripts'))});
win.on('resize',()=>{if(!closing&&tabs.has(active)&&!current().retiring){const b=clampBounds(bounds,win.getContentSize());displayPage(current(),b);layout?.setViewport(b);}});
win.loadFile(path.join(__dirname,'renderer-dist','index.html'));win.webContents.once('did-finish-load',()=>{let saved=null;try{saved=sessionStore.consume(store.settings().startupMode==='restore');}catch{console.warn('Session restoration unavailable');}if(saved){const ids=saved.tabs.map(url=>{const id=add(false,false),t=tabs.get(id);t.pendingRestore=url;return id;});show(ids[saved.active]);}else add();layout.restore();});let shutdownComplete=false,discardApproved=false,closePrompt=false;
win.on('close',e=>{
 if(shutdownComplete)return;
 e.preventDefault();
 if(closing)return;
 if(local.hasDirty()&&!discardApproved){if(!closePrompt){closePrompt=true;void local.allowDiscard().then(ok=>{closePrompt=false;if(ok&&!closing){discardApproved=true;win.close();}}).catch(()=>{closePrompt=false;});}return;}
 const cleanSession=[...tabs.values()].filter(t=>!t.retiring&&!t.contents.isDestroyed()).map(t=>({id:t.id,private:t.private,crashed:t.contents.isCrashed(),url:t.pendingRestore||t.contents.getURL()}));const cleanActive=active;
 closing=true;
 layout.shutdown();
 console.info('SHUTDOWN_STAGE begin',tabs.size,executor.jobs.size,executor.recoveries.size);
 setImmediate(async()=>{
  try{
   await automation.disable();await local.shutdown();await downloads.shutdown();await Promise.all([...privatePurges]);await shutdownTargets({tabs,executor,detach:t=>{if(win.contentView.children.includes(t.view))win.contentView.removeChildView(t.view);},trace:(stage,id)=>console.info('SHUTDOWN_STAGE',stage,id)});
   try{sessionStore.save(store.settings().startupMode==='restore',cleanSession,cleanActive);}catch{console.warn('Session snapshot unavailable');}
   shutdownComplete=true;console.info('SHUTDOWN_STAGE close-window');win.close();
  }catch(error){console.error('SHUTDOWN_FAILED',error.message);if(/terminal processes|terminal cleanup/i.test(error.message))dialog.showErrorBox('Bowl: cleanup not confirmed','Some terminal processes could not be confirmed stopped. Inspect surviving processes from an external system terminal or process monitor. The browser will exit with an error.');app.exit(1);}
 });
});
win.on('closed',()=>console.info('SHUTDOWN_STAGE window-closed'));});app.on('window-all-closed',()=>app.quit());