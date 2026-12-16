'use strict';
const configured=new WeakSet();
function secureSession(session,policy){
 if(configured.has(session))return;
 configured.add(session);
 session.setPermissionRequestHandler((c,p,callback,d)=>policy?policy.permissions.request(c,p,callback,d):callback(false));
 session.setPermissionCheckHandler((c,p,o,d)=>policy?policy.permissions.check(c,p,o,d):false);
 session.on('will-download',(event,item,c,frame)=>policy?policy.downloads.begin(event,item,c,session,frame):event.preventDefault());
}
module.exports={secureSession};
