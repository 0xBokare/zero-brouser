'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),net=require('node:net'),{randomUUID}=require('node:crypto');
const {createServer}=require('../src/main/automation/server.cjs'),{error,limits,methods}=require('../src/core/protocol/schemas.cjs'),{Client}=require('./reference-clients/node.cjs');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label='condition'){for(let i=0;i<200;i++){const v=fn();if(v)return v;await delay(10);}throw Error('Timeout '+label);}
function fixture(changed){let clock=Date.now(),doc='doc-one',origin='http://127.0.0.1:3000',effects=0,privateTab=false;
 const adapter={capture(){if(privateTab)throw error('PRIVATE_TAB_DENIED');return {tabId:1,documentId:doc,origin};},validate(s){if(privateTab)throw error('PRIVATE_TAB_DENIED');if(s.documentId!==doc)throw error('DOCUMENT_CHANGED');if(s.origin!==origin)throw error('ORIGIN_CHANGED');},async perform(scope,method,p,spec,signal){adapter.validate(scope);if(method==='wait.visible'){await new Promise(r=>{const t=setTimeout(r,1000);signal.addEventListener('abort',()=>{clearTimeout(t);r();},{once:true});});if(signal.aborted)throw error('OPERATION_CANCELLED');}if(method==='element.click')effects++;return method==='data.extractText'?'x'.repeat(100000):method==='page.title'?{title:'Fixture'}:method==='element.click'?{dispatched:true,verified:null}:{condition:'visible',matched:true,elapsedMs:1};}};
 const server=createServer({adapter,changed,now:()=>clock});return {server,advance:ms=>clock+=ms,document:()=>doc='doc-two',origin:()=>origin='http://127.0.0.1:3001',private:()=>privateTab=true,effects:()=>effects};}
