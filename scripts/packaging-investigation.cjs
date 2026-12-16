'use strict';
// Audit candidates only. No install scripts, no changes to working tree.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-diagnostics/packaging-candidates');fs.mkdirSync(out,{recursive:true});
function npm(args,cwd){return cp.execFileSync('npm',args,{cwd,encoding:'utf8',timeout:120000,maxBuffer:12*1024*1024});}
// Re-run with bundled lock entries checked against their integrity-pinned parent.
const versions={};for(const name of ['electron-builder','@electron/packager','@electron/asar','glob'])versions[name]=JSON.parse(npm(['view',name,'version','dependencies','engines','--json'],root));
fs.writeFileSync(path.join(out,'registry.json'),JSON.stringify(versions,null,2));console.log('PACKAGING_REGISTRY '+JSON.stringify(versions));
for(const [label,dependency] of [['builder',{'electron-builder':versions['electron-builder'].version}],['packager',{'@electron/packager':versions['@electron/packager'].version}]]){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'zero-package-review-'));try{
  const p=JSON.parse(fs.readFileSync(path.join(root,'package.json')));delete p.devDependencies['electron-builder'];Object.assign(p.devDependencies,dependency);delete p.overrides;
  fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify(p,null,2));npm(['install','--package-lock-only','--ignore-scripts','--no-audit','--fund=false'],dir);
  const lock=JSON.parse(fs.readFileSync(path.join(dir,'package-lock.json')));require('./verify-lock.cjs').verifyLock(p,lock);
  const result=cp.spawnSync('npm',['audit','--json'],{cwd:dir,encoding:'utf8',timeout:120000,maxBuffer:12*1024*1024});if(![0,1].includes(result.status))throw Error('Audit failed');
  const audit=JSON.parse(result.stdout);if(!audit.metadata)throw Error('Missing audit metadata');
  for(const [file,data] of [['package.json',p],['package-lock.json',lock],['audit.json',audit]])fs.writeFileSync(path.join(out,label+'-'+file),JSON.stringify(data,null,2));
  console.log('PACKAGING_CANDIDATE '+JSON.stringify({label,dependency,packages:Object.keys(lock.packages).length-1,audit:audit.metadata.vulnerabilities,affected:Object.keys(audit.vulnerabilities)}));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
