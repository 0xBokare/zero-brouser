'use strict';
const {guard,CommandError}=require('./commands.cjs');
const discovery=require('./discovery.cjs');
const {randomUUID}=require('node:crypto');
function check(t,doc,signal){guard(signal);if(t.protocolGuard?.signal===signal)t.protocolGuard.check();if(t.refs.document!==doc)throw new CommandError('STALE','Document changed; scan again');if(t.workflowScope){let origin;try{origin=new URL(t.contents.getURL()).origin;}catch{}if(!t.isInteractive()||t.private||t.retiring||t.frameSelection||origin!==t.workflowScope.origin)throw new CommandError('DENIED','Workflow native dispatch scope changed');}}
async function send(t,doc,signal,method,args={}){check(t,doc,signal);const result=await t.view.webContents.debugger.sendCommand(method,args);check(t,doc,signal);return result;}
async function world(t,doc,signal){const d=t.view.webContents.debugger;if(!d.isAttached())d.attach('1.3');const frame=await discovery.resolveFrame(t,doc,signal,send);await send(t,doc,signal,'DOM.enable');const frameId=frame.frameId;const {executionContextId}=await send(t,doc,signal,'Page.createIsolatedWorld',{frameId,worldName:'zero-inspection'});return {...frame,frameId,contextId:executionContextId};}
async function withNode(t,row,doc,signal,fn){const d=t.view.webContents.debugger;let object;try{({object}=await send(t,doc,signal,'DOM.resolveNode',{backendNodeId:row.backendNodeId,executionContextId:row.contextId}));}catch(e){check(t,doc,signal);if(t.protocolGuard?.signal===signal&&!e.code)throw new CommandError('STALE','Referenced element unavailable');throw e;}if(!object.objectId)throw new CommandError('STALE','Element detached');try{return await fn(object.objectId);}finally{await d.sendCommand('Runtime.releaseObject',{objectId:object.objectId}).catch(()=>{});}}
async function call(t,doc,signal,objectId,functionDeclaration,args=[]){const r=await send(t,doc,signal,'Runtime.callFunctionOn',{objectId,functionDeclaration,arguments:args.map(value=>({value})),returnByValue:true});if(r.exceptionDetails)throw new CommandError('STALE','Element inspection failed');return r.result.value;}
const inspect=function(scroll){
 if(!this.isConnected||this.ownerDocument!==document)return {connected:false};
 if(scroll)this.scrollIntoView({block:'center',inline:'center',behavior:'instant'});
 const rect=this.getBoundingClientRect(),style=getComputedStyle(this);
 let x=rect.left+rect.width/2,y=rect.top+rect.height/2,visible=!!(rect.width&&rect.height&&this.getClientRects().length),enabled=true,sensitive=false,shadow=false;
 function parent(node){return node.parentElement||node.getRootNode()?.host||null;}
 function composedContains(node,child){for(let p=child;p;p=parent(p))if(p===node)return true;return false;}
 function hitAt(doc,x,y){let hit=doc.elementFromPoint(x,y);for(let i=0;i<32&&hit?.shadowRoot;i++){const next=hit.shadowRoot.elementFromPoint(x,y);if(!next||next===hit)break;hit=next;}return hit;}
 for(let node=this;node;node=parent(node)){
  const s=getComputedStyle(node);if(s.visibility!=='visible'||s.display==='none'||Number(s.opacity)===0)visible=false;
  if(node.matches(':disabled,[inert],[aria-disabled=true]'))enabled=false;
  if(node.matches('input[type=password],input[type=file],input[autocomplete*=password i],input[autocomplete=one-time-code i],input[autocomplete*=cc- i], [contenteditable][autocomplete*=password i]'))sensitive=true;
  if(node.getRootNode() instanceof ShadowRoot)shadow=true;
 }
 let hit=composedContains(this,hitAt(document,x,y)),frameDepth=0;
 // Only ordinary untransformed same-origin frame geometry is accepted.
 try{
  let win=window;
  while(win!==win.top){
   if(++frameDepth>8)throw Error('Frame depth');
   const owner=win.frameElement;if(!owner||owner.ownerDocument.defaultView!==win.parent)throw Error('Opaque frame');
   const r=owner.getBoundingClientRect(),s=win.parent.getComputedStyle(owner);
   if(s.transform!=='none'||s.zoom!=='1'||Math.abs(r.width-owner.offsetWidth)>1||Math.abs(r.height-owner.offsetHeight)>1)throw Error('Transformed frame');
   if(x<0||y<0||x>=win.innerWidth||y>=win.innerHeight)hit=false;
   x+=r.left+owner.clientLeft;y+=r.top+owner.clientTop;
   hit=hit&&hitAt(owner.ownerDocument,x,y)===owner;
   visible=visible&&s.visibility==='visible'&&s.display!=='none'&&Number(s.opacity)>0;
   win=win.parent;
  }
 }catch{hit=false;visible=false;}
 const hiddenLabel=node=>{if(!node)return true;for(let p=node;p;p=parent(p)){const style=getComputedStyle(p);if(p.hidden||style.display==='none'||style.visibility!=='visible'||Number(style.opacity)===0||p.matches('input[type=hidden],input[type=password],input[type=file],input[autocomplete=one-time-code i],input[autocomplete*=password i]'))return true;}return false;};
 const labelIds=(this.getAttribute('aria-labelledby')||'').trim().split(/\s+/).filter(Boolean),labelRoot=this.getRootNode();
 const protocolRestrictedName=labelIds.length>16||labelIds.some(id=>hiddenLabel(labelRoot.getElementById?.(id)))||Array.prototype.slice.call(this.labels||[],0,17).some(hiddenLabel)||(this.labels?.length||0)>16;
 const tag=this.localName,inputType=this.getAttribute('type')||'',readOnly=!!this.readOnly||this.getAttribute('aria-readonly')==='true';
 const editable=this.isContentEditable&&this.matches('[contenteditable]:not([contenteditable=false])')||tag==='textarea'||tag==='input'&&['','text','email','search','tel','url'].includes(inputType.toLowerCase());
 if(this.isContentEditable&&this.querySelector('input,textarea,select,[contenteditable], [autocomplete]'))sensitive=true;
 const supportedActions=!sensitive&&enabled&&visible?(tag==='form'?[]:['highlight','click','double-click','hover','focus','press',...(editable&&!readOnly?['fill','clear']:[]),...(tag==='select'?['select']:[]),...(tag==='input'&&inputType==='checkbox'?['check','uncheck']:[])]):[];
 return {connected:true,tag,visible,enabled,readOnly,sensitive,protocolRestrictedName,inputType,editable,shadow,frameDepth,supportedActions,rect:{x:x-rect.width/2,y:y-rect.height/2,width:rect.width,height:rect.height},x,y,hit};
}.toString();
// Bound independent read-only inspection requests; settle the whole batch before
// releasing its object group or returning an error. Preserve discovery order.
async function mapInspectionBatch(items,inspectItem,width=4){
 const results=[];
 for(let offset=0;offset<items.length;offset+=width){
  const settled=await Promise.allSettled(items.slice(offset,offset+width).map(inspectItem));
  const rejected=settled.find(x=>x.status==='rejected');if(rejected)throw rejected.reason;
  for(const result of settled)if(result.value!==null)results.push(result.value);
 }
 return results;
}
async function candidates(t,doc,signal,limit,filter){
 const frame=await world(t,doc,signal),group='zero-scan-'+randomUUID(),rows=[];
 try{
  const expression='('+discovery.discover.toString()+')('+JSON.stringify(discovery.selector)+','+limit+')';
  const response=await send(t,doc,signal,'Runtime.evaluate',{expression,contextId:frame.contextId,objectGroup:group});
  if(response.exceptionDetails||!response.result.objectId)throw new CommandError('BROWSER_ERROR','Discovery failed');
  const props=await send(t,doc,signal,'Runtime.getProperties',{objectId:response.result.objectId,ownProperties:true});
  const truncated=props.result.find(p=>p.name==='zeroTruncated')?.value?.value!==false;
  Object.defineProperty(rows,'truncated',{value:truncated});
  const nodes=props.result.filter(p=>/^\d+$/.test(p.name)&&p.value?.objectId).slice(0,limit);
  rows.push(...await mapInspectionBatch(nodes,async node=>{
   const id=node.value.objectId;
   const meta=await call(t,doc,signal,id,inspect,[false]);if(!meta.connected)return null;
   if(filter){
    const match=await call(t,doc,signal,id,filter.predicate,[filter.q]);
    if(match==='invalid')throw new CommandError('INVALID_ARGUMENTS','Invalid CSS selector');
    meta.localMatch=match;
   }
   const desc=await send(t,doc,signal,'DOM.describeNode',{objectId:id});
   const backendNodeId=desc.node.backendNodeId;
   const ax=await send(t,doc,signal,'Accessibility.getPartialAXTree',{backendNodeId,fetchRelatives:false});
   const a=ax.nodes[0];
   return {...meta,backendNodeId,contextId:frame.contextId,frameId:frame.frameId,frameDocument:frame.loaderId,frameOrigin:frame.origin,name:meta.sensitive?(meta.inputType.toLowerCase()==='password'?'Password':'Restricted input'):String(a?.name?.value||'').slice(0,200),type:a?.role?.value||meta.tag};
  }));
  return rows;
 }finally{await t.view.webContents.debugger.sendCommand('Runtime.releaseObjectGroup',{objectGroup:group}).catch(()=>{});}
}
async function scan(t,limit,signal){const token=t.refs.begin(),doc=token.document;if(t.watch)t.watch.dirty=false;const rows=await candidates(t,doc,signal,limit);return {elements:t.refs.commit(token,rows,{truncated:rows.truncated}),totalCandidates:rows.length,limit,possiblyTruncated:rows.truncated};}
function interactive(t){if(t.isInteractive&&!t.isInteractive())throw new CommandError('DENIED','Browser target is inactive or hidden');}
const focused=function(){let active=document.activeElement;while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;if(!this.isConnected||active!==this||this.disabled)return false;try{for(let win=window;win!==win.top;win=win.parent){let owner=win.parent.document.activeElement;while(owner?.shadowRoot?.activeElement)owner=owner.shadowRoot.activeElement;if(owner!==win.frameElement)return false;}}catch{return false;}return true;}.toString();
const verifyField=function(expected){
  let active=document.activeElement;
  while(active?.shadowRoot?.activeElement)active=active.shadowRoot.activeElement;
  if(!this.isConnected||active!==this)return false;
  if(!this.isContentEditable)return this.value===expected;
  if(expected!=='')return this.innerText===expected;
  return this.textContent===''&&Array.from(this.childNodes).every(n=>n.nodeName==='BR'||(n.nodeType===3&&n.textContent===''));
}.toString();
const keyCodes={Enter:13,Tab:9,Escape:27,ArrowUp:38,ArrowDown:40,ArrowLeft:37,ArrowRight:39,Home:36,End:35,Backspace:8,Delete:46,Space:32};
function assertSemanticIdentity(row,node,tag){if(String(node?.name?.value||'').slice(0,200)!==row.name||(node?.role?.value||tag)!==row.type)throw new CommandError('STALE','Element role or accessible name changed after scan');}
async function action(t,verb,target,value,signal,approve){guard(signal);if(target.startsWith('@'))t.refs.resolve(target); // Reject foreign/stale opaque references even if the new tab is blank.
 interactive(t);const doc=t.refs.document,row=t.refs.resolve(target);const frame=await discovery.resolveFrame(t,doc,signal,send);if(row.frameId!==frame.frameId||row.frameDocument!==frame.loaderId)throw new CommandError('STALE','Frame document changed');await approve(t,verb,signal,row.frameOrigin,row.frameId,row.frameDocument);check(t,doc,signal);interactive(t);
if(t.workflowTarget?.id===target){
 const [live]=await require('./locators.cjs').resolve(t,t.workflowTarget.query,signal,true);
 if(live.backendNodeId!==row.backendNodeId||live.frameDocument!==row.frameDocument)throw new CommandError('STALE','Approved match changed');
}
return withNode(t,row,doc,signal,async id=>{if(t.protocolGuard?.signal===signal||t.workflowTarget?.id===target){const initial=await call(t,doc,signal,id,inspect,[false]);if(!initial.connected)throw new CommandError('STALE','Element detached after approval');if(initial.sensitive||initial.protocolRestrictedName||!initial.visible||!initial.enabled)throw new CommandError('UNAVAILABLE','Element state changed after approval');const ax=await send(t,doc,signal,'Accessibility.getPartialAXTree',{backendNodeId:row.backendNodeId,fetchRelatives:false});assertSemanticIdentity(row,ax.nodes[0],initial.tag);}const meta=await call(t,doc,signal,id,inspect,[verb!=='highlight']);if(!meta.connected||!meta.visible||!meta.enabled||meta.sensitive)throw new CommandError('UNAVAILABLE','Element unavailable or sensitive');
const verifyIdentity=async()=>{const ax=await send(t,doc,signal,'Accessibility.getPartialAXTree',{backendNodeId:row.backendNodeId,fetchRelatives:false});assertSemanticIdentity(row,ax.nodes[0],meta.tag);};await verifyIdentity();
if(verb==='scroll to'){if(!meta.hit)throw new CommandError('UNAVAILABLE','Target not visible after scrolling');return {scrolled:true,verified:'center-hit'};}
if(verb==='highlight'){await send(t,doc,signal,'Overlay.enable');await send(t,doc,signal,'Overlay.highlightNode',{backendNodeId:row.backendNodeId,highlightConfig:{contentColor:{r:0,g:255,b:136,a:0.25},borderColor:{r:0,g:255,b:136,a:1}}});return 'Highlighted';}
// The DevTools overlay can consume pointer input; dismiss it before interacting.
await send(t,doc,signal,'Overlay.hideHighlight');
if(verb==='select'||verb==='press'){interactive(t);t.view.webContents.focus();if(verb==='select'&&meta.tag!=='select')throw new CommandError('UNAVAILABLE','Not a native select');if(verb==='press'&&!Object.hasOwn(keyCodes,value))throw new CommandError('INVALID_ARGUMENTS','Unsupported key');await send(t,doc,signal,'DOM.focus',{backendNodeId:row.backendNodeId});if(!await call(t,doc,signal,id,focused))throw new CommandError('STALE','Focus changed');interactive(t);if(verb==='press'){const key=value==='Space'?' ':value;await keyPair(t,doc,signal,{key,code:value,windowsVirtualKeyCode:keyCodes[value]});return {dispatched:true,verified:null};}const option=await call(t,doc,signal,id,'function(label){const list=Array.from(this.options);const found=list.filter(o=>o.label===label&&!o.disabled&&!o.parentElement.disabled);return !this.multiple&&found.length===1?{index:list.indexOf(found[0]),length:list.length}:null}',[value]);if(!option||option.length>100)throw new CommandError('UNAVAILABLE','Missing, ambiguous, disabled or unsupported option');await keyPair(t,doc,signal,{key:'Home',code:'Home',windowsVirtualKeyCode:36});for(let i=0;i<option.index;i++){interactive(t);if(!await call(t,doc,signal,id,focused))throw new CommandError('STALE','Focus changed');await keyPair(t,doc,signal,{key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40});}await verify(t,doc,signal,()=>call(t,doc,signal,id,'function(label){return this.isConnected&&this.selectedOptions.length===1&&this.selectedOptions[0].label===label}',[value]),'Selection not verified');return {dispatched:true,verified:'selection'};}
if(verb==='focus'||verb==='fill'||verb==='clear'){interactive(t);t.view.webContents.focus();if(verb!=='focus'&&(meta.readOnly||!meta.editable))throw new CommandError('UNAVAILABLE','Not a supported editable text field');await send(t,doc,signal,'DOM.focus',{backendNodeId:row.backendNodeId});if(verb==='focus'){if(!await call(t,doc,signal,id,focused))throw new CommandError('UNAVAILABLE','Element did not receive focus');return 'Focused';}const hasFocus=await call(t,doc,signal,id,focused);if(!hasFocus)throw new CommandError('STALE','Focus changed');await keyPair(t,doc,signal,{key:'a',code:'KeyA',windowsVirtualKeyCode:65,modifiers:2});if(!await call(t,doc,signal,id,focused)||!(await call(t,doc,signal,id,inspect,[false])).editable)throw new CommandError('STALE','Focus or field changed before input');if(verb==='clear'||value===''){await keyPair(t,doc,signal,{key:'Backspace',code:'Backspace',windowsVirtualKeyCode:8});}else await send(t,doc,signal,'Input.insertText',{text:value});const expected=verb==='clear'?'':value;await verify(t,doc,signal,()=>call(t,doc,signal,id,verifyField,[expected]),'Field value did not match requested input');return {dispatched:true,verified:'field-value'};}
if(!meta.hit)throw new CommandError('UNAVAILABLE','Element center is obscured or outside viewport');const w=t.view.webContents;interactive(t);w.focus();check(t,doc,signal);if(verb==='hover'){
  await send(t,doc,signal,'Input.dispatchMouseEvent',{type:'mouseMoved',x:meta.x,y:meta.y,button:'none',buttons:0,pointerType:'mouse'});
  return {dispatched:true,verified:null};
}if(verb==='check'||verb==='uncheck'){const state=await call(t,doc,signal,id,'function(){return this.matches("input[type=checkbox]")?this.checked:null}');if(state===null)throw new CommandError('UNAVAILABLE','Not a native checkbox');if(state===(verb==='check'))return 'Already in desired state';}
// Native compositor gesture, not a DOM click. Check the target immediately before dispatch.
interactive(t);const fresh=await call(t,doc,signal,id,inspect,[false]);
if(!fresh.connected||!fresh.hit||!fresh.visible||!fresh.enabled||fresh.sensitive||fresh.x!==meta.x||fresh.y!==meta.y)throw new CommandError('STALE','Element moved or changed');
await verifyIdentity();
if(verb==='double-click'){
  // A compositor tapCount of two emits two independent single clicks.
  // Explicit native mouse pairs preserve Chromium's click-count metadata.
  for(let count=1;count<=2;count++){
    const current=await call(t,doc,signal,id,inspect,[false]);
    if(!current.connected||!current.hit||!current.visible||!current.enabled||current.sensitive||current.x!==meta.x||current.y!==meta.y)throw new CommandError('STALE','Double-click target changed');
    await verifyIdentity();await mousePair(t,doc,signal,meta,count);
  }
}else{
  await send(t,doc,signal,'Input.synthesizeTapGesture',{x:meta.x,y:meta.y,gestureSourceType:'mouse',tapCount:1});
}
if(verb==='check'||verb==='uncheck')await verify(t,doc,signal,()=>call(t,doc,signal,id,'function(expected){return this.isConnected&&this.checked===expected}',[verb==='check']),'Checkbox state did not change as requested');
return {dispatched:true,verified:['check','uncheck'].includes(verb)?'checkbox-state':null};});}
async function mousePair(t,doc,signal,point,clickCount){
  interactive(t);check(t,doc,signal);
  const d=t.view.webContents.debugger;
  const args={x:point.x,y:point.y,button:'left',pointerType:'mouse',clickCount};
  try{await d.sendCommand('Input.dispatchMouseEvent',{...args,type:'mousePressed',buttons:1});}
  finally{if(t.refs.document===doc&&d.isAttached())await d.sendCommand('Input.dispatchMouseEvent',{...args,type:'mouseReleased',buttons:0});}
  check(t,doc,signal);
}
async function keyPair(t,doc,signal,key){
  interactive(t);check(t,doc,signal);
  const d=t.view.webContents.debugger;
  try{await d.sendCommand('Input.dispatchKeyEvent',{type:'rawKeyDown',...key});}
  finally{if(t.refs.document===doc&&d.isAttached())await d.sendCommand('Input.dispatchKeyEvent',{type:'keyUp',...key,modifiers:0});}
  check(t,doc,signal);
}
async function verify(t,doc,signal,predicate,message){
  for(let i=0;i<20;i++){check(t,doc,signal);if(await predicate())return;await new Promise(r=>setTimeout(r,50));}
  throw new CommandError('EFFECT_UNVERIFIED',message);
}
async function wait(t,target,signal){const doc=t.refs.document,row=t.refs.resolve(target);for(;;){const meta=await withNode(t,row,doc,signal,id=>call(t,doc,signal,id,inspect,[false]));if(!meta.connected)throw new CommandError('STALE','Element detached');if(meta.visible&&meta.enabled)return 'Element ready';await new Promise(resolve=>setTimeout(resolve,100));check(t,doc,signal);}}
async function scroll(t,direction,signal,approve){
 const doc=t.refs.document;interactive(t);const frame=await world(t,doc,signal);await approve(t,'scroll '+direction,signal,frame.origin,frame.frameId,frame.loaderId);interactive(t);
 const expression='(()=>{const e=document.scrollingElement;if(!e)return null;const before=e.scrollTop;const target='+({up:'before-Math.floor(innerHeight*.8)',down:'before+Math.floor(innerHeight*.8)',top:'0',bottom:'e.scrollHeight'}[direction])+';e.scrollTo({top:target,behavior:"instant"});return {before,after:e.scrollTop,max:Math.max(0,e.scrollHeight-e.clientHeight)}})()';
 const r=await send(t,doc,signal,'Runtime.evaluate',{expression,contextId:frame.contextId,returnByValue:true});if(r.exceptionDetails||!r.result.value)throw new CommandError('UNAVAILABLE','No scrollable document');return r.result.value;
}
module.exports={assertSemanticIdentity,mapInspectionBatch,scan,action,world,send,wait,candidates,inspect,call,withNode,interactive,scroll};