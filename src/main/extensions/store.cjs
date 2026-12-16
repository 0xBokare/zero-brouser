'use strict';
const fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto'),{z}=require('zod');
const {validate,digest,newer,compatible,appVersion}=require('../../core/extensions/manifest.cjs');
const {catalog}=require('../../core/extensions/catalog.cjs');
const {CommandError}=require('../../core/commands.cjs');
const fail=m=>{throw new CommandError('DENIED',m);};
const legacy=z.strictObject({manifest:z.unknown(),enabled:z.boolean(),source:z.enum(['bundled','local'])});
const rowSchema=legacy.extend({approvedDigest:z.string().regex(/^[a-f0-9]{64}$/),approvedPermissions:z.array(z.string()),compatibility:z.enum(['compatible','quarantined']),quarantineReason:z.string().nullable(),reviewRequired:z.boolean()});
const library=z.strictObject({schemaVersion:z.literal(1),rows:z.array(rowSchema).max(30)});
function createExtensionStore(root,{currentVersion=appVersion,getCatalog=catalog,io=fs}={}){
 const file=path.join(root,'zero-extensions.json'),backup=file+'.phase6.bak';
 function normalize(row){
  const m=validate(row.manifest);
  if(row.source==='local'&&m.id.startsWith('zero.'))throw Error('Reserved identity');
  const b=row.source==='bundled'?getCatalog().find(x=>x.id===m.id):null;
  const reason=row.approvedDigest!==digest(m)||JSON.stringify(row.approvedPermissions)!==JSON.stringify(m.permissions)?'Package definition or permissions changed':!compatible(m,currentVersion)?'Application version incompatible':row.source==='bundled'&&(!b||digest(b)!==digest(m))?'Bundled definition changed or unavailable':row.reviewRequired?(row.quarantineReason||'Fresh review required'):null;
  return {...row,manifest:m,enabled:reason?false:row.enabled,compatibility:reason?'quarantined':'compatible',quarantineReason:reason,reviewRequired:!!reason};
 }
 function validateRows(rows){if(new Set(rows.map(x=>x.manifest.id)).size!==rows.length)throw Error('Duplicate identity');return rows;}
 function syncDirectory(){if(process.platform==='win32')return;const fd=io.openSync(root,'r');try{io.fsyncSync(fd);}finally{io.closeSync(fd);}}
 function atomic(destination,data){io.mkdirSync(root,{recursive:true,mode:0o700});const temp=destination+'.'+randomUUID()+'.tmp';try{io.writeFileSync(temp,data,{mode:0o600,flag:'wx'});const fd=io.openSync(temp,'r');try{io.fsyncSync(fd);}finally{io.closeSync(fd);}io.renameSync(temp,destination);try{syncDirectory();}catch(e){throw new CommandError('INVALID_EXTENSION','Replacement committed but directory synchronization failed; inspect library before retrying');}}finally{try{io.unlinkSync(temp);}catch{}}}
 function write(rows){const value=library.parse({schemaVersion:1,rows:validateRows(rows)});const data=JSON.stringify(value,null,2)+'\n';if(Buffer.byteLength(data)>2_000_000)fail('Extension storage limit');atomic(file,data);}
 function list(){try{
  let raw;try{if(io.statSync(file).size>2_000_000)throw Error();raw=io.readFileSync(file);}catch(e){if(e.code==='ENOENT')return [];throw e;}
  const parsed=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)),migration=Array.isArray(parsed);
  const original=migration?z.array(legacy).max(30).parse(parsed).map(row=>{const m=validate(row.manifest);return {...row,manifest:m,approvedDigest:digest(m),approvedPermissions:m.permissions,compatibility:'compatible',quarantineReason:null,reviewRequired:false};}):library.parse(parsed).rows;
  const rows=validateRows(original.map(normalize));
  library.parse({schemaVersion:1,rows});
  if(migration){if(io.existsSync(backup)){if(io.statSync(backup).size>2_000_000||!Buffer.from(io.readFileSync(backup)).equals(Buffer.from(raw)))throw Error('Backup conflict');}else{atomic(backup,raw);}write(rows);}
  else if(JSON.stringify(original)!==JSON.stringify(rows))write(rows);
  return rows;
 }catch(e){if(e instanceof CommandError)throw e;throw new CommandError('INVALID_EXTENSION','Extension library invalid or migration failed; inspect library and backup before retrying');}}
 function get(id){const row=list().find(x=>x.manifest.id===id);if(!row)throw new CommandError('UNAVAILABLE','Extension not installed');return row;}
 function candidate(input,source,update=false){const m=validate(input),old=list().find(x=>x.manifest.id===m.id);
 if(!compatible(m,currentVersion))fail('Application version incompatible');
 if(source==='bundled'){const b=getCatalog().find(x=>x.id===m.id);if(!b||digest(b)!==digest(m))fail('Invalid bundled identity');}else if(source!=='local'||m.id.startsWith('zero.'))fail('Reserved bundled identity');
 if(update){if(!old||old.source!==source||(!old.reviewRequired&&!newer(m.version,old.manifest.version))||(old.reviewRequired&&newer(old.manifest.version,m.version)))fail('Update requires same installed identity and a newer version or quarantined definition review');}else if(old)fail('Extension ID already installed');
 return {manifest:m,source,previous:old?digest(old.manifest):null,previousVersion:old?.manifest.version||null,previousState:old?JSON.stringify(old):null,added:m.permissions.filter(c=>!old?.approvedPermissions.includes(c)),removed:old?.approvedPermissions.filter(c=>!m.permissions.includes(c))||[]};}
 function install(review){const fresh=candidate(review.manifest,review.source,review.previous!==null);if(fresh.previous!==review.previous||fresh.previousState!==review.previousState||digest(fresh.manifest)!==digest(review.manifest))fail('Installation review changed');
 const row={manifest:fresh.manifest,source:fresh.source,enabled:false,approvedDigest:digest(fresh.manifest),approvedPermissions:fresh.manifest.permissions,compatibility:'compatible',quarantineReason:null,reviewRequired:false};write([...list().filter(x=>x.manifest.id!==row.manifest.id),row]);return row;}
 return {list,get,candidate,install,setEnabled(id,enabled){const row=get(id);if(enabled&&row.reviewRequired)fail('Fresh package review required');row.enabled=enabled;write(list().map(x=>x.manifest.id===id?row:x));return row;},remove(id){get(id);write(list().filter(x=>x.manifest.id!==id));return {removed:true};}};
}
module.exports={createExtensionStore};
