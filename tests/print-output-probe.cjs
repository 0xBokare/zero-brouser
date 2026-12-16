'use strict';
// Test-only real Chromium print-to-PDF output of the actual sandboxed browser guest.
// This does not dispatch a printer job or expose a production export/IPC capability.
const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'owl-print-probe-'));app.setPath('userData',profile);
let server;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=12000){const end=Date.now()+ms;while(Date.now()<end){const v=await fn();if(v)return v;await sleep(100);}throw Error('Print probe timed out');}
async function main(){
 server=http.createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><title>0xOwl synthetic print fixture</title><style>@page{size:A4;margin:20mm}.second{break-before:page}</style><h1>OWL PRINT ALPHA ONE</h1><section class="second"><h1>OWL PRINT ALPHA TWO</h1></section>');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 require('../src/main.cjs');await app.whenReady();const w=await until(()=>BrowserWindow.getAllWindows()[0]);const ui=s=>w.webContents.executeJavaScript(s);
 await until(()=>ui('Boolean(window.zero&&document.querySelector("#tabs button"))').catch(()=>false));
 const command=async line=>{const x=await ui('window.zero.command('+JSON.stringify(line)+')');assert.equal(x.ok,true,x.code);return x.data;};
 async function qualify(privateTab){
  if(privateTab)await command('tab private');await command('open '+origin);
  const page=await until(()=>w.contentView.children.find(v=>v.webContents?.getURL()===origin+'/')?.webContents);
  await until(()=>page.executeJavaScript('document.readyState==="complete"'));
  assert.equal(page.getLastWebPreferences().sandbox,true);assert.equal(page.session.isPersistent(),!privateTab);
  const pdf=await page.printToPDF({preferCSSPageSize:true,printBackground:false});assert(Buffer.isBuffer(pdf));assert(pdf.subarray(0,5).equals(Buffer.from('%PDF-')));
  const name=privateTab?'private':'normal',file=path.join(profile,name+'.pdf');fs.writeFileSync(file,pdf,{mode:0o600,flag:'wx'});
  const info=execFileSync('pdfinfo',[file],{encoding:'utf8',timeout:5000}),text=execFileSync('pdftotext',['-layout',file,'-'],{encoding:'utf8',timeout:5000});assert.match(info,/Pages:\s+2\b/);
  const pages=text.split('\f').filter(p=>p.trim());assert.equal(pages.length,2);assert.match(pages[0],/OWL PRINT ALPHA ONE/);assert.match(pages[1],/OWL PRINT ALPHA TWO/);assert(!pages[0].includes('ALPHA TWO'));assert(!pages[1].includes('ALPHA ONE'));
  fs.unlinkSync(file);
  if(privateTab){const id=await ui('window.zero.getState().then(s=>s.active)');await command('tab close '+id);}
  return {name,bytes:pdf.length,pages:2,markersVerified:true};
 }
 const results=[await qualify(false),await qualify(true)];
 const report={electron:process.versions.electron,chromium:process.versions.chrome,results,limitations:'Actual Chromium PDF bytes from app guest, test-only printToPDF call. Not system dialog output, a CUPS job or physical printing.'};
 fs.mkdirSync('test-diagnostics',{recursive:true});fs.writeFileSync('test-diagnostics/phase102-print-output.json',JSON.stringify(report,null,2));console.log('PHASE102_PRINT_OUTPUT '+JSON.stringify(report));
 const closed=new Promise(r=>w.once('closed',r));w.close();await closed;
}
const watchdog=setTimeout(()=>{console.error('PHASE102_PRINT_OUTPUT_TIMEOUT');app.exit(1);},55000);
main().then(()=>{clearTimeout(watchdog);server.closeAllConnections();server.close();app.quit();},e=>{clearTimeout(watchdog);console.error(e.message);app.exit(1);});
