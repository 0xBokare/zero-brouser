'use strict';
const configured=new WeakSet();
function secureSession(session,policy){
 if(configured.has(session))return;
 session.setPermissionRequestHandler((c,p,callback,d)=>policy&&p==='notifications'?policy.permissions.request(c,p,callback,d):callback(false));
 session.setPermissionCheckHandler((c,p,o,d)=>policy&&p==='notifications'?policy.permissions.check(c,p,o,d):false);
 // Explicitly deny independent hardware-selection and screen-capture routes.
 // Electron's normal permission handlers are not a substitute for these API hooks.
 session.setDevicePermissionHandler(()=>false);
 session.setDisplayMediaRequestHandler((_request,callback)=>callback(null),{useSystemPicker:false});
 for(const name of ['select-hid-device','select-usb-device'])session.on(name,(event,_details,callback)=>{event.preventDefault();callback();});
 session.on('select-serial-port',(event,_ports,_contents,callback)=>{event.preventDefault();callback('');});
 session.on('will-download',(event,item,c,frame)=>policy?policy.downloads.begin(event,item,c,session,frame):event.preventDefault());
 configured.add(session);
}
module.exports={secureSession};
