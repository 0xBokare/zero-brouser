'use strict';
// Bounded memory-only result relay; sequence numbers cover the completion/transfer race.
const same=(a,b)=>!!a&&!!b&&a.tabId===b.tabId&&a.documentId===b.documentId&&!a.private&&!b.private;
function createTerminalJournal({limit=8,maxBytes=100000,ttl=300000}={}){
 let scope=null,sequence=0,entries=[],jobs=new Set(),timer;
 function clearEntries(){clearTimeout(timer);entries=[];}
 function sync(next){if(!same(scope,next)){clearEntries();jobs.clear();scope=next&&!next.private?{...next}:null;sequence=0;return true;}return false;}
 function begin(next,owner){sync(next);if(!scope||jobs.size>=16)return null;const token={scope:{...scope},owner,moved:false};jobs.add(token);return token;}
 function moved(next,owner){if(!same(scope,next))return;for(const job of jobs)if(job.owner===owner)job.moved=true;}
 function finish(token,result,next){if(!token)return false;const tracked=jobs.delete(token);if(!tracked||!same(scope,next)||!same(token.scope,next)||result.tabId!==scope.tabId||result.documentId!==scope.documentId)return token.moved;let safe;try{const json=JSON.stringify(result);safe=Buffer.byteLength(json)<=maxBytes?JSON.parse(json):{ok:result.ok,operationId:result.operationId,tabId:result.tabId,documentId:result.documentId,scanGeneration:result.scanGeneration,command:result.command,durationMs:result.durationMs,code:result.code,message:String(result.message).slice(0,4096)+' (large result omitted from transfer)'};}catch{return true;}entries.push({sequence:++sequence,result:safe});entries=entries.slice(-limit);clearTimeout(timer);timer=setTimeout(clearEntries,ttl);timer.unref?.();return true;}
 function read(after,next){if(!same(scope,next))return [];return structuredClone(entries.filter(e=>e.sequence>after));}
 return {sync,begin,moved,finish,read};
}
module.exports={createTerminalJournal};
