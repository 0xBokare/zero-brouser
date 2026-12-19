'use strict';
const {z}=require('zod');
const limits=Object.freeze({frame:32768,response:262144,connections:8,clients:4,pairMs:60000,approvalMs:60000,sessionMs:300000,requests:128,rate:20,mutations:12,waitMs:10000});
const capabilities=['metadata','discover','extract','interact','navigate','events','dom','styles','accessibility','highlight'];
const id=z.string().regex(/^[A-Za-z0-9_-]{1,64}$/),secret=z.string().regex(/^[a-f0-9]{64}$/),cap=z.enum(capabilities),label=z.string().regex(/^[A-Za-z0-9 ._()-]{1,64}$/);
const hello=z.strictObject({version:z.literal(1),id,method:z.literal('session.connect'),params:z.strictObject({instance:id,pair:secret,label,capabilities:z.array(cap).min(1).max(10).refine(x=>new Set(x).size===x.length)})});
const request=z.strictObject({version:z.literal(1),id,instance:id,session:id,token:secret,method:z.string().min(1).max(80),params:z.record(z.string(),z.unknown())});
const empty=z.strictObject({}),ref=z.string().regex(/^@[a-f0-9]{16}-[a-z0-9]{1,20}$/),bounded=z.string().max(256),waitTarget=z.string().min(1).max(256),ms=z.number().int().min(100).max(limits.waitMs).default(3000);
const methods=Object.create(null);
function add(name,capability,params=empty,command=null,args=()=>[],kind='read'){methods[name]=Object.freeze({capability,params,command,args,kind});}
for(const name of ['protocol.info','session.info','session.capabilities','session.disconnect'])add(name,null);
add('request.cancel',null,z.strictObject({id}));
for(const name of ['browser.version','tab.listAuthorized','tab.info','page.title','page.url','page.info'])add(name,'metadata');
add('page.scan','discover',z.strictObject({limit:z.number().int().min(1).max(100).default(50)}),'page scan',p=>[String(p.limit)]);
add('element.list','discover',z.strictObject({offset:z.number().int().min(0).max(100).default(0),limit:z.number().int().min(1).max(100).default(50)}));
add('element.find','discover',z.strictObject({name:z.string().min(1).max(200),role:z.string().max(64).optional()}));
for(const name of ['element.info','element.exists'])add(name,'discover',z.strictObject({ref}));
for(const [name,cmd] of Object.entries({click:'click',doubleClick:'double-click',clear:'clear',focus:'focus',hover:'hover',check:'check',uncheck:'uncheck',highlight:'element highlight'}))add('element.'+name,'interact',z.strictObject({ref}),cmd,p=>[p.ref],'mutation');
for(const [name,cmd] of Object.entries({fill:'fill',select:'select',press:'press'}))add('element.'+name,'interact',z.strictObject({ref,value:bounded}),cmd,p=>[p.ref,p.value],'mutation');
add('page.scroll','interact',z.strictObject({direction:z.enum(['up','down','top','bottom'])}),p=>'scroll '+p.direction,()=>[],'mutation');
add('page.navigate','navigate',z.strictObject({url:z.string().min(1).max(2048)}),'open',p=>[p.url],'navigation');
add('page.reload','navigate',empty,'reload',()=>[],'navigation');
for(const name of ['visible','hidden','exists','enabled'])add('wait.'+name,'discover',z.strictObject({ref,timeoutMs:ms}),'wait '+name,p=>[p.ref,String(p.timeoutMs)]);
add('wait.text','extract',z.strictObject({text:waitTarget,timeoutMs:ms}),'wait text',p=>[p.text,String(p.timeoutMs)]);
for(const [name,kind] of Object.entries({extractText:'text',extractLinks:'links',extractImages:'images',extractTable:'table'}))add('data.'+name,'extract',empty,'extract '+kind);
add('workflow.support','metadata');
add('dom.support','metadata');
add('dom.data','extract',z.strictObject({ref:z.string().min(1).max(64),offset:z.int().min(0).max(499).optional()}));
const inspection=require('../inspection.cjs');
add('dom.read','dom',inspection.params.extend({op:z.enum(['inspect','find','search','parent','children','siblings','ancestors','selector','html','tables','forms','links','lists'])}));
for(const [op,grant] of [['style','styles'],['accessibility','accessibility'],['highlight','highlight']])add('dom.'+op,grant,z.strictObject({ref:z.string().min(1).max(64)}));
const saved=z.strictObject({workflowId:z.string().uuid()});
add('workflow.validate','interact',saved);
add('workflow.run','interact',saved,null,()=>[],'mutation');
for(const op of ['pause','resume','status'])add('workflow.'+op,'interact',z.strictObject({id}));
add('events.subscribe','events');add('events.unsubscribe','events');
const messages={INVALID_REQUEST:'Invalid request',UNSUPPORTED_VERSION:'Unsupported protocol version',UNSUPPORTED_METHOD:'Unsupported method',AUTHENTICATION_REQUIRED:'Pairing required',AUTHENTICATION_FAILED:'Pairing or session credentials invalid',SESSION_EXPIRED:'Session expired',SESSION_REVOKED:'Session revoked',SESSION_DISCONNECTED:'Session disconnected',CAPABILITY_DENIED:'Capability not granted',TARGET_NOT_AUTHORIZED:'Target is not authorized or visible',PRIVATE_TAB_DENIED:'Private tabs are excluded',DOCUMENT_CHANGED:'Document changed; pair again',ORIGIN_CHANGED:'Origin changed; pair again',STALE_ELEMENT:'Element reference is stale or not issued to this session',ELEMENT_NOT_FOUND:'Element not found',ELEMENT_NOT_INTERACTABLE:'Element unavailable or effect unverified',USER_DENIED:'User denied the operation',OPERATION_BUSY:'Target or connection busy',OPERATION_CANCELLED:'Operation cancelled; prior dispatched effects may remain',OPERATION_TIMEOUT:'Operation deadline reached; prior dispatched effects may remain',RATE_LIMITED:'Protocol limit reached',PAYLOAD_TOO_LARGE:'Payload exceeds protocol limit',BROWSER_UNAVAILABLE:'Browser target unavailable',INTERNAL_ERROR:'Operation failed'};
class ProtocolError extends Error{constructor(code){super(messages[code]||messages.INTERNAL_ERROR);this.code=Object.hasOwn(messages,code)?code:'INTERNAL_ERROR';}}
function error(code){return new ProtocolError(code);}
function publicError(e){const code=e instanceof ProtocolError?e.code:({STALE:'STALE_ELEMENT',DENIED:'USER_DENIED',BUSY:'OPERATION_BUSY',CANCELLED:'OPERATION_CANCELLED',TIMEOUT:'OPERATION_TIMEOUT',UNAVAILABLE:'ELEMENT_NOT_INTERACTABLE',EFFECT_UNVERIFIED:'ELEMENT_NOT_INTERACTABLE',AMBIGUOUS:'ELEMENT_NOT_FOUND',DISCOVERY_LIMIT:'RATE_LIMITED',INVALID_ARGUMENTS:'INVALID_REQUEST',RECOVERY_BLOCKED:'BROWSER_UNAVAILABLE'})[e?.code]||'INTERNAL_ERROR';return Object.hasOwn(messages,code)?{code,message:messages[code]}:{code:'INTERNAL_ERROR',message:messages.INTERNAL_ERROR};}
module.exports={limits,capabilities,hello,request,methods,error,publicError,id,secret,messages};
