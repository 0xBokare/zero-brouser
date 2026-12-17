'use strict';
// Linux descriptor-relative explorer. Never accept an absolute renderer path.
const fs=require('node:fs'),path=require('node:path'),{randomUUID,createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const C=fs.constants,MAX_FILE=1048576,MAX_SCAN=5000,MAX_LIST=500;
function parts(value){if(typeof value!=='string'||value.length>4096||value.startsWith('/')||value.includes('\\')||/[\x00-\x1f\x7f]/.test(value))throw Error('Invalid project-relative path');if(value==='')return [];const p=value.split('/');if(p.some(x=>!x||x==='.'||x==='..'||Buffer.byteLength(x)>255))throw Error('Invalid project path component');return p;}
const fdPath=fd=>'/proc/self/fd/'+fd;
const identity=s=>s.dev+':'+s.ino;
function same(a,b){return identity(a)===identity(b);}
function regular(st){if(!st.isFile()||st.nlink!==1)throw Error('Only ordinary single-link files are supported');}
function readFd(fd){const a=fs.fstatSync(fd);regular(a);if(a.size>MAX_FILE)throw Error('Text file exceeds 1 MiB limit');const buf=Buffer.alloc(MAX_FILE+1);let n=0;while(n<buf.length){const count=fs.readSync(fd,buf,n,buf.length-n,n);if(!count)break;n+=count;}const b=fs.fstatSync(fd);if(n>MAX_FILE||a.size!==b.size||a.mtimeMs!==b.mtimeMs||a.ctimeMs!==b.ctimeMs||!same(a,b))throw Error('File changed during read');const bytes=buf.subarray(0,n);let text;try{text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}catch{throw Error('Only UTF-8 text files are supported');}if(text.includes('\0'))throw Error('Binary file unsupported');return {text,revision:createHash('sha256').update(identity(b)+':'+b.mtimeMs+':'+b.ctimeMs+':').update(bytes).digest('hex'),mode:b.mode&0o777};}
const noReplaceCode='import ctypes,os,sys\nlib=ctypes.CDLL(None,use_errno=True)\nf=lib.renameat2; f.argtypes=[ctypes.c_int,ctypes.c_char_p,ctypes.c_int,ctypes.c_char_p,ctypes.c_uint]; f.restype=ctypes.c_int\nif f(3,os.fsencode(sys.argv[1]),4,os.fsencode(sys.argv[2]),1): raise OSError(ctypes.get_errno(),os.strerror(ctypes.get_errno()))';
function createProject({profileDir,changed=()=>{},invalidated=()=>{}}={}){
 let root=null,trusted=false,dirty=false,recents=[],activeSearch=null;const recentFile=profileDir&&path.join(profileDir,'zero-project-recents.json');
 if(recentFile)try{if(fs.statSync(recentFile).size<16384){const a=JSON.parse(fs.readFileSync(recentFile,'utf8'));if(Array.isArray(a))recents=a.filter(x=>typeof x==='string'&&path.isAbsolute(x)&&x.length<=4096).slice(0,10);}}catch{}
 function saveRecent(){if(!recentFile)return;const temp=recentFile+'.'+randomUUID()+'.tmp';try{fs.writeFileSync(temp,JSON.stringify(recents),{flag:'wx',mode:0o600});fs.renameSync(temp,recentFile);}finally{try{fs.unlinkSync(temp);}catch{}}}
 function state(){return {root:root?{id:root.id,path:root.path,name:path.basename(root.path)||root.path,trusted}:null,recents:[...recents],dirty};}
 function assertRoot(id){if(!root||root.id!==id)throw Error('Project changed or is closed');if(root.invalidated)throw Error('Project root changed; reopen it');try{const stat=fs.lstatSync(root.path);if(!stat.isDirectory()||!same(stat,fs.fstatSync(root.fd))||fs.realpathSync(root.path)!==root.path)throw Error('Project root changed');}catch{invalidateRoot();throw Error('Project root changed or unavailable; reopen it');}return root;}
 function validateDir(fd,r){const real=fs.realpathSync(fdPath(fd));if(real!==r.path&&!real.startsWith(r.path.endsWith('/')?r.path:r.path+'/'))throw Error('Directory moved outside project');}
 function dir(id,relative,fn){const r=assertRoot(id),p=parts(relative);let fd=fs.openSync(fdPath(r.fd),C.O_RDONLY|C.O_DIRECTORY);try{for(const part of p){const next=fs.openSync(path.join(fdPath(fd),part),C.O_RDONLY|C.O_DIRECTORY|C.O_NOFOLLOW);fs.closeSync(fd);fd=next;}assertRoot(id);validateDir(fd,r);return fn(fd,r);}finally{fs.closeSync(fd);}}

 const watchers=new Map();let watchTimer=null;
 function closeWatcher(relative){const w=watchers.get(relative);if(!w)return;watchers.delete(relative);try{w.handle.close();}catch{}try{fs.closeSync(w.fd);}catch{}}
 function clearWatchers(){clearTimeout(watchTimer);watchTimer=null;for(const relative of watchers.keys())closeWatcher(relative);}
 function invalidateRoot(){if(!root||root.invalidated)return;root.invalidated=true;trusted=false;if(activeSearch)activeSearch.cancelled=true;clearWatchers();changed();invalidated();}
 function watchNotify(id){
  if(watchTimer)return;
  watchTimer=setTimeout(()=>{watchTimer=null;try{assertRoot(id);}catch{return;}
   for(const [relative,w] of watchers){
    try{dir(id,relative,fd=>{if(!same(fs.fstatSync(fd),fs.fstatSync(w.fd)))throw Error('Directory identity changed');});}
    catch{closeWatcher(relative);}
   }
   changed();
  },120);watchTimer.unref?.();
 }
 function watch(id,requested){
  assertRoot(id);if(!Array.isArray(requested)||requested.length>64)throw Error('Invalid watch paths');
  const desired=new Set(['']);let truncated=false,skipped=0;
  for(const relative of requested){const p=parts(relative);for(let i=1;i<=p.length;i++){const v=p.slice(0,i).join('/');if(desired.has(v))continue;if(desired.size>=48){truncated=true;break;}desired.add(v);}}
  for(const relative of watchers.keys())if(!desired.has(relative))closeWatcher(relative);
  for(const relative of desired){
   try{dir(id,relative,fd=>{
    const existing=watchers.get(relative);if(existing&&same(fs.fstatSync(fd),fs.fstatSync(existing.fd)))return;
    if(existing)closeWatcher(relative);
    const owned=fs.openSync(fdPath(fd),C.O_RDONLY|C.O_DIRECTORY);
    try{const handle=fs.watch(fdPath(owned),{persistent:false},()=>watchNotify(id));watchers.set(relative,{fd:owned,handle});handle.on('error',()=>{if(watchers.get(relative)?.handle===handle){closeWatcher(relative);watchNotify(id);}});}
    catch(err){fs.closeSync(owned);throw err;}
   });}catch{assertRoot(id);skipped++;}
  }
  return {watched:watchers.size,skipped,truncated};
 }
 function parent(id,relative,fn){const p=parts(relative);if(!p.length)throw Error('Cannot modify project root');const name=p.pop();return dir(id,p.join('/'),(fd,r)=>fn(fd,name,r));}
 function entry(fd,name){const p=path.join(fdPath(fd),name),s=fs.lstatSync(p);if(s.isSymbolicLink()||(!s.isDirectory()&&!s.isFile())||(s.isFile()&&s.nlink!==1))throw Error('Symbolic links, special files and hardlinked files are not supported');return {p,s};}
 function readAt(fd,name){const file=fs.openSync(path.join(fdPath(fd),name),C.O_RDONLY|C.O_NOFOLLOW|C.O_NONBLOCK);try{return readFd(file);}finally{fs.closeSync(file);}}
 function open(selected){if(process.platform!=='linux')throw Error('Local project explorer currently requires Linux');const resolved=fs.realpathSync(selected);if(resolved==='/'||!path.isAbsolute(resolved))throw Error('Select a specific project folder, not filesystem root');const fd=fs.openSync(resolved,C.O_RDONLY|C.O_DIRECTORY|C.O_NOFOLLOW);const stat=fs.fstatSync(fd);if(!stat.isDirectory()){fs.closeSync(fd);throw Error('Project folder required');}if(activeSearch)activeSearch.cancelled=true;clearWatchers();if(root)fs.closeSync(root.fd);root={id:randomUUID(),path:resolved,fd};trusted=false;dirty=false;recents=[resolved,...recents.filter(p=>p!==resolved)].slice(0,10);try{saveRecent();}catch{}changed();return state();}
 function close(){if(activeSearch)activeSearch.cancelled=true;clearWatchers();if(root)fs.closeSync(root.fd);root=null;trusted=false;dirty=false;changed();}
 function trust(id,value){assertRoot(id);trusted=value;changed();return state();}
 function setDirty(id,value){assertRoot(id);dirty=value;}
 function requireTrust(id){const r=assertRoot(id);if(!trusted)throw Error('Trust this project before executing local code');return r;}
 function list(id,relative,query=''){return dir(id,relative,fd=>{const d=fs.opendirSync(fdPath(fd));let out=[],count=0,truncated=false;try{let e;while((e=d.readSync())){if(++count>MAX_SCAN){truncated=true;break;}if(!e.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))continue;if(out.length>=MAX_LIST){truncated=true;break;}const kind=e.isSymbolicLink()?'link':e.isDirectory()?'directory':e.isFile()?'file':'special';out.push({name:e.name,path:relative?relative+'/'+e.name:e.name,kind});}}finally{d.closeSync();}out.sort((a,b)=>Number(b.kind==='directory')-Number(a.kind==='directory')||a.name.localeCompare(b.name));return {entries:out,truncated,scanned:Math.min(count,MAX_SCAN)};});}

 // A single cooperative search per project; no persistent index or symlink traversal.
 async function search(id,token,query,includeDependencies=false){
  assertRoot(id);if(typeof query!=='string'||!query.trim()||query.length>200)throw Error('Enter a filename to search');
  if(activeSearch)activeSearch.cancelled=true;
  const job={id,token,cancelled:false};activeSearch=job;
  const needle=query.toLocaleLowerCase(),excludedNames=new Set(['.git','node_modules','.venv','venv','dist','build','__pycache__']);
  const queue=[''],entries=[];let scanned=0,skipped=0,excluded=0,truncated=false,directories=0;
  try{
   while(queue.length&&!job.cancelled){
    await new Promise(resolve=>setImmediate(resolve));
    if(job.cancelled)break;
    assertRoot(id);
    if(directories>=256||scanned>=20000||entries.length>=500){truncated=true;break;}
    const relative=queue.shift();directories++;
    try{
     const batch=dir(id,relative,(fd,root)=>{
      const d=fs.opendirSync(fdPath(fd)),matches=[],children=[];let count=0;try{
       let e;while((e=d.readSync())){
        if(count>=1024||scanned>=20000||entries.length+matches.length>=500){truncated=true;break;}
        count++;scanned++;
        const child=relative?relative+'/'+e.name:e.name;
        try{parts(child);}catch{skipped++;continue;}
        if(e.isSymbolicLink()||(!e.isDirectory()&&!e.isFile()))continue;
        if(e.isDirectory()&&!includeDependencies&&excludedNames.has(e.name)){excluded++;continue;}
        if(e.isDirectory()){
         if(child.split('/').length>=24||directories+queue.length+children.length>=256)truncated=true;
         else children.push(child);
        }
        if(e.name.toLocaleLowerCase().includes(needle)){
         try{const {s}=entry(fd,e.name);matches.push({name:e.name,path:child,kind:s.isDirectory()?'directory':'file'});}catch{skipped++;}
        }
       }
      }finally{d.closeSync();}
      assertRoot(id);validateDir(fd,root);return {matches,children};
     });
     entries.push(...batch.matches);queue.push(...batch.children);
    }catch(err){assertRoot(id);if(!relative)throw err;skipped++;}
   }
   if(!job.cancelled)assertRoot(id);
   entries.sort((a,b)=>a.path.localeCompare(b.path));
   return {entries,truncated,scanned,skipped,excluded,cancelled:job.cancelled};
  }finally{if(activeSearch===job)activeSearch=null;}
 }
 function cancelSearch(id,token){if(activeSearch?.id===id&&activeSearch.token===token)activeSearch.cancelled=true;return true;}
 function read(id,relative){return parent(id,relative,(fd,name)=>{const v=readAt(fd,name);return {path:relative,text:v.text,revision:v.revision};});}
 function create(id,relative,kind){return parent(id,relative,(fd,name,r)=>{validateDir(fd,r);const p=path.join(fdPath(fd),name);if(kind==='directory')fs.mkdirSync(p,{mode:0o700});else{const out=fs.openSync(p,C.O_WRONLY|C.O_CREAT|C.O_EXCL|C.O_NOFOLLOW,0o600);fs.closeSync(out);}changed();return true;});}
 function save(id,relative,text,revision){if(typeof text!=='string'||Buffer.byteLength(text)>MAX_FILE||text.includes('\0'))throw Error('Invalid or oversized text');return parent(id,relative,(fd,name,r)=>{const original=readAt(fd,name);if(!(original.mode&0o222))throw Error('File is read-only');fs.accessSync(path.join(fdPath(fd),name),C.W_OK);if(original.revision!==revision)throw Error('File changed outside 0xOwl; reload or Save As');const temp='.0xowl-'+randomUUID()+'.tmp',tempPath=path.join(fdPath(fd),temp),target=path.join(fdPath(fd),name);try{const out=fs.openSync(tempPath,C.O_WRONLY|C.O_CREAT|C.O_EXCL|C.O_NOFOLLOW,original.mode);try{fs.writeFileSync(out,text,'utf8');fs.fchmodSync(out,original.mode);fs.fsyncSync(out);}finally{fs.closeSync(out);}assertRoot(id);validateDir(fd,r);if(readAt(fd,name).revision!==revision)throw Error('File changed outside 0xOwl; reload or Save As');fs.renameSync(tempPath,target);return read(id,relative);}finally{try{fs.unlinkSync(tempPath);}catch{}}});}
 function saveAs(id,relative,text){if(typeof text!=='string'||Buffer.byteLength(text)>MAX_FILE||text.includes('\0'))throw Error('Invalid or oversized text');return parent(id,relative,(fd,name,r)=>{validateDir(fd,r);const target=path.join(fdPath(fd),name),temp=path.join(fdPath(fd),'.0xowl-'+randomUUID()+'.tmp');try{const out=fs.openSync(temp,C.O_WRONLY|C.O_CREAT|C.O_EXCL|C.O_NOFOLLOW,0o600);try{fs.writeFileSync(out,text,'utf8');fs.fsyncSync(out);}finally{fs.closeSync(out);}assertRoot(id);validateDir(fd,r);fs.linkSync(temp,target);}finally{try{fs.unlinkSync(temp);}catch{}}return read(id,relative);});}
 function move(id,from,to){return parent(id,from,(a,source,r)=>parent(id,to,(b,dest)=>{const old=entry(a,source);validateDir(a,r);validateDir(b,r);if(!same(old.s,fs.lstatSync(old.p)))throw Error('Source changed');const res=spawnSync('/usr/bin/python3',['-I','-c',noReplaceCode,source,dest],{stdio:['ignore','pipe','pipe',a,b],timeout:3000,encoding:'utf8'});if(res.error||res.status!==0)throw Error('Move failed: destination exists, source changed or operation unavailable');changed();return true;}));}
 function inspect(id,relative){return parent(id,relative,(fd,name)=>{const {s}=entry(fd,name);return {kind:s.isDirectory()?'directory':'file',identity:identity(s),version:s.ctimeMs};});}
 function remove(id,relative,expected){return parent(id,relative,(fd,name,r)=>{const {p,s}=entry(fd,name);if(identity(s)!==expected.identity||s.ctimeMs!==expected.version)throw Error('Item changed before deletion');validateDir(fd,r);if(s.isDirectory())fs.rmdirSync(p);else fs.unlinkSync(p);changed();return true;});}
 function absoluteDir(id,relative){return dir(id,relative,(fd,r)=>{validateDir(fd,r);return fs.realpathSync(fdPath(fd));});}
 function absoluteFile(id,relative){return parent(id,relative,(fd,name,r)=>{entry(fd,name);readAt(fd,name);validateDir(fd,r);return path.join(fs.realpathSync(fdPath(fd)),name);});}
 return {state,open,close,trust,setDirty,assertRoot,requireTrust,list,search,cancelSearch,watch,read,create,save,saveAs,move,inspect,remove,absoluteDir,absoluteFile};
}
module.exports={createProject,parts,MAX_FILE};
