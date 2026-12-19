'use strict';
const {CommandError,guard}=require('../../core/commands.cjs');
const workflow=require('../../core/workflows.cjs');
const {currentDataset,commitDataset}=require('../../core/datasets.cjs');
function currentOrigin(tab){try{return new URL(tab.contents.getURL()).origin;}catch{return null;}}
function checkTarget(tab,origin,document,allowInitialNavigation,isActive){
 if(!isActive(tab.id)||tab.private||tab.retiring||tab.contents.isDestroyed()||tab.contents.isCrashed()||!tab.isInteractive()||tab.frameSelection||tab.watch||tab.recorder?.status==='recording')
   throw new CommandError('DENIED','Workflow requires the active visible non-private main-frame tab with DOM watch stopped');
 if(tab.refs.document!==document)throw new CommandError('STALE','Workflow document changed');
 if(!allowInitialNavigation&&currentOrigin(tab)!==origin)throw new CommandError('DENIED','Workflow origin scope changed');
}
function createGateway({executor,store,isActive,state}){
 function prepare(tab,id,params={}){const input=store.get(id);checkTarget(tab,input.origin,tab.refs.document,input.version===1&&input.steps[0].action==='open',isActive);return workflow.prepare(tab,id,input,Date.now(),params);}
 async function run(tab,id,token,signal){
  const input=store.get(id),p=workflow.consume(tab,id,token,input);
  checkTarget(tab,p.workflow.origin,tab.refs.document,p.workflow.version===1&&p.workflow.steps[0].action==='open',isActive);
  const job=executor.jobs.get(tab.id);
  if(!job||job.name!=='workflow run'||job.controller.signal!==signal)throw new CommandError('DENIED','Workflow must own the active executor lock');
  if([...executor.jobs.values()].some(j=>j!==job&&j.name==='workflow run'))throw new CommandError('BUSY','Another workflow is running');
  const timer=setTimeout(()=>{job.timedOut=true;job.controller.abort();},p.workflow.limits?.ms||workflow.MAX_DURATION);
  tab.workflowScope={origin:p.workflow.origin};job.datasetOwner={producer:'workflow',producerId:id};
  try{const status=await workflow.execute(p,tab,signal,{operationId:job.operationId,timedOut:()=>job.timedOut,
   check:(t,origin,doc,allow)=>checkTarget(t,origin,doc,allow,isActive),
   finalize:()=>commitDataset(tab,job,signal),
   progress:value=>{tab.workflowStatus={...value,workflowId:id};state();},
   invoke:async(op,s,caps)=>{
    guard(s);
    if(tab.protocolReview?.signal===s){
     const review=tab.protocolReview;
     review.check();
     review.method='workflow.run · '+op.name;
     review.ref=op.args[0]?.startsWith('@')?op.args[0]:undefined;
     review.name=review.ref?tab.refs.resolve(review.ref).name:undefined;
    }
    if(!caps.includes(op.cap))throw new CommandError('DENIED','Workflow capability denied');
    if(op.name.startsWith('data ')&&currentDataset(tab,job).origin!==p.workflow.origin)throw new CommandError('DENIED','Dataset is outside the authorized origin');
    job.allowNavigation=Boolean(op.navigation);
    try{return await executor.invoke(tab,op.name,op.args,s,caps);}
    finally{job.allowNavigation=false;}
   }
  });if(status.status!=='completed')throw new CommandError('DENIED','Workflow did not complete');return status;}finally{clearTimeout(timer);job.datasetStage=null;job.datasetOwner=null;tab.workflowScope=null;job.allowNavigation=false;state();}
 }
 function navigationAllowed(tab,url,isMainFrame=true){
  if(!tab.workflowScope||!isMainFrame)return true;
  const job=executor.jobs.get(tab.id);
  let origin;try{origin=new URL(url).origin;}catch{return false;}
  return job?.name==='workflow run'&&job.allowNavigation===true&&origin===tab.workflowScope.origin;
 }
 return {prepare,run,navigationAllowed};
}
module.exports={createGateway,checkTarget};
