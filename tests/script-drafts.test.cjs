'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {validateDraft,syntaxCheck}=require('../src/core/script-drafts.cjs');
const {createScriptStore}=require('../src/main/settings/script-store.cjs');
const {validateHostCall}=require('../src/core/script-api-contract.cjs');
const script={version:1,name:'Fixture',origin:'http://127.0.0.1:8000',source:'await zero.page.scan();'};
test('draft validation compiles only and never invokes imported code',()=>{
 assert.equal(syntaxCheck(script).valid,true);
 assert.equal(syntaxCheck({...script,source:'const = 1;'}).valid,false);
 assert.equal(syntaxCheck({...script,source:'process.exit(42); while(true){}'}).valid,true);
 assert.throws(()=>validateDraft({...script,source:'x'.repeat(32769)}),{code:'INVALID_SCRIPT'});
});
test('script library saves and reopens untrusted drafts without execution',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zero-script-'));try{const store=createScriptStore(root),evil={...script,source:'require("node:fs").writeFileSync("should-not-exist", "bad")'};
 const row=store.save(null,evil);assert.deepEqual(createScriptStore(root).get(row.id),evil);
 assert.notEqual(store.save(null,evil).id,row.id);store.remove(row.id);assert.equal(store.list().length,1);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('proposed host-call contract denies malformed, privileged, cross-origin and unapproved requests',()=>{
 const scope={origin:script.origin,capabilities:['page.read']};
 assert.deepEqual(validateHostCall({version:1,method:'zero.page.scan',args:[]},scope).capabilities,['page.read']);
 for(const method of ['require','zero.cdp.send','zero.fs.read','zero.network.fetch','zero.browser.cookies','constructor'])assert.throws(()=>validateHostCall({version:1,method,args:[]},scope),{code:'DENIED'});
 assert.throws(()=>validateHostCall({version:1,method:'zero.page.click',args:[{role:'button',name:'Submit'}]},scope),{code:'DENIED'});
 assert.throws(()=>validateHostCall({version:1,method:'zero.browser.open',args:['https://outside.test/']},{...scope,capabilities:['browser.navigate']}),{code:'INVALID_WORKFLOW'});
 assert.throws(()=>validateHostCall({version:2,method:'zero.page.scan',args:[]},scope),{code:'INVALID_ARGUMENTS'});
});
