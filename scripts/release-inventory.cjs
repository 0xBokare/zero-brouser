'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),os=require('node:os');
const root=path.resolve(__dirname,'..');
const sha=/^[a-f0-9]{64}$/,revision=/^[a-f0-9]{40}$/;
const json=x=>JSON.stringify(x,null,2)+'\n';
const metadataFiles=['build-information.json','npm-audit.json','release-manifest.json','release-notes.md','runtime-inventory.json','sbom.spdx.json'];
async function inventorySums(dir,filename){const names=[filename,...metadataFiles].sort(),lines=[];for(const name of names){const file=path.join(dir,name);if(!fs.lstatSync(file).isFile())throw Error('Missing inventory '+name);lines.push(await checksum(file)+'  '+name);}return lines.join('\n')+'\n';}
async function checksum(file){const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(file))h.update(chunk);return h.digest('hex');}
function validName(name){return typeof name==='string'&&/^(?:0xOwl|0xBrowser|Zero-Brouser)-[0-9]+\.[0-9]+\.[0-9]+(?:-[a-z0-9.]+)?-linux-x64\.AppImage$/.test(name);}
function validateManifest(m){if(m?.schemaVersion!==1||!revision.test(m.sourceRevision)||!revision.test(m.buildRevision)||!Number.isFinite(Date.parse(m.builtAt))||m.architecture!=='x64'||m.platform!=='linux'||m.signing!=='unsigned'||!m.environment||!m.versions||!Array.isArray(m.artifacts)||m.artifacts.length!==1)throw Error('Invalid release manifest');const a=m.artifacts[0],prefix=m.productName===undefined?'Zero-Brouser':['0xOwl','0xBrowser'].includes(m.productName)?m.productName:null;if(!prefix||!validName(a.filename)||a.filename!==prefix+'-'+m.version+'-linux-x64.AppImage'||!sha.test(a.sha256)||!Number.isSafeInteger(a.bytes)||a.bytes<1)throw Error('Invalid artifact entry');return m;}
async function verify(dir){const m=validateManifest(JSON.parse(fs.readFileSync(path.join(dir,'release-manifest.json')))),a=m.artifacts[0];const f=path.join(dir,a.filename),s=fs.lstatSync(f);if(!s.isFile()||s.size!==a.bytes||await checksum(f)!==a.sha256)throw Error('Artifact checksum mismatch');if(fs.readFileSync(path.join(dir,'SHA256SUMS'),'utf8')!==await inventorySums(dir,a.filename))throw Error('Checksum inventory mismatch');const runtime=JSON.parse(fs.readFileSync(path.join(dir,'runtime-inventory.json')));if(runtime.nativeFiles&&runtime.nativeFiles.artifactSha256!==a.sha256)throw Error('Native inventory artifact mismatch');return m;}
async function verifyNative(dir){
 const m=await verify(dir),a=m.artifacts[0],recorded=JSON.parse(fs.readFileSync(path.join(dir,'runtime-inventory.json'))).nativeFiles;
 if(!recorded||!Number.isSafeInteger(recorded.runtime?.bytes))throw Error('Native inventory required');
 // The independently retrieved executable is never launched. Validate the pinned prefix before extraction.
 const actual=await require('./native-inventory.cjs').inventoryAppImage(path.resolve(dir,a.filename),recorded.runtime.bytes);
 if(JSON.stringify(actual)!==JSON.stringify(recorded))throw Error('Extracted native inventory mismatch');
 const sbom=JSON.parse(fs.readFileSync(path.join(dir,'sbom.spdx.json'))),payload=sbom.packages.find(p=>p.SPDXID==='SPDXRef-0xOwl-ExtractedPayload');
 const files=actual.files.filter(f=>f.type==='file'),code=crypto.createHash('sha1').update(files.map(x=>x.sha1).sort().join('')).digest('hex');
 if(payload?.packageVerificationCode?.packageVerificationCodeValue!==code)throw Error('SPDX payload verification code mismatch');
 const entries=new Map((sbom.files||[]).filter(f=>f.SPDXID.startsWith('SPDXRef-payload-')).map(f=>[f.fileName,f]));if(entries.size!==files.length)throw Error('SPDX file inventory size mismatch');
 for(const f of files){const row=entries.get('./'+f.path);if(!row||!row.checksums.some(c=>c.algorithm==='SHA256'&&c.checksumValue===f.sha256)||!row.checksums.some(c=>c.algorithm==='SHA1'&&c.checksumValue===f.sha1))throw Error('SPDX payload checksum mismatch');}
 console.log('RETRIEVED_NATIVE_INVENTORY_VERIFIED '+JSON.stringify({files:files.length,elf:files.filter(f=>f.elf).length,licenseNotices:files.filter(f=>f.kind==='license-notice').map(f=>f.path),artifactSha256:a.sha256}));
 return m;
}
function command(cmd,args){return cp.execFileSync(cmd,args,{cwd:root,encoding:'utf8',timeout:120000,maxBuffer:30*1024*1024}).trim();}
async function generate(input,out){
 const p=JSON.parse(fs.readFileSync(path.join(root,'package.json'))),l=JSON.parse(fs.readFileSync(path.join(root,'package-lock.json')));require('./verify-lock.cjs').verifyLock(p,l);
 if(process.platform!=='linux'||process.arch!=='x64'||!fs.lstatSync(input).isFile())throw Error('Expected Linux x64 artifact');
 const sourceRevision=command('git',['rev-parse','HEAD']),buildRevision=process.env.GITHUB_SHA||sourceRevision;
 let requested=sourceRevision;if(process.env.GITHUB_EVENT_PATH){const event=JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH));requested=event.pull_request?.head?.sha||sourceRevision;}
 const versions=JSON.parse(command('env',['ELECTRON_RUN_AS_NODE=1',path.join(root,'node_modules/.bin/electron'),'-p','JSON.stringify(process.versions)']));
 if(versions.electron!==p.devDependencies.electron||!versions.chrome)throw Error('Electron runtime version mismatch');
 const filename='0xOwl-'+p.version+'-linux-x64.AppImage';fs.mkdirSync(out,{recursive:true});const dest=path.join(out,filename);fs.copyFileSync(input,dest,fs.constants.COPYFILE_EXCL);fs.chmodSync(dest,0o755);
 const environment={os:os.platform(),release:os.release(),arch:os.arch(),runner:process.env.RUNNER_OS||'local',image:process.env.ImageVersion||null};
 const m=validateManifest({schemaVersion:1,productName:'0xOwl',version:p.version,sourceRevision,requestedRevision:requested,buildRevision,builtAt:new Date().toISOString(),architecture:'x64',platform:'linux',environment,versions:{electron:versions.electron,chromium:versions.chrome,embeddedNode:versions.node,node:process.version,npm:command('npm',['--version'])},signing:'unsigned',provenance:'not-attested',artifacts:[{filename,bytes:fs.statSync(dest).size,sha256:await checksum(dest)}]});
 const sbom=JSON.parse(command('npm',['sbom','--sbom-format','spdx']));if(sbom.spdxVersion!=='SPDX-2.3'||!Array.isArray(sbom.packages)||!Array.isArray(sbom.relationships))throw Error('Unexpected npm SBOM format');
 const app=sbom.documentDescribes?.[0]||sbom.packages.find(x=>x.name===p.name)?.SPDXID;if(!app)throw Error('Missing SBOM app root');
 for(const [name,version,license] of [['Electron runtime',versions.electron,'MIT'],['Chromium runtime',versions.chrome,'NOASSERTION'],['Embedded Node.js',versions.node,'MIT']]){const id='SPDXRef-runtime-'+name.replace(/[^a-zA-Z0-9.-]/g,'-');sbom.packages.push({SPDXID:id,name,versionInfo:version,downloadLocation:'NOASSERTION',filesAnalyzed:false,licenseConcluded:license,licenseDeclared:license,copyrightText:'NOASSERTION'});sbom.relationships.push({spdxElementId:app,relationshipType:'CONTAINS',relatedSpdxElement:id});}
 sbom.comment='Full installed npm dependency/build graph with top-level embedded runtime components; not a complete Chromium native-component/license inventory. See runtime-inventory.json for bundled renderer evidence and coverage limitations.';
 const renderer=JSON.parse(fs.readFileSync(path.join(root,'src/renderer-dist/renderer-inventory.json')));
 const nativeFiles=await require('./native-inventory.cjs').inventoryAppImage(path.resolve(dest));if(nativeFiles.artifactSha256!==m.artifacts[0].sha256)throw Error('Native inventory artifact mismatch');
 // SPDX describes the delivered payload separately from the npm build graph.
 const imageId='SPDXRef-0xOwl-DistributedAppImage',payloadId='SPDXRef-0xOwl-ExtractedPayload',runtimeId='SPDXRef-0xOwl-AppImageRuntime';
 const native= nativeFiles.files.filter(x=>x.type==='file');
 const code=crypto.createHash('sha1').update(native.map(x=>x.sha1).sort().join('')).digest('hex');
 const pkg=(SPDXID,name,more)=>({SPDXID,name,downloadLocation:'NOASSERTION',filesAnalyzed:false,licenseConcluded:'NOASSERTION',licenseDeclared:'NOASSERTION',copyrightText:'NOASSERTION',...more});
 sbom.packages.push(pkg(imageId,filename,{versionInfo:p.version,checksums:[{algorithm:'SHA256',checksumValue:m.artifacts[0].sha256}]}),pkg(payloadId,'Extracted AppImage payload',{filesAnalyzed:true,packageVerificationCode:{packageVerificationCodeValue:code},licenseInfoFromFiles:['NOASSERTION']}),pkg(runtimeId,'AppImage type2 runtime prefix',{versionInfo:nativeFiles.runtime.tag,downloadLocation:nativeFiles.runtime.source,checksums:[{algorithm:'SHA256',checksumValue:nativeFiles.runtime.sha256}]}));
 sbom.relationships.push({spdxElementId:'SPDXRef-DOCUMENT',relationshipType:'DESCRIBES',relatedSpdxElement:imageId},{spdxElementId:imageId,relationshipType:'CONTAINS',relatedSpdxElement:payloadId},{spdxElementId:imageId,relationshipType:'CONTAINS',relatedSpdxElement:runtimeId});
 sbom.files??=[];
 for(const f of native){const id='SPDXRef-payload-'+crypto.createHash('sha256').update(f.path).digest('hex');sbom.files.push({SPDXID:id,fileName:'./'+f.path,fileTypes:[f.elf?'BINARY':f.kind==='application-archive'?'ARCHIVE':f.kind==='license-notice'?'TEXT':'OTHER'],checksums:[{algorithm:'SHA1',checksumValue:f.sha1},{algorithm:'SHA256',checksumValue:f.sha256}],licenseConcluded:'NOASSERTION',licenseInfoInFiles:['NOASSERTION'],copyrightText:'NOASSERTION'});sbom.relationships.push({spdxElementId:payloadId,relationshipType:'CONTAINS',relatedSpdxElement:id});}
 sbom.comment+=' Extracted AppImage payload files are checksum-identified; symbolic links and ELF dependency names are recorded in runtime-inventory.json. File hashes are not license conclusions.';
 const runtime={nativeFiles,distributedNodePackages:Object.entries(l.packages).filter(([k,v])=>k&&!v.dev).map(([k,v])=>({path:k,version:v.version,license:v.license||'NOASSERTION'})),rendererPackages:renderer,embeddedRuntime:m.versions,coverage:'npm lock plus actual rendered bundle module IDs; actual distributed AppImage file hashes and pinned runtime prefix; native Chromium third-party component identities and license validation remain incomplete. Dev/packaging packages in full SBOM are not automatically distributed.'};
 fs.writeFileSync(path.join(out,'sbom.spdx.json'),json(sbom));fs.writeFileSync(path.join(out,'runtime-inventory.json'),json(runtime));fs.writeFileSync(path.join(out,'release-manifest.json'),json(m));fs.writeFileSync(path.join(out,'build-information.json'),json({...m,workflow:process.env.GITHUB_WORKFLOW||null,runId:process.env.GITHUB_RUN_ID||null,runAttempt:process.env.GITHUB_RUN_ATTEMPT||null}));fs.copyFileSync(path.join(root,'docs/release-notes-draft.md'),path.join(out,'release-notes.md'));fs.copyFileSync(path.join(root,'test-diagnostics/npm-audit.json'),path.join(out,'npm-audit.json'));fs.writeFileSync(path.join(out,'SHA256SUMS'),await inventorySums(out,filename));await verify(out);console.log('RELEASE_INVENTORY '+JSON.stringify(m));
}
if(require.main===module){const [mode,a,b]=process.argv.slice(2);(mode==='generate'?generate(a,b):mode==='verify'?verify(a):mode==='verify-native'?verifyNative(a):Promise.reject(Error('Use generate INPUT OUTPUT, verify DIRECTORY or verify-native DIRECTORY'))).catch(e=>{console.error(e);process.exitCode=1;});}
module.exports={checksum,validateManifest,verify,verifyNative,inventorySums};
