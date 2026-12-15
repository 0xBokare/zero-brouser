'use strict';
// Future host-call contract only. No runtime, IPC or executor is exposed here.
const {z}=require('zod');
const {plan}=require('./workflows.cjs');
const {CommandError}=require('./commands.cjs');
const envelope=z.strictObject({version:z.literal(1),method:z.string().max(80),args:z.array(z.unknown()).max(3)});
const methods={
 'zero.browser.open':{arity:1,step:([url])=>({action:'open',url})},
 'zero.page.scan':{arity:0,step:()=>({action:'scan'})},
 'zero.page.waitVisible':{arity:1,step:([target])=>({action:'waitVisible',target})},
 'zero.page.fill':{arity:2,step:([target,value])=>({action:'fill',target,value})},
 'zero.page.click':{arity:1,step:([target])=>({action:'click',target})},
 'zero.page.waitForText':{arity:1,step:([value])=>({action:'waitText',value})},
 'zero.data.extract':{arity:1,step:([kind])=>({action:'extract',kind})}
};
function validateHostCall(input,scope){
 let bytes;try{bytes=Buffer.byteLength(JSON.stringify(input));}catch{throw new CommandError('INVALID_ARGUMENTS','Malformed host call');}
 if(bytes>4096)throw new CommandError('LIMIT','Host message too large');
 const parsed=envelope.safeParse(input);
 if(!parsed.success)throw new CommandError('INVALID_ARGUMENTS','Malformed host call');
 const {method,args}=parsed.data;
 if(!Object.hasOwn(methods,method))throw new CommandError('DENIED','Unsupported host method');
 const spec=methods[method];if(args.length!==spec.arity)throw new CommandError('INVALID_ARGUMENTS','Wrong host argument count');
 const p=plan({version:1,name:'Host call',origin:scope.origin,steps:[spec.step(args)]});
 if(!Array.isArray(scope.capabilities)||!p.capabilities.every(c=>scope.capabilities.includes(c)))throw new CommandError('DENIED','Host capability denied');
 return p;
}
module.exports={validateHostCall};
