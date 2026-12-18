'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {raster}=require('../scripts/icon.cjs'),{vectors}=require('../scripts/bowl-art.cjs');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('Bowl vector variants and deterministic transparent raster sizes',()=>{
 for(const [name,svg] of Object.entries(vectors()))assert.equal(read(name),svg,name);
 for(const n of [16,20,24,32,48,64,128,256,512]){
  const png=raster(n);assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png.readUInt32BE(16),n);assert.equal(png.readUInt32BE(20),n);
 }
 assert.match(read('src/renderer/assets/icon.svg'),/<title>Bowl<\/title>/);assert.match(read('README.md'),/docs\/branding\/approved-logo\.svg/);
});
test('Bowl display identity preserves stable source and packaged bootstrap aliases',()=>{
 const p=require('../package.json'),l=require('../package-lock.json');
 assert.equal(p.version,'0.0.1');assert.equal(p.name,'0xowl');assert.equal(p.productName,'zero-brouser');assert.equal(p.displayName,'Bowl');
 assert.equal(l.name,p.name);assert.equal(l.packages[''].name,p.name);
 assert.match(read('src/main.cjs'),/app\.setName\('Bowl'\)/);assert.match(read('scripts/package-linux.cjs'),/productName:'Zero Brouser'/);
 assert.match(read('scripts/package-linux.cjs'),/Name=Bowl/);assert.match(read('scripts/package-linux.cjs'),/Bowl-/);
 assert.match(read('src/renderer/index.html'),/<title>Bowl<\/title>/);
});
test('Bowl Console prompt is distinct from System Terminal',()=>{
 assert.match(read('src/renderer/terminal/TerminalPanel.tsx'),/bowl >/);
 assert.match(read('src/renderer/terminal/TerminalWorkspace.tsx'),/>Bowl Console</);
 assert.match(read('src/renderer/terminal/TerminalWorkspace.tsx'),/>System Terminal</);
 assert.match(read('src/renderer/automation/AutomationPanel.tsx'),/>Bowl Automation Server</);
});
function pixels(png,n){
 let pos=8,idat=[];while(pos<png.length){const len=png.readUInt32BE(pos),kind=png.toString('ascii',pos+4,pos+8);if(kind==='IDAT')idat.push(png.subarray(pos+8,pos+8+len));pos+=len+12;}
 const raw=zlib.inflateSync(Buffer.concat(idat));assert.equal(raw.length,n*(4*n+1));
 return (x,y)=>[...raw.subarray(y*(n*4+1)+1+x*4,y*(n*4+1)+5+x*4)];
}
test('overhead circular rim and shaded recessed basin survive every raster size',()=>{
 for(const n of [16,20,24,32,48,64,128,256,512]){
  const png=raster(n);assert.deepEqual(png,raster(n));const px=pixels(png,n),mid=Math.floor(n/2);
  for(let i=0;i<n;i++)for(const [x,y] of [[i,0],[0,i],[i,n-1],[n-1,i]])assert.equal(px(x,y)[3],0);
  assert.equal(px(mid,mid)[3],0,'empty recessed center');
  const at=(x,y)=>px(Math.floor(n*x/100),Math.floor(n*y/100));
  for(const [x,y] of [[50,11],[50,89],[11,50],[89,50]])assert(at(x,y)[3]>100,'circular rim on all four axes');
  assert(at(50,73)[3]>150,'lower interior wall');
  assert(at(8,8)[3]===0,'corner transparency');
  let minX=n,maxX=-1,minY=n,maxY=-1;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(px(x,y)[3]>127){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  assert.equal(minX,minY);assert.equal(maxX,maxY);assert.equal(minX+maxX,n-1);
 }
 const {layers}=require('../scripts/bowl-art.cjs');
 assert.deepEqual(layers().map(x=>x.name),['rim','interior']);
 for(const variant of ['dark','light','mono','white','black'])assert.deepEqual(layers(variant).map(x=>x.commands),layers().map(x=>x.commands));
 for(const [name,svg] of Object.entries(vectors())){assert(!/<(?:script|image|foreignObject)\b|\bhref\s*=|\bon\w+\s*=/i.test(svg),name);assert(!/id="bowl"|M 8 31 L 92 31|M 32 48/.test(svg),name);}
});
