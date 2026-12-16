'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createExtensionStore}=require('../src/main/extensions/store.cjs'),{registerExtensions}=require('../src/main/extensions/manager.cjs'),manifest=require('../src/core/extensions/manifest.cjs'),{catalog}=require('../src/core/extensions/catalog.cjs');
const pkg=catalog()[0],id=pkg.id;
async function fixture(fn){const root=fs.mkdtempSync(path.join(os.tmpdir(),'zero-auth-'));try{
 let fault=null;const file=path.join(root,'zero-extensions.json');
 const io={...fs,renameSync(a,b){if(fault==='before'&&b===file)throw Error('before rename');fs.renameSync(a,b);},fsyncSync(fd){if(fault==='after'&&fs.fstatSync(fd).isDirectory())throw Error('after rename');fs.fsyncSync(fd);}};
 const store=createExtensionStore(root,{io}),handlers=new Map(),origin='http://127.0.0.1:8000',tab={id:1,refs:{document:'doc'},contents:{isDestroyed:()=>false,isCrashed:()=>false,getURL:()=>origin},dataset:{origin,serialize:()=> '[]',clear:()=>{throw Error('Must not delete user data');}}};
 const other={...tab,id:2,extensionChallenge:{id:'local.other'},extensionResult:{id:'local.other'}};
 const tabs=new Map([[1,tab],[2,other]]);let exports=0;
 registerExtensions({cmd:(name,min,max,handler)=>handlers.set(name,handler),store,tabs,isActive:i=>i===1,executor:{recoveries:new Map(),jobs:new Map(),invoke:async()=>{exports++;}},state:()=>{}});
 const call=(name,...args)=>handlers.get('extension '+name)(tab,args,new AbortController().signal);
 store.install(store.candidate(pkg,'bundled'));store.setEnabled(id,true);
 function seed(){const approval=call('prepare',id);tab.extensionResult={id,digest:manifest.digest(pkg),origin,document:'doc',datasetDigest:require('node:crypto').createHash('sha256').update('[]').digest('hex')};return approval.command.split(' ')[3];}
 return await fn({store,tab,other,call,seed,file,fault:v=>{fault=v;},exports:()=>exports});
 }finally{fs.rmSync(root,{recursive:true,force:true});}}
test('successful disable and enable revoke prior execution and result without deleting unrelated data',async()=>{await fixture(async x=>{
 const token=x.seed();x.call('disable',id);assert.equal(x.tab.extensionChallenge,null);assert.equal(x.tab.extensionResult,null);x.call('enable',id);await assert.rejects(x.call('run',id,token));await assert.rejects(x.call('export',id,'json'));assert.equal(x.exports(),0);assert.equal(x.other.extensionResult.id,'local.other');
 });});
test('failed mutation before replacement revokes approval even when package remains enabled',async()=>{await fixture(async x=>{
 const token=x.seed();x.fault('before');assert.throws(()=>x.call('disable',id));x.fault(null);assert.equal(x.store.get(id).enabled,true);assert.equal(x.tab.extensionResult,null);await assert.rejects(x.call('run',id,token));await assert.rejects(x.call('export',id,'json'));
 });});
test('post-replacement directory sync error revokes prior result and token',async()=>{if(process.platform==='win32')return;await fixture(async x=>{
 const token=x.seed();x.fault('after');assert.throws(()=>x.call('disable',id),/Replacement committed/);x.fault(null);assert.equal(x.store.get(id).enabled,false);x.call('enable',id);await assert.rejects(x.call('run',id,token));await assert.rejects(x.call('export',id,'json'));assert.equal(x.exports(),0);
 });});
test('quarantine rejects preparation and old execution; replacement requires review and enabling',async()=>{await fixture(async x=>{
 const token=x.seed(),raw=JSON.parse(fs.readFileSync(x.file));raw.rows[0].manifest.description='Changed definition';fs.writeFileSync(x.file,JSON.stringify(raw));assert.throws(()=>x.call('prepare',id));await assert.rejects(x.call('run',id,token));await assert.rejects(x.call('export',id,'json'));assert.throws(()=>x.call('enable',id));const review=await x.call('update',id);assert.throws(()=>x.call('confirm','wrong'));const next=await x.call('update',id);const installed=x.call('confirm',next.command.split(' ')[2]);assert.equal(installed.enabled,false);assert.throws(()=>x.call('prepare',id));x.call('enable',id);assert.equal(x.call('prepare',id).approvalRequired,true);assert.equal(review.approvalRequired,true);
 });});
