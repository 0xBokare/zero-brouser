'use strict';
const {z}=require('zod');
const {locator,condition}=require('./locators.cjs');
const {CommandError}=require('./commands.cjs');
const invalid=()=>{throw new CommandError('INVALID_WORKFLOW','Invalid or excessive v2 plan. Check fields, types, nesting and expanded limits');};
const key=z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/).refine(k=>!['constructor','prototype'].includes(k));
const string=z.string().max(512);
const ref=z.strictObject({from:key,field:key.optional()});
const value=z.union([ref,z.strictObject({literal:z.json()}),z.strictObject({join:z.array(z.union([string,ref])).max(8)})]);
const compare=z.strictObject({left:value,op:z.enum(['eq','ne','lt','le','gt','ge','contains','starts','ends','empty','nonempty']),right:value});
const when=z.union([compare,condition]);
const count=z.int().min(1).max(20);
const steps=z.array(z.unknown()).min(1).max(30);
const op=(action,shape={})=>z.strictObject({action:z.literal(action),breakpoint:z.boolean().optional(),...shape});
const step=z.discriminatedUnion('action',[
 op('set',{as:key,value}),op('return',{value}),op('log'),op('stop'),op('break'),op('continue'),
 op('if',{when,then:steps,otherwise:steps.optional()}),op('assert',{when}),
 op('forMatches',{target:locator,as:key,count,steps}),op('repeat',{count,steps}),op('while',{when,count,steps}),op('forEach',{as:key,value,count,steps}),
 op('wait',{when:condition,timeoutMs:z.int().min(100).max(15000)}),
 op('locate',{target:locator,as:key}),
 op('read',{target:locator,as:key,property:z.enum(['name','role','visible','enabled','text','title','alt','placeholder','data-testid','aria-checked','aria-expanded'])}),op('scan'),op('extract',{kind:z.enum(['table','text','links','images'])}),
 op('open',{url:z.string().max(2048)}),op('scroll',{direction:z.enum(['top','bottom','up','down'])}),
 ...['fill','select'].map(k=>op(k,{target:locator,value:ref})),
 ...['click','clear','check','uncheck','focus'].map(k=>op(k,{target:locator}))
]);
const schema=z.strictObject({version:z.literal(2),name:z.string().min(1).max(100).regex(/^[^\p{C}]+$/u),
 description:string.optional(),origin:z.string().max(512).refine(s=>{try{return /^https?:/.test(s)&&new URL(s).origin===s;}catch{return false;}}),
 inputTypes:z.record(key,z.enum(["string","number","boolean","array","object","null"])).optional(),inputs:z.array(key).max(8).optional(),steps,limits:z.strictObject({steps:z.int().min(1).max(100),iterations:z.int().min(1).max(100),ms:z.int().min(100).max(90000)}),
 onError:z.literal('stop').optional()});
function safe(root){
 const stack=[[root,0]];
 let nodes=0;
 while(stack.length){
  const [v,d]=stack.pop();
  if(++nodes>4096||d>16)invalid();
  if(typeof v==='string'&&v.length>2048||typeof v==='number'&&!Number.isFinite(v))invalid();
  if(v&&typeof v==='object'){
   if(!Array.isArray(v)&&![Object.prototype,null].includes(Object.getPrototypeOf(v)))invalid();
   for(const [k,x] of Object.entries(v)){
    if(['constructor','prototype','__proto__'].includes(k))invalid();
    stack.push([x,d+1]);
   }
  }
 }
}
function compile(input){
 safe(input);
 const parsed=schema.safeParse(input);if(!parsed.success)invalid();
 const workflow=parsed.data,parameters=workflow.inputs||[],cap=new Set(['page.read']),review=[];
 if(Object.keys(workflow.inputTypes||{}).some(k=>!parameters.includes(k)))invalid();
 if(new Set(parameters).size!==parameters.length)invalid();
 let operations=0,expanded=0,iterations=0,n=0;
 function visit(list,depth,mult,loop){
  if(depth>4)invalid();
  return list.map(raw=>{
   const result=step.safeParse(raw);if(!result.success)invalid();
   const s=result.data,a=s.action;
   if(++n>30||!loop&&['break','continue'].includes(a))invalid();
   expanded+=mult;
   const write=['click','clear','check','uncheck','focus','fill','select','scroll'].includes(a);
   if(write)cap.add('page.interact');
   if(a==='open'){
    let u;try{u=new URL(s.url);}catch{invalid();}
    if(depth!==1||raw!==list.at(-1)||u.origin!==workflow.origin||u.username||u.password||u.search||u.hash||u.href!==s.url)invalid();
    cap.add('browser.navigate');
   }
   if(a==='extract')cap.add('data.read');
   operations+=mult*(a==='while'?s.count:s.target&&write?2:1);
   const target=s.target?Object.entries(s.target).map(([k,v])=>['visible','enabled','pick','role'].includes(k)?k+'='+String(v).slice(0,40):k).join(', '):'';
   review.push(n+'. '+a+(s.url?' · end program at '+s.url:'')+(target?' by '+target:'')+(write?' · site input':'')+(s.count?' · up to '+s.count:'')+(s.kind?' · '+s.kind:'')+(s.property?' · '+s.property:'')+' × '+mult);
   if(s.steps){iterations+=mult*s.count;s.steps=visit(s.steps,depth+1,mult*s.count,true);}
   for(const k of ['then','otherwise'])if(s[k])s[k]=visit(s[k],depth+1,mult,loop);
   return s;
  });
 }
 workflow.steps=visit(workflow.steps,1,1,false);
 if(Buffer.byteLength(JSON.stringify(workflow))>65536)invalid();
 if(expanded>workflow.limits.steps||iterations>workflow.limits.iterations||operations>100)invalid();
 return {workflow,parameters,capabilities:[...cap].sort(),operationCount:operations,expanded,iterations,review};
}
function read(v,vars){
 if(Object.hasOwn(v,'literal'))return v.literal;
 if(v.join){
  const text=v.join.map(x=>typeof x==='string'?x:read(x,vars)).map(x=>{if(typeof x!=='string')invalid();return x;}).join('');
  if(text.length>512)invalid();return text;
 }
 if(!vars.has(v.from))invalid();
 const x=vars.get(v.from);
 if(!v.field)return x;
 if(!x||typeof x!=='object'||!Object.hasOwn(x,v.field))invalid();
 return x[v.field];
}
function compareValues(c,vars){
 const x=read(c.left,vars),y=read(c.right,vars);
 if(c.op==='eq'||c.op==='ne')return (x===y)===(c.op==='eq');
 if(['empty','nonempty'].includes(c.op))return (x===null||x===''||Array.isArray(x)&&!x.length)===(c.op==='empty');
 if(['contains','starts','ends'].includes(c.op)){
  if(typeof x!=='string'||typeof y!=='string')invalid();
  return c.op==='contains'?x.includes(y):c.op==='starts'?x.startsWith(y):x.endsWith(y);
 }
 if(typeof x!=='number'||typeof y!=='number')invalid();
 return {lt:x<y,le:x<=y,gt:x>y,ge:x>=y}[c.op];
}
module.exports={safe,compile,read,compareValues};
