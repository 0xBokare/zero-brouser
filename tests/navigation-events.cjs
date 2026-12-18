'use strict';
const assert=require('node:assert/strict');
module.exports=async function({guest,origin,connect,until,act,focus,command,ui,x,held}){
 const watch=async()=>{
  await until(()=>!guest.isLoading(),'stable fixture');
  const c=await connect(['metadata','events']);
  await c.request('events.subscribe');
  await c.request('protocol.info'); // Ordered transport barrier, no historical replay.
  assert.equal(c.events.length,0);
  return c;
 };
 async function invalidated(c){
  await until(()=>c.closed,'navigation ended authority');
  const names=c.events.map(e=>e.event);
  assert.equal(names.at(-1),'session.ended');
  assert(!names.includes('page.loaded'));
  assert.equal(names.filter(n=>n==='page.navigationStarted').length,1);
  assert.equal(new Set(names).size,names.length);
  assert.deepEqual(c.events.map(e=>e.sequence),c.events.map((_,i)=>i+1));
 }
 async function transition(run,url){
  const c=await watch();
  run();await invalidated(c);
  await until(()=>guest.getURL()===origin+url&&!guest.isLoading(),'settled '+url);
 }
 await transition(()=>guest.reload(),'/');
 await transition(()=>void guest.loadURL(origin+'/next'),'/next');
 await transition(()=>guest.navigationHistory.goBack(),'/');
 await transition(()=>guest.navigationHistory.goForward(),'/next');
 await transition(()=>void guest.loadURL(origin+'/same-redirect'),'/');
 const slow=await watch();
 const loading=guest.loadURL(origin+'/held');loading.catch(()=>{});
 try{
  await until(()=>held.response,'held response');
  await invalidated(slow);
  await focus();await assert.rejects(act({action:'pair'}));
 }finally{held.response?.end('<title>Delayed</title>');}
 await loading;
 await until(()=>!guest.isLoading(),'delayed finish');
 const failed=await watch();
 await assert.rejects(guest.loadURL(origin+'/broken'));
 await invalidated(failed);
 await focus();await command('open '+origin+'/');
 await until(()=>guest.getURL()===origin+'/'&&!guest.isLoading(),'restore after failure');
 // The code stays masked. Do not log it or put it on the clipboard.
 await focus();
 await ui(`[...document.querySelectorAll('button')].find(b=>b.textContent==='Connect Application').focus()`);
 x('key','Return');
 await until(()=>ui(`document.activeElement?.textContent==='Copy one-use code' && document.querySelector('[aria-label="Pairing code"]')?.type==='password'`),'keyboard pairing focus');
 x('key','Escape');
 await until(()=>ui(`document.activeElement?.textContent==='Connect Application'&&!document.querySelector('[aria-label="Pairing code"]')`),'Escape restores keyboard focus');
 await act({action:'stop-all'});
};
