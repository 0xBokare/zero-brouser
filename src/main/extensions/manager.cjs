'use strict';
const {randomUUID}=require('node:crypto');
const {CommandError,guard}=require('../../core/commands.cjs');
const manifest=require('../../core/extensions/manifest.cjs');
const execution=require('../../core/extensions/execution.cjs');
const {catalog}=require('../../core/extensions/catalog.cjs');
const {readImport}=require('../ipc/workflow-library.cjs');
const {originOf}=require('../../core/network/capture.cjs');
const fail=(message,code='DENIED')=>{throw new CommandError(code,message);};
function registerExtensions({cmd,store,executor,tabs,isActive,getWindow,dialog,state}){
 const opts={capabilities:['extension.manage'],sensitive:true};
 const readOpts={capabilities:['extension.manage']};
 const check=(t,doc=t.refs.document)=>{if(t.private||t.retiring||t.contents.isDestroyed()||t.contents.isCrashed()||!isActive(t.id)||doc!==t.refs.document)fail('Extension manager scope changed or unavailable');};
 const unlocked=t=>{if(executor.recoveries.size||[...executor.jobs.keys()].some(id=>id!==t.id))fail('Finish other tab operations first','BUSY');};
 function invalidate(id){for(const t of tabs.values()){if(!id||t.extensionChallenge?.id===id)t.extensionChallenge=null;if(!id||t.extensionInstall?.candidate.manifest.id===id)t.extensionInstall=null;if(!id||t.extensionResult?.id===id)t.extensionResult=null;}}
 // Revoke authorization before any write, including writes that commit then throw. Never infer dataset ownership from equal content.
 function mutate(id,fn){invalidate(id);return fn();}
 function readLibrary(){try{const rows=store.list();for(const row of rows)if(row.reviewRequired||!row.enabled) {for(const t of tabs.values()){if(t.extensionChallenge?.id===row.manifest.id)t.extensionChallenge=null;if(t.extensionResult?.id===row.manifest.id)t.extensionResult=null;}if(row.reviewRequired)for(const t of tabs.values())if(t.extensionInstall?.candidate.manifest.id===row.manifest.id&&t.extensionInstall.candidate.previousState!==JSON.stringify(row))t.extensionInstall=null;}return rows;}catch(e){invalidate();throw e;}}
 function get(id){readLibrary();try{return store.get(id);}catch(e){invalidate(id);throw e;}}
 function list(t){check(t);const installed=readLibrary().map(x=>({...x,digest:manifest.digest(x.manifest)}));let reviewedResult=null;try{const id=t.extensionResult?.id;if(id){const {row,r}=result(t,id);reviewedResult={id,operationId:r.operationId,dataset:owned(t,row,r),revision:r.dataset?.revision??null,exportAvailable:owned(t,row,r)&&row.manifest.permissions.includes('data.export')};}}catch{}return {installed,catalog:catalog(),reviewedResult};}
 function review(t,m,source,update){check(t);unlocked(t);readLibrary();const candidate=store.candidate(m,source,update),token=randomUUID();t.extensionInstall={token,candidate,doc:t.refs.document,expires:Date.now()+60000};
 return {approvalRequired:true,command:'extension confirm '+token,manifest:candidate.manifest,previousVersion:candidate.previousVersion,added:candidate.added,removed:candidate.removed,warning:'Review all declared capabilities and operations. Confirm installs this exact definition disabled. SHA-256 checks integrity, not publisher identity.',digest:manifest.digest(candidate.manifest)};}
 async function install(t,args,signal,update=false){check(t);unlocked(t);t.extensionInstall=null;const doc=t.refs.document;
 if(args[0]){const m=catalog().find(x=>x.id===args[0]);if(!m)fail('Unknown bundled extension','UNAVAILABLE');return review(t,m,'bundled',update);}
 const selected=await dialog.showOpenDialog(getWindow(),{title:update?'Update 0xOwl extension JSON':'Install 0xOwl extension JSON',buttonLabel:'Review',properties:['openFile'],filters:[{name:'0xOwl extension JSON',extensions:['json']}]});
 guard(signal);check(t,doc);if(selected.canceled)return {cancelled:true};if(selected.filePaths.length!==1)fail('Select one package');
 let data;try{data=JSON.parse(await readImport(selected.filePaths[0],manifest.MAX_PACKAGE));}catch{fail('Invalid or oversized UTF-8 JSON package','INVALID_EXTENSION');}
 guard(signal);check(t,doc);return review(t,data,'local',update);}
 function result(t,id){check(t);const row=get(id),r=t.extensionResult;if(!row.enabled||row.reviewRequired||!r||r.status?.status!=='completed'||r.id!==id||r.digest!==manifest.digest(row.manifest)||r.document!==t.refs.document||r.origin!==originOf(t.contents.getURL())||r.version!==row.manifest.version||r.tabId!==t.id||r.dataset&&!owned(t,row,r))fail('Run extension again before reviewing its results','UNAVAILABLE');return {row,r};}
 function owned(t,row,r){const d=t.dataset.identity?.();return !!d&&t.dataset.matches(r.dataset)&&d.producer==='extension'&&d.producerId===r.id&&d.operationId===r.operationId&&d.extensionVersion===row.manifest.version&&d.manifestDigest===r.digest&&d.tabId===t.id&&d.documentId===r.document&&d.origin===r.origin;}
 function dataScope(t,id){const {row,r}=result(t,id);if(!row.manifest.permissions.includes('data.read')||!owned(t,row,r))fail('Extension dataset changed; run again','UNAVAILABLE');return {row,r};}
 cmd('extension list',0,0,list,{...readOpts,observation:true,description:'List installed and bundled declarative extensions'});
 cmd('extension info',1,1,(t,[id])=>{check(t);return get(id);},{...readOpts,description:'Inspect installed extension manifest and enabled state'});
 cmd('extension install',0,1,(t,args,s)=>install(t,args,s),{...opts,timeout:120000,description:'Review bundled extension ID or choose local JSON'});
 cmd('extension update',0,1,(t,args,s)=>install(t,args,s,true),{...opts,timeout:120000,description:'Choose a newer local package and review changed permissions'});
 cmd('extension confirm',1,1,(t,[token])=>{const c=t.extensionInstall;t.extensionInstall=null;check(t);unlocked(t);if(!c||c.token!==token||c.doc!==t.refs.document||Date.now()>=c.expires)fail('Installation approval invalid or expired');return mutate(c.candidate.manifest.id,()=>store.install(c.candidate));},opts);
 for(const [name,value] of [['enable',true],['disable',false]])cmd('extension '+name,1,1,(t,[id])=>{check(t);unlocked(t);return mutate(id,()=>store.setEnabled(id,value));},readOpts);
 cmd('extension remove',1,1,(t,[id])=>{check(t);unlocked(t);return mutate(id,()=>store.remove(id));},readOpts);
 cmd('extension prepare',1,1,(t,[id])=>execution.prepare(t,get(id),isActive),{...opts,description:'Review one-use extension execution approval'});
 cmd('extension run',2,2,(t,[id,token],s)=>execution.execute(t,get(id),token,s,{store,executor,isActive,progress:value=>{t.workflowStatus=value;state();}}),{...opts,timeout:manifest.DEADLINE,description:'Execute approved passive extension operations through shared executor'});
 cmd('extension stop',0,0,()=>null,{...readOpts,interrupt:true});
 cmd('extension status',0,0,t=>{check(t);return t.workflowStatus?.executionType==='extension'?t.workflowStatus:{status:'idle'};},{...readOpts,observation:true});
 cmd('extension result',1,1,(t,[id])=>result(t,id).r,{...readOpts,observation:true});
 cmd('extension preview',1,3,(t,[id,offset='0',limit='20'])=>{dataScope(t,id);return t.dataset.preview(Number(offset),Number(limit));},{...readOpts,description:'Preview the unchanged reviewed extension dataset (offset, limit)'});
 for(const [verb,command] of [['filter','data filter'],['sort','data sort']])cmd('extension '+verb,3,3,async(t,[id,...args],s)=>{const {r}=dataScope(t,id);const job=executor.jobs.get(t.id);if(!job)fail('Missing executor lock');job.preserveDatasetOwner=true;try{const value=await executor.invoke(t,command,args,s,['data.read']);r.dataset=t.dataset.identity();dataScope(t,id);return value;}finally{job.preserveDatasetOwner=false;}},{...opts,capabilities:['extension.manage','data.read']});
 cmd('extension export',2,2,async(t,[id,format],s)=>{const {row,r}=dataScope(t,id);if(!row.manifest.permissions.includes('data.export')||!['csv','json'].includes(format))fail('Export capability or format denied');
 const job=executor.jobs.get(t.id);if(!job)fail('Missing executor lock');const approved=r.dataset;
 job.validateDatasetExport=identity=>{const fresh=dataScope(t,id);if(fresh.r!==r||!fresh.row.manifest.permissions.includes('data.export')||identity!==approved||!t.dataset.matches(approved))fail('Dataset export authorization changed');};
 try{return await executor.invoke(t,'export '+format,[],s,['data.export']);}finally{job.validateDatasetExport=null;}},{...opts,capabilities:['extension.manage','data.export'],timeout:120000,description:'Export reviewed unchanged extension dataset through native save dialog'});
 return {canExportDataset(t){try{const id=t.dataset.identity()?.producerId;return dataScope(t,id).row.manifest.permissions.includes('data.export');}catch{return false;}}};
}
module.exports={registerExtensions};
