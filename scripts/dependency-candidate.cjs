'use strict';
// Generate a review candidate; never modify the checkout or run dependency scripts.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'zero-deps-'));
try{
 const manifest=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
 const before=JSON.parse(fs.readFileSync(path.join(root,'package-lock.json'),'utf8'));
 manifest.devDependencies['electron-builder']='26.18.1';
 manifest.overrides={...manifest.overrides,'app-builder-lib':{...manifest.overrides?.['app-builder-lib'],semver:'7.8.6',minimatch:'11.0.10',tar:'8.1.9'},'@electron/universal':{...manifest.overrides?.['@electron/universal'],minimatch:'11.0.10'},'node-gyp':{...manifest.overrides?.['node-gyp'],tar:'8.1.9'}};
 fs.writeFileSync(path.join(dir,'package.json'),JSON.stringify(manifest,null,2)+'\n');fs.copyFileSync(path.join(root,'package-lock.json'),path.join(dir,'package-lock.json'));
 cp.execFileSync('npm',['install','--package-lock-only','--ignore-scripts','--no-audit','--fund=false'],{cwd:dir,stdio:'inherit',timeout:120000});
 const after=JSON.parse(fs.readFileSync(path.join(dir,'package-lock.json'),'utf8'));
 const delta={builder:manifest.devDependencies['electron-builder'],overrides:manifest.overrides,top:Object.fromEntries(Object.entries(after).filter(([k])=>k!=='packages')),remove:Object.keys(before.packages).filter(k=>!Object.hasOwn(after.packages,k)),set:Object.fromEntries(Object.entries(after.packages).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(before.packages[k])))};
 const output=path.join(root,'test-diagnostics/dependency-candidate');fs.mkdirSync(output,{recursive:true});for(const file of ['package.json','package-lock.json'])fs.copyFileSync(path.join(dir,file),path.join(output,file));
 const audit=cp.spawnSync('npm',['audit','--json'],{cwd:dir,encoding:'utf8',timeout:120000,maxBuffer:8*1024*1024});
 if(![0,1].includes(audit.status))throw Error('Candidate audit failed');const result=JSON.parse(audit.stdout);if(!result.metadata)throw Error('Invalid audit report');
 fs.writeFileSync(path.join(output,'audit.json'),audit.stdout);
 console.log('DEPENDENCY_CANDIDATE '+JSON.stringify(delta));console.log('CANDIDATE_AUDIT '+JSON.stringify(result.metadata.vulnerabilities));
}finally{fs.rmSync(dir,{recursive:true,force:true});}
