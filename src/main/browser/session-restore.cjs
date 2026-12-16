'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto'),{z}=require('zod');
const LIMIT=10,MAX=32768;
// Conservatively exclude all non-root paths, queries and fragments rather than guessing which contain tokens.
function restoreURL(value){try{if(typeof value!=='string'||value.length>2048)return null;const u=new URL(value);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.pathname!=='/'||u.search||u.hash||value.includes('?')||value.includes('#'))return null;return u.href;}catch{return null;}}
const schema=z.strictObject({version:z.literal(1),tabs:z.array(z.string().refine(x=>restoreURL(x)===x)).min(1).max(LIMIT),active:z.number().int().nonnegative()}).refine(x=>x.active<x.tabs.length);
function makeRecord(tabs,active){const eligible=tabs.filter(t=>!t.private&&!t.retiring&&!t.crashed&&restoreURL(t.url)).slice(0,LIMIT);if(!eligible.length)return null;const index=eligible.findIndex(t=>t.id===active);return {version:1,tabs:eligible.map(t=>restoreURL(t.url)),active:Math.max(0,index)};}
function createSessionStore(root){const file=path.join(root,'zero-browser-session.json');
 function clear(){try{fs.unlinkSync(file);}catch(e){if(e.code!=='ENOENT')throw e;}}
 function consume(enabled){let result=null;try{const s=fs.lstatSync(file);if(enabled&&s.isFile()&&!s.isSymbolicLink()&&s.size<=MAX){const p=schema.safeParse(JSON.parse(fs.readFileSync(file,'utf8')));if(p.success)result=p.data;}}catch{}// Consume before any network access; a crash cannot loop restoration.
 clear();return result;}
 function save(enabled,tabs,active){clear();if(!enabled)return false;const record=makeRecord(tabs,active);if(!record)return false;const temporary=file+'.'+randomUUID()+'.tmp';try{fs.writeFileSync(temporary,JSON.stringify(record)+'\n',{mode:0o600,flag:'wx'});fs.renameSync(temporary,file);return true;}finally{try{fs.unlinkSync(temporary);}catch{}}}
 return {consume,save,clear};
}
module.exports={restoreURL,makeRecord,createSessionStore,schema,LIMIT};
