'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),Module=require('node:module');
const reference=require('./fixtures/phase6-extension-source.json');
const current=require('../src/core/extensions/manifest.cjs'),{catalog}=require('../src/core/extensions/catalog.cjs'),{createExtensionStore}=require('../src/main/extensions/store.cjs');
// Execute the exact historical source, with its original relative dependency resolution.
function historical(source,filename,overrides={}){const mod=new Module(filename,module);mod.filename=filename;mod.paths=Module._nodeModulePaths(path.dirname(filename));const load=mod.require.bind(mod);mod.require=id=>Object.hasOwn(overrides,id)?overrides[id]:load(id);mod._compile(source,filename);return mod.exports;}
const oldManifest=historical(reference.manifest,path.resolve(__dirname,'../src/core/extensions/manifest.cjs'));
const oldStore=historical(reference.store,path.resolve(__dirname,'../src/main/extensions/store.cjs'),{'../../core/extensions/manifest.cjs':oldManifest});
const bundled=catalog(),local={...bundled[0],id:'local.tables'},other={...bundled[1],id:'local.links'};
function fixture(fn){const root=fs.mkdtempSync(path.join(os.tmpdir(),'zero-final-'));try{fn(root,path.join(root,'zero-extensions.json'));}finally{fs.rmSync(root,{recursive:true,force:true});}}
test('all six bundled and two local legacy digests match actual Phase 6 validator',()=>{
 for(const m of [...bundled,local,other]){const expected=oldManifest.digest(m);assert.equal(current.digest(m),expected,m.id);console.log('PHASE6_DIGEST',m.id,expected);}
});
test('compatibility grammar rejects whitespace, equal bounds and oversized components',()=>{
 const m={...local,manifestVersion:2,appVersion:'>=0.0.1 <0.2.0'};
 assert.equal(current.compatible(m,'0.0.1'),true);assert.equal(current.compatible(m,'0.2.0'),false);
 assert.equal(current.validRange('999999.999999.999999'),true);
 for(const v of ['0.0.1 ',' 0.0.1','0.0.1\n','>=0.0.1 <0.2.0\n','>=0.1.0 <0.1.0','1000000.0.0','0.01.0','0.1.0-alpha.1000000'])assert.equal(current.validRange(v),false,v);
});
test('actual Phase 6 store rejects migrated storage without modifying either file',()=>fixture((root,file)=>{
 const original=JSON.stringify([{manifest:local,source:'local',enabled:true}]);fs.writeFileSync(file,original);createExtensionStore(root).list();const migrated=fs.readFileSync(file,'utf8');
 const old=oldStore.createExtensionStore(root);assert.throws(()=>old.list());assert.throws(()=>old.setEnabled(local.id,true));assert.throws(()=>old.remove(local.id));assert.equal(fs.readFileSync(file,'utf8'),migrated);assert.equal(fs.readFileSync(file+'.phase6.bak','utf8'),original);
}));
test('conflicting migration backup fails without replacement or temp files',()=>fixture((root,file)=>{
 const raw=JSON.stringify([{manifest:local,source:'local',enabled:true}]);fs.writeFileSync(file,raw);fs.writeFileSync(file+'.phase6.bak','conflict');assert.throws(()=>createExtensionStore(root).list());assert.equal(fs.readFileSync(file,'utf8'),raw);assert.equal(fs.readFileSync(file+'.phase6.bak','utf8'),'conflict');assert.equal(fs.readdirSync(root).length,2);
}));
test('file sync failure leaves original intact and removes temporary file',()=>fixture((root,file)=>{
 const raw=JSON.stringify([{manifest:local,source:'local',enabled:true}]);fs.writeFileSync(file,raw);const io={...fs,fsyncSync(){throw Error('injected sync failure');}};assert.throws(()=>createExtensionStore(root,{io}).list());assert.equal(fs.readFileSync(file,'utf8'),raw);assert.deepEqual(fs.readdirSync(root),['zero-extensions.json']);
}));
test('directory sync failure after replacement reports committed state and supports safe retry',()=>fixture((root,file)=>{
 if(process.platform==='win32')return;
 const raw=JSON.stringify([{manifest:local,source:'local',enabled:true}]);fs.writeFileSync(file,raw);let syncs=0;const io={...fs,fsyncSync(fd){if(++syncs===4)throw Error('injected directory sync failure');fs.fsyncSync(fd);}};assert.throws(()=>createExtensionStore(root,{io}).list(),/Replacement committed/);assert.equal(JSON.parse(fs.readFileSync(file)).schemaVersion,1);assert.equal(fs.readFileSync(file+'.phase6.bak','utf8'),raw);assert.equal(createExtensionStore(root).list()[0].enabled,true);assert.equal(fs.readdirSync(root).length,2);
}));
