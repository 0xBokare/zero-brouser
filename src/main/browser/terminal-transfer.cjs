'use strict';
const {z}=require('zod'),{sanitize}=require('../../shared/terminal.mjs');
const payload=z.strictObject({output:z.string().max(100000),input:z.string().max(4096).refine(x=>!/[\x00-\x1f\x7f]/.test(x)),caret:z.number().int().min(0).max(4096),sequence:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional()}).refine(x=>x.caret<=x.input.length);
function createTerminalTransfer({ttl=15000}={}){
 let pending=null,timer;
 function clear(){clearTimeout(timer);pending=null;}
 function stage({tabId,documentId,target,state}){const data=payload.parse(state);clear();pending={tabId,documentId,target,state:{...data,output:sanitize(data.output)}};timer=setTimeout(clear,target==='hidden'?300000:ttl);timer.unref?.();}
 function take({tabId,documentId,target}){if(!pending)return null;if(pending.tabId!==tabId||pending.documentId!==documentId){clear();return null;}if(pending.target!==target&&pending.target!=='hidden')return null;const result=pending.state;clear();return result;}
 return {stage,take,clear};
}
module.exports={createTerminalTransfer,payload};
