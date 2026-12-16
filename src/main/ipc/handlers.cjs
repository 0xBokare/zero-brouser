'use strict';
const {requireContext,commandSchema,boundsSchema,settingsSchema,libraryActionSchema,copySchema}=require('./contracts.cjs');
const {clampBounds}=require('../browser/viewport.cjs');
const {findPage,clearFind}=require('../browser/find.cjs');
const {performEdit}=require('../browser/editing.cjs');
const {browserMenu}=require('../browser/browser-menu.cjs');
const {mayRemember}=require('../../shared/terminal.mjs');
function isTrustedSender(contents,event){return !!event&&event.sender===contents&&event.senderFrame===contents.mainFrame;}
/** All local renderer requests cross this fixed, sender-and-frame-checked API. */
function registerIpc({ipcMain,win,layout,Menu,clipboard,store,registry,executor,tabs,current,snapshot,state,hasActive,applyBounds,isClosing=()=>false}){
  const role=e=>isTrustedSender(win.webContents,e)?'main':layout?.role(e);
  const trusted=e=>!isClosing()&&!!role(e);
  const mainOnly=e=>{if(isClosing()||role(e)!=='main')throw Error('Main window required');};
  ipcMain.handle('zero:layout',(e,input)=>{if(!trusted(e))throw Error('Untrusted IPC sender');return layout.apply(input,role(e));});
  ipcMain.handle('zero:browser-menu',(e,input)=>{mainOnly(e);return browserMenu(Menu,win,input,action=>{if(!isClosing()&&!win.isDestroyed())win.webContents.send('zero:chrome-shortcut',action);},store.settings().defaultZoom);});
  ipcMain.handle('zero:find-page',(e,input,expected)=>{mainOnly(e);if(!expected||!e.sender.isFocused())throw Error('Focused browser chrome and document required');const t=current();requireContext(t,expected);if(executor.jobs.has(t.id)||executor.recoveries.has(t.id))throw Error('Find unavailable during automation');return findPage(t,input,()=>!isClosing()&&hasActive()&&current()===t);});
  ipcMain.handle('zero:clear-find',(e,expected)=>{mainOnly(e);if(!expected)throw Error('Document context required');const t=current();requireContext(t,expected);clearFind(t);return true;});
  ipcMain.handle('zero:exit',e=>{mainOnly(e);win.close();});
  ipcMain.handle('zero:edit',(e,method)=>{requireTrusted(e);performEdit(e.sender,method);return true;});
  ipcMain.handle('zero:terminal-history',(e,line,expected)=>{requireTrusted(e);if(role(e)==='workspace'||!expected)throw Error('Terminal context required');const t=current();requireContext(t,expected);if(t.private)return [];if(t.terminalHistory?.doc!==t.refs.document)t.terminalHistory={doc:t.refs.document,lines:[]};if(line!==null){if(typeof line!=='string'||!mayRemember(line))throw Error('Unsafe terminal history');t.terminalHistory.lines.push(line);t.terminalHistory.lines=t.terminalHistory.lines.slice(-100);}return [...t.terminalHistory.lines];});
  ipcMain.handle('zero:terminal-prefill',(e,line,expected)=>{requireTrusted(e);if(role(e)==='terminal'||!expected)throw Error('Workspace context required');const t=current();requireContext(t,expected);const value=commandSchema.parse(line);if(/[\\x00-\\x1f\\x7f]/.test(value))throw Error('Invalid prefill');if(layout.snapshot().terminal==='hidden')layout.apply({action:'mode',kind:'terminal',mode:'docked'});const destination=layout.windows.get('terminal')?.webContents||win.webContents;destination.send('zero:terminal-prefill',value,expected);return true;});
  function requireTrusted(e){if(!trusted(e))throw Error('Untrusted IPC sender');}
  ipcMain.handle('zero:command',async(e,line,expected)=>{requireTrusted(e);const t=current();if(role(e)!=='main'&&!expected)throw Error('Tool command requires document context');if(role(e)!=='main'&&!layout.visible(role(e)))throw Error('Tool window is not visible');requireContext(t,expected);const parsed=commandSchema.safeParse(line);if(!parsed.success)return {ok:false,code:'INVALID_INPUT',message:'Invalid command payload',operationId:require('node:crypto').randomUUID(),tabId:t.id,documentId:t.refs.document,scanGeneration:t.refs.generation,durationMs:0};const pending=executor.run(t,parsed.data);state();try{return await pending;}finally{state();}});
  ipcMain.handle('zero:get-state',e=>{requireTrusted(e);return snapshot();});
  ipcMain.handle('zero:get-commands',e=>{requireTrusted(e);return registry.help();});
  ipcMain.handle('zero:paste',async e=>{requireTrusted(e);if(!e.sender.isFocused())throw Error('Clipboard requires focused tool');const t=current(),document=t.refs.document;const value=await clipboard.readText('clipboard');requireTrusted(e);if(!e.sender.isFocused()||current()!==t||t.refs.document!==document)throw Error('Clipboard context changed');if(typeof value!=='string')throw Error('Clipboard text unavailable');return value.slice(0,4096);});
  ipcMain.handle('zero:get-settings',e=>{requireTrusted(e);return store.settings();});
  ipcMain.handle('zero:save-settings',(e,input)=>{mainOnly(e);const parsed=settingsSchema.safeParse(input);if(!parsed.success)throw Error('Invalid settings');const before=store.settings();if(before.defaultZoom!==parsed.data.defaultZoom&&(executor.jobs.size||executor.recoveries.size))throw Error('Cannot change page zoom while browser operations are pending');const result=store.saveSettings(parsed.data);if(before.defaultZoom!==result.defaultZoom){for(const t of tabs.values()){if(!t.retiring&&!t.view.webContents.isDestroyed()){executor.abort(t);t.refs.invalidate();t.dataset?.clear();t.extensionChallenge=null;t.extensionInstall=null;t.extensionResult=null;t.view.webContents.setZoomFactor(result.defaultZoom);}}state();}return result;});
  ipcMain.handle('zero:get-library',e=>{mainOnly(e);return store.library();});
  ipcMain.handle('zero:library-action',async(e,input,expected)=>{mainOnly(e);const action=libraryActionSchema.parse(input);const t=current();requireContext(t,expected);if(t.retiring)throw Error('Library unavailable during target disposal');if(t.private)throw Error('Library changes unavailable in private tabs');if(action==='clear-cache'){if(executor.jobs.size||executor.recoveries.size||!t.view.webContents.session.isPersistent())throw Error('Cache unavailable during private or active operation');await t.view.webContents.session.clearCache();return store.library();}if(action==='clear-bookmarks')return store.clearBookmarks();return action==='clear-history'?store.clearHistory():store.bookmark({private:t.private,url:t.view.webContents.getURL(),title:t.view.webContents.getTitle()});});
  ipcMain.handle('zero:copy',async(e,input)=>{requireTrusted(e);if(!e.sender.isFocused())throw Error('Clipboard requires focused tool');await clipboard.writeText(copySchema.parse(input),'clipboard');return true;});
  ipcMain.on('zero:bounds',(e,input)=>{if(!trusted(e)||role(e)!=='main'||!hasActive())return;const parsed=boundsSchema.safeParse(input);if(!parsed.success)return;applyBounds(clampBounds(parsed.data,win.getContentSize()));});
  
}
module.exports={registerIpc,isTrustedSender};
