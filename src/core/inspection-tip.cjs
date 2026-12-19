'use strict';
function bounds(cursor,view){
 const width=Math.min(view.width,262),height=Math.min(view.height,76);
 const place=(p,start,total,size)=>Math.max(start,Math.min(start+total-size,p+size+16<=start+total?p+16:p-size-16));
 return {x:place(cursor.x,view.x,view.width,width),y:place(cursor.y,view.y,view.height,height),width,height};
}
function markup(row,details,frame){
 const attr=key=>row.attributes.find(a=>a.key===key)?.value||'';
 const field=k=>details.find(a=>a.key===k)?.value||'';
 const escape=s=>String(s).replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
 const label=row.tag+(attr('id')?'#'+attr('id'):'')+(attr('class')?'.'+attr('class').split(/\s+/).slice(0,2).join('.'):'');
 const role=field('computedRole')||field('roleHint'),name=field('computedName')||field('nameHint');
 return '<!doctype html><meta charset=utf-8><meta http-equiv="Content-Security-Policy" content="default-src \'none\';style-src \'unsafe-inline\'"><title>Bowl picker</title><style>body{margin:0;padding:7px 10px;background:#23272d;color:#e6eaf0;font:12px/20px system-ui;border:1px solid #8e98a4}div{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}div:first-child{font-weight:650;color:#a4caff}</style>'+
 [label,role+' '+name,Math.round(row.width)+' × '+Math.round(row.height)+' CSS px · '+(frame?'Frame':'Main')+(field('boundary')==='shadow'?' / open shadow':'')].map(v=>'<div>'+escape(v)+'</div>').join('');
}
// The guest never hosts the tooltip. Use screen DIPs for placement and CSS pixels for hit testing.
function tooltip(t,frame,signal,read,cancel){
 const {screen,BrowserWindow}=require('electron');
 const owner=t.inspectionWindow(),contents=t.contents;
 let tip,previous,closed=false,timer;
 const escape=(_e,input)=>{if(input.key==='Escape')cancel();};
 const stop=()=>cancel();
 const cleanup=()=>{
  closed=true;clearTimeout(timer);contents.off('before-input-event',escape);
  for(const event of ['destroyed','render-process-gone','did-start-navigation'])contents.off(event,stop);
  owner.webContents.off('before-input-event',escape);
  if(tip&&!tip.isDestroyed())tip.destroy();
 };
 contents.on('before-input-event',escape);owner.webContents.on('before-input-event',escape);
 for(const event of ['destroyed','render-process-gone','did-start-navigation'])contents.once(event,stop);
 async function tick(){
  if(closed||signal.aborted)return;
  try{
   if(!t.isInteractive()||owner.isDestroyed()||!owner.isVisible()){cancel();return;}
   const p=screen.getCursorScreenPoint(),v={...t.view.getBounds(),...t.screenOrigin()},zoom=contents.getZoomFactor();
   if(p.x<v.x||p.y<v.y||p.x>=v.x+v.width||p.y>=v.y+v.height||!owner.isFocused()){tip?.hide();return;}
   const data=await read(Math.floor((p.x-v.x)/zoom),Math.floor((p.y-v.y)/zoom));
   if(closed||signal.aborted)return;
   if(!data?.rows[0]?.visible){tip?.hide();return;}
   const html=markup(data.rows[0],data.details,!frame.main);
   if(!tip){
    tip=new BrowserWindow({parent:owner,show:false,focusable:false,frame:false,resizable:false,skipTaskbar:true,hasShadow:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
    tip.setIgnoreMouseEvents(true);tip.webContents.setWindowOpenHandler(()=>({action:'deny'}));
    tip.webContents.on('will-navigate',e=>e.preventDefault());
   }
   if(previous!==html){
    await tip.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));
    previous=html;
   }
   if(!closed&&!signal.aborted&&owner.isFocused()&&t.isInteractive()){tip.setBounds(bounds(p,v));tip.showInactive();}
  }catch{if(!closed&&tip&&!tip.isDestroyed())tip.hide();}
  finally{if(!closed)timer=setTimeout(tick,125);}
 }
 timer=setTimeout(tick,60);
 return cleanup;
}
module.exports={bounds,markup,tooltip};
