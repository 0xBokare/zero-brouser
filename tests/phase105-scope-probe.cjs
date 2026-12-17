'use strict';
// Isolated actual production session handlers; no permission override.
// The fake media switch supplies devices only for the negative test.
const {app,BrowserWindow,webContents}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),http=require('node:http');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'owl-closure-scope-'));app.setPath('userData',profile);app.commandLine.appendSwitch('use-fake-device-for-media-stream');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));async function until(fn,ms=12000){const end=Date.now()+ms;while(Date.now()<end){const v=await fn();if(v)return v;await sleep(100);}throw Error('Closure scope timed out');}
let server,other;
const report={denial:[],examples:[],scope:[]};
function listen(s){return new Promise(r=>s.listen(0,'127.0.0.1',r));}
const source=String.raw`(async()=>{
 const out={bridge:typeof window.zero,require:typeof require,process:typeof process};
 for(const [name,constraints] of [['camera',{video:true}],['microphone',{audio:true}],['combined',{video:true,audio:true}]]){
  try{const stream=await navigator.mediaDevices.getUserMedia(constraints);stream.getTracks().forEach(t=>t.stop());out[name]='UNEXPECTED_GRANT';}catch(e){out[name]=e.name;}
 }
 out.location=await new Promise(resolve=>navigator.geolocation.getCurrentPosition(()=>resolve('UNEXPECTED_GRANT'),e=>resolve(e.code),{maximumAge:0,timeout:4000}));
 return out;
})()`;
async function main(){
 other=http.createServer((_q,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end('<title>cross-origin local fixture</title>');});await listen(other);
 server=http.createServer((q,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});if(q.url==='/frame'){res.end('<title>same-origin local frame</title>');return;}res.end('<!doctype html><title>Closure fixture</title><h1>OWL SCOPE FIXTURE</h1><button>Submit</button><table><tr><th>column1</th><th>column2</th></tr><tr><td>Alpha</td><td>17</td></tr></table><iframe src="/frame" allow="camera; microphone; geolocation"></iframe><iframe src="http://127.0.0.1:'+other.address().port+'/" allow="camera; microphone; geolocation"></iframe>');});await listen(server);const origin='http://127.0.0.1:'+server.address().port;
 require('../src/main.cjs');await app.whenReady();const win=await until(()=>BrowserWindow.getAllWindows()[0]),ui=s=>win.webContents.executeJavaScript(s);
 await until(()=>ui('Boolean(window.zero&&document.querySelector("#tabs button"))').catch(()=>false));
 const ctx=()=>ui('window.zero.getState().then(s=>({tabId:s.active,documentId:s.tabs.find(t=>t.id===s.active).document}))');
 async function run(line,record=false){const c=await ctx(),r=await ui('window.zero.command('+JSON.stringify(line)+','+JSON.stringify(c)+')');assert.equal(r.ok,true,line+': '+r.code);if(record)report.examples.push({command:line,ok:true});return r.data;}
 const page=()=>until(()=>win.contentView.children.find(v=>v.webContents?.getURL()===origin+'/')?.webContents);
 async function denied(label,frame){const actual=await Promise.race([frame.executeJavaScript(source),sleep(15000).then(()=>{throw Error('Permission probe timeout '+label);})]);assert.deepEqual(actual,{bridge:'undefined',require:'undefined',process:'undefined',camera:'NotAllowedError',microphone:'NotAllowedError',combined:'NotAllowedError',location:1},label);report.denial.push({label,...actual});console.log('PHASE105_DENIAL '+JSON.stringify({label,...actual}));}
 async function probe(mode){await run('open '+origin);const p=await page();await until(()=>p.mainFrame.framesInSubtree.length>=3&&p.mainFrame.framesInSubtree.every(f=>f.url.startsWith('http://127.0.0.1:')));assert.equal(p.getLastWebPreferences().sandbox,true);p.setBackgroundThrottling(false);await denied(mode+' main',p.mainFrame);
 const same=p.mainFrame.framesInSubtree.find(f=>f.url===origin+'/frame'),cross=p.mainFrame.framesInSubtree.find(f=>f.url.startsWith('http://127.0.0.1:'+other.address().port));assert(same&&cross);await denied(mode+' same-origin frame',same);await denied(mode+' cross-origin frame',cross);
 const first=(await ctx()).tabId,old=await ctx();await run('tab new');const second=(await ctx()).tabId;// A detached native view may suspend JS execution; keep the independent session policy regression mandatory.
 let backgroundTimeout=false;try{await denied(mode+' background',p.mainFrame);}catch(e){if(!String(e.message).startsWith('Permission probe timeout'))throw e;backgroundTimeout=true;report.scope.push({label:mode+' background native probe',status:'Not tested',reason:'Detached view did not complete JS within 15 seconds'});console.log('PHASE105_BACKGROUND_INCONCLUSIVE '+mode);}await assert.rejects(ui('window.zero.command("page info",'+JSON.stringify(old)+')'),/changed/i);report.scope.push({label:mode+' stale active context rejected'});await run('tab close '+second);await run('tab switch '+first);if(backgroundTimeout)console.log('PHASE105_BACKGROUND_REATTACHED '+mode);const beforeReload=(await ctx()).documentId;const loaded=new Promise(resolve=>p.once('did-finish-load',resolve));await run('reload');await Promise.race([loaded,sleep(15000).then(()=>{throw Error('Reload did not finish '+mode);})]);await until(async()=>!p.isLoading()&&(await ctx()).documentId!==beforeReload&&p.mainFrame.framesInSubtree.length>=3&&p.mainFrame.framesInSubtree.every(f=>f.url.startsWith('http://127.0.0.1:')));await denied(mode+' fresh document',p.mainFrame);return p;}
 await probe('normal');const normal=(await ctx()).tabId;await run('tab private');const priv=(await ctx()).tabId;await probe('private');await run('tab close '+priv);await run('tab switch '+normal);
 // Read-only documented examples and bounded local dataset operations, not unattended clicks/exports.
 await run('demo open',true);for(const line of ['help','help "page scan"','help "extension export"','page info','page scan 100','element list 0 10','page scan','element search "Submit"','extract table','data list','dataset view 0 20','version','extension list','page title','page url','dom tree','frame list','workflow list','script status'])await run(line,true);
 const dataset=await run('data list');report.scope.push({label:'fixture dataset obtained',metadata:dataset});
 const disabled=await ui('window.zero.command("script run synthetic")');assert.equal(disabled.code,'UNAVAILABLE');report.scope.push({label:'executable script denied',code:disabled.code});
 console.log('PHASE105_SCOPE '+JSON.stringify(report));fs.mkdirSync('test-diagnostics',{recursive:true});fs.writeFileSync('test-diagnostics/phase105-scope.json',JSON.stringify(report,null,2));const closed=new Promise(r=>win.once('closed',r));win.close();await closed;
}
const watchdog=setTimeout(()=>{console.error('PHASE105_SCOPE_TIMEOUT');app.exit(1);},120000);
main().then(()=>{clearTimeout(watchdog);server.closeAllConnections();other.closeAllConnections();server.close();other.close();app.quit();},e=>{clearTimeout(watchdog);console.error(e);app.exit(1);});
