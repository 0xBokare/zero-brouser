'use strict';
const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const input=path.resolve(process.argv[2]),output=path.resolve(process.argv[3]);
app.whenReady().then(async()=>{
 const w=new BrowserWindow({width:1440,height:940,useContentSize:true,autoHideMenuBar:true,
  webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
 for(const [name,count] of [['asset-sheet',19],['launcher',2],['browser-readme',1]]){
  await w.loadFile(path.join(input,name+'.html'));
  const boxes=await w.webContents.executeJavaScript(`(async()=>{
   await document.fonts.ready;
   await Promise.all(Array.from(document.images,i=>i.decode()));
   return Array.from(document.images,i=>i.getBoundingClientRect().toJSON());
  })()`);
  assert.equal(boxes.length,count,name);
  // Read back the composited page. X11 can still show the initial blank frame.
  const frame=await w.webContents.capturePage();
  const {width,height}=frame.getSize();
  const pixels=frame.toBitmap();
  for(const box of boxes){
   assert(box.width>0&&box.height>0&&box.left>=0&&box.top>=0&&box.right<=width&&box.bottom<=height,name+' clipped');
   let min=255,max=0;
   for(let y=Math.ceil(box.top);y<Math.floor(box.bottom);y++){
    for(let x=Math.ceil(box.left);x<Math.floor(box.right);x++){
     const green=pixels[(y*width+x)*4+1];
     min=Math.min(min,green);max=Math.max(max,green);
    }
   }
   assert(max-min>30,name+' blank image at '+box.width+'px');
  }
  fs.writeFileSync(path.join(output,name+'.png'),frame.toPNG());
  console.log('BOWL_ASSET_CAPTURE '+name+' '+count+' rendered images');
 }
 w.destroy();app.quit();
}).catch(e=>{console.error(e);app.exit(1);});
