'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {Dataset,stageDataset,commitDataset}=require('../src/core/datasets.cjs');
const {Registry,Executor,CommandError}=require('../src/core/commands.cjs');
const {createDatasetOperations}=require('../src/main/dataset-operations.cjs');
const {exportDataset}=require('../src/main/dataset-export.cjs');
const {createGateway}=require('../src/main/permissions/workflow-gateway.cjs');
const {registerExtensions}=require('../src/main/extensions/manager.cjs');
const {catalog}=require('../src/core/extensions/catalog.cjs');
const {digest}=require('../src/core/extensions/manifest.cjs');
const origin='https://example.test',table=[[['A','1'],['B','2'],['A','3']]];
const baseOwner={producer:'manual',producerId:null,operationId:'initial',tabId:1,documentId:'doc'};
function fixture(){
 const tab={id:1,refs:{document:'doc'},dataset:new Dataset(),contents:{isDestroyed:()=>false,isCrashed:()=>false,getURL:()=>origin},isInteractive:()=>true};
 const registry=new Registry(),executor=new Executor(registry),ops=createDatasetOperations(executor),handlers=registry.add.bind(registry);
 const state={read:async()=>table,select:async()=>({canceled:false,filePath:'native-selection'}),writes:[],failPreview:false};
 const pkg=catalog().find(m=>m.id==='zero.table-exporter'),clone={...pkg,id:'local.tables'},packages=new Map([pkg,clone].map(m=>[m.id,{manifest:m,enabled:true,reviewRequired:false}]));
 const store={get(id){const row=packages.get(id);if(!row)throw new CommandError('UNAVAILABLE','Missing package');return row;},list:()=>[...packages.values()],setEnabled(id,enabled){const row=this.get(id);row.enabled=enabled;return row;},remove(id){packages.delete(id);return true;}};
 const definition={version:1,name:'Dataset fixture',origin,steps:[{action:'extract',kind:'table'}]};
 const gateway=createGateway({executor,store:{get:()=>definition},isActive:()=>true,state:()=>{}});
 const data={capabilities:['data.read']};
 handlers('extract table',0,0,(t,_,s)=>ops.capture(t,s,'table',()=>state.read(t,s)),data);
 handlers('data list',0,0,t=>ops.summary(t),data);
 handlers('data preview',0,2,(t,[offset='0',limit='20'])=>{if(state.failPreview)throw new CommandError('DENIED','Injected preview failure');return ops.read(t).preview(Number(offset),Number(limit));},data);
 handlers('data filter',2,2,(t,[key,v])=>ops.transform(t,d=>d.filter(key,v)),data);
 handlers('data sort',1,2,(t,[key,v])=>ops.transform(t,d=>d.sort(key,v)),data);
 handlers('workflow prepare',1,1,(t,[id])=>gateway.prepare(t,id));
 handlers('workflow run',2,2,(t,[id,token],s)=>gateway.run(t,id,token,s));
 handlers('export csv',0,0,(t,_,signal)=>exportDataset({tab:t,format:'csv',signal,isActive:()=>true,selectDestination:state.select,write:async(p,v)=>state.writes.push({p,v}),authorize:executor.jobs.get(t.id)?.validateDatasetExport}),{capabilities:['data.export']});
 registerExtensions({cmd:handlers,store,executor,tabs:new Map([[tab.id,tab]]),isActive:()=>true,state:()=>{}});
 const run=line=>executor.run(tab,line),ok=async line=>{const r=await run(line);assert.equal(r.ok,true,JSON.stringify(r));return r;};
 async function extension(id=pkg.id){return ok((await ok('extension prepare '+id)).data.command);}
 async function workflow(){return ok((await ok('workflow prepare fixture')).data.command);}
 return {tab,executor,state,pkg,clone,store,definition,run,ok,extension,workflow};
}
test('dataset IDs change on equal replacement; revisions advance only on mutations',()=>{
 const d=new Dataset();d.load('table',table,origin,baseOwner);const first=d.identity();const contents=d.serialize('json');
 d.preview();d.summary();assert.equal(d.identity(),first);
 d.sort('column1');assert.equal(d.identity().datasetId,first.datasetId);assert(d.identity().revision>first.revision);
 d.load('table',table,origin,baseOwner);assert.notEqual(d.identity().datasetId,first.datasetId);assert.equal(d.serialize('json'),contents);assert(!d.matches(first));
 d.clear();assert.equal(d.identity(),null);
});
test('trusted metadata ignores override fields and rejects malformed producer records',()=>{
 const d=new Dataset();d.load('table',table,origin,{...baseOwner,datasetId:'fake',origin:'https://other.test',revision:0});
 assert.notEqual(d.identity().datasetId,'fake');assert.equal(d.identity().origin,origin);assert(Object.isFrozen(d.identity()));
 const prior=d.identity();assert.throws(()=>d.load('table',table,origin,{producer:'extension',producerId:'local.bad',operationId:'op',tabId:1,documentId:'doc'}));assert.equal(d.identity(),prior);
});
test('manual capture receives executor operation identity and document scope',async()=>{
 const x=fixture(),r=await x.ok('extract table'),m=x.tab.dataset.identity();assert.equal(m.operationId,r.operationId);assert.equal(m.producer,'manual');assert.equal(m.tabId,1);assert.equal(m.documentId,'doc');assert.equal(m.origin,origin);
});
test('successful workflow publishes its own operation identity',async()=>{
 const x=fixture(),r=await x.workflow(),m=x.tab.dataset.identity();assert.equal(m.producer,'workflow');assert.equal(m.producerId,'fixture');assert.equal(m.operationId,r.operationId);assert.equal(r.data.operationId,r.operationId);
});
test('extension result owns exact version, digest, tab and dataset revision',async()=>{
 const x=fixture(),r=await x.extension(),m=x.tab.dataset.identity(),result=x.tab.extensionResult;assert.equal(m.producer,'extension');assert.equal(m.producerId,x.pkg.id);assert.equal(m.extensionVersion,x.pkg.version);assert.equal(m.manifestDigest,digest(x.pkg));assert.equal(m.operationId,r.operationId);assert.equal(result.dataset,m);
 await x.ok('extension preview '+x.pkg.id);assert.equal(x.tab.dataset.identity(),m);
});
test('manual identical extraction revokes extension result and export',async()=>{
 const x=fixture();await x.extension();const first=x.tab.dataset.identity(),bytes=x.tab.dataset.serialize('json');await x.ok('extract table');assert.equal(x.tab.dataset.serialize('json'),bytes);assert.notEqual(x.tab.dataset.identity().datasetId,first.datasetId);
 assert.equal((await x.run('extension preview '+x.pkg.id)).ok,false);assert.equal((await x.run('extension export '+x.pkg.id+' csv')).ok,false);assert.equal(x.state.writes.length,0);
});
test('workflow identical extraction revokes extension result',async()=>{
 const x=fixture();await x.extension();const before=x.tab.dataset.serialize('json');await x.workflow();assert.equal(x.tab.dataset.serialize('json'),before);assert.equal(x.tab.dataset.identity().producer,'workflow');assert.equal((await x.run('extension export '+x.pkg.id+' csv')).ok,false);
});
test('identical output of another extension cannot reuse the previous result',async()=>{
 const x=fixture();await x.extension();const first=x.tab.dataset.identity();await x.extension(x.clone.id);assert.notEqual(x.tab.dataset.identity().datasetId,first.datasetId);assert.equal((await x.run('extension preview '+x.pkg.id)).ok,false);await x.ok('extension preview '+x.clone.id);
});
test('extension transforms retain dataset ID while updating reviewed revision',async()=>{
 const x=fixture();await x.extension();const first=x.tab.dataset.identity();await x.ok('extension filter '+x.pkg.id+' column1 A');const second=x.tab.dataset.identity();assert.equal(first.datasetId,second.datasetId);assert(second.revision>first.revision);assert.equal(x.tab.extensionResult.dataset,second);await x.ok('extension export '+x.pkg.id+' csv');assert.equal(x.state.writes.length,1);
 await x.ok('data sort column1 asc');assert.equal(x.tab.dataset.identity().producer,'manual');assert.equal((await x.run('extension export '+x.pkg.id+' csv')).ok,false);
});
test('unexpected dataset revision change rejects old extension export',async()=>{
 const x=fixture();await x.extension();x.tab.dataset.sort('column1');assert.equal((await x.run('extension export '+x.pkg.id+' csv')).ok,false);assert.equal(x.state.writes.length,0);
});
test('direct terminal export cannot bypass reviewed extension export authorization',async()=>{
 const x=fixture();await x.extension();assert.equal((await x.run('export csv')).ok,false);assert.equal(x.state.writes.length,0);await x.ok('extension export '+x.pkg.id+' csv');assert.equal(x.state.writes.length,1);
});
for(const change of ['replace','revision','document','origin','revoke','quarantine','cancel']){
 test('native export revalidates after dialog: '+change,async()=>{
  const x=fixture();await x.extension();
  x.state.select=async()=>{
   if(change==='replace')x.tab.dataset.load('table',table,origin,baseOwner);
   if(change==='revision')x.tab.dataset.sort('column1');
   if(change==='document')x.tab.refs.document='new-document';
   if(change==='origin')x.tab.contents.getURL=()=> 'https://different.test';
   if(change==='revoke')x.store.get(x.pkg.id).enabled=false;
   if(change==='quarantine'){x.store.get(x.pkg.id).reviewRequired=true;x.store.get(x.pkg.id).enabled=false;}
   if(change==='cancel')x.executor.jobs.get(1).controller.abort();
   return {canceled:false,filePath:'native-selection'};
  };
  assert.equal((await x.run('extension export '+x.pkg.id+' csv')).ok,false);assert.equal(x.state.writes.length,0);
 });
}
test('failed or cancelled extraction preserves prior committed data',async()=>{
 const x=fixture();await x.ok('extract table');const before=x.tab.dataset.identity();
 x.state.read=async()=>{throw new CommandError('BROWSER_ERROR','Injected failure');};assert.equal((await x.run('extract table')).ok,false);assert.equal(x.tab.dataset.identity(),before);
 x.state.read=async(t)=>{x.executor.abort(t);return table;};assert.equal((await x.run('extract table')).code,'CANCELLED');assert.equal(x.tab.dataset.identity(),before);
});
test('failed workflow and extension discard staged data and preserve prior committed data',async()=>{
 const x=fixture();await x.ok('extract table');const before=x.tab.dataset.identity();x.definition.steps.push({action:'dataFilter',column:'missing',value:'A'});
 assert.equal((await x.run((await x.ok('workflow prepare fixture')).data.command)).ok,false);assert.equal(x.tab.dataset.identity(),before);
 x.state.failPreview=true;assert.equal((await x.run((await x.ok('extension prepare '+x.pkg.id)).data.command)).ok,false);assert.equal(x.tab.dataset.identity(),before);assert.equal(x.tab.extensionResult,null);
});
test('staging is invisible and cannot commit to stale document or aborted operation',()=>{
 const x=fixture(),controller=new AbortController(),job={controller,operationId:'stage'};
 x.tab.dataset.load('table',table,origin,baseOwner);const before=x.tab.dataset.identity(),stage=stageDataset(x.tab,job);stage.load('table',table,origin,{...baseOwner,operationId:'stage'});
 assert.equal(x.tab.dataset.identity(),before);x.tab.refs.document='other';assert.throws(()=>commitDataset(x.tab,job,controller.signal),{code:'STALE'});
 x.tab.refs.document='doc';controller.abort();assert.throws(()=>commitDataset(x.tab,job,controller.signal),{code:'CANCELLED'});assert.equal(x.tab.dataset.identity(),before);
});
test('removal does not delete a manually replaced dataset',async()=>{
 const x=fixture();await x.extension();await x.ok('extract table');const before=x.tab.dataset.identity();await x.ok('extension remove '+x.pkg.id);assert.equal(x.tab.dataset.identity(),before);
});

