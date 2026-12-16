'use strict';
const fs=require('node:fs'),path=require('node:path'),{randomUUID}=require('node:crypto'),{z}=require('zod');
const mode=z.enum(['hidden','docked','floating']),tool=z.enum(['browser','workflows','operations','scripts','network','security','extensions','datasets','library','settings','help']);
const rect=z.strictObject({x:z.number().int().min(-30000).max(30000),y:z.number().int().min(-30000).max(30000),width:z.number().int().min(300).max(4000),height:z.number().int().min(200).max(3000)});
const schema=z.strictObject({workspace:mode,terminal:mode,side:z.enum(['left','right']),tool,workspaceRect:rect.optional(),terminalRect:rect.optional()});
const defaults={workspace:'hidden',terminal:'hidden',side:'right',tool:'browser'};
const action=z.discriminatedUnion('action',[z.strictObject({action:z.literal('mode'),kind:z.enum(['workspace','terminal']),mode}),z.strictObject({action:z.literal('side'),side:z.enum(['left','right'])}),z.strictObject({action:z.literal('tool'),tool}),z.strictObject({action:z.literal('reset')})]);
function constrain(r,area){const width=Math.min(area.width,Math.max(300,r.width)),height=Math.min(area.height,Math.max(200,r.height));return {width,height,x:Math.max(area.x,Math.min(r.x,area.x+area.width-width)),y:Math.max(area.y,Math.min(r.y,area.y+area.height-height))};}
function createLayout({root,win,BrowserWindow,screen,preload,html,changed,onWindow=()=>{}}){
 const file=path.join(root,'zero-layout.json'),windows=new Map();let value={...defaults},closing=false;
 try{if(fs.statSync(file).size<16384)value=schema.parse(JSON.parse(fs.readFileSync(file,'utf8')));}catch{}
 function persist(){const temp=file+'.'+randomUUID()+'.tmp';try{fs.writeFileSync(temp,JSON.stringify(value),{mode:0o600,flag:'wx'});fs.renameSync(temp,file);}finally{try{fs.unlinkSync(temp);}catch{}}}
 function role(event){for(const [kind,w] of windows)if(!w.isDestroyed()&&event.sender===w.webContents&&event.senderFrame===w.webContents.mainFrame)return kind;return null;}
 function remember(kind,w){if(!w.isDestroyed()&&!w.isMinimized()&&!w.isMaximized()){const b=w.getBounds();const parsed=rect.safeParse(b);if(parsed.success)value={...value,[kind+'Rect']:parsed.data};}}
 function dispose(kind){const w=windows.get(kind);if(!w)return;remember(kind,w);windows.delete(kind);if(!w.isDestroyed())w.destroy();}
 function open(kind){if(windows.has(kind)||closing)return;const area=screen.getDisplayMatching(win.getBounds()).workArea,b=constrain(value[kind+'Rect']||{x:area.x+80,y:area.y+90,width:kind==='workspace'?520:780,height:kind==='workspace'?650:360},area);
 const w=new BrowserWindow({...b,minWidth:300,minHeight:200,title:kind==='workspace'?'0xOwl Workspace':'0xOwl Terminal',parent:win,icon:require('node:path').join(__dirname,'../../assets/zero-icon.png'),show:false,autoHideMenuBar:true,webPreferences:{preload,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});windows.set(kind,w);w.on('page-title-updated',e=>e.preventDefault());onWindow(w);
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}));w.webContents.on('will-navigate',e=>e.preventDefault());w.webContents.on('will-redirect',e=>e.preventDefault());
 let timer;const moved=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(w.isDestroyed()||w.isMinimized()||w.isMaximized()||closing)return;const b=w.getBounds(),area=screen.getDisplayMatching(b).workArea,c=constrain(b,area);if(['x','y','width','height'].some(k=>b[k]!==c[k]))w.setBounds(c);remember(kind,w);try{persist();}catch{}},200);};w.on('move',moved);w.on('resize',moved);w.on('closed',()=>clearTimeout(timer));
 w.on('close',()=>{if(windows.get(kind)!==w||closing)return;remember(kind,w);windows.delete(kind);value={...value,[kind]:'hidden'};try{persist();}catch{console.warn('Layout preferences could not be saved');}finally{changed();}});
 w.on('closed',()=>{if(windows.get(kind)===w){windows.delete(kind);if(!closing){value={...value,[kind]:'hidden'};try{persist();}catch{console.warn('Layout preferences could not be saved');}finally{changed();}}}});
 w.once('ready-to-show',()=>{if(!w.isDestroyed()&&windows.get(kind)===w)w.show();});
 w.loadFile(html,{query:{toolWindow:kind}}).catch(()=>{if(!w.isDestroyed())w.close();});
 }
 function apply(input,caller='main'){const a=action.parse(input);if(closing)throw Error('Layout closing');if(caller!=='main'&&!(caller==='workspace'&&a.action==='tool'&&!['library','settings','help'].includes(a.tool))&&(a.action!=='mode'||a.kind!==caller||a.mode==='floating'))throw Error('Tool layout action denied');if(a.action==='reset'){for(const k of windows.keys())dispose(k);value={...defaults};}else if(a.action==='mode'){if(a.mode!=='floating')dispose(a.kind);value={...value,[a.kind]:a.mode};if(a.mode==='floating')open(a.kind);}else if(a.action==='side')value={...value,side:a.side};else value={...value,tool:a.tool};persist();changed();return structuredClone(value);}
 function restore(){for(const k of ['workspace','terminal'])if(value[k]==='floating')open(k);}
 function broadcast(name,data){for(const w of windows.values())if(!w.isDestroyed()&&!w.webContents.isDestroyed())w.webContents.send(name,data);}
 function shutdown(){closing=true;for(const k of windows.keys())dispose(k);try{persist();}catch{console.warn('Layout preferences could not be saved');}}
 function visible(kind){const w=windows.get(kind);return !!w&&!w.isDestroyed()&&w.isVisible()&&!w.isMinimized();}
 return {snapshot:()=>structuredClone(value),role,visible,apply,restore,broadcast,shutdown,windows};
}
module.exports={createLayout,constrain,schema,defaults,action};
