'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('zero',{
  findPage:(request,expected)=>ipcRenderer.invoke('zero:find-page',request,expected),
  clearFind:expected=>ipcRenderer.invoke('zero:clear-find',expected),
  browserMenu:point=>ipcRenderer.invoke('zero:browser-menu',point),
  edit:method=>ipcRenderer.invoke('zero:edit',method),
  terminalHistory:(line,expected)=>ipcRenderer.invoke('zero:terminal-history',line,expected),
  terminalPrefill:(line,expected)=>ipcRenderer.invoke('zero:terminal-prefill',line,expected),
  onTerminalPrefill:fn=>{const listener=(_e,line,expected)=>fn(line,expected);ipcRenderer.on('zero:terminal-prefill',listener);return ()=>ipcRenderer.removeListener('zero:terminal-prefill',listener);},
  onChromeShortcut:fn=>{const listener=(_e,action)=>fn(action);ipcRenderer.on('zero:chrome-shortcut',listener);return ()=>ipcRenderer.removeListener('zero:chrome-shortcut',listener);},
  layout:action=>ipcRenderer.invoke('zero:layout',action),
  exit:()=>ipcRenderer.invoke('zero:exit'),
  command:(line,expected)=>ipcRenderer.invoke('zero:command',line,expected),
  bounds:bounds=>ipcRenderer.send('zero:bounds',bounds),
  getCommands:()=>ipcRenderer.invoke('zero:get-commands'),
  paste:()=>ipcRenderer.invoke('zero:paste'),
  getState:()=>ipcRenderer.invoke('zero:get-state'),
  onState:fn=>{const listener=(_event,state)=>fn(state);ipcRenderer.on('zero:state',listener);return ()=>ipcRenderer.removeListener('zero:state',listener);},
  getSettings:()=>ipcRenderer.invoke('zero:get-settings'),
  saveSettings:settings=>ipcRenderer.invoke('zero:save-settings',settings),
  getLibrary:()=>ipcRenderer.invoke('zero:get-library'),
  libraryAction:(action,expected)=>ipcRenderer.invoke('zero:library-action',action,expected),
  scriptLibrary:(request,expected)=>ipcRenderer.invoke('zero:script-library',request,expected),
  workflowLibrary:(request,expected)=>ipcRenderer.invoke('zero:workflow-library',request,expected),
  copy:text=>ipcRenderer.invoke('zero:copy',text)
});
