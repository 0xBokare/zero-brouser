'use strict';
const {randomUUID}=require('node:crypto');
const {error}=require('../../core/protocol/schemas.cjs');
const {guard}=require('../../core/commands.cjs');
const elements=require('../../core/elements.cjs'),extraction=require('../../core/extraction.cjs');
const {safeURL}=require('../../core.cjs');
const originOf=t=>{try{const u=new URL(t.contents.getURL());return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.origin:null;}catch{return null;}};
function safeRow(row){if(!row||row.sensitive||row.protocolRestrictedName||!row.visible)return null;return {ref:row.id,tag:String(row.tag||'').slice(0,32),role:String(row.type||'').slice(0,64),name:String(row.name||'').slice(0,200),visible:!!row.visible,enabled:!!row.enabled,frame:'main',generation:row.scanGeneration};}
function createAdapter({workflowStore,gateway,tabs,current,isActive,isClosing,executor,dialog,window,state,version}){
 function validate(scope,visible=true){const t=tabs.get(scope.tabId);
  if(!t||t!==scope.tab||isClosing()||t.retiring||t.contents.isDestroyed()||t.contents.isCrashed()||executor.recoveries.has(t.id))throw error('BROWSER_UNAVAILABLE');
  if(t.private)throw error('PRIVATE_TAB_DENIED');
  if(t.refs.document!==scope.documentId)throw error('DOCUMENT_CHANGED');
  if(originOf(t)!==scope.origin)throw error('ORIGIN_CHANGED');
  if(!isActive(t.id)||t.frameSelection||t.watch||(t.workflowScope&&t.workflowClient!==scope)||t.recorder?.status==='recording')throw error('TARGET_NOT_AUTHORIZED');
  if(visible&&!t.isInteractive())throw error('TARGET_NOT_AUTHORIZED');return t;
 }
 function capture(){const t=current();if(t.private)throw error('PRIVATE_TAB_DENIED');const origin=originOf(t);if(!origin||t.contents.isLoading())throw error('TARGET_NOT_AUTHORIZED');const scope={tab:t,tabId:t.id,documentId:t.refs.document,origin,references:new Set(),generation:null,navigationDispatched:false};validate(scope,false);return scope;}
 function ref(t,scope,value){if(scope.generation!==t.refs.generation||!scope.references.has(value))throw error('STALE_ELEMENT');let row;try{row=t.refs.resolve(value);}catch{throw error('STALE_ELEMENT');}if(row.sensitive||row.protocolRestrictedName||row.frameOrigin!==scope.origin||row.documentId!==scope.documentId)throw error('STALE_ELEMENT');return row;}
 function rows(t,scope){if(scope.generation!==t.refs.generation)throw error('STALE_ELEMENT');return t.refs.list().filter(x=>scope.references.has(x.id)&&x.frameOrigin===scope.origin).map(safeRow).filter(Boolean);}
 const meta=t=>({tabId:t.id,documentId:t.refs.document,origin:originOf(t),title:String(t.contents.getTitle()).slice(0,512)});
 async function perform(scope,method,p,spec,external,label){
  const t=validate(scope,true);
  if(executor.jobs.has(t.id)||executor.recoveries.has(t.id))throw error('OPERATION_BUSY');
  const controller=new AbortController(),signal=controller.signal,job={controller,name:'protocol '+method,operationId:randomUUID(),timedOut:false,protocol:true};
  let deadline=false;const cancel=()=>{if(executor.jobs.get(t.id)===job){executor.abort(t);if(job.name==='open'||job.name==='reload')try{t.contents.stop();}catch{}}else controller.abort();};
  const check=()=>{guard(signal);scope.authority?.();validate(scope,true);};
  const previousGuard=t.protocolGuard,previousReview=t.protocolReview;
  executor.jobs.set(t.id,job);t.protocolGuard={signal,check};external.addEventListener('abort',cancel,{once:true});if(external.aborted)cancel();
  const timer=setTimeout(()=>{deadline=true;cancel();},method==='workflow.run'?120000:spec.kind==='navigation'?30000:method==='page.scan'?30000:method.startsWith('wait.')?p.timeoutMs+2000:20000);timer.unref();
  try{
   check();state();
   if(method==="dom.support")return {version:1,pageSize:20};
   if(method.startsWith("dom.")){
    const {op=method.slice(4),...input}=p;
    try{return await require("../../core/inspection.cjs").inspect(t,op,input,signal,scope);}
    catch(e){check();throw error(e.code==="STALE"?"STALE_ELEMENT":"INVALID_REQUEST");}
   }
   if(method==='workflow.support')return {version:2,maxOperations:12};
   if(method==='workflow.validate'||method==='workflow.run'){
    if(!gateway||!workflowStore)throw error('UNSUPPORTED_METHOD');
    let plan;
    try{plan=require('../../core/workflows.cjs').plan(workflowStore.get(p.workflowId));}
    catch{throw error('INVALID_REQUEST');}
    if(plan.workflow.version!==2||plan.parameters.length||plan.operationCount>12||
      plan.workflow.origin!==scope.origin||plan.capabilities.includes('data.read')||plan.capabilities.includes('browser.navigate')||
      JSON.stringify(plan.workflow).includes('"ref":')||JSON.stringify(plan.workflow).includes('"action":"read"'))throw error('TARGET_NOT_AUTHORIZED');
    if(method==='workflow.validate')return {operations:plan.operationCount,deadlineMs:plan.workflow.limits.ms};
    const review=gateway.prepare(t,p.workflowId);
    const challenge=t.workflowChallenge;
    try{
     const choice=await dialog.showMessageBox(window(),{signal,type:'warning',title:'Bowl saved program',
      message:'Run '+review.workflowName+' for '+label+'?',
      detail:['Unverified client · '+scope.origin,'Tab '+scope.tabId+' · document '+scope.documentId,
       review.capabilities.join(', '),review.operationCount+' operations maximum · '+review.deadlineMs+' ms',
       'No navigation or export. Review each site interaction separately.',...review.steps].join('\n'),
      buttons:['Deny','Run once'],defaultId:0,cancelId:0});
     check();
     if(choice.response!==1||challenge!==t.workflowChallenge)throw error('USER_DENIED');
     if(JSON.stringify(challenge?.bound?.definition)!==JSON.stringify(plan.workflow))throw error('TARGET_NOT_AUTHORIZED');
     job.name='workflow run';t.workflowClient=scope;
     t.protocolReview={signal,label,method,check};
     const result=await gateway.run(t,p.workflowId,challenge.token,signal);
     check();
     return {completedSteps:result.completedSteps,operations:result.operations};
    }finally{delete t.workflowClient;if(t.workflowChallenge===challenge)t.workflowChallenge=null;}
   }
   if(method==='browser.version')return {version};
   if(method==='tab.listAuthorized')return [meta(t)];
   if(method==='tab.info'||method==='page.info')return meta(t);
   if(method==='page.title')return {title:meta(t).title};
   if(method==='page.url')return {url:scope.origin}; // No path/query/fragment disclosure.
   if(method==='element.list')return {elements:rows(t,scope).slice(p.offset,p.offset+p.limit)};
   if(method==='element.find'){const matches=rows(t,scope).filter(x=>x.name.toLowerCase()===p.name.toLowerCase()&&(!p.role||x.role===p.role));return {elements:matches};}
   if(p.ref){const row=ref(t,scope,p.ref);
    const live=async()=>{try{return await elements.withNode(t,row,scope.documentId,signal,async id=>{const actual=await elements.call(t,scope.documentId,signal,id,elements.inspect,[false]);if(!actual.connected||actual.sensitive||actual.protocolRestrictedName||actual.inputType==='hidden')throw error('STALE_ELEMENT');if(actual.visible){const ax=await elements.send(t,scope.documentId,signal,'Accessibility.getPartialAXTree',{backendNodeId:row.backendNodeId,fetchRelatives:false});elements.assertSemanticIdentity(row,ax.nodes[0],actual.tag);}return actual;});}catch(e){check();if(e.code==='STALE_ELEMENT'||e.code==='STALE'||!e.code)throw error('STALE_ELEMENT');throw e;}};
    if(method==='element.info'||method==='element.exists'){
     const actual=await live();check();if(!actual.connected||actual.sensitive)throw error('STALE_ELEMENT');return method==='element.exists'?{exists:true}:{...safeRow({...row,visible:true}),visible:!!actual.visible,enabled:!!actual.enabled};
    }
    if(method.startsWith('wait.')){
     const condition=method.slice(5),start=Date.now();
     while(Date.now()-start<p.timeoutMs){const actual=await live();check();const matched=condition==='exists'||condition==='visible'&&actual.visible||condition==='hidden'&&!actual.visible||condition==='enabled'&&actual.enabled;if(matched&&Date.now()-start<=p.timeoutMs)return {condition,matched:true,elapsedMs:Date.now()-start};await new Promise(r=>setTimeout(r,100));check();}
     throw error('OPERATION_TIMEOUT');
    }
    if(spec.kind==='mutation'){const actual=await live();if(!actual.visible||!actual.enabled)throw error('ELEMENT_NOT_INTERACTABLE');}
    if(spec.kind==='mutation')t.protocolReview={signal,label,method,ref:p.ref,name:safeRow(row).name,value:p.value,check};
   }
   if(method==='page.scroll')t.protocolReview={signal,label,method,direction:p.direction,check};
   if(method==='element.highlight')t.protocolReview={signal,label,method,ref:p.ref,name:safeRow(ref(t,scope,p.ref)).name,check};
   const command=typeof spec.command==='function'?spec.command(p):spec.command;
   if(spec.kind==='navigation'){
    if(method==='page.navigate'){let u;try{u=new URL(p.url);safeURL(p.url);}catch{throw error('INVALID_REQUEST');}if(u.origin!==scope.origin||u.username||u.password)throw error('ORIGIN_CHANGED');}
    const choice=await dialog.showMessageBox(window(),{signal,type:'warning',title:'Bowl automation navigation',message:'Allow external application navigation?',detail:'Unverified client: '+label+'\nTab '+scope.tabId+' · '+scope.origin+'\n'+(p.url||'Reload current document')+'\nDocument authorization ends when navigation begins.',buttons:['Deny','Allow once'],defaultId:0,cancelId:0});
    check();if(choice.response!==1)throw error('USER_DENIED');
    job.name=command;scope.navigationDispatched=true;t.protocolNavigationOrigin=scope.origin;
    if(method==='page.reload'){
     const w=t.contents;let stopped=false,gone=false;const stop=()=>{stopped=true;},crash=()=>{gone=true;};
     w.on('did-stop-loading',stop);w.on('render-process-gone',crash);w.on('destroyed',crash);
     try{await executor.invoke(t,command,spec.args(p),signal,['browser.navigate']);while(!stopped&&!gone){if(signal.aborted&&(w.isDestroyed()||w.isCrashed()||!w.isLoading()))break;await new Promise(r=>setTimeout(r,50));}if(gone)throw error('BROWSER_UNAVAILABLE');guard(signal);}
     finally{w.removeListener('did-stop-loading',stop);w.removeListener('render-process-gone',crash);w.removeListener('destroyed',crash);}
    }else await executor.invoke(t,command,spec.args(p),signal,['browser.navigate']);
    return {dispatched:true,authorizationEnds:true,verified:null};
   }
   // Use the existing fixed extraction engine and executor lock, but do not
   // overwrite a user's browser dataset as a side effect of an external read.
   if(method.startsWith('data.extract')||method==='wait.text'){
    const kind=method==='wait.text'?'text':{ 'data.extractText':'text','data.extractLinks':'links','data.extractImages':'images','data.extractTable':'table'}[method];
    if(!kind)throw error('UNSUPPORTED_METHOD');
    const world=await elements.world(t,scope.documentId,signal);
    const read=async()=>{const r=await elements.send(t,scope.documentId,signal,'Runtime.evaluate',{expression:extraction.expression(kind,true),contextId:world.contextId,returnByValue:true});if(r.exceptionDetails)throw error('BROWSER_UNAVAILABLE');check();return r.result.value;};
    if(method!=='wait.text')return await read();
    const start=Date.now();while(Date.now()-start<p.timeoutMs){if(String(await read()).includes(p.text))return {matched:true,elapsedMs:Date.now()-start};await new Promise(r=>setTimeout(r,100));check();}throw error('OPERATION_TIMEOUT');
   }
   if(!command)throw error('UNSUPPORTED_METHOD');
   const result=await executor.invoke(t,command,spec.args(p),signal,['page.read','page.interact','data.read']);
   check();
   if(method==='page.scan'){
    scope.generation=t.refs.generation;scope.references=new Set();
    const safe=result.elements.filter(row=>row.frameOrigin===scope.origin).map(safeRow).filter(Boolean);
    for(const row of safe)scope.references.add(row.ref);
    return {elements:safe,generation:scope.generation,possiblyTruncated:!!result.possiblyTruncated};
   }
   return result;
  }catch(e){if(deadline)throw error('OPERATION_TIMEOUT');if(signal.aborted)throw error('OPERATION_CANCELLED');throw e;}
  finally{clearTimeout(timer);external.removeEventListener('abort',cancel);if(executor.jobs.get(t.id)===job)executor.jobs.delete(t.id);t.protocolGuard=previousGuard;t.protocolReview=previousReview;delete t.protocolNavigationOrigin;state();}
 }
 return {capture,validate,perform};
}
module.exports={createAdapter};
