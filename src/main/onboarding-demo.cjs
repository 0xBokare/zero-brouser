'use strict';
const http=require('node:http');
const markup='<!doctype html><html lang="en"><meta charset="utf-8"><title>0xOwl onboarding demo</title><h1>0xOwl practice page</h1><p>All records below are synthetic. Try page scan and extract table in 0xOwl Terminal.</p><h2>Sample inventory</h2><table><thead><tr><th>Item</th><th>Category</th><th>Count</th></tr></thead><tbody><tr><td>Notebook</td><td>Office</td><td>12</td></tr><tr><td>Pen</td><td>Office</td><td>30</td></tr><tr><td>Tea</td><td>Pantry</td><td>8</td></tr></tbody></table><p><a href="#details">Sample link</a></p><h2 id="details">Practice controls</h2><label>Example name <input type="text" autocomplete="off"></label><button type="button">Example button</button><p>No form submission, external resources, scripts, or network automation.</p></html>';
function createDemoServer(){
 let server=null,pending=null,origin=null,stopped=false;
 return {
  async open(){
   if(stopped)throw Error('Demo server closed');
   if(origin)return origin;if(pending)return pending;
   const s=http.createServer((req,res)=>{
    if(req.method!=='GET'||req.url!=='/'||req.headers.host!=='127.0.0.1:'+s.address()?.port){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});res.end(markup);
   });
   s.requestTimeout=5000;s.headersTimeout=5000;s.keepAliveTimeout=1000;s.maxConnections=8;server=s;
   pending=new Promise((resolve,reject)=>{s.once('error',reject);s.listen(0,'127.0.0.1',()=>{if(stopped){s.close();reject(Error('Demo server closed'));return;}origin='http://127.0.0.1:'+s.address().port+'/';resolve(origin);});});
   try{return await pending;}finally{pending=null;}
  },
  close(){stopped=true;origin=null;server?.closeAllConnections();server?.close();server=null;}
 };
}
module.exports={createDemoServer};
