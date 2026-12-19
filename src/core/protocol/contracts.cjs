'use strict';
// The runtime validates these same contracts before emitting public responses.
const {z}=require('zod');
const {id,secret,limits,capabilities,methods,messages}=require('./schemas.cjs');
const obj=z.strictObject, int=z.number().int().nonnegative(),num=z.number().finite(),bool=z.boolean(),str=z.string();
const code=z.enum(Object.keys(messages)),cap=z.enum(capabilities),method=z.enum(Object.keys(methods));
const target=obj({tabId:int,documentId:id,origin:str.max(2048)}),meta=target.extend({title:str.max(512)}),row=obj({ref:str.regex(/^@[a-f0-9]{16}-[a-z0-9]{1,20}$/),tag:str.max(32),role:str.max(64),name:str.max(200),visible:bool,enabled:bool,frame:z.literal('main'),generation:int});
const quota=obj({requestsRemaining:int,mutationsRemaining:int}),session=obj({id,label:str.max(64),target,capabilities:z.array(cap).max(10),expires:int,operation:obj({id,method}).nullable(),quota});
const connect=session.extend({session:id,token:secret,instance:id});
const error=obj({code,message:str.max(256)});
const dispatched=verified=>obj({dispatched:z.literal(true),verified});
const mutations={click:dispatched(z.null()),doubleClick:dispatched(z.null()),hover:dispatched(z.null()),press:dispatched(z.null()),fill:dispatched(z.literal('field-value')),clear:dispatched(z.literal('field-value')),select:dispatched(z.literal('selection')),focus:z.literal('Focused'),highlight:z.literal('Highlighted'),check:z.union([dispatched(z.literal('checkbox-state')),z.literal('Already in desired state')]),uncheck:z.union([dispatched(z.literal('checkbox-state')),z.literal('Already in desired state')])};
const nav=obj({dispatched:z.literal(true),authorizationEnds:z.literal(true),verified:z.null()});
const wait=obj({condition:z.enum(['visible','hidden','exists','enabled']),matched:z.literal(true),elapsedMs:int});
const results=Object.create(null);
results['workflow.support']=obj({version:z.literal(2),maxOperations:z.literal(12)});
results['dom.support']=obj({version:z.literal(1),pageSize:z.literal(20)});
results['dom.data']=require('../inspection.cjs').dataResponse;
for(const op of ['read','style','accessibility','highlight'])results['dom.'+op]=require('../inspection.cjs').response;
results['workflow.validate']=obj({operations:int,deadlineMs:int});
results['workflow.run']=obj({completedSteps:int,operations:int});
for(const action of ['pause','resume','status'])results['workflow.'+action]=obj({status:str.max(32),step:int});
Object.assign(results,{'protocol.info':obj({version:z.literal(1),instance:id,limits:obj(Object.fromEntries(Object.keys(limits).map(k=>[k,int])))}),'session.info':session,'session.capabilities':z.array(cap).max(10),'session.disconnect':obj({disconnected:z.literal(true)}),'request.cancel':obj({requested:bool,priorEffectsMayRemain:bool}),'browser.version':obj({version:str.max(64)}),'tab.listAuthorized':z.array(meta).length(1),'tab.info':meta,'page.title':obj({title:str.max(512)}),'page.url':obj({url:str.max(2048)}),'page.info':meta,'page.scan':obj({elements:z.array(row).max(100),generation:int,possiblyTruncated:bool}),'element.list':obj({elements:z.array(row).max(100)}),'element.find':obj({elements:z.array(row).max(100)}),'element.info':row,'element.exists':obj({exists:z.literal(true)}),'page.scroll':obj({before:num,after:num,max:num}),'page.navigate':nav,'page.reload':nav,'wait.text':obj({matched:z.literal(true),elapsedMs:int}),'data.extractText':str.max(100000),'data.extractLinks':z.array(obj({text:str.max(512),href:str.max(2048)})).max(500),'data.extractImages':z.array(obj({alt:str.max(512),width:int,height:int})).max(500),'data.extractTable':z.array(z.array(z.array(str.max(1000)).max(20)).max(200)).max(20),'events.subscribe':obj({subscribed:z.literal(true)}),'events.unsubscribe':obj({subscribed:z.literal(false)})});
for(const name of Object.keys(methods)){if(methods[name].kind==='mutation'&&name.startsWith('element.'))results[name]=mutations[name.slice(8)];if(name.startsWith('wait.')&&name!=='wait.text')results[name]=wait.extend({condition:z.literal(name.slice(5))});if(!results[name])throw Error('Missing result contract '+name);}
const events=Object.freeze({'tab.closed':obj({}),'page.navigationStarted':obj({}),'page.documentChanged':obj({}),'page.loaded':obj({}),'page.crashed':obj({}),'operation.started':obj({id,method}),'operation.completed':obj({id}),'operation.failed':obj({id,code}),'operation.cancelled':obj({id,code}),'session.expired':obj({reason:code}),'session.revoked':obj({reason:code}),'session.ended':obj({reason:code})});
const response=obj({version:z.literal(1),id,result:z.unknown()}).refine(v=>Object.hasOwn(v,'result')&&v.result!==undefined);
const failure=obj({version:z.literal(1),id:id.nullable(),error});
const event=z.discriminatedUnion('event',Object.entries(events).map(([name,data])=>obj({version:z.literal(1),event:z.literal(name),sequence:int.min(1),data})));
module.exports={connect,results,events,response,failure,event,error,code};
