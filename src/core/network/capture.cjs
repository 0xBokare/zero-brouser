'use strict';
const {CommandError,guard}=require('../commands.cjs');
const MAX_ROWS=200,MAX_BYTES=1024*1024;
const TYPES=['Document','Stylesheet','Image','Media','Font','Script','TextTrack','XHR','Fetch','Prefetch','EventSource','WebSocket','Manifest','SignedExchange','Ping','CSPViolationReport','Preflight','Other'];
const METHODS=['GET','HEAD','POST','PUT','PATCH','DELETE','OPTIONS','CONNECT','TRACE'];
const known=(v,values,fallback='Other')=>values.includes(v)?v:fallback;
const number=v=>Number.isFinite(v)&&v>=0?Math.min(v,Number.MAX_SAFE_INTEGER):null;
function originOf(raw){try{const u=new URL(raw);return ['http:','https:','ws:','wss:'].includes(u.protocol)?u.origin.slice(0,256):null;}catch{return null;}}
function sanitizedURL(raw){const origin=originOf(raw);if(!origin)return '[non-HTTP resource]';try{return origin+(new URL(raw).pathname==='/'?'/':'/[path redacted]');}catch{return origin;}}
const CONTROLS=['content-security-policy','strict-transport-security','x-content-type-options','referrer-policy','permissions-policy','x-frame-options','cross-origin-opener-policy','cross-origin-resource-policy','cross-origin-embedder-policy'];
function responseHeaders(headers){
 const out={};
 for(const key of Object.keys(headers||{}).slice(0,256)){
  const name=key.toLowerCase();if(!CONTROLS.includes(name))continue;
  const raw=String(headers[key]).slice(0,8192).toLowerCase().trim();
  let value='present (value omitted)';
  if(name==='x-content-type-options')value=raw==='nosniff'?'nosniff':'unrecognized';
  if(name==='strict-transport-security'){const n=/\bmax-age\s*=\s*(\d{1,15})(?:\s*;|$)/.exec(raw);value=n?Number(n[1])===0?'max-age=0':'positive max-age':'unrecognized';}
  if(name==='content-security-policy'){value=raw.includes("'unsafe-inline'")||raw.includes("'unsafe-eval'")?'contains unsafe-inline/eval (context required)':'present (policy omitted)';if(/(?:^|;)\s*frame-ancestors(?:\s|;|$)/.test(raw))value+='; frame-ancestors directive observed';}
  if(name==='x-frame-options')value=known(raw,['deny','sameorigin'],'unrecognized');
  if(name==='referrer-policy')value=known(raw,['no-referrer','no-referrer-when-downgrade','origin','origin-when-cross-origin','same-origin','strict-origin','strict-origin-when-cross-origin','unsafe-url'],'present (value omitted)');
  if(name.startsWith('cross-origin-'))value=known(raw,['same-origin','same-site','cross-origin','same-origin-allow-popups','unsafe-none','require-corp','credentialless'],'present (value omitted)');
  out[name]=value;
 }
 return out;
}
function requestHeaders(headers){const out={};for(const k of Object.keys(headers||{}).slice(0,256)){const name=k.toLowerCase();if(['accept','content-type','origin','referer'].includes(name))out[name]='present (value omitted)';}return out;}
function timings(t){if(!t)return null;const out={};for(const k of ['dnsStart','dnsEnd','connectStart','connectEnd','sslStart','sslEnd','sendStart','sendEnd','receiveHeadersStart','receiveHeadersEnd'])if(number(t[k])!==null)out[k]=Math.round(t[k]*100)/100;return out;}
function tls(d){return d?{protocol:known(d.protocol,['TLS 1.0','TLS 1.1','TLS 1.2','TLS 1.3','QUIC'],'Other'),validFrom:number(d.validFrom),validTo:number(d.validTo)}:null;}
class Capture{
 constructor(){this.mode='stopped';this.rows=[];this.pending=new Map();this.next=1;this.dropped=0;this.seen=0;}
 status(){return {mode:this.mode,count:this.rows.length,seen:this.seen,dropped:this.dropped,transferredBytes:this.rows.reduce((n,r)=>n+(r.bytes||0),0),limit:MAX_ROWS};}
 clear(){this.rows=[];this.pending.clear();this.seen=0;this.dropped=0;}
 pause(mode='paused'){this.mode=mode;this.pending.clear();for(const r of this.rows)if(r.state==='pending')r.state='incomplete';}
 trim(){while(this.rows.length>MAX_ROWS){const old=this.rows.shift();for(const [id,row] of this.pending)if(row===old)this.pending.delete(id);this.dropped++;}}
 response(row,p){row.status=Number.isInteger(p.status)&&p.status>=100&&p.status<=599?p.status:null;row.headers=responseHeaders(p.headers);row.headersObserved=!!p.headers&&typeof p.headers==='object'&&Object.keys(p.headers).length<=256;row.mime=known(p.mimeType,['text/html','text/plain','text/css','application/json','application/javascript','text/javascript','image/png','image/jpeg','image/svg+xml','application/octet-stream'],'Other');row.cache=Boolean(p.fromDiskCache||p.fromServiceWorker||p.fromPrefetchCache||row.cache);row.timing=timings(p.timing);row.tls=tls(p.securityDetails);row.securityState=known(p.securityState,['secure','insecure','neutral','broken','unknown'],'unknown');}
 finish(row,ts,state){row.durationMs=number(ts-row.start)===null?null:Math.round((ts-row.start)*100000)/100;row.state=state;}
 event(method,p){
  if(this.mode!=='capturing'||!p||typeof p.requestId!=='string'||p.requestId.length>128)return;
  const id=p.requestId;let row=this.pending.get(id);
  if(method==='Network.requestWillBeSent'){
   let previous=null;
   if(row){if(p.redirectResponse){this.response(row,p.redirectResponse);this.finish(row,p.timestamp,'redirect');previous=row.id;}else this.finish(row,p.timestamp,'incomplete');this.pending.delete(id);}
   const origin=originOf(p.request?.url),initiatorOrigin=originOf(p.documentURL);
   row={id:this.next++,url:sanitizedURL(p.request?.url),origin,documentOrigin:initiatorOrigin,method:known(p.request?.method,METHODS),type:known(p.type,TYPES),initiator:known(p.initiator?.type,['parser','script','preload','SignedExchange','preflight','other']),status:null,mime:null,state:'pending',startedAt:number(p.wallTime)!==null&&p.wallTime<253402300799?new Date(p.wallTime*1000).toISOString():null,start:p.timestamp,frameId:String(p.frameId||'').slice(0,128),loaderId:String(p.loaderId||'').slice(0,128),redirectFrom:previous,requestHeaders:requestHeaders(p.request?.headers),headers:{},headersObserved:false,cache:false,timing:null,tls:null,securityState:null,bytes:null,durationMs:null,blockedReason:null,error:null};
   this.seen++;this.rows.push(row);this.pending.set(id,row);this.trim();return;
  }
  if(!row)return;
  if(method==='Network.responseReceived'){this.response(row,p.response||{});row.type=known(p.type,TYPES,row.type);}
  if(method==='Network.requestServedFromCache')row.cache=true;
  if(method==='Network.loadingFinished'){row.bytes=number(p.encodedDataLength);this.finish(row,p.timestamp,'finished');this.pending.delete(id);}
  if(method==='Network.loadingFailed'){row.error=/^net::ERR_[A-Z0-9_]{1,64}$/.test(p.errorText||'')?p.errorText:'Request failed (details omitted)';row.blockedReason=known(p.blockedReason,['mixed-content','csp','origin','inspector','subresource-filter','content-type','coep-frame-resource-needs-coep-header','corp-not-same-origin','corp-not-same-site'],'unknown');this.finish(row,p.timestamp,p.canceled?'cancelled':'failed');this.pending.delete(id);}
 }
 public(row){const {start,frameId,loaderId,...safe}=row;return structuredClone(safe);}
 list({query='',method='',type='',status='',sort='newest'}={}){return this.rows.filter(r=>(!query||JSON.stringify(this.public(r)).toLowerCase().includes(query.toLowerCase()))&&(!method||r.method===method)&&(!type||r.type===type)&&(!status||String(r.status||'')===status||r.state===status)).sort((a,b)=>sort==='duration'?(b.durationMs??-1)-(a.durationMs??-1):sort==='size'?(b.bytes??-1)-(a.bytes??-1):b.id-a.id).map(r=>this.public(r));}
 info(id){const r=this.rows.find(r=>r.id===Number(id));if(!r)throw new CommandError('UNAVAILABLE','Request not retained');return this.public(r);}
 document(frame){return this.rows.findLast(r=>r.type==='Document'&&r.frameId===frame.id&&r.loaderId===frame.loaderId&&r.status!==null&&r.state!=='redirect');}
 export(){const out={format:'zero-network',version:1,generatedAt:new Date().toISOString(),limitations:'Redacted top-level CDP session metadata only; not HAR. Bodies, raw headers, paths, credentials and query strings omitted. Cache/worker/OOPIF coverage incomplete; timing offsets are relative to requestTime.',summary:this.status(),requests:this.list()};const payload=JSON.stringify(out,null,2)+'\n';if(Buffer.byteLength(payload)>MAX_BYTES)throw new CommandError('LIMIT','Export exceeds 1 MiB');return payload;}
}
function check(t){if(t.private||t.retiring||t.contents.isDestroyed()||t.contents.isCrashed())throw new CommandError('DENIED','Network capture unavailable in private or unavailable targets');return t.network;}
async function start(t,signal){const c=check(t),d=t.contents.debugger;if(c.mode==='capturing')return c.status();guard(signal);if(!d.isAttached())d.attach('1.3');try{await d.sendCommand('Network.enable',{maxTotalBufferSize:65536,maxResourceBufferSize:1024,maxPostDataSize:0});guard(signal);if(!d.isAttached())throw new CommandError('CANCELLED','Debugger detached');c.mode='capturing';}catch(e){c.pause('stopped');if(d.isAttached())await d.sendCommand('Network.disable').catch(()=>{});throw e;}return c.status();}
async function stop(t,signal,mode='stopped'){const c=check(t);c.pause(mode);const d=t.contents.debugger;if(d.isAttached())await d.sendCommand('Network.disable');guard(signal);return c.status();}
module.exports={Capture,MAX_ROWS,originOf,sanitizedURL,responseHeaders,requestHeaders,check,start,stop};
