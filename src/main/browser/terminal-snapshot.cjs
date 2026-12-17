'use strict';
const {randomUUID}=require('node:crypto'),{payload}=require('./terminal-transfer.cjs');
const same=(a,b)=>!!a&&!!b&&a.tabId===b.tabId&&a.documentId===b.documentId;
function targetMode(action,layout){if(action.action==='mode'&&action.kind==='terminal')return action.mode;if(action.action==='preset')return action.preset==='browser'?'hidden':'docked';if(action.action==='reset')return 'hidden';if(action.action==='restore-custom')return layout.savedCustom?.terminal??layout.terminal;return layout.terminal;}
function createSnapshotBroker({timeout=1500}={}){
 let pending=null;
 function settle(value){const req=pending;if(!req)return;pending=null;clearTimeout(req.timer);req.resolve(value);}
 function request(owner,expected){if(pending)throw Error('Terminal placement change already pending');if(!owner||owner.isDestroyed())return Promise.resolve(null);return new Promise(resolve=>{const id=randomUUID();pending={id,owner,expected:{...expected},resolve,timer:setTimeout(()=>settle(null),timeout)};pending.timer.unref?.();try{owner.send('zero:terminal-snapshot-request',id,expected);}catch{settle(null);}});}
 function reply(sender,id,data,expected){if(!pending||pending.owner!==sender||pending.id!==id||!same(pending.expected,expected))throw Error('Terminal snapshot request expired or owner changed');const value=data===null?null:payload.parse(data);settle(value);return true;}
 return {request,reply,cancel:()=>settle(null),busy:()=>!!pending};
}
module.exports={targetMode,createSnapshotBroker};
