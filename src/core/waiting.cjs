'use strict';
const {CommandError,guard}=require('./commands.cjs');
const elements=require('./elements.cjs');
function timeout(value='10000'){if(!/^\d+$/.test(value)||Number(value)<100||Number(value)>30000)throw new CommandError('INVALID_ARGUMENTS','Timeout must be 100–30000 milliseconds');return Number(value);}
function semantic(target){if(!target.startsWith('role='))return {name:target};const match=/^role=([a-zA-Z][a-zA-Z0-9-]*);name=(.{1,200})$/.exec(target);if(!match)throw new CommandError('INVALID_ARGUMENTS','Use role=button;name=Submit');return {role:match[1],name:match[2]};}
async function pause(signal,ms){guard(signal);await new Promise(resolve=>{const done=()=>{clearTimeout(timer);signal.removeEventListener('abort',done);resolve();};const timer=setTimeout(done,ms);signal.addEventListener('abort',done,{once:true});});guard(signal);}
async function waitFor(t,condition,target,ms,signal){
 const doc=t.refs.document,start=Date.now(),reference=target.startsWith('@')&&!['text','url'].includes(condition)?t.refs.resolve(target):null;
 const scoped=await elements.world(t,doc,signal);
 while(Date.now()-start<ms){
  guard(signal);
  if(t.refs.document!==doc)throw new CommandError('STALE','Document changed');
  let matched=false;
  if(condition==='text'||condition==='url'){
   const expression=condition==='text'?'(document.body?.innerText||"").includes('+JSON.stringify(target)+')':'location.href==='+JSON.stringify(target);
   const r=await elements.send(t,doc,signal,'Runtime.evaluate',{expression,contextId:scoped.contextId,returnByValue:true});if(r.exceptionDetails)throw new CommandError('STALE','Wait context unavailable');matched=r.result.value===true;
  }else{
   let rows;
   if(reference){const meta=await elements.withNode(t,reference,doc,signal,id=>elements.call(t,doc,signal,id,elements.inspect,[false]));if(!meta.connected)throw new CommandError('STALE','Referenced node detached; use a semantic wait for replacements');rows=[meta];}
   else{const wanted=semantic(target);const candidates=await elements.candidates(t,doc,signal,500);rows=candidates.filter(r=>r.name.toLowerCase()===wanted.name.toLowerCase()&&(!wanted.role||r.type===wanted.role));if(rows.length>1)throw new CommandError('AMBIGUOUS','Multiple matching elements; refine role/name');if(candidates.truncated)throw new CommandError('DISCOVERY_LIMIT','Search incomplete; cannot establish a unique semantic target or absence. Use a scoped reference or narrower frame');}
   const row=rows[0];matched=condition==='exists'?!!row:condition==='hidden'?(!row||!row.visible):condition==='visible'?!!row?.visible:!!row?.enabled;
  }
  guard(signal);if(matched&&Date.now()-start<=ms)return {condition,matched:true,elapsedMs:Date.now()-start};
  await pause(signal,Math.min(150,Math.max(1,ms-(Date.now()-start))));
 }
 throw new CommandError('TIMEOUT','Observable condition not met before deadline',{condition,elapsedMs:Date.now()-start});
}
module.exports={waitFor,timeout,semantic,pause};
