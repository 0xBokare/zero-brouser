'use strict';
const {CommandError,guard}=require('../../core/commands.cjs');
const workflow=require('../../core/workflows.cjs');
function currentOrigin(tab){try{return new URL(tab.contents.getURL()).origin;}catch{return null;}}
function checkTarget(tab,origin,document,allowInitialNavigation,isActive){
 if(!isActive(tab.id)||tab.private||tab.retiring||tab.contents.isDestroyed()||tab.contents.isCrashed()||!tab.isInteractive()||tab.frameSelection||tab.watch||tab.recorder?.status==='recording')
   throw new CommandError('DENIED','Workflow requires the active visible non-private main-frame tab with DOM watch stopped');
 if(tab.refs.document!==document)throw new CommandError('STALE','Workflow document changed');
 if(!allowInitialNavigation&&currentOrigin(tab)!==origin)throw new CommandError('DENIED','Workflow origin scope changed');
}
function createGateway({executor,store,isActive,state}){
 function prepare(tab,id,params={}){const input=store.get(id);checkTarget(tab,input.origin,tab.refs.document,input.steps[0].action==='open',isActive);return workflow.prepare(tab,id,input,Date.now(),params);}
 async function run(tab,id,token,signal){
  const input=store.get(id),p=workflow.consume(tab,id,token,input);
  checkTarget(tab,p.workflow.origin,tab.refs.document,p.workflow.steps[0].action==='open',isActive);
  const job=executor.jobs.get(tab.id);
  if(!job||job.name!=='workflow run'||job.controller.signal!==signal)throw new CommandError('DENIED','Workflow must own the active executor lock');
  tab.workflowScope={origin:p.workflow.origin};
  try{return await workflow.execute(p,tab,signal,{
   check:(t,origin,doc,allow)=>checkTarget(t,origin,doc,allow,isActive),
   progress:value=>{tab.workflowStatus=value;state();},
   invoke:async(op,s,caps)=>{
    guard(s);
    if(!caps.includes(op.cap))throw new CommandError('DENIED','Workflow capability denied');
    if(op.name.startsWith('data ')&&tab.dataset.origin!==p.workflow.origin)throw new CommandError('DENIED','Dataset is outside the authorized origin');
    job.allowNavigation=Boolean(op.navigation);
    try{return await executor.invoke(tab,op.name,op.args,s,caps);}
    finally{job.allowNavigation=false;}
   }
  });}finally{tab.workflowScope=null;job.allowNavigation=false;state();}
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
