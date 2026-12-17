'use strict';
// Password-auth fixture only: synthetic account, disposable hosted Linux,
// no credentials in command line, environment, reports or diagnostics.
const fs=require('node:fs'),os=require('node:os'),assert=require('node:assert/strict');
const {createTerminalManager,available,profiles}=require('../src/main/local/terminal.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label,ms=12000){const end=Date.now()+ms;while(Date.now()<end){const v=fn();if(v)return v;await delay(25);}throw Error('Sudo auth fixture timeout: '+label);}
async function main(){
 const mode=process.argv[2];assert(['auth','denied'].includes(mode));assert(process.getuid()!==0);assert(available()&&profiles().bash);
 const password=fs.readFileSync(0,'utf8').trim();assert(/^[0-9a-f]{32}$/.test(password),'Synthetic credential format invalid');
 const m=createTerminalManager();const s=m.create({profile:'bash',cwd:os.homedir()});
 const out=(after=0)=>m.read(s.id,after).entries.map(e=>e.text).join('');
 const cursor=()=>m.read(s.id,0).last,send=text=>m.input(s.id,text);
 const prompt='OWL_SUDO_PASSWORD_PROMPT: ';
 const noEcho=(after,secret)=>assert(!out(after).includes(secret),'Credential unexpectedly echoed');
 async function status(label){const after=cursor();send("printf '\\nOWL_%s:%s\\n' '"+label+"' \"$?\"\n");const pattern=new RegExp('(?:^|\\r?\\n)OWL_'+label+':(\\d+)\\r?\\n');const match=await until(()=>out(after).match(pattern),label+' status');return Number(match[1]);}
 try{
  await until(()=>m.get(s.id).pid&&out().length>0,'shell readiness');
  // Test that this account is not using a passwordless sudo policy.
  let after=cursor();send("sudo -k; sudo -n -v; printf '\\nOWL_%s:%s\\n' 'noninteractive' \"$?\"\n");
  const absent=await until(()=>out(after).match(/(?:^|\r?\n)OWL_noninteractive:(\d+)\r?\n/),'noninteractive denial');assert.notEqual(Number(absent[1]),0,'Unexpected noninteractive sudo permission');
  after=cursor();send("LC_ALL=C sudo -k -p 'OWL_SUDO_PASSWORD_PROMPT: ' "+(mode==='auth'?'-v':'/usr/bin/id -u')+"\n");
  // Do not mistake the echoed shell command for an actual prompt.
  await until(()=>out(after).split(prompt).length>=3||out(after).endsWith(prompt)||/not in the sudoers file|not allowed to execute|may not run sudo/i.test(out(after)),'password or policy prompt');
  if(mode==='auth'){
   await until(()=>out(after).endsWith(prompt),'actual password prompt');
   const wrong='wrong-'+password;const beforeWrong=cursor();send(wrong+'\n');
   await until(()=>/Sorry, try again|incorrect password|authentication failure/i.test(out(beforeWrong)),'wrong password rejected');noEcho(beforeWrong,wrong);noEcho(beforeWrong,password);
   await until(()=>out(beforeWrong).endsWith(prompt),'retry prompt');
   send('\x03');await delay(250);const cancelled=await status('cancelled');assert.notEqual(cancelled,0);
   after=cursor();send("LC_ALL=C sudo -k -p 'OWL_SUDO_PASSWORD_PROMPT: ' /usr/bin/id -u\n");await until(()=>out(after).endsWith(prompt),'authenticated prompt');
   const before=cursor();send(password+'\n');await until(()=>/(?:^|\r?\n)0\r?\n/.test(out(before)),'elevated UID after authentication');noEcho(before,password);
   const code=await status('authenticated');assert.equal(code,0);
   console.log('SUDO_PASSWORD_AUTH_PASS '+JSON.stringify({passwordRequired:true,wrongPasswordRejected:true,cancelExit:cancelled,authenticatedUid:0,exit:code,credentialEcho:false}));
  }else{
   if(out(after).endsWith(prompt)){const before=cursor();send(password+'\n');await until(()=>/not in the sudoers file|not allowed to execute|may not run sudo/i.test(out(after)),'authorization denied');noEcho(before,password);}
   else await until(()=>/not in the sudoers file|not allowed to execute|may not run sudo/i.test(out(after)),'authorization denied');
   const code=await status('denied');assert.notEqual(code,0);console.log('SUDO_PASSWORD_DENIAL_PASS '+JSON.stringify({denied:true,exit:code,credentialEcho:false}));
  }
  send('exit\n');await until(()=>m.get(s.id).status==='exited','fixture shell exit');await m.close(s.id);
 }finally{await m.shutdown();}
}
main().catch(e=>{console.error('SUDO_AUTH_FIXTURE_FAILED '+e.message);process.exitCode=1;});
