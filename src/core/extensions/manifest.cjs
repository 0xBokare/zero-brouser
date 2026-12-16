'use strict';
const {z}=require('zod');
const {createHash}=require('node:crypto');
const {CommandError}=require('../commands.cjs');
const MAX_PACKAGE=65536,MAX_OPERATIONS=12,DEADLINE=30000;
const id=z.string().regex(/^[a-z][a-z0-9-]{0,31}(\.[a-z][a-z0-9-]{0,31}){1,3}$/);
const version=z.string().regex(/^(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})$/);
const text=n=>z.string().min(1).max(n).refine(s=>! /[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(s));
const column=z.string().regex(/^[a-zA-Z0-9_ -]{1,80}$/).refine(s=>!['constructor','prototype','__proto__'].includes(s));
const caps=['page.read','data.read','data.export','network.read','security.read'];
const operation=z.discriminatedUnion('action',[
 ...['pageInfo','scan','extractTable','extractLinks','deduplicate','preview','networkSummary','headers','forms','storage','transport','cookies'].map(action=>z.strictObject({action:z.literal(action)})),
 z.strictObject({action:z.literal('filter'),column,value:text(200)}),
 z.strictObject({action:z.literal('sort'),column,direction:z.enum(['asc','desc'])})
]);
const commands={
 pageInfo:['page info',[],'page.read'],scan:['page scan',['200'],'page.read'],
 extractTable:['extract table',[],'data.read'],extractLinks:['extract links',[],'data.read'],
 deduplicate:['data deduplicate',[],'data.read'],preview:['data preview',['0','20'],'data.read'],
 networkSummary:['network summary',[],'network.read'],headers:['security headers',[],'security.read'],
 forms:['security forms',[],'security.read'],storage:['security storage',[],'security.read'],
 transport:['security transport',[],'security.read'],cookies:['security cookies',[],'security.read']
};
function operations(s){
 const fixed=Object.hasOwn(commands,s.action)?commands[s.action]:null;
 if(fixed)return [{name:fixed[0],args:[...fixed[1]],cap:fixed[2]}];
 if(s.action==='filter')return [{name:'data filter',args:[s.column,s.value],cap:'data.read'}];
 if(s.action==='sort')return [{name:'data sort',args:[s.column,s.direction],cap:'data.read'}];
 throw new CommandError('INVALID_EXTENSION','Unsupported operation');
}
const schema=z.strictObject({
 manifestVersion:z.literal(1),id,name:text(100),version,description:text(500),author:text(100),
 category:z.enum(['data','security','network','developer']),appVersion:z.literal('0.0.1'),
 permissions:z.array(z.enum(caps)).min(1).max(caps.length).refine(p=>new Set(p).size===p.length),
 entry:z.strictObject({type:z.literal('declarative'),steps:z.array(operation).min(1).max(MAX_OPERATIONS)})
});
// The v1 schema is frozen for canonical serialization and legacy validation.
const appVersion=require('../../../package.json').version;
const stable=String.raw`(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})`;
// Absolute end assertion rejects trailing newlines as well as whitespace.
const exact=new RegExp('^'+stable+'(?:-(?:alpha|beta|rc)\\.(?:0|[1-9]\\d{0,5}))?(?![\\s\\S])');
const interval=new RegExp('^>=('+stable+') <('+stable+')(?![\\s\\S])');
function compare(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;}
function validRange(range){if(typeof range!=='string'||range.length>80)return false;if(exact.test(range))return true;const m=interval.exec(range);return !!m&&compare(m[1],m[2])<0;}
function compatible(m,current=appVersion){if(typeof current!=='string'||!exact.test(current))return false;const range=m.appVersion;if(!validRange(range))return false;if(exact.test(range))return range===current;const bounds=interval.exec(range);return !current.includes('-')&&compare(current,bounds[1])>=0&&compare(current,bounds[2])<0;}
const schema2=schema.extend({manifestVersion:z.literal(2),appVersion:z.string().refine(validRange)});
function validate(input){
 let json;try{json=JSON.stringify(input);}catch{}
 if(typeof json!=='string'||Buffer.byteLength(json)>MAX_PACKAGE)throw new CommandError('INVALID_EXTENSION','Package must be JSON within 64 KiB');
 const p=(input?.manifestVersion===2?schema2:schema).safeParse(input);if(!p.success)throw new CommandError('INVALID_EXTENSION','Invalid manifest at '+p.error.issues[0].path.join('.'));
 const m=p.data,needed=new Set(m.entry.steps.flatMap(operations).map(o=>o.cap));
 let dataset=false;for(const s of m.entry.steps){if(['extractTable','extractLinks'].includes(s.action))dataset=true;else if(['deduplicate','preview','filter','sort'].includes(s.action)&&!dataset)throw new CommandError('INVALID_EXTENSION','Extract within this extension before dataset operations');}
 if([...needed].some(c=>!m.permissions.includes(c))||m.permissions.some(c=>!needed.has(c)&&c!=='data.export')||m.permissions.includes('data.export')&&!dataset)
  throw new CommandError('INVALID_EXTENSION','Declared permissions must match operations; export requires extraction');
 return m;
}
const digest=m=>createHash('sha256').update(JSON.stringify(validate(m))).digest('hex');
function newer(a,b){const x=a.split('.').map(Number),y=b.split('.').map(Number);for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]>y[i];return false;}
function plan(m,origin){m=validate(m);return {workflow:{name:m.name+' v'+m.version,origin,steps:m.entry.steps},capabilities:m.permissions.filter(c=>c!=='data.export'),operationCount:m.entry.steps.length};}
module.exports={appVersion,validRange,compatible,validate,digest,newer,plan,operations,MAX_PACKAGE,MAX_OPERATIONS,DEADLINE,caps};
