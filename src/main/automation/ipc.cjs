'use strict';
const {z}=require('zod');const {isTrustedSender}=require('../ipc/handlers.cjs');
const schema=z.discriminatedUnion('action',[...['status','enable','disable','pair','stop-all','clear'].map(action=>z.strictObject({action:z.literal(action)})),z.strictObject({action:z.literal('approve'),id:z.string().uuid(),allow:z.boolean()}),z.strictObject({action:z.literal('revoke'),id:z.string().uuid()})]);
function registerAutomation({ipcMain,win,server,isClosing}){
 ipcMain.handle('zero:automation-server',async(e,input)=>{if(isClosing()||!isTrustedSender(win.webContents,e))throw Error('Trusted main renderer required');const q=schema.parse(input);if(q.action!=='status'&&(!win.isVisible()||win.isMinimized()||!win.isFocused()||!e.sender.isFocused()))throw Error('Focused main renderer required');switch(q.action){case 'status':return server.status();case 'enable':return server.enable();case 'disable':return server.disable();case 'pair':return server.issue();case 'approve':return server.approve(q.id,q.allow);case 'revoke':server.revoke(q.id);break;case 'stop-all':server.stopAll();break;case 'clear':server.clear();break;}return server.status();});
}
module.exports={registerAutomation};
