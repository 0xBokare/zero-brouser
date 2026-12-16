'use strict';
const {randomUUID}=require('node:crypto');
const {CommandError}=require('./commands.cjs');
const elements=require('./elements.cjs');
// The observer lives in the isolated world. Only a fixed dirty/expired signal crosses CDP.
function install(name){
 let observer,timer,expiry,stopped=false;
 function clean(){stopped=true;observer.disconnect();clearTimeout(timer);clearTimeout(expiry);}
 function observeRoots(){
  // Drop detached roots rather than retaining them across rebuilds.
  observer.disconnect();
  const roots=[document];let visited=0;
  for(let i=0;i<roots.length&&visited<12000;i++){
   const root=roots[i];observer.observe(root,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','hidden','style','class','aria-label','aria-labelledby','aria-disabled','aria-hidden','role','inert','readonly','title']});
   const walker=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT);
   for(let n=walker.nextNode();n&&visited<12000;n=walker.nextNode()){visited++;if(n.shadowRoot&&roots.length<128)roots.push(n.shadowRoot);}
  }
 }
 observer=new MutationObserver(()=>{if(!timer&&!stopped)timer=setTimeout(()=>{timer=null;observeRoots();try{globalThis[name]('dirty');}catch{clean();}},250);});
 observeRoots();
 expiry=setTimeout(()=>{clean();try{globalThis[name]('expired');}catch{}delete globalThis[name+'_cleanup'];},300000);
 globalThis[name+'_cleanup']=clean;
 return true;
}
async function cleanup(t,watch){
 if(!watch)return;
 let d;try{const contents=t.view?.webContents;if(!contents||contents.isDestroyed())return;d=contents.debugger;if(!d?.isAttached())return;}catch{return;}
 try{await d.sendCommand('Runtime.evaluate',{contextId:watch.contextId,expression:'globalThis['+JSON.stringify(watch.name+'_cleanup')+']?.(); delete globalThis['+JSON.stringify(watch.name+'_cleanup')+']'});}catch{}
 try{await d.sendCommand('Runtime.removeBinding',{name:watch.name});}catch{}
}
async function stop(t){const old=t.watch;t.watch=null;await cleanup(t,old);return status(t);}
function invalidate(t){const old=t.watch;t.watch=null;if(old)void cleanup(t,old);}
function status(t){return {active:!!t.watch,dirty:!!t.watch?.dirty,frameOrigin:t.watch?.frameOrigin||null,expiresAt:t.watch?.expiresAt||null};}
async function start(t,signal){
 if(t.watch)throw new CommandError('BUSY','Monitoring already active');
 const doc=t.refs.document,frame=await elements.world(t,doc,signal),name='zeroWatch_'+randomUUID().replace(/-/g,'');
 const watch={name,contextId:frame.contextId,document:doc,frameOrigin:frame.origin,dirty:false,expiresAt:Date.now()+300000};
 try{
  await elements.send(t,doc,signal,'Runtime.enable');
  await elements.send(t,doc,signal,'Runtime.addBinding',{name,executionContextId:frame.contextId});
  const r=await elements.send(t,doc,signal,'Runtime.evaluate',{contextId:frame.contextId,expression:'('+install.toString()+')('+JSON.stringify(name)+')',returnByValue:true});
  if(r.exceptionDetails||r.result.value!==true)throw new CommandError('BROWSER_ERROR','Monitoring setup failed');
  t.watch=watch;return status(t);
 }catch(e){await cleanup(t,watch);throw e;}
}
function event(t,method,p,notify){
 const w=t.watch;if(!w||method!=='Runtime.bindingCalled'||p.name!==w.name||p.executionContextId!==w.contextId||w.document!==t.refs.document)return;
 if(p.payload==='expired'){invalidate(t);notify();}
 else if(p.payload==='dirty'&&!w.dirty){w.dirty=true;t.refs.begin();notify();}
}
module.exports={start,stop,invalidate,status,event};
