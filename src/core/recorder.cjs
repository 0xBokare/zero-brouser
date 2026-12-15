'use strict';
const {randomUUID}=require('node:crypto');
const {CommandError,guard}=require('./commands.cjs');
const {validate}=require('./workflows.cjs');
const elements=require('./elements.cjs');
const PLACEHOLDER='REPLACE_WITH_NON_SECRET_VALUE';
const LIMIT=30;
function safeLocation(value){try{const u=new URL(value);if(['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!u.search&&!u.hash)return u.href;}catch{}return null;}
function status(tab){const r=tab.recorder;return r?{status:r.status,steps:r.steps.length,origin:r.origin}:null;}
function preview(tab){const r=tab.recorder;if(!r||!r.steps.length)return null;return {version:1,name:'Recorded workflow',origin:r.origin,steps:structuredClone(r.steps)};}
function installRecorder(binding,placeholder){
 let lastWheel=0,lastInput='';
 const listeners=[];
 function send(step){try{globalThis[binding](JSON.stringify(step));}catch{}}
 function element(e){return e.composedPath().find(n=>n instanceof Element&&n.matches('input,textarea,select,button,a[href],[role],[contenteditable=true]'));}
 function target(el){
  if(!el||!el.isConnected)return null;
  const type=(el.getAttribute('type')||'').toLowerCase(),auto=el.getAttribute('autocomplete')||'';
  if(['password','file','hidden','radio'].includes(type)||/password|one-time-code|cc-|payment|secret|token|otp/i.test(auto+' '+(el.getAttribute('name')||'')+' '+el.id))return null;
  let role=el.getAttribute('role');
  if(!role){if(el.matches('button,input[type=button],input[type=submit]'))role='button';else if(el.matches('a[href]'))role='link';else if(el.matches('input[type=checkbox]'))role='checkbox';else if(el.matches('select'))role='combobox';else if(el.matches('input,textarea,[contenteditable=true]'))role='textbox';}
  if(!role||!['button','link','checkbox','combobox','textbox'].includes(role))return null;
  const root=el.getRootNode();
  const labelIds=(el.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean);
  const named=labelIds.map(id=>root.getElementById?.(id)?.textContent||'').join(' ');
  const labels=Array.from(el.labels||[]).map(l=>l.textContent||'').join(' ');
  const name=(el.getAttribute('aria-label')||named||labels||(role==='button'||role==='link'?el.textContent:'')||'').trim().replace(/\s+/g,' ').slice(0,200);
  if(!name||/password|passcode|credit card|debit card|security code|payment|secret|token|otp|authentication code/i.test(name))return null;
  return {role,name};
 }
 function on(type,fn){const wrapped=e=>{if(e.isTrusted)fn(e);};document.addEventListener(type,wrapped,true);listeners.push([type,wrapped]);}
 on('click',e=>{const t=target(element(e));if(t&&['button','link'].includes(t.role)&&e.button===0){lastInput='';send({action:'click',target:t});}});
 on('input',e=>{const t=target(element(e));if(t?.role==='textbox'){const key=t.role+'\0'+t.name;if(lastInput!==key){lastInput=key;send({action:'fill',target:t,value:placeholder});}}});
 on('change',e=>{const el=element(e),t=target(el);if(t?.role==='checkbox'){lastInput='';send({action:el.checked?'check':'uncheck',target:t});}else if(t?.role==='combobox'){lastInput='';send({action:'select',target:t,value:placeholder});}});
 on('keydown',e=>{const t=target(element(e));if(t&&['button','link'].includes(t.role)&&e.key==='Escape'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)send({action:'press',target:t,key:'Escape'});});
 on('wheel',e=>{if(Math.abs(e.deltaY)<1||Date.now()-lastWheel<300)return;lastWheel=Date.now();send({action:'scroll',direction:e.deltaY>0?'down':'up'});});
 globalThis[binding+'_cleanup']=()=>{for(const [type,fn] of listeners)document.removeEventListener(type,fn,true);delete globalThis[binding+'_cleanup'];};
 return true;
}
async function cleanup(tab,r){
 const name=r.binding,contextId=r.contextId;r.binding=null;r.contextId=null;
 if(!name||tab.retiring||tab.contents.isDestroyed()||tab.contents.isCrashed())return;
 const d=tab.contents.debugger;if(!d.isAttached())return;
 try{await d.sendCommand('Runtime.evaluate',{contextId,expression:'globalThis['+JSON.stringify(name+'_cleanup')+']?.()'});}catch{}
 try{await d.sendCommand('Runtime.removeBinding',{name});}catch{}
}
function pause(tab){const r=tab.recorder;if(!r||r.status!=='recording')return Promise.resolve(status(tab));r.status='paused';return cleanup(tab,r).then(()=>status(tab));}
async function attach(tab,r,signal){
 const doc=tab.refs.document,frame=await elements.world(tab,doc,signal);
 if(!frame.main||frame.origin!==r.origin)throw new CommandError('DENIED','Recorder supports the main-frame origin only');
 const binding='zeroRecord_'+randomUUID().replace(/-/g,'');
 r.binding=binding;r.contextId=frame.contextId;r.document=doc;
 try{await elements.send(tab,doc,signal,'Runtime.enable');await elements.send(tab,doc,signal,'Runtime.addBinding',{name:binding,executionContextId:frame.contextId});
 const result=await elements.send(tab,doc,signal,'Runtime.evaluate',{contextId:frame.contextId,expression:'('+installRecorder.toString()+')('+JSON.stringify(binding)+','+JSON.stringify(PLACEHOLDER)+')',returnByValue:true});
 if(result.exceptionDetails||result.result.value!==true)throw new CommandError('BROWSER_ERROR','Recorder setup failed');guard(signal);r.status='recording';
 }catch(e){r.status='paused';await cleanup(tab,r);throw e;}
}
function check(tab){if(tab.private||tab.retiring||!tab.isInteractive()||tab.frameSelection||tab.workflowScope||tab.contents.isCrashed())throw new CommandError('DENIED','Recording requires an active visible non-private main-frame tab');}
async function start(tab,signal){check(tab);if(tab.recorder&&['recording','paused'].includes(tab.recorder.status))throw new CommandError('BUSY','Stop or discard previous recording first');const url=safeLocation(tab.contents.getURL());if(!url)throw new CommandError('DENIED','Recorder requires HTTP(S) URL without query or fragment');const r={status:'paused',origin:new URL(url).origin,steps:[{action:'open',url}],binding:null};tab.recorder=r;await attach(tab,r,signal);return status(tab);}
async function resume(tab,signal){check(tab);const r=tab.recorder;if(!r||r.status!=='paused'||r.steps.length>=LIMIT)throw new CommandError('UNAVAILABLE','No resumable recording');const url=safeLocation(tab.contents.getURL());if(!url||new URL(url).origin!==r.origin)throw new CommandError('DENIED','Recording origin changed');const last=r.steps.at(-1);if(r.document!==tab.refs.document&&!(last?.action==='open'&&last.url===url)){r.steps.push({action:'open',url});if(r.steps.length>=LIMIT)return status(tab);}await attach(tab,r,signal);return status(tab);}
async function stop(tab){await pause(tab);if(!tab.recorder)throw new CommandError('UNAVAILABLE','No recording');tab.recorder.status='stopped';return {workflow:preview(tab),warning:'Draft only. Edit all placeholders and review navigation and target semantics before running.'};}
async function discard(tab){await pause(tab);tab.recorder=null;return {discarded:true};}
function acceptStep(tab,input){
 const r=tab.recorder;if(!r||r.status!=='recording'||r.steps.length>=LIMIT)return false;
 if(!input||!['click','fill','select','check','uncheck','press','scroll'].includes(input.action))return false;
 if(input.target&&/password|passcode|credit card|debit card|security code|payment|secret|token|otp|authentication code/i.test(String(input.target.name||'')))return false;
 if(['fill','select'].includes(input.action)&&input.value!==PLACEHOLDER)return false;
 try{const checked=validate({version:1,name:'Draft',origin:r.origin,steps:[input]}).steps[0];if(['fill','select','check','uncheck'].includes(checked.action)&&JSON.stringify(r.steps.at(-1))===JSON.stringify(checked))return false;r.steps.push(checked);return true;}catch{return false;}
}
function event(tab,method,p,allowed,notify){const r=tab.recorder;if(!r||r.status!=='recording'||!allowed||method!=='Runtime.bindingCalled'||p.name!==r.binding||p.executionContextId!==r.contextId||r.document!==tab.refs.document||typeof p.payload!=='string'||Buffer.byteLength(p.payload)>2048)return;try{if(acceptStep(tab,JSON.parse(p.payload))){if(r.steps.length>=LIMIT)void pause(tab);notify();}}catch{}}
function navigation(tab,url){const r=tab.recorder;if(!r||!['recording','paused'].includes(r.status))return;void pause(tab);const safe=safeLocation(url);if(safe&&new URL(safe).origin===r.origin&&r.steps.length<LIMIT){const last=r.steps.at(-1);if(last?.action!=='open'||last.url!==safe)r.steps.push({action:'open',url:safe});}}
module.exports={start,resume,pause,stop,discard,status,preview,event,navigation,acceptStep,PLACEHOLDER};
