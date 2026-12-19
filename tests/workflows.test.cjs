'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {validate,plan,prepare,consume,execute}=require('../src/core/workflows.cjs');
const {createWorkflowStore}=require('../src/main/settings/workflow-store.cjs');
const {CommandError}=require('../src/core/commands.cjs');
const origin='http://127.0.0.1:8000';
const workflow={version:1,name:'Fixture',origin,steps:[{action:'open',url:origin+'/'},{action:'fill',target:{role:'textbox',name:'Name'},value:'Sample'},{action:'click',target:{role:'button',name:'Submit'}},{action:'waitText',value:'Submitted'}]};
test('strict versioned workflow rejects unsupported code, cross-origin URLs and limits',()=>{
 assert.equal(validate(workflow).version,1);for(const bad of [{...workflow,version:2},{...workflow,steps:[{action:'eval',code:'process.exit()'}]},{...workflow,steps:[{action:'open',url:'http://localhost:8000/'}]},{...workflow,steps:[{action:'open',url:origin+'/?token=x'}]},{...workflow,steps:Array(31).fill({action:'scan'})},{...workflow,extra:true}])assert.throws(()=>validate(bad),{code:'INVALID_WORKFLOW'});
});
test('approval is one-use, scoped to document and unchanged definition',()=>{
 const tab={id:1,refs:{document:'doc'}};let c=prepare(tab,'id',workflow,0),token=c.command.split(' ')[3];assert.equal(c.operationCount,6);assert(!JSON.stringify(c).includes('Sample'));assert.throws(()=>consume(tab,'id',token,workflow,60000),{code:'DENIED'});
 c=prepare(tab,'id',workflow,0);token=c.command.split(' ')[3];assert.throws(()=>consume(tab,'id',token,{...workflow,name:'Changed'},1),{code:'DENIED'});
 c=prepare(tab,'id',workflow,0);token=c.command.split(' ')[3];assert.equal(consume(tab,'id',token,workflow,1).workflow.name,'Fixture');assert.throws(()=>consume(tab,'id',token,workflow,2),{code:'DENIED'});
});
test('workflow execution uses registered semantic steps, bounded redacted logs and explicit result',async()=>{
 const tab={id:1,refs:{document:'old'}},calls=[],states=[];
 const result=await execute(plan(workflow),tab,new AbortController().signal,{check:()=>{},progress:s=>states.push(s),invoke:async op=>{calls.push(op.name);if(op.navigation)tab.refs.document='new';}});
 assert.deepEqual(calls,['open','page scan','fill','page scan','click','wait text']);assert.equal(result.completedSteps,4);assert.equal(result.status,'completed');assert(!JSON.stringify(states).includes('Sample'));assert(!JSON.stringify(states).includes('Submitted'));
});
test('cancelled workflow never dispatches later operations and does not retry',async()=>{
 const tab={id:1,refs:{document:'doc'}},c=new AbortController(),calls=[],states=[];
 await assert.rejects(execute(plan(workflow),tab,c.signal,{check:()=>{},progress:s=>states.push(s),invoke:async op=>{calls.push(op.name);c.abort();}}),{code:'CANCELLED'});
 assert.deepEqual(calls,['open']);assert.equal(states.at(-1).status,'cancelled');
});
test('workflow library CRUD and validation on disk',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'zero-workflows-'));try{const s=createWorkflowStore(root);assert.deepEqual(s.list(),[]);const row=s.save(null,workflow);assert.equal(s.get(row.id).name,'Fixture');s.save(row.id,{...workflow,name:'Renamed'});assert.equal(s.summary()[0].name,'Renamed');assert.throws(()=>s.save(null,{...workflow,steps:[]}));s.remove(row.id);assert.deepEqual(s.list(),[]);}finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('shared executor enforces nested workflow capabilities and rejects arbitrary operations',async()=>{
 const {Registry,Executor}=require('../src/core/commands.cjs');let calls=0;
 const registry=new Registry().add('read',0,0,()=>{calls++},{capabilities:['page.read']}).add('mutate',0,0,()=>{calls++},{capabilities:['page.interact']});
 const executor=new Executor(registry),tab={id:1},signal=new AbortController().signal;
 await executor.invoke(tab,'read',[],signal,['page.read']);
 await assert.rejects(executor.invoke(tab,'mutate',[],signal,['page.read']),{code:'DENIED'});
 await assert.rejects(executor.invoke(tab,'process.exit',[],signal,['page.read']),{code:'INVALID_ARGUMENTS'});assert.equal(calls,1);
});
test('workflow gateway rejects hidden, private, cross-origin and stale document targets',()=>{
 const {checkTarget}=require('../src/main/permissions/workflow-gateway.cjs');
 const tab={id:1,private:false,refs:{document:'doc'},contents:{isDestroyed:()=>false,isCrashed:()=>false,getURL:()=>origin},isInteractive:()=>true};
 checkTarget(tab,origin,'doc',false,()=>true);
 assert.throws(()=>checkTarget(tab,'https://outside.test','doc',false,()=>true),{code:'DENIED'});
 assert.throws(()=>checkTarget(tab,origin,'old',false,()=>true),{code:'STALE'});
 assert.throws(()=>checkTarget({...tab,private:true},origin,'doc',false,()=>true),{code:'DENIED'});
 assert.throws(()=>checkTarget({...tab,isInteractive:()=>false},origin,'doc',false,()=>true),{code:'DENIED'});
});