test('cross-tab and private context cannot reuse extension result or export',async()=>{
 const x=fixture();await x.extension();const before=x.tab.dataset.identity();x.tab.id=2;
 assert.equal((await x.run('extension export '+x.pkg.id+' csv')).ok,false);assert.equal(x.state.writes.length,0);
 x.tab.id=1;x.tab.private=true;assert.equal((await x.run('extension prepare '+x.pkg.id)).ok,false);assert.equal((await x.run('extension export '+x.pkg.id+' csv')).ok,false);assert.equal(x.tab.dataset.identity(),before);
});
test('malformed extraction never replaces committed dataset and bounds remain enforced',()=>{
 const d=new Dataset();d.load('table',table,origin,baseOwner);const before=d.identity();
 assert.throws(()=>d.load('table',[null],origin,baseOwner));assert.equal(d.identity(),before);
 assert.throws(()=>d.load('links',null,origin,baseOwner));assert.equal(d.identity(),before);
 const status=d.load('table',[Array.from({length:2200},()=>['x'.repeat(4096),'y'])],origin,baseOwner);
 assert(status.truncated);assert(d.rows.length<=2000);assert(Buffer.byteLength(d.serialize('json'))<=2*1024*1024);
});
test('workflow finalization failure cannot publish completed status',async()=>{
 const {execute,plan}=require('../src/core/workflows.cjs'),states=[];
 await assert.rejects(execute(plan({version:1,name:'Finalize fixture',origin,steps:[{action:'scan'}]}),{id:1,refs:{document:'doc'}},new AbortController().signal,{check:()=>{},invoke:async()=>{},progress:s=>states.push(s),finalize:()=>{throw new CommandError('STALE','Scope changed before publication');}}),{code:'STALE'});
 assert.equal(states.at(-1).status,'failed');assert(!states.some(s=>s.status==='completed'));
});
test('committed preview cannot reveal staged extraction',async()=>{
 const x=fixture();await x.ok('extract table');const before=x.tab.dataset.identity(),controller=new AbortController(),job={controller,operationId:'stage'};
 x.executor.jobs.set(1,job);stageDataset(x.tab,job).load('table',[[['Secret staged row']]],origin,{...baseOwner,operationId:'stage'});
 const view=createDatasetOperations(x.executor).committedPreview(x.tab,0,20);assert.equal(view.datasetId,before.datasetId);assert(!JSON.stringify(view).includes('Secret staged row'));x.executor.jobs.delete(1);
});
