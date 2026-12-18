'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{boundedPNG,iconURL}=require('../src/main/browser/favicon.cjs');
test('favicon candidate is same-origin credential-free conventional bounded PNG',()=>{assert.equal(iconURL('https://example.test/icon.png','https://example.test'),'https://example.test/icon.png');for(const v of ['https://other.test/icon.png','https://example.test/icon.png?secret=x','https://user@example.test/icon.png','https://example.test/api','file:///tmp/icon.png'])assert.equal(iconURL(v,'https://example.test'),null);const b=Buffer.alloc(24);Buffer.from([137,80,78,71,13,10,26,10]).copy(b);b.write('IHDR',12);b.writeUInt32BE(16,16);b.writeUInt32BE(16,20);assert(boundedPNG(b));b.writeUInt32BE(100000,16);assert(!boundedPNG(b));});

const {iconData}=require('../src/main/browser/favicon.cjs');
const {getEventListeners}=require('node:events');
const origin='https://example.test',url=origin+'/favicon.ico';
test('rejected favicon headers and oversized streams abort the request and remove listeners',async()=>{
 const owner=new AbortController();
 for(const [type,length,size] of [['text/html',10,10],['image/png',32769,10],['image/png',0,32769]]){
  let request;
  const session={fetch:async(input,options)=>{
   assert.equal(input,url);assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
   request=options.signal;
   return new Response(new Uint8Array(size),{headers:{'Content-Type':type,'Content-Length':String(length)}});
  }};
  assert.equal(await iconData(url,origin,session,null,owner.signal),null);
  assert(request.aborted);assert(!owner.signal.aborted);
  assert.equal(getEventListeners(owner.signal,'abort').length,0);
 }
});
test('navigation cancels an in-flight icon and prevents later fetches',async()=>{
 const owner=new AbortController();
 let calls=0;
 const session={fetch:(_url,{signal})=>new Promise((_,reject)=>{
  calls++;signal.addEventListener('abort',()=>reject(signal.reason),{once:true});
 })};
 const pending=iconData(url,origin,session,null,owner.signal);
 owner.abort();
 await assert.rejects(pending,{name:'AbortError'});
 assert.equal(await iconData(url,origin,session,null,owner.signal),null);
 assert.equal(calls,1);
 assert.equal(getEventListeners(owner.signal,'abort').length,0);
});
