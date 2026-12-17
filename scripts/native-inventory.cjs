'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),cp=require('node:child_process');
const {runtime,electron}=require('./linux-build-inputs.json');
const sha256=async file=>{const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(file))h.update(chunk);return h.digest('hex');};
function kind(rel){if(/(^|\/)(licen[cs]es?|notice|copyright|copying|third_party_notices)([._-]|$)/i.test(rel))return 'license-notice';if(/\.so(?:\.|$)/.test(rel))return 'native-library';if(rel.endsWith('.asar'))return 'application-archive';if(rel==='zero-brouser'||rel==='chrome-sandbox'||rel==='chrome_crashpad_handler'||rel==='AppRun')return 'executable';if(/\.(pak|bin|dat|json|png|desktop)$/.test(rel))return 'resource';return 'other';}
async function fileEvidence(file){
 const a=crypto.createHash('sha1'),b=crypto.createHash('sha256');let elf=false,first=true;
 for await(const chunk of fs.createReadStream(file)){if(first){elf=chunk.length>=4&&chunk.subarray(0,4).equals(Buffer.from([0x7f,0x45,0x4c,0x46]));first=false;}a.update(chunk);b.update(chunk);}
 const evidence={sha1:a.digest('hex'),sha256:b.digest('hex')};
 if(elf){
  // Inspect ELF metadata without loading or executing distributed libraries.
  const out=cp.execFileSync('readelf',['-h','-d','-n',file],{encoding:'utf8',timeout:10000,maxBuffer:8*1024*1024,env:{...process.env,LC_ALL:'C'}});
  evidence.elf={machine:out.match(/Machine:\s*([^\n]+)/)?.[1]?.trim()||null,soname:out.match(/\(SONAME\).*?\[([^\]]+)\]/)?.[1]||null,needed:[...out.matchAll(/\(NEEDED\).*?\[([^\]]+)\]/g)].map(m=>m[1]).sort(),buildId:out.match(/Build ID:\s*([a-f0-9]+)/i)?.[1]||null};
 }
 return evidence;
}
async function scanExtracted(root){
 const files=[];let totalBytes=0;
 async function visit(dir){
  for(const name of fs.readdirSync(dir).sort()){
   const full=path.join(dir,name),rel=path.relative(root,full).split(path.sep).join('/'),stat=fs.lstatSync(full);
   if(stat.isSymbolicLink()){files.push({path:rel,type:'symlink',target:fs.readlinkSync(full)});}
   else if(stat.isDirectory()){await visit(full);}
   else if(stat.isFile()){totalBytes+=stat.size;files.push({path:rel,type:'file',kind:kind(rel),bytes:stat.size,...await fileEvidence(full)});}
   else throw Error('Unexpected AppImage entry type: '+rel);
   if(files.length>20000||totalBytes>2*1024*1024*1024)throw Error('AppImage inventory exceeds bounds');
  }
 }
 if(!fs.lstatSync(root).isDirectory())throw Error('Expected extracted directory');
 await visit(root);
 return {files:files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0),totalBytes};
}
async function inventoryAppImage(image,expectedOffset=null){
 // Execute the extraction flag only on the freshly built candidate, never arbitrary downloads.
 const stat=fs.lstatSync(image);if(!stat.isFile()||stat.size>2*1024*1024*1024)throw Error('Invalid candidate');
 const offset=expectedOffset===null?Number(cp.execFileSync(image,['--appimage-offset'],{encoding:'utf8',timeout:10000}).trim()):expectedOffset;
 if(!Number.isSafeInteger(offset)||offset<=0||offset>16*1024*1024||offset>=stat.size)throw Error('Invalid runtime prefix length');
 const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(image,{start:0,end:offset-1}))h.update(chunk);
 const prefix=h.digest('hex');if(prefix!==runtime.sha256)throw Error('AppImage runtime digest mismatch');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'owl-native-inventory-'));
 try{
  cp.execFileSync('unsquashfs',['-o',String(offset),'-d',path.join(temp,'root'),image],{timeout:120000,stdio:'ignore'});
  const result=await scanExtracted(path.join(temp,'root'));
  for(const required of ['zero-brouser','chrome-sandbox','resources/app.asar','AppRun'])if(!result.files.some(f=>f.path===required&&f.type==='file'))throw Error('Missing distributed component: '+required);
  const archive=require('./asar-inventory.cjs').inventoryAsar(path.join(temp,'root','resources/app.asar'));
  return {schemaVersion:1,archive,artifactSha256:await sha256(image),runtime:{tag:runtime.tag,source:runtime.url,sha256:prefix,bytes:offset,license:'NOASSERTION'},electronArchive:{version:electron.version,source:electron.url,sha256:electron.sha256},...result,limitations:'Actual extracted file hashes, ELF build identifiers, SONAME/NEEDED entries and symlink targets; app.asar hashed as a container and bounded read-only member inventory. Host dependencies and static bundled component versions/licenses remain unasserted.'};
 }finally{fs.rmSync(temp,{recursive:true,force:true});}
}
module.exports={scanExtracted,inventoryAppImage,kind};
