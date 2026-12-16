'use strict';
const {requireContext,commandSchema,boundsSchema,settingsSchema,libraryActionSchema,copySchema}=require('./contracts.cjs');
const {clampBounds}=require('../browser/viewport.cjs');
function isTrustedSender(contents,event){return !!event&&event.sender===contents&&event.senderFrame===contents.mainFrame;}
/** All local renderer requests cross this fixed, sender-and-frame-checked API. */
function registerIpc({ipcMain,win,clipboard,store,registry,executor,tabs,current,snapshot,state,hasActive,applyBounds,isClosing=()=>false}){
  const trusted=e=>!isClosing()&&isTrustedSender(win.webContents,e);
  function requireTrusted(e){if(!trusted(e))throw Error('Untrusted IPC sender');}
  ipcMain.handle('zero:command',async(e,line,expected)=>{requireTrusted(e);const t=current();requireContext(t,expected);const parsed=commandSchema.safeParse(line);if(!parsed.success)return {ok:false,code:'INVALID_INPUT',message:'Invalid command payload',operationId:require('node:crypto').randomUUID(),tabId:t.id,documentId:t.refs.document,scanGeneration:t.refs.generation,durationMs:0};const pending=executor.run(t,parsed.data);state();try{return await pending;}finally{state();}});
  ipcMain.handle('zero:get-state',e=>{requireTrusted(e);return snapshot();});
  ipcMain.handle('zero:get-commands',e=>{requireTrusted(e);return registry.help();});
  ipcMain.handle('zero:paste',e=>{requireTrusted(e);return clipboard.readText().slice(0,4096);});
  ipcMain.handle('zero:get-settings',e=>{requireTrusted(e);return store.settings();});
  ipcMain.handle('zero:save-settings',(e,input)=>{requireTrusted(e);const parsed=settingsSchema.safeParse(input);if(!parsed.success)throw Error('Invalid settings');const before=store.settings();if(before.defaultZoom!==parsed.data.defaultZoom&&(executor.jobs.size||executor.recoveries.size))throw Error('Cannot change page zoom while browser operations are pending');const result=store.saveSettings(parsed.data);if(before.defaultZoom!==result.defaultZoom){for(const t of tabs.values()){if(!t.retiring&&!t.view.webContents.isDestroyed()){executor.abort(t);t.refs.invalidate();t.dataset?.clear();t.extensionChallenge=null;t.extensionInstall=null;t.extensionResult=null;t.view.webContents.setZoomFactor(result.defaultZoom);}}state();}return result;});
  ipcMain.handle('zero:get-library',e=>{requireTrusted(e);return store.library();});
  ipcMain.handle('zero:library-action',async(e,input,expected)=>{requireTrusted(e);const action=libraryActionSchema.parse(input);const t=current();requireContext(t,expected);if(t.retiring)throw Error('Library unavailable during target disposal');if(t.private)throw Error('Library changes unavailable in private tabs');if(action==='clear-cache'){if(executor.jobs.size||executor.recoveries.size||!t.view.webContents.session.isPersistent())throw Error('Cache unavailable during private or active operation');await t.view.webContents.session.clearCache();return store.library();}if(action==='clear-bookmarks')return store.clearBookmarks();return action==='clear-history'?store.clearHistory():store.bookmark({private:t.private,url:t.view.webContents.getURL(),title:t.view.webContents.getTitle()});});
  ipcMain.handle('zero:copy',(e,input)=>{requireTrusted(e);clipboard.writeText(copySchema.parse(input));return true;});
  ipcMain.on('zero:bounds',(e,input)=>{if(!trusted(e)||!hasActive())return;const parsed=boundsSchema.safeParse(input);if(!parsed.success)return;applyBounds(clampBounds(parsed.data,win.getContentSize()));});
  
}
module.exports={registerIpc,isTrustedSender};
