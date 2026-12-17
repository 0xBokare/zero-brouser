'use strict';
// Read-only ASAR member inventory. Never execute or extract archive members.
// Chromium Pickle layout: size-pickle (8 bytes), header-pickle, then payload.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const MAX_HEADER=16*1024*1024,MAX_FILES=30000,MAX_BYTES=2*1024*1024*1024;
function readExact(fd,size,offset){const b=Buffer.alloc(size);let n=0;while(n<size){const got=fs.readSync(fd,b,n,size-n,offset+n);if(!got)throw Error('Truncated ASAR');n+=got;}return b;}
function hashRange(fd,start,size,manifest){const a=crypto.createHash('sha1'),b=crypto.createHash('sha256');let pos=0;const chunks=[];while(pos<size){const chunk=readExact(fd,Math.min(1024*1024,size-pos),start+pos);a.update(chunk);b.update(chunk);if(manifest)chunks.push(chunk);pos+=chunk.length;}const out={sha1:a.digest('hex'),sha256:b.digest('hex')};if(manifest){try{const p=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));if(typeof p.name==='string'&&typeof p.version==='string')out.packageMetadata={name:p.name.slice(0,256),version:p.version.slice(0,128),declaredLicense:typeof p.license==='string'?p.license.slice(0,512):'NOASSERTION'};}catch{out.packageMetadataError=true;}}return out;}
function insideUnpacked(root,parts,size,manifest){let p=root;for(let i=-1;i<parts.length;i++){if(i>=0)p=path.join(p,parts[i]);const s=fs.lstatSync(p);if(i<parts.length-1){if(!s.isDirectory())throw Error('Unsafe unpacked ASAR path');}else if(!s.isFile()||s.size!==size)throw Error('Unpacked ASAR size/type mismatch');}const fd=fs.openSync(p,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{return hashRange(fd,0,size,manifest);}finally{fs.closeSync(fd);}}
function inventoryAsar(file){const stat=fs.lstatSync(file);if(!stat.isFile()||stat.size<16||stat.size>MAX_BYTES)throw Error('Invalid ASAR file');const fd=fs.openSync(file,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);try{
 const first=readExact(fd,8,0),length=first.readUInt32LE(4);if(first.readUInt32LE(0)!==4||length<8||length>MAX_HEADER||length%4||8+length>stat.size)throw Error('Invalid ASAR header length');
 const h=readExact(fd,length,8),payload=h.readUInt32LE(0),jsonLength=h.readUInt32LE(4);if(payload!==length-4||jsonLength>payload-4||payload-4-jsonLength>3)throw Error('Invalid ASAR pickle');
 const header=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(h.subarray(8,8+jsonLength))),start=8+length,files=[],ranges=[];let bytes=0,nodes=0;
 const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
 function walk(map,parts){if(!plain(map)||parts.length>64)throw Error('Invalid ASAR directory');for(const name of Object.keys(map).sort()){
 if(++nodes>MAX_FILES||!name||name==='.'||name==='..'||/[\\/\x00-\x1f\x7f]/.test(name))throw Error('Unsafe or oversized ASAR tree');
 const item=map[name],next=[...parts,name],rel=next.join('/');if(!plain(item)||rel.length>4096)throw Error('Invalid ASAR entry');
 if(Object.hasOwn(item,'files')){if(Object.hasOwn(item,'size')||Object.hasOwn(item,'link'))throw Error('Conflicting ASAR entry');walk(item.files,next);continue;}
 if(Object.hasOwn(item,'link')){if(typeof item.link!=='string'||item.link.length>4096||path.posix.isAbsolute(item.link)||item.link.split('/').some(x=>x==='..'||x===''||x==='.')||/[\\\x00-\x1f\x7f]/.test(item.link))throw Error('Unsafe ASAR link');files.push({path:rel,type:'link',target:item.link});continue;}
 const size=item.size;if(!Number.isSafeInteger(size)||size<0||(bytes+=size)>MAX_BYTES)throw Error('Invalid ASAR size');const metadata=/(^|\/)package\.json$/.test(rel)&&size<=256*1024;let evidence;
 if(item.unpacked===true)evidence=insideUnpacked(file+'.unpacked',next,size,metadata);
 else{if(typeof item.offset!=='string'||! /^(0|[1-9]\d*)$/.test(item.offset))throw Error('Invalid ASAR offset');const offset=Number(item.offset);if(!Number.isSafeInteger(offset)||offset>stat.size-start||size>stat.size-start-offset)throw Error('ASAR payload outside archive');if(size)ranges.push([offset,offset+size,rel]);evidence=hashRange(fd,start+offset,size,metadata);}
 files.push({path:rel,type:'file',bytes:size,unpacked:item.unpacked===true,...evidence});
 }}
 walk(header.files,[]);ranges.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let sharedRanges=0;for(let i=1;i<ranges.length;i++){const a=ranges[i-1],b=ranges[i];if(a[0]===b[0]&&a[1]===b[1]){sharedRanges++;continue;}if(b[0]<a[1])throw Error('Partially overlapping ASAR entries: '+a[2]+' and '+b[2]);}
 return {schemaVersion:1,files:files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),totalMemberBytes:bytes,sharedRanges,limitations:'Member bytes and package.json declarations, not verified license conclusions. Links recorded without following. Bundled renderer code and static native libraries still need separate attribution.'};
 }finally{fs.closeSync(fd);}}
module.exports={inventoryAsar};
