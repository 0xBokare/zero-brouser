'use strict';
const fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto'),{z}=require('zod');
const {validate,digest,newer}=require('../../core/extensions/manifest.cjs');
const {catalog}=require('../../core/extensions/catalog.cjs');
const {CommandError}=require('../../core/commands.cjs');
const fail=m=>{throw new CommandError('DENIED',m);};
const rowSchema=z.strictObject({manifest:z.unknown(),enabled:z.boolean(),source:z.enum(['bundled','local'])});
function createExtensionStore(root){
 const file=path.join(root,'zero-extensions.json');
 function list(){try{if(fs.statSync(file).size>2_000_000)throw Error();const rows=z.array(rowSchema).max(30).parse(JSON.parse(fs.readFileSync(file,'utf8'))).map(x=>({...x,manifest:validate(x.manifest)}));
 if(new Set(rows.map(x=>x.manifest.id)).size!==rows.length)throw Error();
 for(const row of rows){if(row.source==='bundled'){const b=catalog().find(m=>m.id===row.manifest.id);if(!b||digest(b)!==digest(row.manifest))throw Error();}else if(row.manifest.id.startsWith('zero.'))throw Error();}
 return rows;}catch(e){if(e.code==='ENOENT')return [];throw new CommandError('INVALID_EXTENSION','Extension library invalid; preserve it and repair manually');}}
 function write(rows){const data=JSON.stringify(rows,null,2)+'\n';if(rows.length>30||Buffer.byteLength(data)>2_000_000)fail('Extension storage limit');fs.mkdirSync(root,{recursive:true,mode:0o700});const temp=file+'.'+randomUUID()+'.tmp';try{fs.writeFileSync(temp,data,{mode:0o600,flag:'wx'});fs.renameSync(temp,file);}finally{try{fs.unlinkSync(temp);}catch{}}}
 function get(id){const row=list().find(x=>x.manifest.id===id);if(!row)throw new CommandError('UNAVAILABLE','Extension not installed');return row;}
 function candidate(input,source,update=false){const m=validate(input),old=list().find(x=>x.manifest.id===m.id);
 if(source==='bundled'){const b=catalog().find(x=>x.id===m.id);if(!b||digest(b)!==digest(m))fail('Invalid bundled identity');}else if(m.id.startsWith('zero.'))fail('Reserved bundled identity');
 if(update){if(!old||old.source!==source||!newer(m.version,old.manifest.version))fail('Update requires same installed identity and a newer version');}else if(old)fail('Extension ID already installed');
 return {manifest:m,source,previous:old?digest(old.manifest):null,previousVersion:old?.manifest.version||null,added:m.permissions.filter(c=>!old?.manifest.permissions.includes(c)),removed:old?.manifest.permissions.filter(c=>!m.permissions.includes(c))||[]};}
 function install(review){const fresh=candidate(review.manifest,review.source,review.previous!==null);if(fresh.previous!==review.previous||digest(fresh.manifest)!==digest(review.manifest))fail('Installation review changed');
 const row={manifest:fresh.manifest,source:fresh.source,enabled:false};write([...list().filter(x=>x.manifest.id!==row.manifest.id),row]);return row;}
 return {list,get,candidate,install,setEnabled(id,enabled){const row=get(id);row.enabled=enabled;write(list().map(x=>x.manifest.id===id?row:x));return row;},remove(id){get(id);write(list().filter(x=>x.manifest.id!==id));return {removed:true};}};
}
module.exports={createExtensionStore};