test('recording accepts only safe typed placeholders, rejects raw field values and arbitrary actions',()=>{
 const recorder=require('../src/core/recorder.cjs');const tab={recorder:{origin,status:'recording',steps:[]}};
 assert.equal(recorder.acceptStep(tab,{action:'fill',target:{role:'textbox',name:'Name'},value:'raw-secret'}),false);
 assert.equal(recorder.acceptStep(tab,{action:'eval',code:'process.exit()'}),false);
 assert.equal(recorder.acceptStep(tab,{action:'fill',target:{role:'textbox',name:'Password'},value:recorder.PLACEHOLDER}),false);
 assert.equal(recorder.acceptStep(tab,{action:'fill',target:{role:'textbox',name:'Name'},value:recorder.PLACEHOLDER}),true);
 assert.throws(()=>plan(recorder.preview(tab)),{code:'INVALID_WORKFLOW'});
 assert(!JSON.stringify(recorder.preview(tab)).includes('raw-secret'));
});

test('condition and bounded dataset iteration choose only one branch and fail closed',async()=>{
 const definition={version:1,name:'Bounded',origin,steps:[{action:'ifText',value:'Missing',then:[{action:'scan'}],otherwise:[{action:'extract',kind:'table'}],timeoutMs:100},{action:'forEachRow',column:'column1',contains:'Demo',maxRows:2}]};
 const tab={id:1,refs:{document:'doc'}},calls=[];
 const host={check:()=>{},progress:()=>{},invoke:async op=>{calls.push(op.name);if(op.name==='wait text')throw new CommandError('TIMEOUT','Not found');if(op.name==='data preview')return {origin,rowCount:1,columns:['column1'],rows:[{column1:'Demo'}]};}};
 const result=await execute(plan(definition),tab,new AbortController().signal,host);
 assert.deepEqual(calls,['wait text','extract table','data preview']);assert.equal(result.status,'completed');
 assert(result.events.some(e=>e.status==='otherwise'));
 const tooMany={...host,invoke:async op=>op.name==='data preview'?{origin,rowCount:3,columns:['column1'],rows:[{column1:'Demo'},{column1:'Demo'}]}:host.invoke(op)};
 await assert.rejects(execute(plan(definition),tab,new AbortController().signal,tooMany),{code:'ASSERTION_FAILED'});
 const invalid={...definition,steps:[{...definition.steps[0],then:[{action:'open',url:'https://outside.test/'}]}]};assert.throws(()=>validate(invalid),{code:'INVALID_WORKFLOW'});
 assert.throws(()=>plan({...definition,steps:Array(30).fill({action:'ifText',value:'x',then:Array(5).fill({action:'scan'})})}),{code:'INVALID_WORKFLOW'});
});

