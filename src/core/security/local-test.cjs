'use strict';
const {randomUUID}=require('node:crypto');
const {CommandError,guard}=require('../commands.cjs');
const net=require('../network/capture.cjs'),security=require('./analysis.cjs'),elements=require('../elements.cjs');
const markers=['ZERO <marker> & "quote"','ZERO Unicode मराठी'.padEnd(64,'x'),''];
function localScope(tab){
 net.check(tab);
 let url;try{url=new URL(tab.contents.getURL());}catch{}
 if(!url||url.protocol!=='http:'||url.hostname!=='127.0.0.1'||url.pathname!=='/zero-security-lab.html'||url.search||url.hash||tab.frameSelection||!tab.isInteractive()||tab.watch||tab.recorder?.status==='recording')
  throw new CommandError('DENIED','Active testing requires visible controlled loopback /zero-security-lab.html with watch and recording stopped');
 return url.origin;
}
function prepare(tab,now=Date.now()){
 tab.securityChallenge=null;const origin=localScope(tab),token=randomUUID();tab.securityChallenge={token,origin,doc:tab.refs.document,tabId:tab.id,expires:now+60000};
 return {origin,command:'security test '+token,deadlineMs:15000,operations:9,target:{role:'textbox',name:'Lab text'},markers,warning:'Confirm you own and authorize this local lab. Two harmless text markers (one at the length limit) and a clear operation will affect the Lab text field. No form submission or HTTP replay. Page event handlers may have effects; use only the provided controlled fixture. Run the confirmation command within 60 seconds.'};
}
function consume(tab,token,now=Date.now()){
 const c=tab.securityChallenge;tab.securityChallenge=null;const o=localScope(tab);
 if(!c||c.token!==token||c.tabId!==tab.id||c.doc!==tab.refs.document||c.origin!==o||now>=c.expires)throw new CommandError('DENIED','Local security approval invalid or expired');return c;
}
async function execute(tab,token,signal,executor){
 const scope=consume(tab,token),findings=[];const caps=['page.read','page.interact'];
 const checkpoint=()=>{guard(signal);if(localScope(tab)!==scope.origin||tab.refs.document!==scope.doc)throw new CommandError('DENIED','Local scope changed');};
 // The only active operations are fixed native fills via the existing registry.
 for(const marker of markers){
  checkpoint();await executor.invoke(tab,'page scan',['200'],signal,caps);checkpoint();
  await executor.invoke(tab,marker?'fill':'clear',marker?['role=textbox;name=Lab text',marker]:['role=textbox;name=Lab text'],signal,caps);checkpoint();
  const frame=await elements.world(tab,scope.doc,signal);checkpoint();
  const expression='(()=>{const i=document.querySelector("#lab-text"),o=document.querySelector("#lab-output");return {matches:!!i&&!!o&&o.textContent==='+JSON.stringify(marker)+',textOnly:!!o&&o.children.length===0,required:!!i?.required,maxLength:i?.maxLength??null,valid:!!i?.validity.valid,valueMissing:!!i?.validity.valueMissing}})()';
  const result=await elements.send(tab,scope.doc,signal,'Runtime.evaluate',{expression,contextId:frame.contextId,returnByValue:true});checkpoint();
  if(result.exceptionDetails||!result.result.value)throw new CommandError('UNAVAILABLE','Fixture observation unavailable');
  const evidence=result.result.value;
  findings.push(security.finding(scope.origin,'local-test','Inert marker reflection and validation',JSON.stringify(evidence),'Observed fixture output and validity after native fill; no submission, injection execution or server-side validation test.','Render user input as text and enforce validation on the server as appropriate.',{status:!marker?(evidence.matches&&evidence.valueMissing?'observed-required':'review'):(evidence.matches&&evidence.textOnly?'observed-text-only':'review'),confidence:'high'}));
  await new Promise(r=>setTimeout(r,150));
 }
 checkpoint();security.retain(tab,'local-test',findings);return {completed:true,findings,limitations:'Two fixed inert markers and a required-field clear check; no over-limit or form submit, no request replay, no comprehensive validation claim.'};
}
module.exports={localScope,prepare,consume,execute};
