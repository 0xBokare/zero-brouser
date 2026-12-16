'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {createDemoServer}=require('../src/main/onboarding-demo.cjs');
test('practice page binds loopback and serves only its fixed static route',async()=>{const demo=createDemoServer();try{const url=await demo.open();assert.equal(new URL(url).hostname,'127.0.0.1');assert.equal(await demo.open(),url);const res=await fetch(url);assert.equal(res.status,200);assert.match(res.headers.get('content-security-policy'),/default-src 'none'/);assert.match(await res.text(),/Sample inventory/);assert.equal((await fetch(url+'other')).status,404);assert.equal((await fetch(url,{method:'POST'})).status,404);}finally{demo.close();}await assert.rejects(demo.open());});
