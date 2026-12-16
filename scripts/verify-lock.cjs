'use strict';
const fs=require('node:fs'),path=require('node:path');
function verifyLock(manifest,lock){
 if(manifest.name!==lock.name||manifest.name!==lock.packages?.['']?.name)throw Error('Package identity mismatch');
 if(lock.lockfileVersion!==3||manifest.version!==lock.version||manifest.version!==lock.packages?.['']?.version)throw Error('Version or lock format mismatch');
 for(const kind of ['dependencies','devDependencies'])for(const [name,version] of Object.entries(manifest[kind]||{})){
  if(lock.packages[''][kind]?.[name]!==version||lock.packages['node_modules/'+name]?.version!==version)throw Error('Unpinned or inconsistent direct dependency: '+name);
 }
 for(const [name,p] of Object.entries(lock.packages)){
  if(!name)continue;
  if(p.inBundle){const i=name.lastIndexOf('/node_modules/'),parent=lock.packages[name.slice(0,i)],child=name.slice(i+14);if(i<0||!p.version||p.link||!parent?.bundleDependencies?.includes(child)||!/^https:\/\/registry\.npmjs\.org\//.test(parent.resolved||'')||!/^sha512-/.test(parent.integrity||''))throw Error('Unverified bundled entry: '+name);continue;}
  if(p.link||!p.version||!/^https:\/\/registry\.npmjs\.org\//.test(p.resolved||'')||!/^sha512-[A-Za-z0-9+/]+={0,2}$/.test(p.integrity||''))throw Error('Unverified lock entry: '+name);
 }
 return Object.keys(lock.packages).length-1;
}
if(require.main===module){const root=path.resolve(__dirname,'..');console.log('LOCK_INTEGRITY '+verifyLock(JSON.parse(fs.readFileSync(path.join(root,'package.json'))),JSON.parse(fs.readFileSync(path.join(root,'package-lock.json')))));}
module.exports={verifyLock};
