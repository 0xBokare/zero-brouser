'use strict';
// Actual native PTY commands, no browser bridge. Host-changing tests are restricted
// to explicitly authorized GitHub-hosted disposable Linux jobs.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync,spawnSync}=require('node:child_process');
const {createTerminalManager,available,profiles,inspectInterpreter}=require('../src/main/local/terminal.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=15000){const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await delay(40);}throw Error('Host parity timeout: '+label);}
function installed(pkg){const p=spawnSync('/usr/bin/dpkg-query',['-W','-f=${Status}',pkg],{encoding:'utf8'});return p.status===0&&p.stdout.trim()==='install ok installed';}
async function main(){
 assert(process.getuid()!==0,'Host parity must use non-root shell');
 assert(available()&&profiles().bash,'Linux Bash PTY required');
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'owl-host-parity-')),m=createTerminalManager(),results=[];
 const session=m.create({profile:'bash',cwd:root});
 const out=(after=0)=>m.read(session.id,after).entries.map(e=>e.text).join('');
 const send=text=>m.input(session.id,text);
 const cursor=()=>m.read(session.id,0).last;
 async function run(label,command,ms=20000,expected=0){
  const after=cursor();send(command+"; owl_rc=$?; printf '\\nOWL_%s:%s\\n' '"+label+"' \"$owl_rc\"\n");
  await until(()=>new RegExp('(?:^|\\r?\\n)OWL_'+label+':-?\\d+\\r?\\n').test(out(after)),label,ms);
  const match=out(after).match(new RegExp('(?:^|\\r?\\n)OWL_'+label+':(-?\\d+)\\r?\\n'));
  assert.equal(Number(match[1]),expected,label);results.push({label,exit:Number(match[1])});console.log('HOST_PARITY_PASS '+label+' '+match[1]);return out(after);
 }
 try{
  await until(()=>m.get(session.id).pid&&out().length>0,'Bash startup');m.resize(session.id,100,32);
  await run('host','test -t 0 && test -t 1 && test "$(id -u)" -ne 0 && test "$HOME" = "$(getent passwd "$(id -u)" | cut -d: -f6)" && test "$TERM" = xterm-256color && test -z "$APPDIR" && test -z "$ELECTRON_RUN_AS_NODE" && uname -s && command -v apt dpkg python3 node git');
  await run('filesystem','cd /tmp && test "$PWD" = /tmp && test -d /etc && ls /usr/bin >/dev/null && cd ~ && test "$PWD" = "$HOME" && cd - >/dev/null && cd '+JSON.stringify(root));
  await run('shell','export OWL_FIXTURE=host; owl_func(){ printf "%s" "$OWL_FIXTURE"; }; touch a.txt b.txt; test "$(owl_func)" = host && test "$(printf "%s " *.txt)" = "a.txt b.txt " && printf "%s\\n" "$OWL_FIXTURE" | grep -Fx host');
  await run('alias_define',"alias owl_fixture='printf alias-ok'");
  await run('alias_use','test "$(owl_fixture)" = alias-ok');
  await run('python','printf \'import sys; print("PYTHON_OK", sys.argv[1])\\n\' > demo.py && python3 demo.py "arg with spaces" | grep -Fx "PYTHON_OK arg with spaces"');
  await run('node','printf \'console.log("NODE_OK", process.argv[2])\\n\' > demo.mjs && node demo.mjs "arg with spaces" | grep -Fx "NODE_OK arg with spaces"');
  await run('venv','python3 -m venv .venv && . .venv/bin/activate && python -c "import sys; assert sys.prefix != sys.base_prefix" && python -m pip --version',90000);
  const customScript=path.join(root,'venv-proof.py');fs.writeFileSync(customScript,'import sys\nassert sys.prefix != sys.base_prefix\nprint("CUSTOM_VENV_OK")\n');
  const custom=inspectInterpreter(path.join(root,'.venv/bin/python'));const selected=m.create({profile:'python',cwd:root,script:customScript,interpreter:custom});await until(()=>m.get(selected.id).status==='exited','explicit venv interpreter');assert.equal(m.get(selected.id).exitCode,0);assert(m.read(selected.id,0).entries.map(e=>e.text).join('').includes('CUSTOM_VENV_OK'));await m.close(selected.id);m.select(session.id);results.push({label:'custom_venv',exit:0});console.log('HOST_PARITY_PASS custom_venv 0');
  await run('venv_continuity','test "$VIRTUAL_ENV" = "$PWD/.venv" && test "$(command -v python)" = "$VIRTUAL_ENV/bin/python" && deactivate && test -z "$VIRTUAL_ENV"');
  await run('git','git init -q && git add demo.py && git status --porcelain | grep -Fx "A  demo.py"');
  await run('package_info','apt --version && apt-cache policy tree && dpkg --print-architecture && dpkg-query -W bash && npm --version');
  const optional=['gcc','clang','make','rustc','cargo','go','java','tsc','pipx','pnpm','nvm','fnm','conda','htop','tmux'];
  for(const name of optional){const p=await run('detect_'+name,'if command -v '+name+' >/dev/null; then printf "TOOL_%s\\n" PRESENT; else printf "TOOL_%s\\n" MISSING; fi');results.push({tool:name,available:p.includes('TOOL_PRESENT')});}
  // Exercise actual TTY suspension, foreground resume and Ctrl+C.
  let after=cursor();send('sleep 20\n');await delay(350);send('\x1a');await until(()=>/Stopped/i.test(out(after)),'Ctrl+Z stopped job');after=cursor();send('fg\n');await delay(300);send('\x03');await run('job_control','test "$(jobs -pr | wc -l)" -eq 0');
  // Full-screen programs: assert terminal output and return to the real shell.
  for(const [name,cmd,ready,quit] of [['nano','nano demo.py',/GNU nano/i,'\x18'],['vim','vim -Nu NONE -n -i NONE demo.py',/\x1b\[\?1049h/,':q\n'],['top','top -d 0.2',/Tasks:/,'q'],['less','less -+F demo.py',/PYTHON_OK/,'q']]){
   after=cursor();send('LC_ALL=C '+cmd+"; printf '\\nOWL_%s:%s\\n' '"+name+"' \"$?\"\n");
   await until(()=>ready.test(out(after)),name+' fullscreen');m.resize(session.id,110,35);await delay(200);send(quit);
   await until(()=>new RegExp('(?:^|\\r?\\n)OWL_'+name+':0\\r?\\n').test(out(after)),name+' exit');
   results.push({label:name,exit:0,alternateScreen:out(after).includes('\x1b[?1049h')});console.log('HOST_PARITY_PASS '+name);
  }
  if(process.env.OWL_DISPOSABLE_PACKAGE_TEST==='1'){
   assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
   await run('sudo_noninteractive','sudo -n -v && test "$(sudo -n id -u)" = 0');
   const pkg=['tree','hello','figlet'].find(x=>!installed(x));assert(pkg,'No absent approved harmless fixture package');
   await run('package_install','sudo -n apt-get -o DPkg::Lock::Timeout=30 install -y --no-install-recommends '+pkg,180000);
   assert(installed(pkg),'Host package DB did not record installation');
   const flag=pkg==='figlet'?'-v':'--version';
   await run('package_verify',pkg+' '+flag+' && dpkg-query -W '+pkg);
   const external=execFileSync('/usr/bin/'+pkg,[flag],{encoding:'utf8',timeout:5000});assert(external.length>0);
   results.push({label:'actual_package_install',package:pkg,hostDatabase:true,externalExecutable:true,passwordAuth:false});
   // This is deliberately noninteractive sudo; no password authentication claim.
   const pidFile=path.join(root,'sudo-fixture.pid');
   after=cursor();send("sudo -n /bin/sh -c 'echo $$ > \"$1\"; exec /bin/sleep 20' sh "+JSON.stringify(pidFile)+"\n");
   try{await until(()=>fs.existsSync(pidFile)&&Number(fs.readFileSync(pidFile,'utf8'))>1,'elevated foreground startup');}catch(e){console.error('ELEVATED_FIXTURE_DIAGNOSTIC '+JSON.stringify(out(after).slice(-1500)));throw e;}
   const elevated=Number(fs.readFileSync(pidFile,'utf8'));const statusPath='/proc/'+elevated+'/status';assert.match(fs.readFileSync(statusPath,'utf8'),/^Uid:\s+0\s+0\s+0\s+0/m);
   const interruptStart=Date.now();send('\x03');
   await until(()=>{try{return /^State:\s+Z/m.test(fs.readFileSync(statusPath,'utf8'));}catch(e){if(e.code==='ENOENT')return true;throw e;}},'elevated foreground process exited after Ctrl+C',6000);
   // Interactive Bash may discard commands following an interrupted foreground job.
   // Read its status on a separate input line, not a chained command.
   await delay(200);after=cursor();send("printf '\\nOWL_%s:%s\\n' 'sudo_interrupt' \"$?\"\n");
   await until(()=>/(?:^|\r?\n)OWL_sudo_interrupt:\d+\r?\n/.test(out(after)),'sudo foreground exit code');
   const exit=Number(out(after).match(/(?:^|\r?\n)OWL_sudo_interrupt:(\d+)\r?\n/)[1]);assert.equal(exit,130);results.push({label:'sudo_interrupt',exit,elapsedMs:Date.now()-interruptStart});console.log('HOST_PARITY_PASS sudo_interrupt '+exit);

   // Verify cleanup claims against an actual elevated child, without elevating
   // Electron or sending privileged cleanup signals. Fixture expires by itself.
   for(const mode of ['close','helper_loss']){
    const fixture=m.create({profile:'bash',cwd:root});const read=()=>m.read(fixture.id,0).entries.map(e=>e.text).join('');
    await until(()=>m.get(fixture.id).pid&&read().length>0,'elevated '+mode+' shell');
    const marker=path.join(root,'sudo-'+mode+'.pid');
    m.input(fixture.id,"sudo -n /bin/sh -c 'echo $$ > \"$1\"; exec /bin/sleep 8' sh "+JSON.stringify(marker)+"\n");
    await until(()=>fs.existsSync(marker)&&Number(fs.readFileSync(marker,'utf8'))>1,'elevated '+mode+' PID');
    const pid=Number(fs.readFileSync(marker,'utf8')),proc='/proc/'+pid+'/status';
    assert.match(fs.readFileSync(proc,'utf8'),/^Uid:\s+0\s+0\s+0\s+0/m);
    const running=()=>{try{return !/^State:\s+Z/m.test(fs.readFileSync(proc,'utf8'));}catch(e){if(e.code==='ENOENT')return false;throw e;}};
    if(mode==='close')await m.stop(fixture.id);else{m.get(fixture.id).child.kill('SIGKILL');await until(()=>m.get(fixture.id).status==='exited','helper lost');}
    const cleanup=m.get(fixture.id).cleanup,survived=running();if(survived||mode==='helper_loss')assert.equal(cleanup,'unconfirmed');
    if(cleanup==='unconfirmed'){await assert.rejects(m.close(fixture.id),/cleanup unconfirmed/);await until(()=>!running(),'bounded fixture natural exit',12000);await m.close(fixture.id,{dismiss:true});}else await m.close(fixture.id);
    results.push({label:'elevated_'+mode,cleanup,survived});console.log('HOST_PARITY_PASS elevated_'+mode+' '+cleanup+' survivor='+survived);
   }m.select(session.id);

  }else results.push({label:'sudo_and_package_install',status:'NOT TESTED: disposable CI not authorized'});
  send('exit 7\n');await until(()=>m.get(session.id).status==='exited','exit status');assert.equal(m.get(session.id).exitCode,7);assert.equal(m.get(session.id).cleanup,'confirmed');await m.close(session.id);
  fs.mkdirSync('test-diagnostics',{recursive:true});fs.writeFileSync('test-diagnostics/phase12-host-parity.json',JSON.stringify({results,platform:process.platform,release:os.release(),uid:process.getuid()},null,2));console.log('PHASE12_HOST_PARITY_PASS '+JSON.stringify(results));
 }finally{fs.mkdirSync('test-diagnostics',{recursive:true});fs.writeFileSync('test-diagnostics/phase12-host-parity-partial.json',JSON.stringify({results,platform:process.platform,release:os.release(),uid:process.getuid()},null,2));try{await m.shutdown();}finally{fs.rmSync(root,{recursive:true,force:true});}}
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
