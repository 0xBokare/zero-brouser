'use strict';
const MAX=32768;
function boundedPNG(bytes){return Buffer.isBuffer(bytes)&&bytes.length>=24&&bytes.length<=MAX&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&bytes.toString('ascii',12,16)==='IHDR'&&bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(16)<=256&&bytes.readUInt32BE(20)>0&&bytes.readUInt32BE(20)<=256;}
function iconURL(input,origin){try{const u=new URL(input);if(u.origin!==origin||!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash||!/(?:\/favicon\.ico|\.png)$/i.test(u.pathname))return null;return u.href;}catch{return null;}}
async function iconData(input,origin,session,nativeImage,signal){
 let bytes;
 if(typeof input!=='string'||input.length>45000)return null;
 if(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(input))bytes=Buffer.from(input.slice(22),'base64');
 else {const url=iconURL(input,origin);if(!url)return null;
  // No credentials, redirects, cross-origin resources or arbitrary formats.
  // Cancelling only the response stream can retain a Chromium data pipe.
  // Stop the underlying request on every rejection, including partial reads.
  if(signal.aborted)return null;
  const request=new AbortController(),stop=()=>request.abort();
  signal.addEventListener('abort',stop,{once:true});
  let complete=false;
  try{
   const response=await session.fetch(url,{credentials:'omit',redirect:'error',cache:'force-cache',signal:request.signal});
   if(!response.ok||!/^image\/png(?:;|$)/i.test(response.headers.get('content-type')||'')||Number(response.headers.get('content-length'))>MAX)return null;
   const reader=response.body?.getReader();if(!reader)return null;
   const parts=[];let size=0;
   try{
    for(;;){
     const {done,value}=await reader.read();
     if(done){complete=true;break;}
     size+=value.byteLength;
     if(size>MAX)return null;
     parts.push(Buffer.from(value));
    }
   }finally{reader.releaseLock();}
   bytes=Buffer.concat(parts);
  }finally{
   signal.removeEventListener('abort',stop);
   if(!complete)stop();
  }
 }
 if(!boundedPNG(bytes)||signal.aborted)return null;
 const image=nativeImage.createFromBuffer(bytes);if(image.isEmpty())return null;return image.resize({width:16,height:16}).toDataURL();
}
module.exports={boundedPNG,iconURL,iconData};
