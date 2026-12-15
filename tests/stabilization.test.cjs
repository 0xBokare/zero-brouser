'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {EventEmitter}=require('node:events');
const {readImport}=require('../src/main/ipc/workflow-library.cjs');
const {shutdownTargets}=require('../src/main/browser/shutdown.cjs');
test('bounded file reader refuses oversized, directory and invalid UTF-8 imports',async()=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'zero-import-'));try{
  const f=path.join(root,'test.json');await fs.writeFile(f,'{"ok":true}');assert.equal(await readImport(f,100),'{"ok":true}');
  await fs.writeFile(f,Buffer.alloc(101));await assert.rejects(readImport(f,100));
  await assert.rejects(readImport(root,100));
  await fs.writeFile(f,Buffer.from([0xff]));await assert.rejects(readImport(f,100));
 }finally{await fs.rm(root,{recursive:true,force:true});}
});
test('shutdown aborts pending jobs, waits for destruction, then purges private session',async()=>{
 const calls=[],w=new EventEmitter();let destroyed=false;w.isDestroyed=()=>destroyed;
 const controller=new AbortController(),jobs=new Map([[1,{controller}]]);controller.signal.addEventListener('abort',()=>calls.push('abort'));
 w.close=()=>{calls.push('close');setImmediate(()=>{destroyed=true;calls.push('destroy');jobs.delete(1);w.emit('destroyed');});};
 const tab={id:1,private:true,contents:w,session:{isPersistent:()=>false,clearData:async()=>calls.push('purge'),clearAuthCache:async()=>{},closeAllConnections:async()=>{}},refs:{invalidate(){}},dataset:{clear(){}}};
 const tabs=new Map([[1,tab]]);
 await shutdownTargets({tabs,executor:{jobs,recoveries:new Map()},detach:()=>calls.push('detach')});
 assert.deepEqual(calls,['abort','detach','close','destroy','purge']);assert.equal(tabs.size,0);assert.equal(jobs.size,0);
});
