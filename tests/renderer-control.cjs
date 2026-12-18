'use strict';
// Count only anonymous region sizes and allocation, never contents or names.
const fs=require('node:fs');
function count(){
 const result={total:0,shared:0,blocks:0};
 for(const f of fs.readdirSync('/proc/self/fd')){
  try{
   const p='/proc/self/fd/'+f;
   const target=fs.readlinkSync(p);
   result.total++;
   if(target.includes('memfd:')){
    const s=fs.statSync(p);
    if(s.size===2097152){result.shared++;result.blocks+=s.blocks;}
   }
  }catch(e){if(e.code!=='ENOENT')throw e;}
 }
 return result;
}

module.exports=async ({command,call,focus,origin,until,webContents})=>{
 const {session,nativeImage}=require('electron');
 const {iconData}=require('../src/main/browser/favicon.cjs');
 const assert=require('node:assert/strict');
 const initial=(await call('getState')).active;
 const partition=session.fromPartition('persist:zero');
 const url=origin+'/favicon.ico';
 for(const kind of ['rejected-icon','tab']){
  const before=count();
  for(let i=0;i<32;i++){
   if(kind==='tab'){
    await focus();
    const id=await command('tab new');
    await command('open '+origin+'/transient');
    const w=await until(()=>webContents.getAllWebContents().find(c=>c.getURL()===origin+'/transient'&&!c.isLoading()),'loaded tab');
    await focus();
    await command('tab switch '+initial);
    await command('tab close '+id);
    await until(()=>w.isDestroyed(),'tab closed');
   }else{
    assert.equal(await iconData(url,origin,partition,nativeImage,AbortSignal.timeout(5000)),null);
   }
  }
  // The network service completes aborts asynchronously.
  await until(()=>count().shared<=before.shared,'favicon pipes released');
  const after=count();
  console.log('ELECTRON_CONTROL',kind,32,JSON.stringify({before,after}));
  assert(after.total<=before.total+12,'open descriptors grew');
 }
};
