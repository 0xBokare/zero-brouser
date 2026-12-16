'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const m=require('../src/core/extensions/manifest.cjs'),{catalog}=require('../src/core/extensions/catalog.cjs'),{createExtensionStore}=require('../src/main/extensions/store.cjs'),execution=require('../src/core/extensions/execution.cjs');
const sample={...catalog()[0],id:'local.tables'},future={...sample,manifestVersion:2,appVersion:'>=0.0.1 <0.2.0'};
function fixture(fn){const root=fs.mkdtempSync(path.join(os.tmpdir(),'zero-migration-'));try{fn(root,path.join(root,'zero-extensions.json'));}finally{fs.rmSync(root,{recursive:true,force:true});}}
const row=(manifest=sample,source='local')=>({manifest,source,enabled:true});
test('legacy migration preserves digest, permissions, enabled state and exact backup; repeat is stable',()=>fixture((root,file)=>{
 const raw=JSON.stringify([row()]);fs.writeFileSync(file,raw);const store=createExtensionStore(root),r=store.list()[0];
 assert.equal(r.approvedDigest,crypto.createHash('sha256').update(JSON.stringify(m.validate(sample))).digest('hex'));assert.deepEqual(r.approvedPermissions,sample.permissions);assert.equal(r.enabled,true);assert.equal(JSON.parse(fs.readFileSync(file)).schemaVersion,1);assert.equal(fs.readFileSync(file+'.phase6.bak','utf8'),raw);const migrated=fs.readFileSync(file,'utf8');assert.deepEqual(store.list(),[r]);assert.equal(fs.readFileSync(file,'utf8'),migrated);
}));
test('compatible upgrade preserves enabled state; incompatible upgrade quarantines and downgrade requires review',()=>fixture((root,file)=>{
 fs.writeFileSync(file,JSON.stringify([row(future)]));assert.equal(createExtensionStore(root,{currentVersion:'0.1.0'}).list()[0].enabled,true);const incompatible=createExtensionStore(root,{currentVersion:'0.2.0'});assert.equal(incompatible.list()[0].reviewRequired,true);assert.throws(()=>incompatible.setEnabled(sample.id,true));const down=createExtensionStore(root);assert.equal(down.list()[0].enabled,false);assert.throws(()=>down.setEnabled(sample.id,true));down.install(down.candidate(future,'local',true));assert.equal(down.setEnabled(sample.id,true).enabled,true);
}));
test('bounded ranges reject malformed versions and exclude prereleases unless exact',()=>{
 for(const range of ['*','^0.1.0','>=0.2.0 <0.1.0','>=0.0.1 <0.2.0 || *','01.0.0','0.1.0-alpha.01'])assert.throws(()=>m.validate({...future,appVersion:range}));
 assert.equal(m.compatible(future,'0.1.0-alpha.1'),false);assert.equal(m.compatible({...future,appVersion:'0.1.0-alpha.1'},'0.1.0-alpha.1'),true);assert.equal(m.compatible(sample,'0.1.0'),false);
});
test('changed bundled definition quarantines only its own row and requires reviewed replacement',()=>fixture((root,file)=>{
 const original=catalog()[0],replacement={...original,description:'Updated bundled definition'};fs.writeFileSync(file,JSON.stringify([row(original,'bundled'),row()]));const store=createExtensionStore(root,{getCatalog:()=>[replacement]});const q=store.get(original.id);assert.equal(q.enabled,false);assert.equal(q.reviewRequired,true);assert.equal(store.get(sample.id).enabled,true);assert.throws(()=>execution.prepare({},q,()=>true));assert.throws(()=>store.setEnabled(original.id,true));const review=store.candidate(replacement,'bundled',true);assert.equal(store.install(review).enabled,false);assert.equal(store.setEnabled(original.id,true).enabled,true);assert.throws(()=>store.install(review));
}));
test('atomic replacement failure preserves original and backup and permits retry',()=>fixture((root,file)=>{
 const raw=JSON.stringify([row()]);fs.writeFileSync(file,raw);const io={...fs,renameSync(from,to){if(to===file)throw Error('injected');fs.renameSync(from,to);}};assert.throws(()=>createExtensionStore(root,{io}).list());assert.equal(fs.readFileSync(file,'utf8'),raw);assert.equal(fs.readFileSync(file+'.phase6.bak','utf8'),raw);assert.equal(createExtensionStore(root).list()[0].enabled,true);
}));
test('corrupt and unsupported storage fail closed without overwriting',()=>fixture((root,file)=>{
 for(const raw of ['{bad',JSON.stringify({schemaVersion:99,rows:[]})]){fs.writeFileSync(file,raw);const store=createExtensionStore(root);assert.throws(()=>store.list());assert.throws(()=>store.candidate(sample,'local'));assert.equal(fs.readFileSync(file,'utf8'),raw);}
}));
test('modified stored permission metadata cannot enable a package',()=>fixture((root,file)=>{
 const store=createExtensionStore(root);store.install(store.candidate(sample,'local'));store.setEnabled(sample.id,true);const data=JSON.parse(fs.readFileSync(file));data.rows[0].approvedPermissions=[];fs.writeFileSync(file,JSON.stringify(data));assert.equal(store.get(sample.id).reviewRequired,true);assert.throws(()=>store.setEnabled(sample.id,true));
}));
