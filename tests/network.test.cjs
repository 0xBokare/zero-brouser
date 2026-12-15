'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Capture,MAX_ROWS,sanitizedURL,responseHeaders,check}=require('../src/core/network/capture.cjs');
const req=(c,id,url='https://user:secret@example.test/private?token=secret')=>c.event('Network.requestWillBeSent',{requestId:id,request:{url,method:'GET',headers:{Authorization:'Bearer secret',Cookie:'secret',Referer:'https://secret.test/secret'},postData:'secret'},timestamp:1,wallTime:1700000000,documentURL:'https://example.test/',type:'Document',frameId:'f',loaderId:'l'});
test('network capture is opt-in, bounded and tab isolated; export excludes raw secrets',()=>{
 const c=new Capture(),other=new Capture();req(c,'0');assert.equal(c.rows.length,0);c.mode='capturing';
 req(c,'1');c.event('Network.responseReceived',{requestId:'1',type:'Document',response:{status:200,headers:{'Set-Cookie':'session=secret','X-API-Key':'secret','Content-Security-Policy':"script-src 'nonce-secret'",'X-Content-Type-Options':'nosniff'},mimeType:'text/html'}});
 c.event('Network.loadingFinished',{requestId:'1',timestamp:1.5,encodedDataLength:500});
 const row=c.list()[0];assert.equal(row.status,200);assert.equal(row.durationMs,500);assert.equal(row.bytes,500);assert.equal(row.url,'https://example.test/[path redacted]');assert.equal(row.headers['x-content-type-options'],'nosniff');assert(!c.export().includes('secret'));assert.equal(other.rows.length,0);
 for(let i=0;i<MAX_ROWS+3;i++)req(c,'r'+i);assert.equal(c.rows.length,MAX_ROWS);assert(c.pending.size<=MAX_ROWS);assert(c.status().dropped>0);c.pause();req(c,'new');assert.equal(c.rows.length,MAX_ROWS);assert.equal(c.pending.size,0);
 assert.throws(()=>check({private:true}),{code:'DENIED'});
});
test('redirects and failures correlate distinct hops without fabricated bytes',()=>{
 const c=new Capture();c.mode='capturing';req(c,'r','https://example.test/a');
 c.event('Network.requestWillBeSent',{requestId:'r',request:{url:'http://example.test/b',method:'GET'},redirectResponse:{status:302,headers:{Location:'http://example.test/b'}},timestamp:2,type:'Document'});
 c.event('Network.loadingFailed',{requestId:'r',timestamp:3,errorText:'net::ERR_FAILED',blockedReason:'mixed-content'});
 const [last,first]=c.list();assert.equal(first.state,'redirect');assert.equal(last.redirectFrom,first.id);assert.equal(last.state,'failed');assert.equal(last.blockedReason,'mixed-content');assert.equal(last.bytes,null);assert.equal(last.error,'net::ERR_FAILED');
 assert.equal(sanitizedURL('data:text/plain,secret'),'[non-HTTP resource]');assert.equal(responseHeaders({'Strict-Transport-Security':'max-age=0'})['strict-transport-security'],'max-age=0');
});
