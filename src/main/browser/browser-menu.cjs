'use strict';
const {z}=require('zod');
const point=z.strictObject({x:z.number().int().min(0).max(10000),y:z.number().int().min(0).max(10000)});
function browserMenu(Menu,win,input,send,zoom){
 const p=point.parse(input),[width,height]=win.getContentSize();const item=(label,action)=>({label,click:()=>send(action)});
 const template=[item('New tab','new'),item('New private tab','private'),item('Reopen eligible closed tab','reopen'),{type:'separator'},item('Find in page (Ctrl+F)','find'),item('Downloads (Ctrl+J)','downloads'),item('Print page (Ctrl+P)','print'),item('History','history'),item('Bookmarks','bookmarks'),{label:'Zoom ('+Math.round(zoom*100)+'%)',submenu:[item('Zoom in','zoom-in'),item('Zoom out','zoom-out'),item('Reset zoom','zoom-reset')]},{type:'separator'},item('Fullscreen (F11)','fullscreen'),item('Toggle workspace','workspace'),item('Toggle terminal','terminal'),item('Local project','project'),item('Extensions','extensions'),{label:'Workspace layout',submenu:[item('Browser','layout-browser'),item('Developer','layout-developer'),item('Security Analyst','layout-security'),item('Automation','layout-automation'),{type:'separator'},item('New panel group','add-group'),item('Save current custom layout','save-layout'),item('Restore custom layout','restore-layout'),item('Reset layout','reset-layout')]},{type:'separator'},item('Settings','settings'),item('Help','help'),item('About 0xOwl','about'),{type:'separator'},{label:'Exit',click:()=>win.close()}];
 return new Promise(resolve=>Menu.buildFromTemplate(template).popup({window:win,x:Math.min(p.x,width),y:Math.min(p.y,height),callback:()=>resolve(true)}));
}
module.exports={browserMenu,point};
