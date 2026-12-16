'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('attemptUnauthorized',async()=>{
  try{await ipcRenderer.invoke('zero:command','tab new');return 'Unexpectedly permitted';}
  catch(error){return error.message;}
});

contextBridge.exposeInMainWorld('attemptUnauthorizedSettings',async()=>{try{await ipcRenderer.invoke('zero:get-settings');return 'Unexpectedly permitted';}catch(e){return e.message;}});
contextBridge.exposeInMainWorld('attemptUnauthorizedClipboard',async()=>{try{await ipcRenderer.invoke('zero:paste');return 'Unexpectedly permitted';}catch(e){return e.message;}});

contextBridge.exposeInMainWorld('attemptUnauthorizedWorkflowLibrary',async()=>{try{await ipcRenderer.invoke('zero:workflow-library',{action:'list'});return 'Unexpectedly permitted';}catch(e){return e.message;}});

contextBridge.exposeInMainWorld('attemptUnauthorizedNetwork',async()=>{try{await ipcRenderer.invoke('zero:command','network start');return 'Unexpectedly permitted';}catch(e){return e.message;}});
contextBridge.exposeInMainWorld('attemptUnauthorizedSecurity',async()=>{try{await ipcRenderer.invoke('zero:command','security cookies');return 'Unexpectedly permitted';}catch(e){return e.message;}});

contextBridge.exposeInMainWorld('attemptUnauthorizedExtension',async()=>{try{await ipcRenderer.invoke('zero:command','extension list');return 'Unexpectedly permitted';}catch(e){return e.message;}});

contextBridge.exposeInMainWorld('attemptUnauthorizedPrint',async expected=>{try{await ipcRenderer.invoke('zero:chrome-action','print',expected);return 'Unexpectedly permitted';}catch(e){return e.message;}});
contextBridge.exposeInMainWorld('attemptUnauthorizedSiteReset',async expected=>{try{await ipcRenderer.invoke('zero:site-reset',expected);return 'Unexpectedly permitted';}catch(e){return e.message;}});
