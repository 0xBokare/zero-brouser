'use strict';

const {randomUUID}=require('node:crypto');
const {parse}=require('../core.cjs');

class CommandError extends Error {
  constructor(code,message,data) {
    super(message);
    this.code=code;
    this.data=data;
  }
}

class Registry {
  constructor(){this.commands=new Map();}
  add(name,min,max,handler,options={}) {
    const item={name,min,max,handler,description:options.description||name,example:options.example||name,
      capabilities:options.capabilities||['browser.control'],timeout:options.timeout||15000,
      output:'json',sensitive:options.sensitive||false,aliases:options.aliases||[],recovery:options.recovery===true,interrupt:options.interrupt===true,observation:options.observation===true};
    for(const key of [name,...item.aliases]){
      if(this.commands.has(key))throw Error('Duplicate command');
      this.commands.set(key,item);
    }
    return this;
  }
  match(line) {
    if(typeof line!=='string'||line.length>4096)throw new CommandError('INVALID_INPUT','Invalid command');
    let words;
    try{words=parse(line);}catch{throw new CommandError('INVALID_INPUT','Invalid quoting');}
    for(let n=Math.min(words.length,3);n>0;n--){
      const entry=this.commands.get(words.slice(0,n).join(' '));
      if(!entry)continue;
      const args=words.slice(n);
      if(args.length<entry.min||args.length>entry.max)throw new CommandError('INVALID_ARGUMENTS','Wrong number of arguments for '+entry.name);
      return {entry,args};
    }
    throw new CommandError('UNKNOWN_COMMAND','Unknown command. Type help.');
  }
  help(){return [...new Set(this.commands.values())].map(({name,description,min,max,capabilities,sensitive,example})=>({name,description,min,max,capabilities,sensitive,example}));}
}
function guard(signal) {
  if(signal.aborted)throw new CommandError('CANCELLED','Operation interrupted; prior dispatched effects cannot be undone');
}
function publicError(e) {
  return {code:e instanceof CommandError?e.code:'BROWSER_ERROR',message:e instanceof CommandError?e.message:'Browser operation failed; inspect the page and scan again',data:e instanceof CommandError?e.data:undefined};
}

class Executor {
  constructor(registry,authorize=()=>true){this.registry=registry;this.authorize=authorize;this.jobs=new Map();this.recoveries=new Map();}
  abort(tab,{navigation=false}={}) {
    tab.revokeAutomation?.();
    const job=this.jobs.get(tab.id);
    if(!job||navigation&&(['open','demo open','back','forward','reload'].includes(job.name)||job.name==='workflow run'&&job.allowNavigation))return false;
    job.controller.abort();
    if((['open','demo open'].includes(job.name)||job.allowNavigation)&&tab.view?.webContents&&!tab.view.webContents.isDestroyed?.()&&!tab.view.webContents.isCrashed?.())tab.view.webContents.stop();
    return true;
  }
  stop(tab) {
    tab.revokeAutomation?.();
    tab.recoveryChallenge=null;tab.workflowChallenge=null;tab.securityChallenge=null;tab.extensionChallenge=null;tab.extensionInstall=null;const recovery=this.recoveries.get(tab.id);if(recovery)recovery.abort();
    const job=this.jobs.get(tab.id);
    if(job)this.abort(tab);
    else if(!recovery&&!tab.retiring&&tab.view?.webContents&&!tab.view.webContents.isDestroyed?.()&&!tab.view.webContents.isCrashed?.()&&tab.view.webContents.isLoading())tab.view.webContents.stop();
    return {requested:Boolean(job||recovery),message:recovery?'Recovery cancellation requested; dispatched destruction cannot be reversed':job?'Cancellation requested; tab remains locked until pending calls drain':'No active operation'};
  }
  async invoke(tab,name,args,signal,allowed){
    guard(signal);
    const entry=this.registry.commands.get(name);
    if(!entry||entry.name!==name||entry.recovery||entry.interrupt||entry.observation||!Array.isArray(args)||args.length<entry.min||args.length>entry.max||args.some(a=>typeof a!=='string'||a.length>4096))
      throw new CommandError('INVALID_ARGUMENTS','Unsupported registered operation');
    if(!this.authorize(entry.capabilities,tab)||allowed&&!entry.capabilities.every(c=>allowed.includes(c)))
      throw new CommandError('DENIED','Capability denied');
    const data=await entry.handler(tab,args,signal);guard(signal);return data;
  }
  async run(tab,line,sender) {
    const start=Date.now(),operationId=randomUUID(),documentId=tab.refs?.document;
    let job,timer,command;
    const result=fields=>({operationId,tabId:tab.id,documentId,scanGeneration:tab.refs?.generation,command,durationMs:Date.now()-start,...fields});
    try{
      const {entry,args}=this.registry.match(line);command=entry.name;
      if(!this.authorize(entry.capabilities,tab))throw new CommandError('DENIED','Capability denied');
      if(entry.name==='stop'||entry.interrupt)return result({ok:true,data:this.stop(tab),message:'Stop request processed'});
      if(entry.observation)return result({ok:true,data:await entry.handler(tab,args,new AbortController().signal,sender),message:'Completed'});
      const existing=this.jobs.get(tab.id);
      if(this.recoveries.has(tab.id))throw new CommandError('BUSY','Target recovery is in progress');
      if(tab.retiring)throw new CommandError('RECOVERY_BLOCKED','Target quarantined; close the application');
      if(entry.recovery){
        if(existing&&!existing.controller.signal.aborted)throw new CommandError('BUSY','Cancel the active operation before recovery');
        const recovery=new AbortController();this.recoveries.set(tab.id,recovery);
        const expiry=setTimeout(()=>recovery.abort(),entry.timeout);
        try{const data=await entry.handler(tab,args,recovery.signal);return result({ok:true,data,message:data?.confirmationRequired?'Explicit confirmation required':'Target recovery completed'});}
        finally{clearTimeout(expiry);this.recoveries.delete(tab.id);}
      }
      if(existing)throw new CommandError('BUSY',existing.controller.signal.aborted?'Cancellation pending; browser call still draining (tab recover can discard the target)':'An operation is already running on this tab');
      const controller=new AbortController();
      job={controller,name:entry.name,timedOut:false,operationId};
      this.jobs.set(tab.id,job);
      timer=setTimeout(()=>{job.timedOut=true;this.abort(tab);},entry.timeout);
      const data=await this.invoke(tab,entry.name,args,controller.signal);
      guard(controller.signal);
      return result({ok:true,data,message:'Completed'});
    }catch(e){
      const err=job?.timedOut?{code:'TIMEOUT',message:'Operation timed out after pending calls drained'}:job?.controller.signal.aborted?{code:'CANCELLED',message:'Operation interrupted; prior dispatched effects cannot be undone'}:publicError(e);
      return result({ok:false,...err});
    }finally{
      clearTimeout(timer);
      if(job&&this.jobs.get(tab.id)===job)this.jobs.delete(tab.id);
    }
  }
}
module.exports={Registry,Executor,CommandError,guard};