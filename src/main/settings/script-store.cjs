'use strict';
const fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto'),{z}=require('zod');
const {validateDraft}=require('../../core/script-drafts.cjs');
const idSchema=z.string().uuid(),schema=z.array(z.strictObject({id:idSchema,script:z.unknown()})).max(50);
function createScriptStore(root){
 const file=path.join(root,'zero-scripts.json');
 function list(){
  try{if(fs.statSync(file).size>2_000_000)throw Error('Library size limit');const rows=schema.parse(JSON.parse(fs.readFileSync(file,'utf8')));
   if(new Set(rows.map(x=>x.id)).size!==rows.length)throw Error('Duplicate IDs');
   return rows.map(x=>({id:x.id,script:validateDraft(x.script)}));
  }catch(e){if(e.code==='ENOENT')return [];throw Error('Script library invalid; preserve and repair manually');}
 }
 function write(rows){
  if(rows.length>50)throw Error('Maximum 50 drafts');
  const data=JSON.stringify(rows,null,2)+'\n';if(Buffer.byteLength(data)>2_000_000)throw Error('Library size limit');
  fs.mkdirSync(root,{recursive:true,mode:0o700});const temp=file+'.'+randomUUID()+'.tmp';
  try{fs.writeFileSync(temp,data,{mode:0o600,flag:'wx'});fs.renameSync(temp,file);}finally{try{fs.unlinkSync(temp);}catch{}}
 }
 function get(id){idSchema.parse(id);const row=list().find(x=>x.id===id);if(!row)throw Error('Unknown script');return row.script;}
 return {list,get,summary:()=>list().map(({id,script})=>({id,name:script.name,origin:script.origin})),save(id,value){
  const script=validateDraft(value),rows=list();if(id!==null){idSchema.parse(id);if(!rows.some(x=>x.id===id))throw Error('Unknown script');}else id=randomUUID();
  const next=[...rows.filter(x=>x.id!==id),{id,script}];write(next);return {id,script};
 },remove(id){get(id);write(list().filter(x=>x.id!==id));return true;}};
}
module.exports={createScriptStore};
