'use strict';
const {z}=require('zod');
const fs=require('node:fs/promises');
const path=require('node:path');
const {constants}=require('node:fs');
const {validate,MAX_BYTES}=require('../../core/workflows.cjs');
async function readImport(file,maxBytes){
 const handle=await fs.open(file,constants.O_RDONLY|constants.O_NONBLOCK);
 try{
  const info=await handle.stat();if(!info.isFile()||info.size>maxBytes)throw Error('Invalid or oversized import file');
  const buffer=Buffer.alloc(maxBytes+1);let count=0;
  while(count<buffer.length){const {bytesRead}=await handle.read(buffer,count,buffer.length-count,count);if(!bytesRead)break;count+=bytesRead;}
  if(count>maxBytes)throw Error('Import file too large');
  return new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,count));
 }finally{await handle.close();}
}
const {requireContext}=require('./contracts.cjs');
const {safeExport}=require('../safe-export.cjs');
const id=z.string().uuid();
const request=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('invalidate')}),
 z.strictObject({action:z.literal('list')}),
 z.strictObject({action:z.literal('recording')}),
 z.strictObject({action:z.literal('validate'),workflow:z.unknown()}),
 z.strictObject({action:z.literal('save'),id:id.nullable(),workflow:z.unknown()}),
 z.strictObject({action:z.literal('delete'),id}),
 z.strictObject({action:z.literal('import')}),
 z.strictObject({action:z.literal('diagnostics'),id}),
 z.strictObject({action:z.literal('export'),id})
]);
function registerWorkflowLibrary({ipcMain,win,getDialogWindow=()=>win,requireExpected=()=>false,dialog,executor,current,store,recording,isTrusted}){
 let dialogPending=false,lastDirectory;
 async function library(e,input,expected){
  if(!isTrusted(e))throw Error('Untrusted IPC sender');if(requireExpected(e)&&!expected)throw Error('Tool library requires document context');
  const req=request.parse(input),tab=current();requireContext(tab,expected);const document=tab.refs.document;
  if(tab.private||tab.retiring)throw Error('Workflow library unavailable in private or recovering tab');
  if(req.action==='invalidate'){tab.workflowChallenge=null;return true;}
  if(req.action==='list')return store.list();
  if(req.action==='recording')return recording(tab);
  if(req.action==='validate'){try{const checked=validate(req.workflow);return {ok:true,parameters:require('../../core/workflows.cjs').parameterNames(checked)};}catch(e){return {ok:false,message:e.message};}}
  if(executor.jobs.size||executor.recoveries.size)throw Error('Finish active browser operations before changing workflow library');
  if(req.action==='save'){const saved=store.save(req.id,req.workflow);tab.workflowChallenge=null;return saved;}
  if(req.action==='delete')return store.remove(req.id);
  if(dialogPending)throw Error('Workflow file dialog already open');
  dialogPending=true;
  const check=()=>{if(!isTrusted(e)||current()!==tab||tab.refs.document!==document||tab.private||tab.retiring||executor.jobs.size||executor.recoveries.size)throw Error('Workflow file operation scope changed');};
  try{
  if(req.action==='import'){
   const selected=await dialog.showOpenDialog(getDialogWindow(),{title:'Import workflow JSON (review before running)',properties:['openFile'],buttonLabel:'Import',...(lastDirectory?{defaultPath:lastDirectory}:{}),filters:[{name:'Bowl workflow JSON',extensions:['json']}]});
   console.info('WORKFLOW_IMPORT dialog',JSON.stringify({canceled:selected.canceled,pathCount:selected.filePaths.length}));
   if(selected.canceled)return null;
   if(selected.filePaths.length!==1)throw Error('Select exactly one workflow file');
   check();
   const raw=await readImport(selected.filePaths[0],MAX_BYTES);
   check();console.info('WORKFLOW_IMPORT read',Buffer.byteLength(raw));
   const row=store.save(null,validate(JSON.parse(raw)));
   lastDirectory=path.dirname(selected.filePaths[0]);console.info('WORKFLOW_IMPORT persisted');return row;
  }
  if(req.action==='diagnostics'){
   const status=tab.workflowStatus;
   if(!status||status.operationId!==req.id||status.executionType!=='workflow')throw Error('No matching workflow');
   const {elapsedMs,operations,completedSteps,errorCode}=status;
   const events=status.events.slice(-50).map(({step,action,status})=>({step,action,status}));
   const file=await dialog.showSaveDialog(getDialogWindow(),{title:'Export masked diagnostics',defaultPath:'bowl-diagnostics.json',filters:[{name:'JSON',extensions:['json']}]});
   if(file.canceled||!file.filePath)return null;
   const same=()=>{check();if(tab.workflowStatus!==status)throw Error('Operation changed');};
   same();await safeExport(file.filePath,JSON.stringify({elapsedMs,operations,completedSteps,errorCode,events},null,2)+'\n',same);
   return true;
  }
  const workflow=store.get(req.id);
  const selected=await dialog.showSaveDialog(getDialogWindow(),{title:'Export workflow definition (review for sensitive data)',defaultPath:'bowl-workflow.json',filters:[{name:'JSON',extensions:['json']}]});
  if(selected.canceled||!selected.filePath)return null;
  check();
  await safeExport(selected.filePath,JSON.stringify(workflow,null,2)+'\n',()=>{check();if(executor.jobs.size||executor.recoveries.size)throw Error('Browser operation started during export');if(JSON.stringify(store.get(req.id))!==JSON.stringify(workflow))throw Error('Saved definition changed during export');});
  lastDirectory=path.dirname(selected.filePath);return true;
  }finally{dialogPending=false;}
 }
 ipcMain.handle('zero:workflow-library',library);
 return library;
}
module.exports={registerWorkflowLibrary,readImport};
