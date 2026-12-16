'use strict';
const {z}=require('zod');
const {randomUUID,createHash,createHmac,randomBytes}=require('node:crypto');
const {CommandError,guard}=require('./commands.cjs');
const MAX_BYTES=65536,MAX_STEPS=30,MAX_OPERATIONS=100,MAX_DURATION=90000;
const bounded=(max)=>z.string().min(1).max(max).refine(s=>!/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(s),'Control characters are not allowed');
const origin=z.string().max(512).refine(s=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&u.origin===s&&!u.username&&!u.password;}catch{return false;}},'Use an exact HTTP(S) origin');
const url=bounded(2048).refine(s=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}},'Use HTTP(S) URL without credentials, query or fragment');
const target=z.strictObject({role:z.string().regex(/^[A-Za-z][A-Za-z0-9-]{0,39}$/),name:bounded(200)});
const paramName=z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/).refine(s=>!['constructor','prototype'].includes(s));
const timeout=z.number().int().min(100).max(15000).optional();
const basicStep=z.discriminatedUnion('action',[
 z.strictObject({action:z.literal('open'),url}),
 z.strictObject({action:z.literal('scan')}),
 ...['click','clear','check','uncheck','focus'].map(action=>z.strictObject({action:z.literal(action),target})),
 ...['fill','select'].map(action=>z.strictObject({action:z.literal(action),target,value:bounded(512).optional(),valueFrom:paramName.optional()}).refine(s=>(s.value===undefined)!==(s.valueFrom===undefined),'Specify exactly one of value or valueFrom')),
 z.strictObject({action:z.literal('press'),target,key:z.enum(['Enter','Tab','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','Backspace','Delete','Space'])}),
 z.strictObject({action:z.literal('waitText'),value:bounded(512),timeoutMs:timeout}),
 z.strictObject({action:z.literal('assertText'),value:bounded(512)}),
 z.strictObject({action:z.literal('waitVisible'),target,timeoutMs:timeout}),
 z.strictObject({action:z.literal('extract'),kind:z.enum(['text','links','images','table'])}),
 z.strictObject({action:z.literal('dataFilter'),column:bounded(80),value:bounded(512)}),
 z.strictObject({action:z.literal('dataSort'),column:bounded(80),direction:z.enum(['asc','desc'])}),
 z.strictObject({action:z.literal('dataDeduplicate')}),
 z.strictObject({action:z.literal('scroll'),direction:z.enum(['up','down','top','bottom'])})
]);
const conditionalStep=z.strictObject({action:z.literal('ifText'),value:bounded(512),timeoutMs:z.number().int().min(100).max(5000).optional(),then:z.array(basicStep).min(1).max(5),otherwise:z.array(basicStep).max(5).optional()});
const rowStep=z.strictObject({action:z.literal('forEachRow'),column:bounded(80),contains:bounded(512),maxRows:z.number().int().min(1).max(20)});
const step=z.union([basicStep,conditionalStep,rowStep]);
const allSteps=steps=>steps.flatMap(s=>s.action==='ifText'?[s,...s.then,...(s.otherwise||[])]:[s]);
const schema=z.strictObject({version:z.literal(1),name:bounded(100),origin,steps:z.array(step).min(1).max(MAX_STEPS)}).superRefine((w,ctx)=>{
 for(const [i,s] of allSteps(w.steps).entries())if(s.action==='open'){try{if(new URL(s.url).origin!==w.origin)ctx.addIssue({code:'custom',path:['steps',i,'url'],message:'Navigation outside approved origin'});}catch{ctx.addIssue({code:'custom',path:['steps',i,'url'],message:'Invalid navigation URL'});}}
});
function validate(input){
 let serialized;try{serialized=JSON.stringify(input);}catch{throw new CommandError('INVALID_WORKFLOW','Workflow must be JSON');}
 if(typeof serialized!=='string'||Buffer.byteLength(serialized)>MAX_BYTES)throw new CommandError('INVALID_WORKFLOW','Workflow exceeds 64 KiB');
 const result=schema.safeParse(input);
 if(!result.success){const issue=result.error.issues[0];throw new CommandError('INVALID_WORKFLOW','Invalid workflow at '+issue.path.join('.')+': '+issue.message);}
 return result.data;
}
function parameterNames(workflow){
 const names=[...new Set(allSteps(workflow.steps).map(s=>s.valueFrom).filter(Boolean))].sort();
 if(names.length>8)throw new CommandError('INVALID_WORKFLOW','Maximum eight runtime parameters');
 return names;
}
function bindParameters(definition,input={}){
 const names=parameterNames(definition);
 const parsed=z.record(paramName,bounded(512)).safeParse(input);
 if(!parsed.success||Object.keys(parsed.data).length!==names.length||names.some(n=>!Object.hasOwn(parsed.data,n))||Buffer.byteLength(JSON.stringify(parsed.data))>2048)
   throw new CommandError('INVALID_ARGUMENTS','Supply exactly the required runtime parameters (maximum 2048 bytes total)');
 const bind=s=>{
  if(s.action==='ifText')return {...s,then:s.then.map(bind),...(s.otherwise?{otherwise:s.otherwise.map(bind)}:{})};
  if(s.valueFrom){const {valueFrom,...rest}=s;return {...rest,value:parsed.data[valueFrom]};}
  return s;
 };
 return validate({...definition,steps:definition.steps.map(bind)});
}
function describe(steps,prefix=''){
 return steps.flatMap((s,i)=>{
  const n=prefix+(i+1),parts=[n+'. '+s.action];
  if(s.url)parts.push(s.url);
  if(s.target)parts.push(s.target.role+' / '+s.target.name);
  if(s.valueFrom)parts.push('runtime parameter '+s.valueFrom+' (redacted)');
  else if(s.value!==undefined)parts.push('literal value (redacted)');
  if(s.kind)parts.push(s.kind);
  if(s.column)parts.push('column '+s.column);
  if(s.key)parts.push(s.key);
  if(s.direction)parts.push(s.direction);
  if(['click','fill','select','press','clear','check','uncheck','focus','scroll','open'].includes(s.action))parts.push('may change browser/site state');
  return [parts.join(' · '),...(s.action==='ifText'?[...describe(s.then,n+' then '),...describe(s.otherwise||[],n+' otherwise ')]:[])];
 });
}
const semantic=t=>'role='+t.role+';name='+t.name;
function operations(s){
 const scan={name:'page scan',args:['500'],cap:'page.read'};
 switch(s.action){
 case 'open':return [{name:'open',args:[s.url],cap:'browser.navigate',navigation:true}];
 case 'scan':return [scan];
 case 'click':case 'clear':case 'check':case 'uncheck':case 'focus':return [scan,{name:s.action,args:[semantic(s.target)],cap:'page.interact'}];
 case 'fill':case 'select':return [scan,{name:s.action,args:[semantic(s.target),s.value??''],cap:'page.interact'}];
 case 'press':return [scan,{name:'press',args:[semantic(s.target),s.key],cap:'page.interact'}];
 case 'ifText':return [{name:'wait text',args:[s.value,String(s.timeoutMs||1000)],cap:'page.read'}];
 case 'forEachRow':return [{name:'data preview',args:['0',String(s.maxRows)],cap:'data.read'}];
 case 'waitText':case 'assertText':return [{name:'wait text',args:[s.value,String(s.action==='assertText'?1000:s.timeoutMs||10000)],cap:'page.read'}];
 case 'waitVisible':return [{name:'wait visible',args:[semantic(s.target),String(s.timeoutMs||10000)],cap:'page.read'}];
 case 'extract':return [{name:'extract '+s.kind,args:[],cap:'data.read'}];
 case 'dataFilter':return [{name:'data filter',args:[s.column,s.value],cap:'data.read'}];
 case 'dataSort':return [{name:'data sort',args:[s.column,s.direction],cap:'data.read'}];
 case 'dataDeduplicate':return [{name:'data deduplicate',args:[],cap:'data.read'}];
 case 'scroll':return [{name:'scroll '+s.direction,args:[],cap:'page.interact'}];
 default:throw new CommandError('INVALID_WORKFLOW','Unsupported action');
 }
}
function plan(input){
 const workflow=validate(input);const parameters=parameterNames(workflow);if(allSteps(workflow.steps).some(s=>['fill','select'].includes(s.action)&&s.value==='REPLACE_WITH_NON_SECRET_VALUE'))throw new CommandError('INVALID_WORKFLOW','Replace recorded value placeholders before preparing execution');const commands=allSteps(workflow.steps).flatMap(operations);
 if(commands.length>MAX_OPERATIONS)throw new CommandError('INVALID_WORKFLOW','Operation limit exceeded');
 return {workflow,parameters,capabilities:[...new Set(commands.map(o=>o.cap))].sort(),operationCount:commands.length};
}
function fingerprint(w){return createHash('sha256').update(JSON.stringify(w)).digest('hex');}
function commitment(key,w){return createHmac('sha256',key).update(JSON.stringify(w)).digest('hex');}
function prepare(tab,id,input,now=Date.now(),params={}){
 tab.workflowChallenge=null;
 const p=plan(input),bound=bindParameters(p.workflow,params),token=randomUUID(),commitmentKey=randomBytes(32),planDigest=commitment(commitmentKey,bound);
 const challenge={token,id,tabId:tab.id,document:tab.refs.document,digest:fingerprint(p.workflow),commitmentKey,planDigest,bound,expiresAt:now+60000};
 tab.workflowChallenge=challenge;
 const expiry=setTimeout(()=>{if(tab.workflowChallenge?.token===token)tab.workflowChallenge=null;},60000);expiry.unref?.();
 return {approvalRequired:true,command:'workflow run '+id+' '+token,origin:p.workflow.origin,workflowName:p.workflow.name,capabilities:p.capabilities,steps:describe(p.workflow.steps),operationCount:p.operationCount,deadlineMs:MAX_DURATION,planDigest,tabId:tab.id,documentId:tab.refs.document,expiresAt:challenge.expiresAt,warning:'Review every action and destination. Input values are redacted; confirm the values you supplied. Clicks and other native input may have irreversible effects. No automatic retries.'};
}
function consume(tab,id,token,input,now=Date.now()){
 const c=tab.workflowChallenge;tab.workflowChallenge=null;const p=plan(input);
 if(!c||c.id!==id||c.token!==token||c.tabId!==tab.id||c.document!==tab.refs.document||c.digest!==fingerprint(p.workflow)||c.planDigest!==commitment(c.commitmentKey,c.bound)||now>=c.expiresAt)
   throw new CommandError('DENIED','Workflow approval invalid, changed or expired; prepare again');
 return {...p,workflow:c.bound};
}
function pause(signal,ms){guard(signal);return new Promise((resolve,reject)=>{const done=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);resolve();};const abort=()=>{clearTimeout(timer);signal.removeEventListener('abort',abort);reject(new CommandError('CANCELLED','Workflow interrupted; prior effects cannot be reversed'));};const timer=setTimeout(done,ms);signal.addEventListener('abort',abort,{once:true});});}
async function execute(p,tab,signal,host){
 if(allSteps(p.workflow.steps).some(s=>s.valueFrom))throw new CommandError('INVALID_ARGUMENTS','Runtime parameters not bound');
 const resolveOperations=host.operations||operations,deadline=host.deadline||MAX_DURATION;
 const start=Date.now(),state={operationId:host.operationId||randomUUID(),workflowName:p.workflow.name,origin:p.workflow.origin,tabId:tab.id,executionType:host.executionType||'workflow',capabilities:p.capabilities,status:'running',currentStep:0,completedSteps:0,totalSteps:p.workflow.steps.length,operations:0,elapsedMs:0,events:[]};
 let document=tab.refs.document;
 const publish=()=>{state.elapsedMs=Date.now()-start;host.progress(structuredClone(state));};
 const checkpoint=()=>{guard(signal);if(Date.now()-start>=deadline)throw new CommandError('TIMEOUT','Workflow deadline exceeded');};
 publish();
 try{
  for(const [index,s] of p.workflow.steps.entries()){
   checkpoint();state.currentStep=index+1;publish();
   const invoke=async(op,allowInitialNavigation=false)=>{
    checkpoint();if(state.operations>=MAX_OPERATIONS)throw new CommandError('LIMIT','Workflow operation limit exceeded');
    if(state.operations)await pause(signal,100);
    checkpoint();host.check(tab,p.workflow.origin,document,Boolean(op.navigation)&&allowInitialNavigation);
    state.operations++;
    const result=await host.invoke(op,signal,p.capabilities);
    checkpoint();
    if(op.navigation)document=tab.refs.document;
    host.check(tab,p.workflow.origin,document,false);
    return result;
   };
   if(s.action==='ifText'){
    let matched=true;
    try{await invoke(resolveOperations(s)[0]);}
    catch(e){checkpoint();host.check(tab,p.workflow.origin,document,false);if(!(e instanceof CommandError)||e.code!=='TIMEOUT')throw e;matched=false;}
    const branch=matched?s.then:s.otherwise||[];
    for(const item of branch)for(const op of resolveOperations(item))await invoke(op);
    state.events.push({step:index+1,action:'ifText',status:matched?'then':'otherwise'});
   }else if(s.action==='forEachRow'){
    const data=await invoke(resolveOperations(s)[0]);
    if(!data||data.origin!==p.workflow.origin||!Array.isArray(data.rows)||!Array.isArray(data.columns)||!data.columns.includes(s.column)||data.rows.length===0||data.rowCount!==data.rows.length||data.rows.length>s.maxRows)
      throw new CommandError('ASSERTION_FAILED','Dataset is empty, out of scope or exceeds the declared row limit');
    for(const row of data.rows){checkpoint();if(!Object.hasOwn(row,s.column)||typeof row[s.column]!=='string'||!row[s.column].includes(s.contains))throw new CommandError('ASSERTION_FAILED','Dataset row assertion failed');}
   }else for(const op of resolveOperations(s))await invoke(op,index===0);
   state.completedSteps++;state.events.push({step:index+1,action:s.action,status:'completed'});publish();
  }
  checkpoint();host.check(tab,p.workflow.origin,document,false);host.finalize?.(document);
  state.status='completed';publish();return structuredClone(state);
 }catch(e){
  state.status=signal.aborted?'cancelled':'failed';state.errorCode=e instanceof CommandError&&/^[A-Z_]{1,40}$/.test(e.code)?e.code:'BROWSER_ERROR';
  state.events.push({step:state.currentStep,action:p.workflow.steps[state.currentStep-1]?.action||'prepare',status:state.status});publish();throw new CommandError(signal.aborted?'CANCELLED':state.errorCode,'Workflow '+state.status+' at step '+state.currentStep+'; earlier effects cannot be reversed');
 }
}
module.exports={validate,plan,prepare,consume,execute,bindParameters,parameterNames,MAX_BYTES,MAX_STEPS,MAX_OPERATIONS,MAX_DURATION};