async function approved(server,caps=['metadata']){const pair=server.issue(),client=new Client(pair.socketPath,pair.instance),pending=client.connect(pair.code,'Fixture client',caps);pending.catch(()=>{});const req=await until(()=>server.status().pending[0],'pending pairing');assert.equal(server.approve(req.id,true),true);await pending;return {pair,client};}
async function raw(path,value){return new Promise((resolve,reject)=>{const socket=net.createConnection(path),timer=setTimeout(()=>{socket.destroy();reject(Error('raw timeout'));},3000);let buf='';socket.on('error',e=>{clearTimeout(timer);reject(e);});socket.on('connect',()=>socket.write(value));socket.on('data',chunk=>{buf+=chunk;const end=buf.indexOf('\n');if(end>=0){clearTimeout(timer);socket.destroy();resolve(JSON.parse(buf.slice(0,end)));}});});}
const skip=process.platform!=='linux'||process.getuid()===0;
test('strict method schemas and bounded method registry',()=>{assert.equal(methods['eval'],undefined);assert.equal(methods['page.scan'].params.safeParse({limit:101}).success,false);assert.equal(methods['page.title'].params.safeParse({tabId:2}).success,false);assert.equal(methods['element.click'].params.safeParse({ref:'role=button'}).success,false);assert.equal(methods['element.fill'].params.safeParse({ref:'@0123456789abcdef-1',value:'x'.repeat(257)}).success,false);});
test('real Unix transport: default disabled, permissions, malformed and unauthenticated frames, one-use pairing, scoped requests, revocation',{skip},async()=>{const f=fixture(),s=f.server;assert.equal(s.status().enabled,false);const status=await s.enable();const socket=status.socketPath;try{
 assert.equal(fs.statSync(socket).mode&0o777,0o600);assert.equal(fs.statSync(require('node:path').dirname(socket)).mode&0o777,0o700);
 const unauth=await raw(socket,JSON.stringify({version:1,id:'x',method:'page.title',params:{}})+'\n');assert.equal(unauth.error.code,'AUTHENTICATION_REQUIRED');
 assert.equal((await raw(socket,'{bad}\n')).error.code,'INVALID_REQUEST');assert.equal((await raw(socket,'x'.repeat(limits.frame+1)+'\n')).error.code,'PAYLOAD_TOO_LARGE');
 assert.equal((await raw(socket,'{"version":2,"id":"x"}\n')).error.code,'UNSUPPORTED_VERSION');
 const {client,pair}=await approved(s);try{
 assert.equal((await client.request('page.title')).title,'Fixture');
 await assert.rejects(client.request('element.click',{ref:'@0123456789abcdef-1'}),{code:'CAPABILITY_DENIED'});assert.equal(f.effects(),0);
 await assert.rejects(client.request('page.title',{tabId:2}),{code:'INVALID_REQUEST'});
 await assert.rejects(client.request('process.exec',{}),{code:'UNSUPPORTED_METHOD'});
 const replay=new Client(socket,status.instance);try{await assert.rejects(replay.connect(pair.code,'Replay'),{code:'AUTHENTICATION_FAILED'});}finally{replay.closePending();}
 const stolen=new Client(socket,status.instance);try{stolen.session=client.session;stolen.token=client.token;await assert.rejects(stolen.request('page.title'),{code:'AUTHENTICATION_REQUIRED'});}finally{stolen.closePending();}
 s.revoke(client.session);await until(()=>client.closed,'revoked socket');assert.equal(s.status().clients.length,0);
 }finally{client.closePending();}
 const expired=s.issue();f.advance(limits.pairMs+1);const c=new Client(socket,status.instance);try{await assert.rejects(c.connect(expired.code,'Expired'),{code:'AUTHENTICATION_FAILED'});}finally{c.closePending();}
 f.private();assert.throws(()=>s.issue(),{code:'PRIVATE_TAB_DENIED'});
 }finally{await s.disable();}assert.equal(fs.existsSync(socket),false);
});
test('duplicate requests, bounded one-in-flight, cancellation, document/origin invalidation and expiry',{skip},async()=>{const f=fixture(),s=f.server;await s.enable();try{
 const {client:c}=await approved(s,['metadata','discover','interact','events']);await c.request('events.subscribe');const ref='@0123456789abcdef-1',id=randomUUID();
 await c.request('element.click',{ref},id);await assert.rejects(c.request('element.click',{ref},id),{code:'INVALID_REQUEST'});assert.equal(f.effects(),1);
 const waitId=randomUUID(),pending=c.request('wait.visible',{ref,timeoutMs:1000},waitId);pending.catch(()=>{});await until(()=>s.status().clients[0]?.operation?.id===waitId);
 await assert.rejects(c.request('page.title'),{code:'OPERATION_BUSY'});assert.equal((await c.request('request.cancel',{id:waitId})).requested,true);await assert.rejects(pending,{code:'OPERATION_CANCELLED'});
 assert(c.events.some(e=>e.event==='operation.started'));
 f.document();s.sweep();await until(()=>c.closed);assert.equal(s.status().clients.length,0);
 const {client:c2}=await approved(s);f.origin();s.sweep();await until(()=>c2.closed);
 const {client:c3}=await approved(s);f.advance(limits.sessionMs+1);s.sweep();await until(()=>c3.closed);
 }finally{await s.disable();}
});

