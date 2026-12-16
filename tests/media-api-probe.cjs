'use strict';
// Standalone test process only: never imported by the app and never packaged.
// All devices are Chromium synthetic sources. No shared permission state or public URLs.
const {app,BrowserWindow,session}=require('electron'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'owl-device-probe-'));
app.setPath('userData',profile);
app.commandLine.appendSwitch('use-fake-device-for-media-stream');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fixture='<!doctype html><title>0xOwl isolated device API probe</title><h1>Synthetic fixture</h1><video muted autoplay playsinline></video>';
let server;
async function main(){
 server=http.createServer((_req,res)=>{res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(fixture);});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 await app.whenReady();
 const origin='http://127.0.0.1:'+server.address().port,observations=[];
 const ses=session.fromPartition('owl-isolated-media-probe'),allowed=new Set();let target=null;
 function scope(c,originValue,d){
  if(!target||c!==target||c.isDestroyed()||d?.isMainFrame!==true||c.getURL()!==origin+'/')return false;
  try{return new URL(originValue).origin===origin&&(!d.requestingUrl||new URL(d.requestingUrl).origin===origin)&&(!d.embeddingOrigin||new URL(d.embeddingOrigin).origin===origin);}catch{return false;}
 }
 ses.setPermissionCheckHandler((c,p,o,d)=>{
  const ok=p==='media'&&scope(c,o,d)&&allowed.has(d.mediaType);
  if(p==='media')observations.push({path:'check',type:['audio','video'].includes(d?.mediaType)?d.mediaType:'unknown',main:d?.isMainFrame===true,allowed:ok});
  return ok;
 });
 ses.setPermissionRequestHandler((c,p,cb,d)=>{
  const types=Array.isArray(d?.mediaTypes)?d.mediaTypes:[];
  const ok=p==='media'&&scope(c,d?.requestingUrl||d?.securityOrigin,d)&&types.length>0&&types.every(t=>allowed.has(t)&&['audio','video'].includes(t));
  if(p==='media')observations.push({path:'request',types:types.map(t=>['audio','video'].includes(t)?t:'unknown'),main:d?.isMainFrame===true,allowed:ok});
  cb(ok);
 });
 const create=async()=>{const w=new BrowserWindow({show:true,webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});target=w.webContents;target.setWindowOpenHandler(()=>({action:'deny'}));await target.loadURL(origin+'/');return w;};
 let w=await create();
 const js=s=>target.executeJavaScript(s,true);
 const deny=async constraints=>{const result=await js('(async()=>{try{const s=await navigator.mediaDevices.getUserMedia('+JSON.stringify(constraints)+');s.getTracks().forEach(t=>t.stop());return "UNEXPECTED_GRANT";}catch(e){return e.name;}})()');assert.equal(result,'NotAllowedError');};
 await deny({video:true});await deny({audio:true});await deny({audio:true,video:true});
 const results=[];
 for(const [name,types] of [['camera',['video']],['microphone',['audio']],['combined',['audio','video']]]){
  allowed.clear();for(const t of types)allowed.add(t);
  const constraints={audio:types.includes('audio'),video:types.includes('video')};
  const value=await js('(async()=>{const s=await navigator.mediaDevices.getUserMedia('+JSON.stringify(constraints)+');window.syntheticStream=s;const result={tracks:s.getTracks().map(t=>({kind:t.kind,state:t.readyState})),videoFrame:false,audioSample:false};if(s.getVideoTracks().length){const v=document.querySelector("video");v.srcObject=s;await v.play();await new Promise(r=>v.requestVideoFrameCallback(()=>r()));result.videoFrame=v.videoWidth>0&&v.videoHeight>0;}if(s.getAudioTracks().length){const ctx=new AudioContext();await ctx.resume();const src=ctx.createMediaStreamSource(s),a=ctx.createAnalyser();src.connect(a);await new Promise(r=>setTimeout(r,200));const samples=new Float32Array(a.fftSize);a.getFloatTimeDomainData(samples);result.audioSample=ctx.currentTime>0&&samples.every(Number.isFinite);await ctx.close();}return result;})()');
  assert.deepEqual(value.tracks.map(t=>t.kind).sort(),[...types].sort());assert(value.tracks.every(t=>t.state==='live'));
  if(constraints.video)assert(value.videoFrame);if(constraints.audio)assert(value.audioSample);
  allowed.clear();
  const afterPolicyRevoke=await js('window.syntheticStream.getTracks().map(t=>t.readyState)');
  assert(afterPolicyRevoke.every(s=>s==='live'),'Permission deletion is not active stream termination');
  const stopped=await js('(()=>{const t=window.syntheticStream.getTracks();t.forEach(x=>x.stop());document.querySelector("video").srcObject=null;return t.map(x=>x.readyState)})()');
  assert(stopped.every(s=>s==='ended'));results.push({name,types,videoFrame:value.videoFrame,audioSample:value.audioSample,afterPolicyRevoke,fixtureStop:stopped});
  await deny(constraints);
 }
 // The actual supported API surface is checked at runtime; do not infer capture
 // state from playback, audibility or permission grant state.
 const captureApi=Object.fromEntries(['isCapturingAudio','isCapturingVideo','isBeingCaptured','isCurrentlyAudible'].map(k=>[k,typeof target[k]]));
 allowed.add('video');
 await js('(async()=>{window.syntheticStream=await navigator.mediaDevices.getUserMedia({video:true});return true})()');
 const old=target;allowed.clear();const destroyed=new Promise(resolve=>old.once('destroyed',resolve));w.destroy();await Promise.race([destroyed,sleep(5000).then(()=>{throw Error('Native WebContents destruction timed out')})]);assert(old.isDestroyed());
 target=null;w=await create();await deny({video:true});await deny({audio:true});w.destroy();target=null;
 assert(observations.some(o=>o.allowed)&&observations.some(o=>!o.allowed));
 const report={electron:process.versions.electron,chromium:process.versions.chrome,results,observations,captureApi,oldContentsDestroyed:true,freshDocumentDenied:true,limitations:'Separate controlled test session only. Fixture stop and destroyed WebContents are not independent physical capture cessation evidence; no production approval or trusted active-use indicator.'};
 fs.mkdirSync('test-diagnostics',{recursive:true});fs.writeFileSync('test-diagnostics/phase102-media-api.json',JSON.stringify(report,null,2));console.log('PHASE102_MEDIA_API '+JSON.stringify(report));
}
const watchdog=setTimeout(()=>{console.error('PHASE102_MEDIA_API_TIMEOUT');app.exit(1)},55000);
main().then(()=>{clearTimeout(watchdog);server.closeAllConnections();server.close();app.quit();},e=>{clearTimeout(watchdog);console.error(e.message);app.exit(1)});
app.on('window-all-closed',()=>{});
