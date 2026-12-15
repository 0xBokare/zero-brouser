'use strict';
const {randomUUID,createHash}=require('node:crypto');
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
 function invalidate(revokedId){for(const t of tabs.values()){const result=t.extensionResult;if(revokedId&&result?.id===revokedId&&result.datasetDigest){try{if(datasetDigest(t)===result.datasetDigest)t.dataset.clear();}catch{}}t.extensionChallenge=null;t.extensionInstall=null;t.extensionResult=null;}}
 function list(t){check(t);return {installed:store.list().map(x=>({...x,digest:manifest.digest(x.manifest)})),catalog:catalog()};}
 function review(t,m,source,update){check(t);unlocked(t);const candidate=store.candidate(m,source,update),token=randomUUID();t.extensionInstall={token,candidate,doc:t.refs.document,expires:Date.now()+60000};
 return {approvalRequired:true,command:'extension confirm '+token,manifest:candidate.manifest,previousVersion:candidate.previousVersion,added:candidate.added,removed:candidate.removed,warning:'Review all declared capabilities and operations. Confirm installs this exact definition disabled. SHA-256 checks integrity, not publisher identity.',digest:manifest.digest(candidate.manifest)};}
 async function install(t,args,signal,update=false){check(t);unlocked(t);t.extensionInstall=null;const doc=t.refs.document;
 if(args[0]){if(update)fail('Bundled updates require an application update');const m=catalog().find(x=>x.id===args[0]);if(!m)fail('Unknown bundled extension','UNAVAILABLE');return review(t,m,'bundled',false);}
 const selected=await dialog.showOpenDialog(getWindow(),{title:update?'Update Zero extension JSON':'Install Zero extension JSON',buttonLabel:'Review',properties:['openFile'],filters:[{name:'Zero extension JSON',extensions:['json']}]});
 guard(signal);check(t,doc);if(selected.canceled)return {cancelled:true};if(selected.filePaths.length!==1)fail('Select one package');
 let data;try{data=JSON.parse(await readImport(selected.filePaths[0],manifest.MAX_PACKAGE));}catch{fail('Invalid or oversized UTF-8 JSON package','INVALID_EXTENSION');}
 guard(signal);check(t,doc);return review(t,data,'local',update);}
 function result(t,id){check(t);const row=store.get(id),r=t.extensionResult;if(!row.enabled||!r||r.id!==id||r.digest!==manifest.digest(row.manifest)||r.document!==t.refs.document||r.origin!==originOf(t.contents.getURL()))fail('Run extension again before reviewing its results','UNAVAILABLE');return {row,r};}
 const datasetDigest=t=>createHash('sha256').update(t.dataset.serialize('json')).digest('hex');
 function dataScope(t,id){const {row,r}=result(t,id);if(!row.manifest.permissions.includes('data.read')||!r.datasetDigest||t.dataset.origin!==r.origin||datasetDigest(t)!==r.datasetDigest)fail('Extension dataset changed; run again');return {row,r};}
 cmd('extension list',0,0,list,{...readOpts,observation:true,description:'List installed and bundled declarative extensions'});
 cmd('extension info',1,1,(t,[id])=>{check(t);return store.get(id);},{...readOpts,description:'Inspect installed extension manifest and enabled state'});
 cmd('extension install',0,1,(t,args,s)=>install(t,args,s),{...opts,timeout:120000,description:'Review bundled extension ID or choose local JSON'});
 cmd('extension update',0,0,(t,args,s)=>install(t,args,s,true),{...opts,timeout:120000,description:'Choose a newer local package and review changed permissions'});
 cmd('extension confirm',1,1,(t,[token])=>{const c=t.extensionInstall;t.extensionInstall=null;check(t);unlocked(t);if(!c||c.token!==token||c.doc!==t.refs.document||Date.now()>=c.expires)fail('Installation approval invalid or expired');const row=store.install(c.candidate);invalidate(row.manifest.id);return row;},opts);
 for(const [name,value] of [['enable',true],['disable',false]])cmd('extension '+name,1,1,(t,[id])=>{check(t);unlocked(t);const row=store.setEnabled(id,value);invalidate(value?undefined:id);return row;},readOpts);
 cmd('extension remove',1,1,(t,[id])=>{check(t);unlocked(t);const r=store.remove(id);invalidate(id);return r;},readOpts);
 cmd('extension prepare',1,1,(t,[id])=>execution.prepare(t,store.get(id),isActive),{...opts,description:'Review one-use extension execution approval'});
 cmd('extension run',2,2,(t,[id,token],s)=>execution.execute(t,store.get(id),token,s,{store,executor,isActive,progress:value=>{t.workflowStatus=value;state();}}),{...opts,timeout:manifest.DEADLINE,description:'Execute approved passive extension operations through shared executor'});
 cmd('extension stop',0,0,()=>null,{...readOpts,interrupt:true});
 cmd('extension status',0,0,t=>{check(t);return t.workflowStatus?.executionType==='extension'?t.workflowStatus:{status:'idle'};},{...readOpts,observation:true});
 cmd('extension result',1,1,(t,[id])=>result(t,id).r,{...readOpts,observation:true});
 cmd('extension preview',1,3,(t,[id,offset='0',limit='20'])=>{dataScope(t,id);return t.dataset.preview(Number(offset),Number(limit));},{...readOpts,description:'Preview the unchanged reviewed extension dataset (offset, limit)'});
 for(const [verb,command] of [['filter','data filter'],['sort','data sort']])cmd('extension '+verb,3,3,async(t,[id,...args],s)=>{const {r}=dataScope(t,id);const value=await executor.invoke(t,command,args,s,['data.read']);r.datasetDigest=datasetDigest(t);return value;},{...opts,capabilities:['extension.manage','data.read']});
 cmd('extension export',2,2,async(t,[id,format],s)=>{const {row}=dataScope(t,id);if(!row.manifest.permissions.includes('data.export')||!['csv','json'].includes(format))fail('Export capability or format denied');
 return executor.invoke(t,'export '+format,[],s,['data.export']);},{...opts,capabilities:['extension.manage','data.export'],timeout:120000,description:'Export reviewed unchanged extension dataset through native save dialog'});
}
module.exports={registerExtensions};
