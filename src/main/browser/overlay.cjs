'use strict';
// Native sibling view: no CSS imitation of a panel above the Chromium guest.
function constrainOverlay(r,area){const width=Math.min(area.width,Math.max(300,Math.min(1600,r.width))),height=Math.min(area.height,Math.max(200,Math.min(1200,r.height)));return {x:Math.max(area.x,Math.min(r.x,area.x+area.width-width)),y:Math.max(area.y,Math.min(r.y,area.y+area.height-height)),width,height};}
function createOverlay({win,WebContentsView,preload,html,kind,query={toolWindow:kind},bounds,onGone,onFocus}){
 const view=new WebContentsView({webPreferences:{preload,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}}),wc=view.webContents;let disposed=false,visible=false,ready=false,allowed=true;
 view.setBackgroundColor('#111318');view.setBounds(bounds);view.setVisible(false);win.contentView.addChildView(view);
 const update=()=>{visible=!disposed&&ready&&allowed;view.setVisible(visible);};
 const owner={embedded:true,view,webContents:wc,getBounds:()=>view.getBounds(),setBounds:b=>view.setBounds(b),isDestroyed:()=>disposed||wc.isDestroyed(),isVisible:()=>visible&&win.isVisible()&&!win.isMinimized(),isMinimized:()=>win.isMinimized(),isMaximized:()=>false,isFocused:()=>win.isFocused()&&wc.isFocused(),setAllowed:v=>{allowed=v;if(!disposed)update();},raise:()=>{if(!disposed)win.contentView.addChildView(view);},destroy:()=>{if(disposed)return;disposed=true;visible=false;if(!win.isDestroyed())win.contentView.removeChildView(view);if(!wc.isDestroyed())wc.close({waitForBeforeUnload:false});}};
 wc.setWindowOpenHandler(()=>({action:'deny'}));wc.on('will-navigate',e=>e.preventDefault());wc.on('will-redirect',e=>e.preventDefault());wc.on('focus',()=>{if(!disposed)onFocus();});wc.on('render-process-gone',()=>{if(!disposed){owner.destroy();onGone();}});wc.once('destroyed',()=>{if(!disposed){owner.destroy();onGone();}});
 wc.loadFile(html,{query:{...query,embedded:'1'}}).then(()=>{if(!disposed){ready=true;update();owner.raise();}}).catch(()=>{if(!disposed){owner.destroy();onGone();}});
 return owner;
}
module.exports={constrainOverlay,createOverlay};
