'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process'),assert=require('node:assert/strict');
const {checksum}=require('./release-inventory.cjs'),inputs=require('./linux-build-inputs.json'),manifest=require('../package.json');
const root=path.resolve(__dirname,'..'),dist=path.join(root,'dist');
async function download(input,dest){cp.execFileSync('curl',['--fail','--location','--silent','--show-error','--proto','=https','--proto-redir','=https','--max-time','120','--output',dest,input.url],{stdio:'inherit'});assert.equal(await checksum(dest),input.sha256,'Upstream binary checksum mismatch');}
function run(cmd,args,opts={}){return cp.execFileSync(cmd,args,{stdio:'inherit',timeout:180000,...opts});}
async function main(){
 if(process.platform!=='linux'||process.arch!=='x64'||manifest.devDependencies.electron!==inputs.electron.version)throw Error('Pinned Linux x64 runtime required');
 const mode=process.argv[2];if(!['dir','image'].includes(mode))throw Error('Use dir or image');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'zero-linux-package-'));try{
  const stage=path.join(tmp,'app'),zipDir=path.join(tmp,'zips'),out=path.join(tmp,'out');fs.mkdirSync(stage);fs.mkdirSync(zipDir);fs.mkdirSync(out);
  const zip=path.join(zipDir,'electron-v'+inputs.electron.version+'-linux-x64.zip');await download(inputs.electron,zip);
  // Stage only runtime sources, built renderer assets, and explicit production packages.
  fs.cpSync(path.join(root,'src'),path.join(stage,'src'),{recursive:true,filter:source=>{const rel=path.relative(path.join(root,'src'),source).split(path.sep).join('/');return !['renderer','ui.js','index.html','style.css'].some(x=>rel===x||rel.startsWith(x+'/'))&&!rel.endsWith('.ts')&&!rel.endsWith('.d.mts');}});
  fs.writeFileSync(path.join(stage,'package.json'),JSON.stringify({name:manifest.name,productName:'Zero Brouser',displayName:manifest.displayName,version:manifest.version,description:manifest.description,license:'MIT',main:manifest.main,dependencies:manifest.dependencies},null,2));
  fs.mkdirSync(path.join(stage,'node_modules'));for(const name of Object.keys(manifest.dependencies||{})){if(name!=='zod')throw Error('Review new production dependency closure before packaging');fs.cpSync(path.join(root,'node_modules',name),path.join(stage,'node_modules',name),{recursive:true});}
  const {packager}=await import('@electron/packager');const [appdir]=await packager({dir:stage,name:'zero-brouser',executableName:'zero-brouser',platform:'linux',arch:'x64',electronVersion:inputs.electron.version,electronZipDir:zipDir,out,asar:true,prune:false,overwrite:false});
  assert(fs.statSync(path.join(appdir,'zero-brouser')).isFile());assert(fs.statSync(path.join(appdir,'resources/app.asar')).isFile());fs.mkdirSync(dist,{recursive:true});
  if(mode==='dir'){const target=path.join(dist,'linux-unpacked');fs.rmSync(target,{recursive:true,force:true});fs.cpSync(appdir,target,{recursive:true});return;}
  fs.copyFileSync(path.join(root,'scripts/AppRun'),path.join(appdir,'AppRun'));fs.chmodSync(path.join(appdir,'AppRun'),0o755);fs.copyFileSync(path.join(root,'src/assets/zero-icon.png'),path.join(appdir,'zero-brouser.png'));fs.copyFileSync(path.join(appdir,'zero-brouser.png'),path.join(appdir,'.DirIcon'));
  for(const size of [16,32,48,64,128,256,512]){const dir=path.join(appdir,'usr/share/icons/hicolor',size+'x'+size,'apps');fs.mkdirSync(dir,{recursive:true});fs.copyFileSync(path.join(root,'src/assets/0xowl-'+size+'.png'),path.join(dir,'zero-brouser.png'));}
  fs.writeFileSync(path.join(appdir,'zero-brouser.desktop'),'[Desktop Entry]\nType=Application\nName=0xOwl\nExec=AppRun %U\nIcon=zero-brouser\nCategories=Network;WebBrowser;\nTerminal=false\n');
  const runtime=path.join(tmp,'runtime'),squash=path.join(tmp,'filesystem.squashfs');await download(inputs.runtime,runtime);
  run('mksquashfs',[appdir,squash,'-noappend','-all-root','-comp','gzip','-processors','2','-quiet']);
  const image=path.join(tmp,'0xOwl-'+manifest.version+'-linux-x64.AppImage');run('bash',['-c','cat "$1" "$2" > "$3"','_',runtime,squash,image]);fs.chmodSync(image,0o755);
  const offset=Number(cp.execFileSync(image,['--appimage-offset'],{encoding:'utf8'}).trim());assert.equal(offset,fs.statSync(runtime).size);
  const verify=path.join(tmp,'verify');fs.mkdirSync(verify);run(image,['--appimage-extract'],{cwd:verify});const extracted=path.join(verify,'squashfs-root');assert(fs.readFileSync(path.join(extracted,'AppRun')).equals(fs.readFileSync(path.join(root,'scripts/AppRun'))));const desktop=fs.readFileSync(path.join(extracted,'zero-brouser.desktop'),'utf8');assert(desktop.includes('Exec=AppRun %U'));assert(desktop.includes('Name=0xOwl\n'));for(const size of [16,32,48,64,128,256,512]){const icon=fs.readFileSync(path.join(extracted,'usr/share/icons/hicolor',size+'x'+size,'apps/zero-brouser.png'));assert.equal(icon.readUInt32BE(16),size);assert.equal(icon.readUInt32BE(20),size);}assert(fs.statSync(path.join(extracted,'chrome-sandbox')).isFile());
  // Verify prefix bytes directly and publish only verified local output.
  const fd=fs.openSync(image,'r');try{const buf=Buffer.alloc(offset);assert.equal(fs.readSync(fd,buf,0,offset,0),offset);assert(buf.equals(fs.readFileSync(runtime)));}finally{fs.closeSync(fd);}
  fs.copyFileSync(image,path.join(dist,path.basename(image)));console.log('LINUX_PACKAGER_ARTIFACT '+JSON.stringify({runtime:inputs.runtime,filename:path.basename(image),sha256:await checksum(image)}));
 }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