test('socket substitution fails closed without deleting unrelated replacement entries',{skip},async()=>{const f=fixture(),s=f.server;const {socketPath}=await s.enable(),dir=require('node:path').dirname(socketPath),moved=dir+'-moved',sub=fs.mkdtempSync('/tmp/owl-substitution-');const sentinel=require('node:path').join(sub,'automation.sock');fs.writeFileSync(sentinel,'unrelated');const {client}=await approved(s);try{fs.renameSync(dir,moved);fs.symlinkSync(sub,dir);assert.throws(()=>s.issue(),{code:'BROWSER_UNAVAILABLE'});await assert.rejects(client.request('page.title'));await until(()=>client.closed);await s.disable();assert.equal(fs.readFileSync(sentinel,'utf8'),'unrelated');}finally{client.closePending();await s.disable().catch(()=>{});for(const p of [dir,moved,sub])fs.rmSync(p,{recursive:true,force:true});}});
test('resource ceilings, explicit denial and revocation during a pending operation',{skip},async()=>{const f=fixture(),s=f.server;await s.enable();const clients=[];try{const ticket=s.issue(),denied=new Client(ticket.socketPath,ticket.instance),pending=denied.connect(ticket.code,'Denied fixture',['metadata']);pending.catch(()=>{});const req=await until(()=>s.status().pending[0]);s.approve(req.id,false);await assert.rejects(pending,{code:'USER_DENIED'});denied.closePending();
 for(let i=0;i<limits.clients;i++){const {client}=await approved(s,['metadata','discover','events']);clients.push(client);}
 const extra=s.issue(),extraClient=new Client(extra.socketPath,extra.instance),extraPending=extraClient.connect(extra.code,'Extra fixture',['metadata']);extraPending.catch(()=>{});const extraReq=await until(()=>s.status().pending[0]);assert.equal(s.approve(extraReq.id,true),false);await assert.rejects(extraPending,{code:'RATE_LIMITED'});extraClient.closePending();
 const first=clients[0];await first.request('events.subscribe');const id=randomUUID(),operation=first.request('wait.visible',{ref:'@0123456789abcdef-1',timeoutMs:1000},id);operation.catch(()=>{});await until(()=>s.status().clients[0]?.operation?.id===id);s.revoke(first.session);await assert.rejects(operation);await until(()=>first.closed);assert.equal(f.effects(),0);
 const next=clients[1];for(let i=0;i<limits.rate-1;i++)await next.request('page.title');await assert.rejects(next.request('page.title'),{code:'RATE_LIMITED'});await until(()=>next.closed);s.stopAll();await until(()=>clients.every(c=>c.closed));assert.equal(s.status().clients.length,0);
 }finally{for(const c of clients)c.closePending();await s.disable();}});

