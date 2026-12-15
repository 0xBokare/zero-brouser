'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {z}=require('zod');
const {validate,MAX_BYTES}=require('../../core/workflows.cjs');
const idSchema=z.string().uuid();
const metadata=z.strictObject({id:idSchema,workflow:z.unknown()});
const librarySchema=z.array(metadata).max(50);
function createWorkflowStore(root){
 const file=path.join(root,'zero-workflows.json');
 function read(){
  try{
   if(fs.statSync(file).size>2_000_000)throw Error('Workflow library too large');
   const list=librarySchema.parse(JSON.parse(fs.readFileSync(file,'utf8')));
   if(new Set(list.map(x=>x.id)).size!==list.length)throw Error('Duplicate workflow IDs');
   return list.map(x=>({id:x.id,workflow:validate(x.workflow)}));
  }catch(e){if(e.code==='ENOENT')return [];throw Error('Workflow library is invalid; preserve it and repair manually');}
 }
 function write(rows){
  if(rows.length>50)throw Error('Workflow library limit reached');
  const data=JSON.stringify(rows,null,2)+'\n';if(Buffer.byteLength(data)>2_000_000)throw Error('Workflow library size limit reached');
  fs.mkdirSync(root,{recursive:true,mode:0o700});const tmp=file+'.'+randomUUID()+'.tmp';
  try{fs.writeFileSync(tmp,data,{mode:0o600,flag:'wx'});fs.renameSync(tmp,file);}finally{try{fs.unlinkSync(tmp);}catch{}}
 }
 function get(id){idSchema.parse(id);const row=read().find(x=>x.id===id);if(!row)throw Error('Unknown workflow');return row.workflow;}
 return {list:()=>read(),get,summary:()=>read().map(x=>({id:x.id,name:x.workflow.name,origin:x.workflow.origin,steps:x.workflow.steps.length})),
  save(id,input){const workflow=validate(input),rows=read();if(id!==null){idSchema.parse(id);if(!rows.some(x=>x.id===id))throw Error('Unknown workflow');}else id=randomUUID();
   const next=[...rows.filter(x=>x.id!==id),{id,workflow}];write(next);return {id,workflow};},
  remove(id){get(id);write(read().filter(x=>x.id!==id));return true;}
 };
}
module.exports={createWorkflowStore};
