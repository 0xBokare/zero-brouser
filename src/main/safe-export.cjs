'use strict';
const fs=require('node:fs'),fsp=require('node:fs/promises'),path=require('node:path'),{randomUUID}=require('node:crypto');
const {CommandError}=require('../core/commands.cjs');
const MAX_EXPORT=4*1024*1024;
function identity(file){try{const s=fs.lstatSync(file,{bigint:true});if(!s.isFile()||s.isSymbolicLink())throw new CommandError('DENIED','Export destination must be a regular file');return [s.dev,s.ino,s.size,s.mtimeNs,s.ctimeNs].join(':');}catch(e){if(e.code==='ENOENT')return null;throw e;}}
// Destination is exclusively supplied by the trusted native save dialog.
// Stage bytes in the same directory, never truncate the previous file, and
// recheck scope immediately before atomic publication. No promise of OS-level
// cancellation once rename is dispatched; directory tampering is outside scope.
async function safeExport(destination,payload,validate=()=>{}){
 if(typeof destination!=='string'||!path.isAbsolute(destination)||typeof payload!=='string'||Buffer.byteLength(payload)>MAX_EXPORT)throw new CommandError('LIMIT','Invalid or oversized export');
 validate();const previous=identity(destination),temporary=path.join(path.dirname(destination),'.zero-export-'+randomUUID()+'.tmp');
 let owned=false;
 try{const fd=await fsp.open(temporary,'wx',0o600);owned=true;try{await fd.writeFile(payload,'utf8');await fd.sync();}finally{await fd.close();}
  validate();if(identity(destination)!==previous)throw new CommandError('STALE','Export destination changed during write');
  fs.renameSync(temporary,destination);owned=false;
 }finally{if(owned)await fsp.unlink(temporary).catch(()=>{});}
}
module.exports={safeExport,MAX_EXPORT};