async function peer(socketPath){const socket=net.createConnection(socketPath),queue=[],pending=[];let buffer='',closed=false;socket.on('error',()=>{});socket.on('close',()=>{closed=true;for(const p of pending.splice(0))p.reject(Error('Closed peer'));});socket.on('data',data=>{buffer+=data.toString();let i;while((i=buffer.indexOf('\n'))>=0){const frame=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);if(pending.length)pending.shift().resolve(frame);else queue.push(frame);}});await new Promise((resolve,reject)=>{socket.once('connect',resolve);socket.once('error',reject);});return {socket,queue,get closed(){return closed;},next(){if(queue.length)return Promise.resolve(queue.shift());if(closed)return Promise.reject(Error('Closed peer'));return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Peer timeout')),3000);pending.push({resolve:v=>{clearTimeout(timer);resolve(v);},reject:e=>{clearTimeout(timer);reject(e);}});});}};}
const frame=v=>JSON.stringify(v)+'\n';
test('fragmentation, coalesced frames, strict envelopes and UTF-8; actual Unix sockets',{skip},async()=>{const f=fixture(),s=f.server;await s.enable();const socket=s.status().socketPath;try{
 assert.equal((await raw(socket,Buffer.from([0xc3,0x28,10]))).error.code,'INVALID_REQUEST');
 for(const v of [null,[],1,'string'])assert.equal((await raw(socket,frame(v))).error.code,'INVALID_REQUEST');
 const ticket=s.issue(),p=await peer(socket);try{const hello={version:1,id:'pair',method:'session.connect',params:{instance:ticket.instance,pair:ticket.code,label:'Fragmented fixture',capabilities:['metadata','events']}},bytes=frame(hello);p.socket.write(bytes.slice(0,13));await delay(30);assert.equal(s.status().pending.length,0);p.socket.write(bytes.slice(13,-1));await delay(30);assert.equal(s.status().pending.length,0);p.socket.write('\n');const req=await until(()=>s.status().pending[0]);s.approve(req.id,true);const auth=(await p.next()).result;
 const envelope=(id,method,params={})=>({version:1,id,instance:auth.instance,session:auth.session,token:auth.token,method,params});
 p.socket.write(frame(envelope('a','protocol.info'))+frame(envelope('b','session.info'))+frame(envelope('c','session.capabilities')));assert.equal((await p.next()).id,'a');const info=await p.next();assert.equal(info.id,'b');assert.equal(info.result.quota.mutationsRemaining,12);assert.deepEqual((await p.next()).result,['metadata','events']);
 p.socket.write(frame({...envelope('d','page.title'),extra:true}));assert.equal((await p.next()).error.code,'INVALID_REQUEST');
 p.socket.write(frame({...envelope('e','page.title'),token:'0'.repeat(64)}));assert.equal((await p.next()).error.code,'AUTHENTICATION_FAILED');await until(()=>p.closed);
 }finally{p.socket.destroy();}
 }finally{await s.disable();}});
test('instance mismatch, concurrent pairing, pending approval expiry and idle saturation',{skip},async()=>{const f=fixture(),s=f.server;await s.enable();const sockets=[];try{
 let ticket=s.issue(),c=new Client(ticket.socketPath,randomUUID());try{await assert.rejects(c.connect(ticket.code,'Wrong instance'),{code:'AUTHENTICATION_FAILED'});}finally{c.closePending();}
 const first=new Client(ticket.socketPath,ticket.instance),second=new Client(ticket.socketPath,ticket.instance);try{const op=first.connect(ticket.code,'First');op.catch(()=>{});await until(()=>s.status().pending[0]);await assert.rejects(second.connect(ticket.code,'Second'),{code:'AUTHENTICATION_FAILED'});f.advance(limits.approvalMs+1);s.sweep();await assert.rejects(op,{code:'SESSION_EXPIRED'});assert.equal(s.status().pending.length,0);}finally{first.closePending();second.closePending();}
 for(let i=0;i<limits.connections;i++)sockets.push(await peer(ticket.socketPath));const extra=await peer(ticket.socketPath);await until(()=>extra.closed);f.advance(limits.pairMs+1);s.sweep();await until(()=>sockets.every(p=>p.closed));assert.equal(s.status().clients.length,0);
 }finally{for(const p of sockets)p.socket.destroy();await s.disable();}});
test('per-session event isolation and unsubscribe, quota exhaustion and repeated enable cycles',{skip},async()=>{const f=fixture(),s=f.server;for(let cycle=0;cycle<5;cycle++){const st=await s.enable();try{
 const {client:a}=await approved(s,['metadata','events']),{client:b}=await approved(s,['metadata','events']);try{
 await a.request('events.subscribe');await b.request('events.subscribe');const id=randomUUID();await a.request('page.title',{},id);await delay(10);assert(a.events.some(e=>e.event==='operation.completed'&&e.data.id===id));assert(!b.events.some(e=>e.data?.id===id));
 await a.request('events.unsubscribe');const n=a.events.length;await a.request('page.title');await delay(10);assert.equal(a.events.length,n);
 for(let i=0;i<100;i++){if(i%10===0)f.advance(1000);await b.request('page.title');}const info=await b.request('session.info');assert(info.quota.requestsRemaining>0);for(let i=0;i<info.quota.requestsRemaining;i++){if(i%10===0)f.advance(1000);await b.request('page.title');}await assert.rejects(b.request('page.title'),{code:'RATE_LIMITED'});await until(()=>b.closed);await a.disconnect();
 }finally{a.closePending();b.closePending();}
 }finally{await s.disable();}assert(!fs.existsSync(st.socketPath));}});
test('slow reader is disconnected under bounded output pressure without recursion or side effects',{skip},async()=>{const f=fixture(),s=f.server;await s.enable();const ticket=s.issue(),p=await peer(ticket.socketPath);try{
 p.socket.write(frame({version:1,id:'pair',method:'session.connect',params:{instance:ticket.instance,pair:ticket.code,label:'Slow reader',capabilities:['extract','events']}}));const pending=await until(()=>s.status().pending[0]);s.approve(pending.id,true);const auth=(await p.next()).result;p.socket.pause();
 for(let i=0;i<18&&s.status().clients.length;i++){p.socket.write(frame({version:1,id:'read-'+i,instance:auth.instance,session:auth.session,token:auth.token,method:'data.extractText',params:{}}));await delay(35);}
 await until(()=>s.status().clients.length===0,'bounded backpressure');assert.equal(f.effects(),0);
 }finally{p.socket.destroy();await s.disable();}});
test('socket mode changes fail closed and new enable never reuses the old path',{skip},async()=>{const f=fixture(),s=f.server;const st=await s.enable();const {client}=await approved(s);try{fs.chmodSync(st.socketPath,0o666);await assert.rejects(client.request('page.title'));await until(()=>client.closed);await s.disable();const next=await s.enable();assert.notEqual(next.socketPath,st.socketPath);}finally{client.closePending();await s.disable();}});
test('complete deterministic request/result/event contract export and invalid field matrix',()=>{const c=require('../src/core/protocol/contracts.cjs'),{execFileSync}=require('node:child_process');const first=execFileSync(process.execPath,['scripts/protocol-schema.cjs']);assert(first.equals(execFileSync(process.execPath,['scripts/protocol-schema.cjs'])));const data=JSON.parse(first);assert.deepEqual(Object.keys(data.methods),Object.keys(methods));assert.deepEqual(Object.keys(data.events),Object.keys(c.events));for(const [name,spec] of Object.entries(methods)){assert(c.results[name]);assert.equal(spec.params.safeParse({unexpected:true}).success,false,name);assert.equal(c.results[name].safeParse(null).success,false,name);}assert.equal(c.event.safeParse({version:1,event:'operation.completed',sequence:0,data:{id:'x'}}).success,false);assert.equal(c.event.safeParse({version:1,event:'operation.completed',sequence:1,data:{id:'x',token:'secret'}}).success,false);assert.equal(c.failure.safeParse({version:1,id:null,error:{code:'UNKNOWN',message:'x'}}).success,false);});

test('every capability-protected method rejects missing grants without side effects',{skip},async()=>{const f=fixture(),s=f.server;await s.enable();try{
 const {client}=await approved(s,['events']);try{const ref='@0123456789abcdef-1';for(const [name,spec] of Object.entries(methods)){if(!spec.capability||spec.capability==='events')continue;let p={};if(name==='dom.read')p={op:'inspect'};else if(name.startsWith('dom.')&&name!=='dom.support')p={ref:'fixture'};else if(['workflow.run','workflow.validate'].includes(name))p={workflowId:'be65e8ba-6836-437c-8de3-3df608f59ce8'};else if(['workflow.pause','workflow.resume','workflow.status'].includes(name))p={id:'req'};else if(name==='element.find')p={name:'fixture'};else if(name.startsWith('element.')&&!['element.list','element.find'].includes(name))p={ref,...(['element.fill','element.select','element.press'].includes(name)?{value:'Enter'}:{})};else if(name==='page.scroll')p={direction:'down'};else if(name==='page.navigate')p={url:'http://127.0.0.1:3000/'};else if(name==='wait.text')p={text:'fixture'};else if(name.startsWith('wait.'))p={ref};assert(spec.params.safeParse(p).success,name);await assert.rejects(client.request(name,p),{code:'CAPABILITY_DENIED'});f.advance(1000);}assert.equal(f.effects(),0);await client.disconnect();}finally{client.closePending();}
 }finally{await s.disable();}});
test('Node reference client rejects malformed and mis-correlated responses',{skip},async()=>{const dir=fs.mkdtempSync('/tmp/owl-client-'),socketPath=require('node:path').join(dir,'peer.sock');let scenario=0;const server=net.createServer(socket=>{let buf='';socket.on('data',data=>{buf+=data.toString();if(!buf.includes('\n'))return;const request=JSON.parse(buf.split('\n')[0]);buf='';if(scenario===0)socket.write(frame({version:1,id:'wrong-id',result:{title:'wrong'}}));else if(scenario===1)socket.write(frame({version:1,id:request.id,result:{title:42}}));else socket.write(frame({version:1,event:'operation.completed',sequence:0,data:{id:'x'}}));});});await new Promise(r=>server.listen(socketPath,r));try{for(scenario=0;scenario<3;scenario++){const c=new Client(socketPath,randomUUID());c.session=randomUUID();c.token='0'.repeat(64);try{await assert.rejects(c.request('page.title'),{code:'INVALID_RESPONSE'});assert(c.closed);assert.equal(c.token,null);}finally{c.closePending();}}}finally{await new Promise(r=>server.close(r));fs.rmSync(dir,{recursive:true,force:true});}});

test('versioned synthetic conformance examples agree with runtime contracts',()=>{const {hello,request}=require('../src/core/protocol/schemas.cjs'),c=require('../src/core/protocol/contracts.cjs'),examples=require('../protocol/conformance-examples.json');for(const [kind,expected] of [['valid',true],['invalid',false]]){const v=examples[kind];assert.equal(hello.safeParse(v.hello).success,expected);assert.equal(request.safeParse(v.request).success,expected);assert.equal(c.results['page.title'].safeParse(v.response.result).success,expected);assert.equal(c.failure.safeParse(v.error).success,expected);assert.equal(c.event.safeParse(v.event).success,expected);}});

test('load intervals are tab-local, single-use and document-bound',()=>{
 const {loadingTracker}=require('../src/main/automation/loading.cjs');
 const a=loadingTracker(),b=loadingTracker();
 assert(!a.stop('first'));
 a.start('first');a.start('first');
 assert(!b.stop('first'));
 assert(a.stop('first'));assert(!a.stop('first'));
 a.start('first');assert(!a.stop('second'));assert(!a.stop('first'));
});
test('load delivery respects subscription, tab, document and terminal ordering',{skip},async()=>{
 const f=fixture(),s=f.server;await s.enable();
 try{
  const {client:c}=await approved(s,['events']);
  s.targetEvent(1,'page.loaded');
  await c.request('events.subscribe');
  s.targetEvent(2,'page.loaded');s.targetEvent(1,'page.loaded');
  await c.request('events.unsubscribe');s.targetEvent(1,'page.loaded');
  await c.request('events.subscribe');
  f.document();s.targetEvent(1,'page.loaded');
  await until(()=>c.closed);
  assert.deepEqual(c.events.map(e=>[e.sequence,e.event]),[[1,'page.loaded'],[2,'page.documentChanged'],[3,'session.ended']]);
  assert.equal(c.events.at(-1).data.reason,'DOCUMENT_CHANGED');
 }finally{await s.disable();}
});
test('transport metadata reads leave shell notifications to the adapter',{skip},async()=>{
 let count=0;
 const s=fixture(()=>count++).server;
 await s.enable();
 try {
  const {client}=await approved(s);
  const before=count;
  assert(before>0);
  for(let i=0;i<10;i++)assert.equal((await client.request('page.title')).title,'Fixture');
  assert.equal(count,before);
  assert.equal(s.status().activity.filter(row=>row.method==='page.title').length,10);
  assert.equal(s.status().resources.active,0);
  await client.request('session.disconnect');
  await until(()=>client.closed);
  assert(count>before);
 }finally{await s.disable();}
});
