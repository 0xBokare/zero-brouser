'use strict';
// Test-only deterministic geolocation. Never enables an actual provider in 0xOwl.
const {app,BrowserWindow,session}=require('electron'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'owl-geo-probe-'));app.setPath('userData',profile);delete process.env.GOOGLE_API_KEY;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let server;
async function main(){
 server=http.createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end('<!doctype html><title>Isolated synthetic location fixture</title>');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));await app.whenReady();
 const origin='http://127.0.0.1:'+server.address().port,ses=session.fromPartition('owl-synthetic-geo');let target=null,approved=false;
 ses.webRequest.onBeforeRequest((d,cb)=>{try{cb({cancel:new URL(d.url).origin!==origin});}catch{cb({cancel:true});}});
 const scope=(c,o,d)=>{try{return c===target&&!c.isDestroyed()&&d?.isMainFrame===true&&c.getURL()===origin+'/'&&new URL(o).origin===origin&&(!d.requestingUrl||new URL(d.requestingUrl).origin===origin)&&(!d.embeddingOrigin||new URL(d.embeddingOrigin).origin===origin);}catch{return false;}};
 ses.setPermissionCheckHandler((c,p,o,d)=>p==='geolocation'&&approved&&scope(c,o,d));
 ses.setPermissionRequestHandler((c,p,cb,d)=>cb(p==='geolocation'&&approved&&scope(c,d?.requestingUrl||d?.securityOrigin,d)));
 const w=new BrowserWindow({webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});target=w.webContents;target.setWindowOpenHandler(()=>({action:'deny'}));await target.loadURL(origin+'/');
 const js=s=>target.executeJavaScript(s,true);target.debugger.attach('1.3');
 const override=async(lat,lon)=>target.debugger.sendCommand('Emulation.setGeolocationOverride',{latitude:lat,longitude:lon,accuracy:25});
 // Always install deterministic override before any allowed location request.
 await override(10,20);
 const get=()=>js('new Promise(r=>navigator.geolocation.getCurrentPosition(p=>r({latitude:p.coords.latitude,longitude:p.coords.longitude,accuracy:p.coords.accuracy}),e=>r({error:e.code}),{maximumAge:0,timeout:3000}))');
 assert.deepEqual(await get(),{error:1});
 approved=true;await target.loadURL(origin+'/');
 await target.debugger.sendCommand('Emulation.setGeolocationOverride',{});assert.deepEqual(await get(),{error:2});await override(10,20);const once=await get();assert.deepEqual(once,{latitude:10,longitude:20,accuracy:25});
 await js('(()=>{window.syntheticPositions=[];window.syntheticWatch=navigator.geolocation.watchPosition(p=>window.syntheticPositions.push({latitude:p.coords.latitude,longitude:p.coords.longitude}),e=>window.syntheticPositions.push({error:e.code}),{maximumAge:0,timeout:3000});return true})()');
 async function waitPosition(lat,lon){const end=Date.now()+5000;while(Date.now()<end){const got=await js('window.syntheticPositions');if(got.some(p=>p.latitude===lat&&p.longitude===lon))return true;await sleep(100);}return false;}
 assert(await waitPosition(10,20));await override(11,21);assert(await waitPosition(11,21));
 approved=false;await override(12,22);const watchContinued=await waitPosition(12,22);
 await js('navigator.geolocation.clearWatch(window.syntheticWatch)');const count=await js('window.syntheticPositions.length');await override(13,23);await sleep(300);assert.equal(await js('window.syntheticPositions.length'),count);
 await target.loadURL(origin+'/');await override(10,20);assert.deepEqual(await get(),{error:1});
 target.debugger.detach();const old=target,done=new Promise(r=>old.once('destroyed',r));w.destroy();await Promise.race([done,sleep(5000).then(()=>{throw Error('Geolocation guest destruction timed out')})]);assert(old.isDestroyed());
 const report={providerUnavailableOverride:true,oneTime:true,watchUpdates:true,watchContinuedAfterPolicyRevocation:watchContinued,fixtureClearWatch:true,freshDocumentDenied:true,limitations:'Synthetic Chromium override in isolated test process. Does not verify actual provider, physical coordinates, trusted native watch indicator or production watch cancellation.'};fs.mkdirSync('test-diagnostics',{recursive:true});fs.writeFileSync('test-diagnostics/phase102-location-api.json',JSON.stringify(report,null,2));console.log('PHASE102_LOCATION_API '+JSON.stringify(report));
}
const watchdog=setTimeout(()=>{console.error('PHASE102_LOCATION_API_TIMEOUT');app.exit(1)},50000);
app.on('window-all-closed',()=>{});
main().then(()=>{clearTimeout(watchdog);server.closeAllConnections();server.close();app.quit();},e=>{clearTimeout(watchdog);console.error(e.stack);app.exit(1)});
