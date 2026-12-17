'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawn}=require('node:child_process'),{randomUUID}=require('node:crypto'),{StringDecoder}=require('node:string_decoder');
const MAX_SESSIONS=6,MAX_OUTPUT=262144,MAX_INPUT=16384;
function executable(p){try{const r=fs.realpathSync(p);if(!fs.statSync(r).isFile())return null;fs.accessSync(p,fs.constants.X_OK);return p;}catch{return null;}}
// Explicit custom executable consent uses its lexical path (venv symlinks
// matter to Python) and rechecks the selected target identity before launch.
function inspectInterpreter(input){
 if(typeof input!=='string'||input.length>4096||!path.isAbsolute(input)||/[\x00-\x1f\x7f]/.test(input))throw Error('Interpreter must be an absolute executable path');
 const selected=path.resolve(input);let resolved,stat,entry;
 try{resolved=fs.realpathSync(selected);stat=fs.statSync(selected,{bigint:true});entry=fs.lstatSync(selected,{bigint:true});if(!stat.isFile())throw Error('not file');fs.accessSync(selected,fs.constants.X_OK);}catch{throw Error('Custom interpreter is unavailable or not executable');}
 const identity=[resolved,stat.dev,stat.ino,stat.size,stat.mtimeNs,stat.ctimeNs,entry.dev,entry.ino,entry.mtimeNs,entry.ctimeNs].map(String).join(':');
 return {path:selected,resolved,identity};
}
function profiles(){const candidates={default:os.userInfo().shell||'/bin/bash',bash:'/bin/bash',zsh:'/bin/zsh',fish:'/usr/bin/fish',python:'/usr/bin/python3',node:'/usr/bin/node'};const result={};for(const [key,p] of Object.entries(candidates)){let resolved=path.isAbsolute(p)?executable(p):null;if(!resolved&&['python','node','fish','zsh'].includes(key))resolved=executable('/usr/local/bin/'+(key==='python'?'python3':key));if(resolved)result[key]=resolved;}return result;}
// Preserve host session variables, not AppImage/Chromium or loader injection state.
function hostEnvironment(source=process.env,account=os.userInfo()){
 const env={...source};
 const bundled=[source.APPDIR,process.versions.electron?path.dirname(process.execPath):null].filter(x=>typeof x==='string'&&path.isAbsolute(x)).map(x=>path.resolve(x));
 function insideBundle(value){if(!path.isAbsolute(value))return false;let resolved=path.resolve(value);try{resolved=fs.realpathSync(value);}catch{}return bundled.some(root=>resolved===root||resolved.startsWith(root+path.sep)||path.resolve(value)===root||path.resolve(value).startsWith(root+path.sep));}
 for(const k of Object.keys(env))if(/^(?:ELECTRON_|CHROME_|CHROMIUM_|APPIMAGE(?:$|_)|APPDIR$|ARGV0$|OWD$|LD_|DYLD_|NODE_OPTIONS$|NODE_PATH$|PYTHON(?:PATH|HOME|STARTUP|INSPECT)$|GCONV_PATH$|BASH_ENV$|ENV$|BASH_FUNC_|0XOWL_|ZERO_)/i.test(k))delete env[k];
 const paths=(source.PATH||'').split(path.delimiter).filter(x=>path.isAbsolute(x)&&!insideBundle(x));
 env.PATH=[...new Set([...paths,'/usr/local/sbin','/usr/local/bin','/usr/sbin','/usr/bin','/sbin','/bin'])].join(path.delimiter);
 env.HOME=account.homedir;env.USER=account.username;env.LOGNAME=account.username;env.SHELL=account.shell||'/bin/bash';env.TERM='xterm-256color';env.COLORTERM='truecolor';
 return env;
}
function helperPath(){const file=path.join(__dirname,'pty-helper.py');return file.replace(/app\.asar([/\\])/,'app.asar.unpacked$1');}
function available(){return process.platform==='linux'&&!!executable('/usr/bin/python3')&&fs.existsSync(helperPath());}
// Strip OSC, DCS, APC, PM and SOS strings across arbitrary chunk boundaries.
// Keep ordinary ANSI and CSI for TTY applications. No clickable hyperlinks/OSC clipboard.
function outputFilter(){let state='normal';return text=>{let out='';for(const c of text){if(state==='string'){if(c==='\x07'||c==='\x9c')state='normal';else if(c==='\x1b')state='stringEsc';continue;}if(state==='stringEsc'){state=c==='\\'?'normal':c==='\x1b'?'stringEsc':'string';continue;}if(state==='esc'){if(c==='\x1b')continue;if(']P_^X'.includes(c)){state='string';continue;}out+='\x1b'+c;state='normal';continue;}if(c==='\x1b'){state='esc';continue;}if(['\x90','\x98','\x9d','\x9e','\x9f'].includes(c)){state='string';continue;}if(c==='\x9c')continue;out+=c;}return out;};}
function createTerminalManager({changed=()=>{},spawnProcess=spawn,preferences={},savePreferences=()=>{}}={}){
 const sessions=new Map();let profile=preferences.view==='system'?'system':'console',preferredView=profile,preferredProfile=['default','bash','zsh','fish','python','node'].includes(preferences.profile)?preferences.profile:'default',active=null,timer=null,closing=false,groups=[],direction='horizontal',maximized=null;
 function notify(){if(closing||timer)return;timer=setTimeout(()=>{timer=null;changed();},35);timer.unref?.();}
 function meta(s){return {id:s.id,name:s.name,profile:s.profile,cwd:s.cwd,status:s.status,exitCode:s.exitCode,pid:s.pid,generation:s.generation,script:s.script||null,interpreter:s.interpreter?.path||null,cleanup:s.cleanup||null};}
 function state(){return {available:available(),profiles:Object.keys(profiles()),profile,preferredProfile,active,groups:groups.map(g=>({...g,sessions:[...g.sessions]})),direction,maximized,sessions:[...sessions.values()].map(meta)};}
 function get(id){const s=sessions.get(id);if(!s)throw Error('Unknown terminal session');return s;}
 function append(s,text){if(!text)return;for(let i=0;i<text.length;i+=8192){const chunk=text.slice(i,i+8192);s.entries.push({seq:++s.seq,text:chunk});s.length+=chunk.length;}while(s.length>MAX_OUTPUT&&s.entries.length){s.length-=s.entries.shift().text.length;}notify();}
 function send(s,m){if(s.status!=='running'||!s.child||s.child.stdin.destroyed)throw Error('Terminal is not running');if(s.child.stdin.writableLength>65536)throw Error('Terminal input is busy');s.child.stdin.write(JSON.stringify(m)+'\n');}
 function start(s){if(closing||!available())throw Error('Linux native terminal requires /usr/bin/python3 and the installed PTY helper');let exe=profiles()[s.profile];if(s.interpreter){const current=inspectInterpreter(s.interpreter.path);if(current.identity!==s.interpreter.identity)throw Error('Custom interpreter changed; authorize a new Run File action');exe=current.path;}if(!exe)throw Error('Selected interpreter is unavailable');s.generation=(s.generation||0)+1;s.status='running';s.exitCode=null;s.cleanup=null;s.pid=null;s.entries=[];s.seq=0;s.length=0;s.filter=outputFilter();const decoder=new StringDecoder('utf8');const env=hostEnvironment();const args=s.script?[s.script]:s.profile==='python'?['-i']:[];const child=spawnProcess('/usr/bin/python3',['-I','-u',helperPath(),s.cwd,exe,...args],{cwd:os.homedir(),env,stdio:['pipe','pipe','pipe'],windowsHide:true});s.child=child;let line='';let exitSeen=false,spawnFailed=false;child.stdin.on('error',()=>{});child.stderr.resume();child.stdout.setEncoding('utf8');child.stdout.on('data',data=>{line+=data;if(line.length>524288){child.kill('SIGTERM');return;}let i;while((i=line.indexOf('\n'))>=0){const v=line.slice(0,i);line=line.slice(i+1);try{const m=JSON.parse(v);if(m.kind==='ready'&&Number.isSafeInteger(m.pid)){s.pid=m.pid;notify();}else if(m.kind==='output'&&typeof m.data==='string'&&m.data.length<=24000)append(s,s.filter(decoder.write(Buffer.from(m.data,'base64'))));else if(m.kind==='exit'&&Number.isInteger(m.code)){exitSeen=true;s.exitCode=m.code;s.cleanup=m.cleanup==='confirmed'?'confirmed':'unconfirmed';}else if(m.kind==='error'){append(s,'\r\n[Terminal error: '+String(m.message).slice(0,300)+']\r\n');}}catch{child.kill('SIGTERM');}}});child.on('error',()=>{spawnFailed=true;append(s,'\r\n[Native terminal could not start]\r\n');s.status='exited';s.exitCode=127;notify();});s.done=new Promise(resolve=>child.once('close',code=>{append(s,s.filter(decoder.end()));s.status='exited';s.exitCode=exitSeen?s.exitCode:(code??-1);if(!exitSeen)s.cleanup=spawnFailed?'confirmed':'unconfirmed';if(s.cleanup==='unconfirmed')append(s,'\r\n[Cleanup unconfirmed: a helper disconnected or a process may survive. Inspect from an external terminal.]\r\n');s.pid=null;s.child=null;notify();resolve();}));}
 function group(id){const g=groups.find(g=>g.id===id);if(!g)throw Error('Unknown terminal group');return g;}
 function containing(id){return groups.find(g=>g.sessions.includes(id));}
 function visible(id){const g=containing(id);return profile==='system'&&g?.active===id&&(!maximized||maximized===g.id);}
 function removeFrom(g,id){g.sessions=g.sessions.filter(s=>s!==id);if(g.active===id)g.active=g.sessions[0]||null;if(!g.sessions.length){groups=groups.filter(x=>x!==g);if(maximized===g.id)maximized=null;}}
 function split(id,axis){get(id);if(!['horizontal','vertical'].includes(axis))throw Error('Invalid split direction');const g=containing(id);if(!g||g.sessions.length<2)throw Error('Create another session in this group before splitting');removeFrom(g,id);const next={id:randomUUID(),sessions:[id],active:id,weight:50};groups.splice(groups.indexOf(g)+1,0,next);direction=axis;maximized=null;select(id);}
 function move(id,target){get(id);const dest=group(target),src=containing(id);if(src===dest)return;removeFrom(src,id);dest.sessions.push(id);select(id);}
 function arrange(axis){if(!['horizontal','vertical'].includes(axis))throw Error('Invalid split direction');direction=axis;notify();}
 function maximize(id){if(id!==null){const g=group(id);select(g.active);}maximized=id;notify();}
 function size(id,weight){if(!Number.isInteger(weight)||weight<10||weight>90)throw Error('Invalid group size');group(id).weight=weight;notify();}
 function create({profile:p,cwd,script=null,interpreter=null}){if(sessions.size>=MAX_SESSIONS)throw Error('Maximum six terminal sessions; close an unused session');const id=randomUUID(),s={id,name:(script?path.basename(script):p)+' '+(sessions.size+1),profile:p,cwd,script,interpreter};start(s);sessions.set(id,s);let g=containing(active);if(!g){g={id:randomUUID(),sessions:[],active:null,weight:50};groups.push(g);}g.sessions.push(id);select(id);return meta(s);}
 function select(id){get(id);const g=containing(id);g.active=id;active=id;if(maximized&&maximized!==g.id)maximized=g.id;profile='system';notify();}
 function persistPreference(){savePreferences({view:preferredView,profile:preferredProfile});}
 function setProfile(value){if(!['console','system'].includes(value))throw Error('Unknown terminal view');profile=value;preferredView=value;persistPreference();notify();}
 function setPreferredProfile(value){if(!profiles()[value])throw Error('Selected interpreter is unavailable');preferredProfile=value;persistPreference();notify();}
 function read(id,after){const s=get(id);return {entries:s.entries.filter(e=>e.seq>after),first:s.entries[0]?.seq??s.seq+1,last:s.seq,session:meta(s)};}
 function input(id,text){if(id!==active||profile!=='system')throw Error('Select terminal first');const b=Buffer.from(text,'utf8');if(b.length>MAX_INPUT)throw Error('Terminal input too large');send(get(id),{kind:'input',data:b.toString('base64')});}
 function resize(id,cols,rows){if(!visible(id))throw Error('Select terminal first');const s=get(id);if(s.status==='running')send(s,{kind:'resize',cols,rows});}
 function rename(id,name){get(id).name=name;notify();}
 async function terminate(s){if(!s.child)return;const child=s.child;s.status='closing';try{child.stdin.end(JSON.stringify({kind:'close'})+'\n');}catch{}let timeout;await Promise.race([s.done,new Promise(resolve=>{timeout=setTimeout(()=>{child.kill('SIGTERM');resolve();},2000);})]);clearTimeout(timeout);if(s.child){await Promise.race([s.done,new Promise(resolve=>{timeout=setTimeout(resolve,1500);})]);clearTimeout(timeout);}if(s.child)throw Error('Terminal cleanup not confirmed');}
 async function stop(id){const s=get(id);if(s.status!=='running')throw Error('Terminal is not running');await terminate(s);return meta(s);}
 async function close(id,{dismiss=false}={}){const s=get(id);await terminate(s);if(s.cleanup==='unconfirmed'&&!dismiss)throw Error('Terminal cleanup unconfirmed; inspect external processes before dismissing this session');sessions.delete(id);const g=containing(id);if(g)removeFrom(g,id);if(active===id){const next=g?.active||groups[0]?.active||null;active=null;if(next)select(next);}notify();}
 async function closeAll(){const result=await Promise.allSettled([...sessions.keys()].map(close));if(result.some(r=>r.status==='rejected'))throw Error('Some terminal processes could not be confirmed stopped');}
 function restart(id){const s=get(id);if(s.status!=='exited')throw Error('Close running terminal before restart');if(s.cleanup==='unconfirmed')throw Error('Cleanup unconfirmed; inspect external processes and dismiss session before starting another');start(s);select(id);}
 async function shutdown(){closing=true;clearTimeout(timer);await closeAll();}
 return {state,create,select,setProfile,setPreferredProfile,read,input,resize,rename,stop,close,restart,closeAll,shutdown,get,available,visible,split,move,arrange,maximize,size};
}
module.exports={createTerminalManager,profiles,available,outputFilter,helperPath,hostEnvironment,inspectInterpreter};
