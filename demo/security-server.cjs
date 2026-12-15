'use strict';
// Explicit loopback-only demonstration, no public deployment, no write routes.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'zero-security-lab.html'));
const headers={'Content-Type':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'unsafe-inline'",'Referrer-Policy':'no-referrer','Set-Cookie':['lab=dummy-only; HttpOnly; SameSite=Lax; Path=/','lab-readable=dummy-only; SameSite=Lax; Path=/']};
const server=http.createServer((req,res)=>{
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
 const route=new URL(req.url,'http://127.0.0.1').pathname;
 if(route==='/zero-security-lab.html'||route==='/'){res.writeHead(200,headers);res.end(html);return;}
 if(route==='/missing-headers'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<h1>Header absence demonstration</h1>');return;}
 if(route==='/network-redirect'){res.writeHead(302,{Location:'/network-data?sample=dummy-only'});res.end();return;}
 if(route==='/network-data'){res.writeHead(200,{'Content-Type':'application/json','X-API-Key':'dummy-only'});res.end('{"sample":"dummy-only"}');return;}
 if(route==='/network-delay'){setTimeout(()=>{res.writeHead(200,{'Content-Type':'text/plain'});res.end('Delayed response');},150);return;}
 if(route==='/network-large'){res.writeHead(200,{'Content-Type':'text/plain'});res.end('x'.repeat(128*1024));return;}
 if(route==='/network-error'){req.socket.destroy();return;}
 res.writeHead(404);res.end('Not found');
});
server.listen(8000,'127.0.0.1',()=>console.log('Controlled local lab: http://127.0.0.1:8000/zero-security-lab.html'));
