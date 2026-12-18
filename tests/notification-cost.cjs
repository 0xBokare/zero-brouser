'use strict';
// Compare two fixed transport implementations, keeping the adapter and peer constant.
const assert=require('node:assert/strict');
const {Client}=require('./reference-clients/node.cjs');
async function measure({createServer}){
 let calls=0;
 const server=createServer({changed:()=>calls++,adapter:{
  capture:()=>({tabId:1,documentId:'document',origin:'http://127.0.0.1:3000'}),
  validate(){},async perform(){return {title:'Fixture'};}
 }});
 await server.enable();
 try{
  const pair=server.issue(),client=new Client(pair.socketPath,pair.instance);
  const ready=client.connect(pair.code,'Cost comparison',['metadata']);
  ready.catch(()=>{});
  const end=Date.now()+5000;
  while(!server.status().pending.length&&Date.now()<end)await new Promise(r=>setTimeout(r,10));
  assert(server.approve(server.status().pending[0].id,true));
  await ready;
  const start=calls;
  for(let i=0;i<10;i++)assert.equal((await client.request('page.title')).title,'Fixture');
  const count=calls-start;
  await client.request('session.disconnect');
  return count;
 }finally{await server.disable();}
}
(async()=>{
 const before=await measure(require('../src/main/automation/phase143.cjs'));
 const after=await measure(require('../src/main/automation/server.cjs'));
 console.log('TRANSPORT_NOTIFICATIONS',JSON.stringify({reads:10,before,after}));
 assert.equal(before,20);
 assert.equal(after,0);
})().catch(e=>{console.error(e);process.exitCode=1;});
