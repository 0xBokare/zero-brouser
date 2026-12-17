'use strict';
const {guard,CommandError}=require('../../core/commands.cjs');
const classes=['focus','hover','scroll'];
const sessionClass=verb=>verb.startsWith('scroll ')?'scroll':verb;
function createAuthorization({dialog,getWindow,isActive,now=Date.now,onChanged=()=>{}}){
 const fixtureScopes=new Set(),sessions=new WeakMap(),epochs=new WeakMap();
 function authorizeFixture(origin){const u=new URL(origin);if(u.protocol!=='http:'||u.hostname!=='127.0.0.1'||u.origin!==origin)throw Error('Invalid test scope');fixtureScopes.add(origin);}
 const revoke=tab=>{const r=sessions.get(tab);if(r?.timer)clearTimeout(r.timer);sessions.delete(tab);epochs.set(tab,(epochs.get(tab)||0)+1);};
 function scope(tab,frameOrigin,frameId,frameDocument){const origin=new URL(tab.view.webContents.getURL()).origin;return {epoch:epochs.get(tab)||0,tabId:tab.id,document:tab.refs.document,origin,frameOrigin:frameOrigin||origin,frameId:frameId||null,frameDocument:frameDocument||null};}
 const same=(a,b)=>['epoch','tabId','document','origin','frameOrigin','frameId','frameDocument'].every(k=>a[k]===b[k]);
 function valid(tab,record){return !!record&&!tab.private&&isActive(tab.id)&&(!tab.isInteractive||tab.isInteractive())&&record.expires>now()&&record.remaining>0&&same(record,scope(tab,record.frameOrigin,record.frameId,record.frameDocument));}
 function status(tab){const r=sessions.get(tab);if(!r)return null;try{if(valid(tab,r))return {origin:r.origin,expires:r.expires,remaining:r.remaining,classes:[...classes]};}catch{}revoke(tab);return null;}
 async function approve(tab,verb,signal,frameOrigin,frameId,frameDocument){
  guard(signal);if(!isActive(tab.id)||tab.isInteractive&&!tab.isInteractive())throw new CommandError('DENIED','Active tab changed');
  let current=scope(tab,frameOrigin,frameId,frameDocument);
  const external=tab.protocolReview;if(external&&external.signal===signal){external.check();if(current.frameOrigin!==current.origin)throw new CommandError('DENIED','Cross-origin interaction is unavailable');const detail='Unverified client: '+external.label+'\nTab '+tab.id+' · '+current.origin+'\n'+external.method+' '+(external.ref||external.direction||'')+'\nElement: '+(external.name||'not applicable')+(external.value!==undefined?'\nValue: '+JSON.stringify(external.value):'')+'\nOne reviewed operation only. Dispatched effects cannot be reversed.';const response=await dialog.showMessageBox(getWindow(),{signal,type:'warning',title:'0xOwl external automation',message:'Allow external application operation?',detail,buttons:['Deny','Allow once'],defaultId:0,cancelId:0});guard(signal);external.check();if(response.response!==1||!same(current,scope(tab,frameOrigin,frameId,frameDocument)))throw new CommandError('DENIED','Action not approved or page changed');return;}
  if(verb==='highlight')return;
  if(current.frameOrigin!==current.origin)throw new CommandError('UNSUPPORTED_FRAME','Cross-origin interaction is unavailable');
  if(fixtureScopes.has(current.origin))return;
  const cls=sessionClass(verb),eligible=!tab.private&&classes.includes(cls)&&!!frameId&&!!frameDocument;
  const record=sessions.get(tab);if(eligible&&valid(tab,record)&&same(record,current)){record.remaining--;return;}
  if(record){revoke(tab);current=scope(tab,frameOrigin,frameId,frameDocument);}
  const result=await dialog.showMessageBox(getWindow(),{signal,type:'warning',normalizeAccessKeys:true,buttons:eligible?['&Deny','Allow &once','Allow reviewed &session']:['&Deny','Allow &once'],defaultId:0,cancelId:0,message:'Allow '+verb+' on '+current.origin+'?',detail:'0xOwl automation · tab '+tab.id+'\n'+(eligible?'Session permits focus, hover and scroll only, on this document/frame, up to 12 actions within 60 seconds. These can trigger page events. Clicks, typing, selection, key presses and exports need separate approval.':'This action is outside the reusable session scope and may change website state. Independent approval is required.')});
  guard(signal);if(![1,2].includes(result.response)||result.response===2&&!eligible||!same(current,scope(tab,frameOrigin,frameId,frameDocument))||!isActive(tab.id)||tab.isInteractive&&!tab.isInteractive())throw new CommandError('DENIED','Action not approved or page changed');
  if(result.response===2){const record={...current,expires:now()+60000,remaining:11};record.timer=setTimeout(()=>{if(sessions.get(tab)===record){revoke(tab);onChanged();}},60000);record.timer.unref?.();sessions.set(tab,record);}
 }
 return {authorizeFixture,approve,revoke,status};
}
module.exports={createAuthorization};
