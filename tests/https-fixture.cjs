'use strict';
const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),https=require('node:https'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{execFileSync,spawn}=require('node:child_process');
const root=process.env.ZERO_HTTPS_FIXTURE;if(!root)throw Error('Use isolated fixture runner');
const removed=process.env.ZERO_HTTPS_TRUST_REMOVED==='1';
app.setPath('userData',path.join(root,removed?'removed-profile':'profile'));app.setPath('downloads',root);const servers=[];
app.commandLine.appendSwitch('host-resolver-rules','MAP zero-mixed.test 127.0.0.1');
require('../src/main.cjs');
function stage(name){console.log('HTTPS_STAGE '+name);}
async function bounded(label,promise,ms=15000){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label+' timed out')),ms);})]);}finally{clearTimeout(timer);}}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<100;i++){const v=await fn();if(v)return v;await delay(100);}throw Error('HTTPS fixture timed out');}
async function listen(server){servers.push(server);await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r);});return server.address().port;}
app.on('will-quit',()=>{for(const s of servers){s.closeAllConnections();s.close();}});
async function main(){
 let mixedRequests=0,securePort=0;
 stage('servers');const plain=await listen(http.createServer((req,res)=>{if(req.headers.host?.startsWith('zero-mixed.test:'))mixedRequests++;if(req.url==='/upgrade'){res.writeHead(302,{Location:'https://127.0.0.1:'+securePort});res.end();return;}res.writeHead(200,{'Content-Type':'text/plain','Access-Control-Allow-Origin':'*'});res.end('loopback fixture');}));
 const ports={};
 for(const kind of ['valid','mismatch','untrusted','expired']){
  ports[kind]=await listen(https.createServer({key:fs.readFileSync(path.join(root,kind+'.key')),cert:fs.readFileSync(path.join(root,kind+'.crt'))},(req,res)=>{
   if(req.url==='/downgrade'){res.writeHead(302,{Location:'http://127.0.0.1:'+plain});res.end();return;}
   if(req.url==='/download'){const data='TLS native download fixture';res.writeHead(200,{'Content-Type':'text/plain','Content-Disposition':'attachment; filename="tls-fixture.txt"','Content-Length':Buffer.byteLength(data)});res.end(data);return;}
   res.writeHead(200,{'Content-Type':'text/html','X-Content-Type-Options':'nosniff','Strict-Transport-Security':'max-age=3600','Set-Cookie':'fixture=not-exported; Secure; HttpOnly; SameSite=Lax'});
   res.end('<title>Zero HTTPS fixture</title><p>Local HTTPS fixture</p><a id="tls-download" href="/download" download>Save HTTPS fixture</a>');
  }));
 }
 securePort=ports.valid;
 stage('app ready');await app.whenReady();
 const win=await until(()=>BrowserWindow.getAllWindows()[0]);stage('window');win.show();win.focus();await until(()=>bounded('renderer readiness',win.webContents.executeJavaScript('Boolean(window.zero && document.querySelector("#tabs button"))'),3000).catch(()=>false));stage('renderer ready');
 const run=async line=>{stage(line.split(' ').slice(0,2).join(' '));return bounded('command '+line.split(' ')[0],win.webContents.executeJavaScript('window.zero.command('+JSON.stringify(line)+')'),25000);};
 const ok=async line=>{const r=await run(line);assert(r.ok,JSON.stringify(r));return r.data;};
 const origin='https://127.0.0.1:'+ports.valid;
 await ok('open http://127.0.0.1:'+plain);stage('warmup document loaded');
 if(removed){const view=await until(()=>win.contentView.children.find(v=>v.webContents?.getURL().startsWith('http://127.0.0.1:')));await assert.rejects(bounded('removed trust',view.webContents.loadURL(origin)),e=>String(e).includes('ERR_CERT_AUTHORITY_INVALID'));console.log('PHASE7_TLS_TRUST_REMOVED trusted leaf rejected after CA removal and fresh process');win.close();return;}
 await ok('network start');await ok('open '+origin);
 const view=await until(()=>win.contentView.children.find(v=>v.webContents?.getURL().startsWith(origin)));
 assert.equal(view.webContents.getLastWebPreferences().sandbox,true);
 const target=path.join(root,'tls-fixture.txt');const worker=spawn('node',[path.join(__dirname,'native-browser-dialog.cjs'),'Save download from|Save As|Save new file','save',target,'phase101-https-download'],{stdio:'inherit'});const dialogDone=new Promise((r,j)=>{worker.once('error',j);worker.once('exit',code=>code===0?r():j(Error('HTTPS native download dialog failed')));});wFocus();function wFocus(){win.focus();view.webContents.focus();}
 await until(()=>view.webContents.isFocused());const rect=await view.webContents.executeJavaScript('document.querySelector("#tls-download").getBoundingClientRect().toJSON()'),wb=win.getContentBounds(),vb=view.getBounds();execFileSync('xdotool',['mousemove',String(Math.round(wb.x+vb.x+rect.x+rect.width/2)),String(Math.round(wb.y+vb.y+rect.y+rect.height/2)),'click','1']);await dialogDone;await until(()=>fs.existsSync(target));assert.equal(fs.readFileSync(target,'utf8'),'TLS native download fixture');console.log('PHASE101_HTTPS_DOWNLOAD_VERIFIED');

 const headers=await ok('security headers');assert(headers.available);assert(headers.findings.some(f=>f.evidence==='x-content-type-options: nosniff'));
 const cookies=await ok('security cookies');assert(cookies.rows.some(c=>c.secure&&c.httpOnly));assert(!JSON.stringify(cookies).includes('not-exported'));
 const transport=await ok('security transport');assert.equal(transport.origin,origin);assert(transport.tls.some(t=>t.state==='secure'));
 stage('loopback subresource');const mixed=await bounded('mixed content',view.webContents.executeJavaScript("fetch('http://127.0.0.1:"+plain+"').then(r=>r.ok?'allowed':'http-error').catch(()=> 'blocked')"));
 assert(['allowed','blocked'].includes(mixed));console.log('HTTPS_LOOPBACK_HTTP_BEHAVIOR '+mixed);
 stage('nontrustworthy HTTP hostname');const named=await bounded('mixed content named host',view.webContents.executeJavaScript("fetch('http://zero-mixed.test:"+plain+"').then(()=> 'allowed').catch(()=> 'blocked')"));assert.equal(named,'blocked');assert.equal(mixedRequests,0);console.log('PHASE7_MIXED_CONTENT named HTTP host blocked before request');
 await ok('open '+origin+'/downgrade');assert.equal(new URL(view.webContents.getURL()).protocol,'http:');await ok('open http://127.0.0.1:'+plain+'/upgrade');assert.equal(new URL(view.webContents.getURL()).protocol,'https:');console.log('PHASE7_TLS_REDIRECTS HTTP and HTTPS top-level transitions verified');
 for(const [kind,error] of [['mismatch','ERR_CERT_COMMON_NAME_INVALID'],['untrusted','ERR_CERT_AUTHORITY_INVALID'],['expired','ERR_CERT_DATE_INVALID']]){
  stage(kind);await assert.rejects(bounded(kind,view.webContents.loadURL('https://127.0.0.1:'+ports[kind])),e=>String(e).includes(error));
 }
 console.log('PHASE7_HTTPS_REGRESSION trusted local TLS, redacted cookie, hostname mismatch and untrusted certificate rejection verified');
 win.close();
}
const timeout=setTimeout(()=>{console.error('HTTPS watchdog');app.exit(1);},80000);timeout.unref();
main().catch(e=>{console.error(e);app.exit(1);});
