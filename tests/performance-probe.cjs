'use strict';
// Controlled synthetic workload. No external sites, no user data.
const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{performance}=require('node:perf_hooks');
const profile=process.env.ZERO_BENCH_PROFILE;if(!profile)throw Error('Use benchmark runner');
app.setPath('userData',profile);const started=performance.now(),measures={};let server;
require('../src/main.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn){for(let i=0;i<150;i++){const v=await fn();if(v)return v;await delay(100);}throw Error('Benchmark readiness timed out');}
async function measure(name,fn){const start=performance.now();const result=await fn();(measures[name]??=[]).push(Math.round((performance.now()-start)*100)/100);return result;}
function metrics(){
 const rows=app.getAppMetrics();
 return {processCount:rows.length,workingSetKiB:rows.reduce((sum,p)=>sum+(p.memory?.workingSetSize||0),0),browserWorkingSetKiB:rows.filter(p=>p.type==='Browser').reduce((sum,p)=>sum+(p.memory?.workingSetSize||0),0),rendererWorkingSetKiB:rows.filter(p=>p.type==='Tab').reduce((sum,p)=>sum+(p.memory?.workingSetSize||0),0),cpuPercentSum:rows.reduce((sum,p)=>sum+(p.cpu?.percentCPUUsage||0),0)};
}
async function main(){
 const html='<title>Zero synthetic benchmark</title><h1>Synthetic benchmark</h1>'+Array.from({length:450},(_,i)=>'<button>Control '+i+'</button>').join('')+'<table><tbody>'+Array.from({length:100},(_,i)=>'<tr><td>Item '+i+'</td><td>'+i+'</td></tr>').join('')+'</tbody></table>';
 server=http.createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+server.address().port;
 await app.whenReady();const w=await until(()=>BrowserWindow.getAllWindows()[0]);await until(()=>w.webContents.executeJavaScript('Boolean(window.zero && document.querySelector("#tabs button"))').catch(()=>false));
 const ui=code=>w.webContents.executeJavaScript(code),ok=async line=>{const r=await ui('window.zero.command('+JSON.stringify(line)+')');assert(r.ok,JSON.stringify({command:line.split(' ').slice(0,2).join(' '),code:r.code,message:r.message}));return r.data;};
 console.log('BENCH_READY '+Math.round(performance.now()-started));
 await ok('open '+origin);await delay(1500);metrics();await delay(1000);const idle=metrics();
 for(let i=0;i<3;i++){await measure('scan500',()=>ok('page scan 500'));await measure('extract100Rows',()=>ok('extract table'));}
 const active=(await ui('window.zero.getState()')).active;
 const additional=await measure('newTab',()=>ok('tab new'));await ok('open '+origin);await delay(700);const secondTab=metrics();await measure('closeTab',()=>ok('tab close '+additional));await ok('tab switch '+active);await delay(700);const afterClose=metrics();
 const target=await until(()=>w.contentView.children.find(v=>v.webContents?.getURL().startsWith(origin)));async function reload(){const loaded=new Promise(resolve=>target.webContents.once('did-finish-load',resolve));await ok('reload');await loaded;}
 for(let i=0;i<3;i++){await measure('reloadWithoutCapture',reload);await ok('network start');await measure('reloadWithCapture',reload);await ok('network stop');}
 const definition={version:1,name:'Benchmark extraction',origin,steps:[{action:'extract',kind:'table'}]};
 const row=await ui('window.zero.workflowLibrary('+JSON.stringify({action:'save',id:null,workflow:definition})+')');
 for(let i=0;i<3;i++){const approval=await ok('workflow prepare '+row.id);await measure('workflowExtraction',()=>ok(approval.command));}
 await ui('window.zero.workflowLibrary('+JSON.stringify({action:'delete',id:row.id})+')');
 const list=await ok('extension list'),id='zero.table-exporter';
 if(!list.installed.some(x=>x.manifest.id===id)){const review=await ok('extension install '+id);await ok(review.command);}
 await ok('extension enable '+id);
 for(let i=0;i<3;i++){const approval=await ok('extension prepare '+id);await measure('extensionExtraction',()=>ok(approval.command));}
 for(let i=0;i<10;i++)await measure('repeatedNavigation',()=>ok('open '+origin+'/?iteration='+i));
 const afterBrowsing=metrics();
 const report={environment:{platform:os.platform(),release:os.release(),arch:os.arch(),cpu:os.cpus()[0]?.model,logicalCPUs:os.cpus().length,ramMiB:Math.round(os.totalmem()/1024/1024),electron:process.versions.electron,chromium:process.versions.chrome,node:process.versions.node,commit:process.env.GITHUB_SHA||'local-unrecorded'},fixture:{buttons:450,tableRows:100,scanLimit:500,networkReloadPairs:3,browsingIterations:10},elapsedSinceMainMs:Math.round(performance.now()-started),measures,idle,secondTab,afterClose,afterBrowsing};
 console.log('BENCH_MEASURE '+JSON.stringify(report));console.log('BENCH_SHUTDOWN_BEGIN');w.close();
}
app.on('will-quit',()=>{server?.closeAllConnections();server?.close();});
const watchdog=setTimeout(()=>{console.error('Benchmark watchdog');app.exit(1);},100000);watchdog.unref();
main().catch(e=>{console.error(e);app.exit(1);});
