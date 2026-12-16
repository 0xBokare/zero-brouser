'use strict';
const {webOrigin}=require('./downloads.cjs');
const TTL=10*60*1000;
function createPermissions({lookup,eligible,focused,gesture,dialog,window,now=Date.now}){
 const records=new Map(),pending=new Set(),prompted=new Map(),epochs=new WeakMap();
 // Notifications only: no background/service-worker grants, no device access.
 function scope(contents,permission,origin,details){if(permission!=='notifications'||!contents||!details||details.isMainFrame!==true)return null;const t=lookup(contents);if(!t||!eligible(t))return null;const own=webOrigin(contents.getURL()),request=webOrigin(origin);if(!own||own!==request||!(own.startsWith('https://')||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(own)))return null;if(details.requestingUrl&&webOrigin(details.requestingUrl)!==own)return null;if(details.embeddingOrigin&&webOrigin(details.embeddingOrigin)!==own)return null;return {t,doc:t.refs.document,origin:own,epoch:epochs.get(t)||0};}
 function current(s){return eligible(s.t)&&(epochs.get(s.t)||0)===s.epoch&&s.t.refs.document===s.doc&&webOrigin(s.t.contents.getURL())===s.origin;}
 function get(s){const a=records.get(s.t.id);if(a&&a.doc===s.doc&&a.origin===s.origin&&a.expires>now())return a;records.delete(s.t.id);return null;}
 function check(c,p,o,d){const s=scope(c,p,o,d);return !!s&&get(s)?.decision==='allow';}
 function request(c,p,callback,d){const s=scope(c,p,d?.requestingUrl||d?.securityOrigin,d);if(!s||!focused(s.t)){callback(false);return;}const old=get(s);if(old){callback(old.decision==='allow');return;}if(!gesture(s.t)||pending.size||now()-(prompted.get(s.t.id)??-Infinity)<2000){callback(false);return;}pending.add(s.t.id);prompted.set(s.t.id,now());void dialog.showMessageBox(window(),{type:'question',title:'Website permission',message:s.origin+' requests notifications',detail:'Allow notifications for this active document for up to ten minutes? Background and cross-origin requests are denied. Already delivered OS notifications cannot be recalled.',buttons:['Block','Allow this document'],defaultId:0,cancelId:0}).then(r=>{if(!current(s))return callback(false);const decision=r.response===1?'allow':'block';records.set(s.t.id,{doc:s.doc,origin:s.origin,decision,expires:now()+TTL});callback(decision==='allow');},()=>callback(false)).finally(()=>pending.delete(s.t.id));}
 function revoke(t){epochs.set(t,(epochs.get(t)||0)+1);records.delete(t.id);prompted.delete(t.id);}
 function info(t){const origin=webOrigin(t.contents.getURL());const a=get({t,doc:t.refs.document,origin});return {origin,notification:a?.decision||'ask',expires:a?.expires||null};}
 return {check,request,revoke,info};
}
module.exports={createPermissions,TTL};
