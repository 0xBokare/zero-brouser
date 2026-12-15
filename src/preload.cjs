'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('zero',{
  command:line=>ipcRenderer.invoke('zero:command',line),
  bounds:bounds=>ipcRenderer.send('zero:bounds',bounds),
  getCommands:()=>ipcRenderer.invoke('zero:get-commands'),
  paste:()=>ipcRenderer.invoke('zero:paste'),
  getState:()=>ipcRenderer.invoke('zero:get-state'),
  onState:fn=>{const listener=(_event,state)=>fn(state);ipcRenderer.on('zero:state',listener);return ()=>ipcRenderer.removeListener('zero:state',listener);},
  getSettings:()=>ipcRenderer.invoke('zero:get-settings'),
  saveSettings:settings=>ipcRenderer.invoke('zero:save-settings',settings),
  getLibrary:()=>ipcRenderer.invoke('zero:get-library'),
  libraryAction:action=>ipcRenderer.invoke('zero:library-action',action),
  scriptLibrary:request=>ipcRenderer.invoke('zero:script-library',request),
  workflowLibrary:request=>ipcRenderer.invoke('zero:workflow-library',request),
  copy:text=>ipcRenderer.invoke('zero:copy',text)
});