test('runtime parameters are bounded, ephemeral, exact and cannot change targets or actions',async()=>{
 const def={...workflow,steps:[{action:'fill',target:{role:'textbox',name:'Name'},valueFrom:'customerName'}]};
 assert.deepEqual(plan(def).parameters,['customerName']);
 const tab={id:1,refs:{document:'doc'}};
 for(const params of [{},{customerName:'x',extra:'y'},{customerName:'x'.repeat(513)},{customerName:42}])assert.throws(()=>prepare(tab,'id',def,0,params),{code:'INVALID_ARGUMENTS'});
 assert.throws(()=>validate({...def,steps:[{...def.steps[0],value:'bad'}]}),{code:'INVALID_WORKFLOW'});
 const value='literal "quoted" ; process.exit()';
 const preview=prepare(tab,'id',def,0,{customerName:value});
 assert(preview.steps[0].includes('textbox / Name'));assert(!JSON.stringify(preview).includes(value));assert(!JSON.stringify(def).includes(value));
 const planBound=consume(tab,'id',preview.command.split(' ')[3],def,1);
 const calls=[],states=[];
 await execute(planBound,tab,new AbortController().signal,{check:()=>{},progress:s=>states.push(s),invoke:async op=>calls.push(op)});
 assert.deepEqual(calls[1].args,['role=textbox;name=Name',value]);assert(!JSON.stringify(states).includes(value));
 assert.equal(tab.workflowChallenge,null);
});

test('unresolved parameters cannot be directly executed, and duplicate recorder changes are suppressed',async()=>{
 const def={...workflow,steps:[{action:'fill',target:{role:'textbox',name:'Name'},valueFrom:'customerName'}]};
 await assert.rejects(execute(plan(def),{id:1,refs:{document:'doc'}},new AbortController().signal,{check:()=>{},progress:()=>{},invoke:()=>{throw Error('unexpected dispatch')}}),{code:'INVALID_ARGUMENTS'});
 const recorder=require('../src/core/recorder.cjs'),tab={recorder:{origin,status:'recording',steps:[]}};
 const change={action:'fill',target:{role:'textbox',name:'Name'},value:recorder.PLACEHOLDER};
 assert(recorder.acceptStep(tab,change));assert.equal(recorder.acceptStep(tab,change),false);
 const click={action:'click',target:{role:'button',name:'Submit'}};assert(recorder.acceptStep(tab,click));assert(recorder.acceptStep(tab,click));
});

test('review commitment binds the exact ephemeral plan; scope substitution and revocation fail closed',()=>{const tab={id:1,refs:{document:'doc'}};const p=prepare(tab,'id',workflow,0);assert.match(p.planDigest,/^[a-f0-9]{64}$/);assert.equal(p.tabId,1);assert.equal(p.documentId,'doc');assert.equal(p.expiresAt,60000);assert(!JSON.stringify(p).includes('Sample'));tab.workflowChallenge.bound.steps[1].target.name='Different';assert.throws(()=>consume(tab,'id',p.command.split(' ')[3],workflow,1),{code:'DENIED'});const q=prepare(tab,'id',workflow,0);tab.refs.document='new';assert.throws(()=>consume(tab,'id',q.command.split(' ')[3],workflow,1),{code:'DENIED'});const u=prepare(tab,'id',workflow,0);tab.workflowChallenge=null;assert.throws(()=>consume(tab,'id',u.command.split(' ')[3],workflow,1),{code:'DENIED'});});
test('post-approval semantic identity rejects target substitution and ambiguity',()=>{const {assertSemanticIdentity}=require('../src/core/elements.cjs'),{References}=require('../src/core/references.cjs');const row={name:'Submit',type:'button'},node={name:{value:'Submit'},role:{value:'button'}};assertSemanticIdentity(row,node,'button');assert.throws(()=>assertSemanticIdentity(row,{...node,name:{value:'Buy now'}},'button'),{code:'STALE'});assert.throws(()=>assertSemanticIdentity(row,{...node,role:{value:'link'}},'button'),{code:'STALE'});const refs=new References(1);refs.commit(refs.begin(),[row,row]);assert.throws(()=>refs.resolve('role=button;name=Submit'),{code:'AMBIGUOUS'});});

require('node:test')('typed runtime values use bounded JSON and reject unsafe keys and type mismatch',()=>{
 const bind=v=>require('../src/core/workflows.cjs').bindParameters({version:2,inputs:['rows'],inputTypes:{rows:'array'}},{rows:v}).inputs.rows;
 const a=require('node:assert/strict');
 a.deepEqual(bind('[1,true,null]'),[1,true,null]);
 for(const value of ['1','[{"constructor":1}]','[1e999]','['.repeat(20)+']'.repeat(20)])a.throws(()=>bind(value));
});
