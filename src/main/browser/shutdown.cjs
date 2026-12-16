'use strict';
const {awaitDestruction}=require('../../core/recovery.cjs');
function bounded(promise,ms,label){
 let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out')),ms);})]).finally(()=>clearTimeout(timer));
}
async function shutdownTargets({tabs,executor,detach,trace=()=>{}}){
 const targets=[...tabs.values()];
 for(const t of targets){
  t.workflowChallenge=null;t.recoveryChallenge=null;t.securityChallenge=null;t.findings=[];t.extensionChallenge=null;t.extensionInstall=null;t.extensionResult=null;
  executor.recoveries.get(t.id)?.abort();
  // Do not issue new native operations during teardown, including stop().
  const job=executor.jobs.get(t.id);job?.controller.abort();if(job)job.datasetStage=null;
 }
 // Recovery may already be awaiting destruction and private cleanup. Let its
 // owner drain before attempting a second disposal. closing prevents replacement.
 const recoveryDeadline=Date.now()+6000;
 while(executor.recoveries.size){if(Date.now()>=recoveryDeadline)throw Error('Recovery did not drain');await new Promise(r=>setTimeout(r,20));}
 for(const t of targets){
  const w=t.contents;
  const privateSession=t.private?t.session:null;
  t.retiring=true;t.network?.pause('stopped');t.network?.clear();t.watch=null;t.recorder=null;t.refs.invalidate();t.dataset.clear();
  trace('dispose',t.id);
  if(!w.isDestroyed()){
   const destroyed=await awaitDestruction(w,()=>{detach(t);w.close({waitForBeforeUnload:false});},5000);
   if(!destroyed)throw Error('Target destruction not confirmed: '+t.id);
  }
  trace('destroyed',t.id);
  if(privateSession){
   if(privateSession.isPersistent())throw Error('Refusing to purge persistent session');
   await bounded((async()=>{await privateSession.clearData();await privateSession.clearAuthCache();await privateSession.closeAllConnections();})(),5000,'Private cleanup');
  }
 }
 const deadline=Date.now()+5000;while(executor.jobs.size||executor.recoveries.size){if(Date.now()>=deadline)throw Error('Pending operations did not drain');await new Promise(r=>setTimeout(r,20));}
 tabs.clear();trace('drained',targets.length);
}
module.exports={shutdownTargets,bounded};
