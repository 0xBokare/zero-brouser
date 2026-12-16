'use strict';
const {z}=require('zod');
const requestSchema=z.strictObject({text:z.string().max(256),direction:z.enum(['new','next','previous'])});
const sessions=new WeakMap();
function clearFind(tab){const s=sessions.get(tab);if(!s)return;s.cancel();sessions.delete(tab);const c=tab.contents;if(!c.isDestroyed()&&!c.isCrashed())c.stopFindInPage('clearSelection');}
function findPage(tab,input,active){
 const {text,direction}=requestSchema.parse(input);
 if(!active()||tab.retiring||!tab.isInteractive()||tab.contents.isDestroyed()||tab.contents.isCrashed()||!/^https?:\/\//.test(tab.contents.getURL()))throw Error('Find requires the active visible webpage');
 const c=tab.contents,previous=sessions.get(tab),doc=tab.refs.document;
 if(!text.trim()){clearFind(tab);return Promise.resolve({matches:0,activeMatchOrdinal:0});}
 previous?.cancel();
 const fresh=direction==='new'||previous?.text!==text||previous?.doc!==doc;
 return new Promise((resolve,reject)=>{
  let requestId,timer,done=false;
  const finish=(result,error)=>{if(done)return;done=true;clearTimeout(timer);c.removeListener('found-in-page',listener);c.removeListener('destroyed',cancel);if(error)reject(Error(error));else resolve(result);};
  const cancel=()=>finish(null,'Find request cancelled');
  const listener=(_event,result)=>{if(result.requestId!==requestId||!result.finalUpdate)return;if(!active()||tab.refs.document!==doc||!tab.isInteractive())return cancel();finish({matches:Math.max(0,result.matches||0),activeMatchOrdinal:Math.max(0,result.activeMatchOrdinal||0)});};
  sessions.set(tab,{text,doc,cancel});
  c.on('found-in-page',listener);c.once('destroyed',cancel);timer=setTimeout(()=>finish(null,'Find timed out'),3000);
  try{requestId=c.findInPage(text,{findNext:fresh,forward:direction!=='previous'});}catch{finish(null,'Find unavailable');}
 });
}
module.exports={findPage,clearFind,requestSchema};
