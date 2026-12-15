'use strict';
const {z}=require('zod');
const {Script}=require('node:vm');
const {CommandError}=require('./commands.cjs');
const MAX_SCRIPT_BYTES=32768;
const definition=z.strictObject({
 version:z.literal(1),
 name:z.string().min(1).max(100).refine(s=>!/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/u.test(s)),
 origin:z.string().max(512).refine(s=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&u.origin===s;}catch{return false;}}),
 source:z.string().min(1).max(MAX_SCRIPT_BYTES).refine(s=>Buffer.byteLength(s)<=MAX_SCRIPT_BYTES&&!/[\x00\u202a-\u202e\u2066-\u2069]/u.test(s))
});
function validateDraft(value){
 const parsed=definition.safeParse(value);
 if(!parsed.success)throw new CommandError('INVALID_SCRIPT','Invalid draft at '+parsed.error.issues[0].path.join('.'));
 return parsed.data;
}
// Compile-only syntax diagnostics. Never call runInContext/runInThisContext,
// never create a guest context, never invoke the compiled artifact.
function syntaxCheck(value){
 const draft=validateDraft(value);
 try{new Script('(async function zeroDraft(){\n'+draft.source+'\n})',{filename:'zero-draft.js',lineOffset:-1,displayErrors:false});return {valid:true,executionEnabled:false};}
 catch(error){
  const line=Number(/zero-draft\.js:(\d+)/.exec(String(error.stack||''))?.[1]);
  return {valid:false,executionEnabled:false,message:'JavaScript syntax error',...(Number.isSafeInteger(line)&&line>0?{line}: {})};
 }
}
module.exports={validateDraft,syntaxCheck,MAX_SCRIPT_BYTES};
