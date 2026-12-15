'use strict';
const {randomUUID}=require('node:crypto');
const {CommandError,guard}=require('../commands.cjs');
const {digest,plan,operations,DEADLINE}=require('./manifest.cjs');
const workflow=require('../workflows.cjs');
function target(tab,doc,origin,isActive){if(tab.private||tab.retiring||tab.contents.isDestroyed()||tab.contents.isCrashed()||tab.frameSelection||tab.watch||tab.recorder?.status==='recording'||!isActive(tab.id))throw new CommandError('DENIED','Extension requires active normal main-frame tab with watch and recorder stopped');let actual;try{const u=new URL(tab.contents.getURL());if(['http:','https:'].includes(u.protocol))actual=u.origin;}catch{}
 if(!actual||origin&&actual!==origin||doc!==tab.refs.document)throw new CommandError('STALE','Extension origin or document changed');return actual;}
function prepare(tab,row,isActive,now=Date.now()){tab.extensionChallenge=null;if(!row.enabled)throw new CommandError('DENIED','Enable the extension first');const origin=target(tab,tab.refs.document,null,isActive),m=row.manifest,token=randomUUID(),p=plan(m,origin);
 tab.extensionChallenge={token,id:m.id,digest:digest(m),tabId:tab.id,doc:tab.refs.document,origin,expires:now+60000};
 return {approvalRequired:true,command:'extension run '+m.id+' '+token,extensionName:m.name,version:m.version,origin,capabilities:p.capabilities,steps:m.entry.steps.map(s=>({action:s.action,...(s.column?{column:s.column}:{}),...(s.direction?{direction:s.direction}:{}),...(s.value?{value:'[literal filter redacted]'}:{})})),operationCount:p.operationCount,deadlineMs:DEADLINE,warning:'Review origin and actions. Passive data collection only. Exports require separate user action; extracted text may contain sensitive information.'};}
function consume(tab,row,token,isActive,now=Date.now()){const c=tab.extensionChallenge;tab.extensionChallenge=null;const m=row.manifest;if(!row.enabled||!c||c.token!==token||c.id!==m.id||c.digest!==digest(m)||c.tabId!==tab.id||now>=c.expires)throw new CommandError('DENIED','Extension approval invalid, changed or expired');target(tab,c.doc,c.origin,isActive);return c;}
async function execute(tab,row,token,signal,{store,executor,isActive,progress}){
 const c=consume(tab,row,token,isActive),m=row.manifest,p=plan(m,c.origin),outputs=[];tab.extensionResult=null;
 const check=()=>{guard(signal);target(tab,c.doc,c.origin,isActive);const fresh=store.get(m.id);if(!fresh.enabled||digest(fresh.manifest)!==c.digest)throw new CommandError('DENIED','Extension revoked or changed');};
 const job=executor.jobs.get(tab.id);if(!job||job.name!=='extension run'||job.controller.signal!==signal)throw new CommandError('DENIED','Extension must own executor lock');
 const status=await workflow.execute(p,tab,signal,{executionType:'extension',deadline:DEADLINE,operations,check,progress,invoke:async(op,s,caps)=>{
 check();if(!caps.includes(op.cap))throw new CommandError('DENIED','Extension capability denied');
 if(op.name.startsWith('data ')&&tab.dataset.origin!==c.origin)throw new CommandError('DENIED','Dataset scope changed');
 const result=await executor.invoke(tab,op.name,op.args,s,caps);check();
 // Extraction updates the bounded existing dataset; return only a summary, never raw extraction.
 const value=op.name.startsWith('extract ')?tab.dataset.summary():result;
 const entry={operation:op.name,data:value};if(Buffer.byteLength(JSON.stringify([...outputs,entry]))>512*1024)throw new CommandError('LIMIT','Extension output exceeds 512 KiB');outputs.push(entry);return result;
 }});
 check();const hasData=m.entry.steps.some(s=>['extractTable','extractLinks'].includes(s.action));
 tab.extensionResult={id:m.id,digest:c.digest,origin:c.origin,document:c.doc,outputs,status,datasetDigest:hasData?require('node:crypto').createHash('sha256').update(tab.dataset.serialize('json')).digest('hex'):null};
 return {status,outputs};
}
module.exports={target,prepare,consume,execute};
