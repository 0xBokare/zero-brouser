const test=require('node:test'),assert=require('node:assert/strict');
const {select,locator,condition,wait}=require('../src/core/locators.cjs');
const rows=[{name:'OK',type:'button',visible:true},{name:'Ok',type:'button',visible:false},{name:'OK',sensitive:true}];
test('duplicate, hidden and sensitive controls',()=>{
 const q={name:'ok',ignoreCase:true};
 assert.throws(()=>select(rows,q,true),{code:'AMBIGUOUS'});
 assert.deepEqual(select(rows,{...q,pick:'last'},true),[rows[1]]);
 assert.deepEqual(select(rows,{...q,visible:true},true),[rows[0]]);
 assert.throws(()=>select([] ,q,true),{code:'NOT_FOUND'});
 assert.throws(()=>select(Object.assign([],{truncated:true}),q,true),{code:'DISCOVERY_LIMIT'});
});
test('restricted predicates and bounded composition',()=>{
 for(const q of [{},{css:':visited'},{attribute:{key:'value',value:'x'}},{name:'A',pick:-1}])assert.equal(locator.safeParse(q).success,false);
 assert.ok(condition.parse({any:[{not:{is:'visible',target:{id:'x'}}},{is:'ready',value:'complete'}]}));
});
test('abort before polling',async()=>{await assert.rejects(wait({refs:{}},{is:'text',value:'a'},100,AbortSignal.abort()),{code:'CANCELLED'});});
const program=require('../src/core/program.cjs');
const def=steps=>({name:'Sample',origin:'http://localhost',version:2,limits:{steps:100,ms:5000,iterations:100},steps});
test('limits cover expansion before review',()=>{
 const repeat=steps=>({action:'repeat',count:20,steps});
 assert.equal(program.compile(def([repeat([{action:'log'}])])).expanded,21);
 for(const step of [repeat([repeat([{action:'log'}])]),{action:'break'},{action:'while',steps:[]},{action:'set',as:'constructor',value:{literal:null}},{action:'fill',target:{id:'x'},value:'secret'}])
 assert.throws(()=>program.compile(def([step])),{code:'INVALID_WORKFLOW'});
});
test('typed references and no prototype traversal',()=>{
 const vars=new Map([['a',{x:'ok'}]]);
 assert.equal(program.read({join:['hi ',{from:'a',field:'x'}]},vars),'hi ok');
 assert.throws(()=>program.read({from:'a',field:'toString'},vars));
 assert.throws(()=>program.compile(def([{action:'set',as:'a',value:{literal:JSON.parse('{"__proto__":1}')}}])));
 assert.throws(()=>program.compareValues({op:'lt',left:{literal:'1'},right:{literal:2}},vars));
});
const engine=require('../src/core/workflows.cjs');
const tab=()=>({id:1,refs:{document:'d'}});
const mock={progress(){},check(){},invoke(){throw Error('Unexpected page operation');}};
test('bind approval once and execute without retaining inputs',async()=>{
 const t=tab(),w={...def([{action:'repeat',count:2,steps:[{action:'set',as:'x',value:{from:'input'}}]},{action:'return',value:{from:'x'}}]),inputs:['input']};
 const review=engine.prepare(t,'a',w,Date.now(),{input:'SECRET'});
 const token=review.command.split(' ').at(-1);
 const plan=engine.consume(t,'a',token,w);
 assert.throws(()=>engine.consume(t,'a',token,w));
 const result=await engine.execute(plan,t,new AbortController().signal,mock);
 assert.equal(result.iterations,2);assert.equal(result.returnType,'string');
 assert.ok(!JSON.stringify([review,result]).includes('SECRET'));assert.equal(t.programControl,undefined);
});
test('paused execution refuses a new document',async()=>{
 const t=tab(),p=engine.plan(def([{action:'log',breakpoint:true}]));
 const pending=engine.execute(p,t,new AbortController().signal,{...mock,check:(tab,o,d)=>{if(tab.refs.document!==d)throw Error('changed');}});
 t.refs.document='new';t.programControl.pause=false;
 await assert.rejects(pending);assert.equal(t.programControl,undefined);
});
test('actions use resolved reference and original signal',async()=>{
 const t=tab(),signal=new AbortController().signal,ops=[];
 await engine.execute(engine.plan(def([{action:'click',target:{role:'button'}}])),t,signal,{...mock,invoke(op,s){assert.equal(s,signal);ops.push(op);return [{id:'@test'}];}});
 assert.deepEqual(ops.map(x=>x.name),['locator find','click']);assert.deepEqual(ops[1].args,['@test']);
});
test('saved program requests accept IDs only',()=>{
 const {methods}=require('../src/core/protocol/schemas.cjs');
 const params={workflowId:require('node:crypto').randomUUID()};
 assert.ok(methods['workflow.run'].params.parse(params));
 for(const x of [{},{workflowId:'../x'},{...params,steps:[]},{...params,tabId:2}])assert.equal(methods['workflow.run'].params.safeParse(x).success,false);
});
test('navigation is terminal, canonical and same origin',()=>{
 const open={action:'open',url:'http://localhost/next'};
 assert.ok(engine.plan(def([open])).capabilities.includes('browser.navigate'));
 for(const steps of [[open,{action:'log'}],[{...open,url:'https://example.org/'}],[{action:'repeat',count:2,steps:[open]}]])
 assert.throws(()=>engine.plan(def(steps)));
});
test('bounded match iteration strips identifying values',async()=>{
 const t=tab(),p=engine.plan(def([{action:'forMatches',count:3,as:'row',target:{role:'button'},steps:[{action:'assert',when:{left:{from:'row',field:'enabled'},op:'eq',right:{literal:true}}}]}]));
 const r=await engine.execute(p,t,new AbortController().signal,{...mock,invoke:()=>[{name:'SECRET',enabled:true}]});
 assert.equal(r.iterations,1);assert.ok(!JSON.stringify(r).includes('SECRET'));
});
