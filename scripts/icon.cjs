'use strict';
// Deterministic supersampled renderer for the approved shared owl geometry.
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const {layers,polygons,vectors}=require('./owl-art.cjs');
function crc32(bytes){let c=0xffffffff;for(const b of bytes){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function chunk(name,data){const type=Buffer.from(name),body=Buffer.concat([type,data]),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);body.copy(out,4);out.writeUInt32BE(crc32(body),out.length-4);return out;}
// Even-odd scanline fill at 4x resolution, then premultiplied-alpha downsample.
function raster(n){
 const scale=4,side=n*scale,hi=Buffer.alloc(side*side*4);
 for(const {commands,fill} of layers()){
  const contours=polygons(commands),rgb=Buffer.from(fill.slice(1),'hex');
  for(let y=0;y<side;y++){
   const yy=(y+.5)*100/side,crossings=[];
   for(const points of contours)for(let i=1;i<points.length;i++){
    const [ax,ay]=points[i-1],[bx,by]=points[i];
    if((ay>yy)!==(by>yy))crossings.push(ax+(yy-ay)*(bx-ax)/(by-ay));
   }
   crossings.sort((a,b)=>a-b);
   for(let k=0;k+1<crossings.length;k+=2){
    const from=Math.max(0,Math.ceil(crossings[k]*side/100-.5)),to=Math.min(side,Math.ceil(crossings[k+1]*side/100-.5));
    for(let x=from;x<to;x++){const o=(y*side+x)*4;hi[o]=rgb[0];hi[o+1]=rgb[1];hi[o+2]=rgb[2];hi[o+3]=255;}
   }
  }
 }
 const raw=Buffer.alloc((n*4+1)*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let red=0,green=0,blue=0,alpha=0;
  for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const i=((y*scale+dy)*side+x*scale+dx)*4;red+=hi[i]*hi[i+3];green+=hi[i+1]*hi[i+3];blue+=hi[i+2]*hi[i+3];alpha+=hi[i+3];}
  const o=y*(n*4+1)+1+x*4;
  if(alpha){raw[o]=Math.round(red/alpha);raw[o+1]=Math.round(green/alpha);raw[o+2]=Math.round(blue/alpha);raw[o+3]=Math.round(alpha/(scale*scale));}
 }
const header=Buffer.alloc(13);header.writeUInt32BE(n,0);header.writeUInt32BE(n,4);header[8]=8;header[9]=6;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
function generate(){const dir=path.resolve(__dirname,'../src/assets');fs.mkdirSync(dir,{recursive:true});for(const size of [16,32,48,64,128,256,512]){const png=raster(size);fs.writeFileSync(path.join(dir,'0xowl-'+size+'.png'),png);if(size===512)fs.writeFileSync(path.join(dir,'zero-icon.png'),png);}}
if(require.main===module){if(process.argv.includes('--vectors')){for(const [file,svg] of Object.entries(vectors()))fs.writeFileSync(path.resolve(__dirname,'..',file),svg);}else generate();}
module.exports={raster};
