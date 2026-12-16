'use strict';
const {z}=require('zod'),fs=require('node:fs/promises');
const {validateDraft,syntaxCheck}=require('../../core/script-drafts.cjs');
const {readImport}=require('./workflow-library.cjs');
const {requireContext}=require('./contracts.cjs');
const {safeExport}=require('../safe-export.cjs');
const id=z.string().uuid();
const request=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('list')}),z.strictObject({action:z.literal('save'),id:id.nullable(),script:z.unknown()}),
 z.strictObject({action:z.literal('validate'),script:z.unknown()}),z.strictObject({action:z.literal('delete'),id}),
 z.strictObject({action:z.literal('import')}),z.strictObject({action:z.literal('export'),id})
]);
function registerScriptLibrary({ipcMain,win,getDialogWindow=()=>win,requireExpected=()=>false,dialog,executor,current,store,isTrusted}){
 let pending=false;
 ipcMain.handle('zero:script-library',async(e,input,expected)=>{
  if(!isTrusted(e))throw Error('Untrusted IPC sender');if(requireExpected(e)&&!expected)throw Error('Tool library requires document context');
  const req=request.parse(input),tab=current();requireContext(tab,expected);const document=tab.refs.document;
  const check=()=>{if(!isTrusted(e)||current()!==tab||tab.refs.document!==document||tab.private||tab.retiring)throw Error('Script library unavailable in this scope');};
  check();if(req.action==='list')return store.list();
  if(req.action==='validate')return syntaxCheck(req.script);
  if(executor.jobs.size||executor.recoveries.size||pending)throw Error('Finish current operation before changing script library');
  if(req.action==='save')return store.save(req.id,req.script);
  if(req.action==='delete')return store.remove(req.id);
  pending=true;
  try{
   if(req.action==='import'){
    const selected=await dialog.showOpenDialog(getDialogWindow(),{title:'Import 0xOwl Script draft JSON (never executes)',buttonLabel:'Import',properties:['openFile'],filters:[{name:'0xOwl script JSON',extensions:['json']}]});
    if(selected.canceled)return null;if(selected.filePaths.length!==1)throw Error('Select one script draft');
    check();const raw=await readImport(selected.filePaths[0],131072);check();
    if(executor.jobs.size||executor.recoveries.size)throw Error('Browser operation started during import');
    return store.save(null,validateDraft(JSON.parse(raw)));
   }
   const script=store.get(req.id);
   const selected=await dialog.showSaveDialog(getDialogWindow(),{title:'Export 0xOwl Script draft (review for secrets)',buttonLabel:'Export',defaultPath:'0xowl-script.json',filters:[{name:'0xOwl script JSON',extensions:['json']}]});
   if(selected.canceled||!selected.filePath)return null;check();if(executor.jobs.size||executor.recoveries.size)throw Error('Browser operation started during export');
   await safeExport(selected.filePath,JSON.stringify(script,null,2)+'\n',()=>{check();if(executor.jobs.size||executor.recoveries.size)throw Error('Browser operation started during export');if(JSON.stringify(store.get(req.id))!==JSON.stringify(script))throw Error('Saved definition changed during export');});return true;
  }finally{pending=false;}
 });
}
module.exports={registerScriptLibrary};
