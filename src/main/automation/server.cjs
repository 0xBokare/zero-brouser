'use strict';
const net=require('node:net'),fs=require('node:fs'),path=require('node:path'),{randomBytes,randomUUID,createHash,timingSafeEqual}=require('node:crypto'),{TextDecoder}=require('node:util');
const {limits,hello,request,methods,error,publicError}=require('../../core/protocol/schemas.cjs');
const contracts=require('../../core/protocol/contracts.cjs');
const digest=s=>createHash('sha256').update(s).digest();
const token=()=>randomBytes(32).toString('hex');
function equal(value,hash){return typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)&&!!hash&&timingSafeEqual(digest(value),hash);}
function createServer({adapter,now=Date.now,changed=()=>{}}){
 const instance=randomUUID(),connections=new Set(),sockets=new Set(),activity=[],draining=new Set();let server=null,dir=null,socketPath=null,socketIdentity=null,dirIdentity=null,dirFd=null,bindPath=null,pair=null,transition=false,timer=null,enableDone=null,disableDone=null;
 function notify(){try{changed();}catch{}}
 function record(c,method,id,status,start){activity.push({client:c.label||'Unpaired',method,id:createHash('sha256').update(id).digest('hex').slice(0,16),tabId:c.scope?.tabId??null,status,durationMs:Math.max(0,now()-start)});if(activity.length>100)activity.shift();}
 function send(c,value){if(c.closed||c.socket.destroyed)return false;let data;try{data=Buffer.from(JSON.stringify(value)+'\n');}catch{return false;}if(data.length>limits.response)return false;if(c.socket.writableLength+data.length>limits.response*2){end(c,'RATE_LIMITED',false,true);return false;}c.socket.write(data);return true;}
 function reply(c,id,result){if(send(c,{version:1,id,result}))return true;if(!c.closed)fail(c,id,error('PAYLOAD_TOO_LARGE'));return false;}
 function fail(c,id,e){send(c,{version:1,id,error:publicError(e)});}
 function event(c,name,data={}){if(c.subscribed&&Object.hasOwn(contracts.events,name)&&contracts.events[name].safeParse(data).success)send(c,{version:1,event:name,sequence:++c.seq,data});}
 function end(c,reason='SESSION_REVOKED',drain=false,hard=false){if(c.closed)return;if(hard){c.closed=true;connections.delete(c);c.pending=null;if(c.operation){draining.add(c.operation.controller);c.operation.controller.abort();}c.socket.destroy();notify();return;}if(drain&&c.operation){reply(c,c.operation.id,{dispatched:true,authorizationEnds:true,verified:null});if(c.closed)return;}if(reason==='SESSION_EXPIRED'||reason==='SESSION_REVOKED')event(c,reason==='SESSION_EXPIRED'?'session.expired':'session.revoked',{reason});if(c.closed)return;c.closed=true;connections.delete(c);if(c.pending){c.pending=null;}if(c.operation){draining.add(c.operation.controller);if(!drain)c.operation.controller.abort();}if(!c.socket.destroyed){const payload=JSON.stringify({version:1,event:'session.ended',sequence:++c.seq,data:{reason}})+'\n';if(c.socket.writableLength<limits.response)c.socket.end(payload);else c.socket.destroy();const t=setTimeout(()=>c.socket.destroy(),200);t.unref();}notify();}
 function scopeInfo(scope){return {tabId:scope.tabId,documentId:scope.documentId,origin:scope.origin};}
 function info(c){return {id:c.session,label:c.label,target:scopeInfo(c.scope),capabilities:[...c.caps],expires:c.expires,operation:c.operation?{id:c.operation.id,method:c.operation.method}:null,quota:{requestsRemaining:Math.max(0,limits.requests-c.ids.size),mutationsRemaining:Math.max(0,limits.mutations-c.mutations)}};}
 function sweep(){const time=now();if(pair&&pair.expires<=time)pair=null;for(const c of [...connections]){
  if(!c.session){if(c.deadline<=time){if(c.pending)fail(c,c.pending.requestId,error('SESSION_EXPIRED'));end(c,'SESSION_EXPIRED');}else if(c.pending){try{adapter.validate(c.scope,false);}catch(e){fail(c,c.pending.requestId,e);end(c,publicError(e).code);}}continue;}
  if(c.expires<=time){end(c,'SESSION_EXPIRED');continue;}
  try{adapter.validate(c.scope,false);}catch(e){const code=publicError(e).code;if(code==='DOCUMENT_CHANGED')event(c,'page.documentChanged');end(c,code,!!(c.operation?.navigation&&c.scope.navigationDispatched&&code==='DOCUMENT_CHANGED'));}}
 }
 function status(){sweep();return {enabled:!!server&&!transition,instance,version:1,socketPath:server?socketPath:null,pairExpires:pair?.expires??null,resources:{connections:sockets.size,pending:[...connections].filter(c=>c.pending).length,active:[...connections].filter(c=>c.operation).length+draining.size,draining:draining.size,queuedBytes:[...sockets].reduce((n,s)=>n+s.writableLength,0)},pending:[...connections].filter(c=>c.pending).map(c=>({id:c.pending.id,label:c.label,capabilities:[...c.caps],target:scopeInfo(c.scope),expires:c.deadline})),clients:[...connections].filter(c=>c.session).map(info),activity:[...activity]};}
 function issue(){if(!server||transition||!socketValid())throw error('BROWSER_UNAVAILABLE');sweep();const scope=adapter.capture();const value=token();pair={hash:digest(value),scope,expires:now()+limits.pairMs};notify();return {code:value,socketPath,instance,expires:pair.expires,target:scopeInfo(scope)};}
 function approve(id,allow){sweep();const c=[...connections].find(x=>x.pending?.id===id);if(!c)throw error('SESSION_EXPIRED');const pending=c.pending;c.pending=null;if(!allow){fail(c,pending.requestId,error('USER_DENIED'));end(c,'USER_DENIED');return false;}
  try{adapter.validate(c.scope,false);if([...connections].filter(x=>x.session).length>=limits.clients)throw error('RATE_LIMITED');const value=token();c.session=randomUUID();c.hash=digest(value);c.expires=now()+limits.sessionMs;c.ids=new Set([pending.requestId]);c.mutations=0;c.subscribed=false;c.scope.references=new Set();c.scope.authority=()=>{if(c.closed||!socketValid())throw error('SESSION_REVOKED');if(c.expires<=now())throw error('SESSION_EXPIRED');};const established={session:c.session,token:value,instance,...info(c)};if(!contracts.connect.safeParse(established).success)throw error('INTERNAL_ERROR');reply(c,pending.requestId,established);notify();return true;}catch(e){fail(c,pending.requestId,e);end(c,publicError(e).code);return false;}}
 function revoke(id){for(const c of [...connections])if(c.session===id||c.pending?.id===id)end(c);}
 function stopAll(){pair=null;for(const c of [...connections])end(c);for(const controller of draining)controller.abort();notify();}
 async function handle(c,raw){if(c.closed)return;if(!socketValid()){end(c,'BROWSER_UNAVAILABLE');return;}sweep();if(c.closed)return;let input;try{input=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));}catch{fail(c,null,error('INVALID_REQUEST'));end(c,'INVALID_REQUEST');return;}
  const id=typeof input?.id==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(input.id)?input.id:null;
  if(!input||typeof input!=='object'||Array.isArray(input)){fail(c,id,error('INVALID_REQUEST'));end(c,'INVALID_REQUEST');return;}
  if(input.version!==1){fail(c,id,error('UNSUPPORTED_VERSION'));end(c,'UNSUPPORTED_VERSION');return;}
  const start=now();if(start-c.rateStart>=1000){c.rateStart=start;c.rate=0;}if(++c.rate>limits.rate){fail(c,id,error('RATE_LIMITED'));end(c,'RATE_LIMITED');return;}
  if(!c.session){const parsed=hello.safeParse(input);if(c.pending||!parsed.success){fail(c,id,error('AUTHENTICATION_REQUIRED'));end(c,'AUTHENTICATION_REQUIRED');return;}
   const p=parsed.data.params;if(!pair||pair.expires<=now()||p.instance!==instance||!equal(p.pair,pair.hash)){fail(c,id,error('AUTHENTICATION_FAILED'));end(c,'AUTHENTICATION_FAILED');return;}
   const ticket=pair;pair=null;try{adapter.validate(ticket.scope,false);}catch(e){fail(c,id,e);end(c,publicError(e).code);return;}
   c.scope=ticket.scope;c.label=p.label;c.caps=new Set(p.capabilities);c.deadline=now()+limits.approvalMs;c.pending={id:randomUUID(),requestId:id};notify();return;}
  const parsed=request.safeParse(input);if(!parsed.success){fail(c,id,error('INVALID_REQUEST'));return;}
  const q=parsed.data;if(q.instance!==instance||q.session!==c.session||!equal(q.token,c.hash)){fail(c,id,error('AUTHENTICATION_FAILED'));end(c,'AUTHENTICATION_FAILED');return;}
  if(c.ids.has(id)){if(c.operation?.id===id){end(c,'INVALID_REQUEST');return;}fail(c,id,error('INVALID_REQUEST'));return;}if(c.ids.size>=limits.requests){fail(c,id,error('RATE_LIMITED'));end(c,'RATE_LIMITED');return;}c.ids.add(id);
  const spec=methods[q.method];if(!spec){fail(c,id,error('UNSUPPORTED_METHOD'));return;}
  const params=spec.params.safeParse(q.params);if(!params.success){fail(c,id,error('INVALID_REQUEST'));return;}
  if(["dom.data","dom.style","dom.highlight","dom.accessibility"].includes(q.method)&&!c.caps.has("dom")){fail(c,id,error("CAPABILITY_DENIED"));return;}
  if(spec.capability&&!c.caps.has(spec.capability)){fail(c,id,error('CAPABILITY_DENIED'));record(c,q.method,id,'CAPABILITY_DENIED',start);return;}
  if(q.method==='session.disconnect'){reply(c,id,{disconnected:true});end(c,'SESSION_DISCONNECTED');return;}
  if(q.method==='request.cancel'){const op=c.operation;const requested=op?.id===params.data.id;if(requested)op.controller.abort();reply(c,id,{requested,priorEffectsMayRemain:!!requested});return;}
  if(q.method==='protocol.info'){reply(c,id,{version:1,instance,limits});return;}
  if(q.method==='session.info'){reply(c,id,info(c));return;}
  if(q.method==='session.capabilities'){reply(c,id,[...c.caps]);return;}
  if(q.method==='events.subscribe'||q.method==='events.unsubscribe'){c.subscribed=q.method==='events.subscribe';reply(c,id,{subscribed:c.subscribed});return;}
  if(['workflow.status','workflow.pause','workflow.resume'].includes(q.method)){
   const op=c.operation,t=c.scope.tab;
   if(!op||op.controller.signal.aborted||op.method!=='workflow.run'||op.id!==params.data.id||!t?.programControl){fail(c,id,error('OPERATION_BUSY'));return;}
   try{c.scope.authority();adapter.validate(c.scope,true);}catch(e){fail(c,id,e);return;}
   const st=t.workflowStatus;
   if(q.method==='workflow.pause')t.programControl.pause=true;
   if(q.method==='workflow.resume'){
    if(st.status!=='paused'){fail(c,id,error('OPERATION_BUSY'));return;}
    t.programControl.pause=false;
   }
   reply(c,id,{status:st.status,step:st.currentStep});return;
  }
  if(c.operation){fail(c,id,error('OPERATION_BUSY'));return;}
  if(q.method==='workflow.run'||q.method==='workflow.validate'){
   if(!['metadata','discover','extract','interact'].every(k=>c.caps.has(k))){fail(c,id,error('CAPABILITY_DENIED'));return;}
   if(q.method==='workflow.run'&&c.mutations){fail(c,id,error('RATE_LIMITED'));return;}
  }
  if(spec.kind!=='read'&&c.mutations>=limits.mutations){fail(c,id,error('RATE_LIMITED'));return;}
  if(spec.kind!=='read')c.mutations+=q.method==='workflow.run'?limits.mutations:1;
  // The adapter publishes the actual job transitions. Transport operation
  // details are read via status(), never part of the shell's tab snapshot.
  const controller=new AbortController(),operation={id,method:q.method,controller,navigation:spec.kind==='navigation'};c.operation=operation;event(c,'operation.started',{id,method:q.method});let resultStatus='completed';
  try{const result=await adapter.perform(c.scope,q.method,params.data,spec,controller.signal,c.label);if(!contracts.results[q.method].safeParse(result).success)throw error('INTERNAL_ERROR');if(!c.closed){if(controller.signal.aborted)throw error('OPERATION_CANCELLED');if(spec.kind==='navigation'){reply(c,id,result);event(c,'operation.completed',{id});end(c,'DOCUMENT_CHANGED');}else{c.scope.authority();adapter.validate(c.scope,false);if(reply(c,id,result))event(c,'operation.completed',{id});else{resultStatus='PAYLOAD_TOO_LARGE';event(c,resultStatus==='OPERATION_CANCELLED'?'operation.cancelled':'operation.failed',{id,code:resultStatus});}}}}
  catch(e){resultStatus=publicError(e).code;if(!c.closed){fail(c,id,e);event(c,resultStatus==='OPERATION_CANCELLED'?'operation.cancelled':'operation.failed',{id,code:resultStatus});}}
  finally{draining.delete(controller);if(c.operation===operation)c.operation=null;record(c,q.method,id,resultStatus,start);}
 }
 function accept(socket){if(!server||transition||!socketValid()||sockets.size>=limits.connections){socket.destroy();return;}sockets.add(socket);socket.once('close',()=>sockets.delete(socket));const c={socket,closed:false,buffer:Buffer.alloc(0),deadline:now()+limits.pairMs,rateStart:now(),rate:0,seq:0};connections.add(c);socket.on('error',()=>end(c));socket.on('close',()=>end(c));socket.on('end',()=>end(c));socket.on('data',chunk=>{if(c.closed)return;let offset=0;while(offset<chunk.length&&!c.closed){const nl=chunk.indexOf(10,offset),last=nl<0?chunk.length:nl;const part=chunk.subarray(offset,last);if(c.buffer.length+part.length>limits.frame){fail(c,null,error('PAYLOAD_TOO_LARGE'));end(c,'PAYLOAD_TOO_LARGE');return;}c.buffer=Buffer.concat([c.buffer,part]);if(nl<0)break;const frame=c.buffer;c.buffer=Buffer.alloc(0);offset=nl+1;void handle(c,frame).catch(()=>{fail(c,null,error('INTERNAL_ERROR'));end(c,'INTERNAL_ERROR');});}});}
 function socketValid(){try{const d=fs.lstatSync(dir),s=fs.lstatSync(socketPath);return !!dirIdentity&&!!socketIdentity&&d.isDirectory()&&d.uid===process.getuid()&&(d.mode&0o777)===0o700&&d.dev===dirIdentity.dev&&d.ino===dirIdentity.ino&&s.isSocket()&&s.uid===process.getuid()&&(s.mode&0o777)===0o600&&s.dev===socketIdentity.dev&&s.ino===socketIdentity.ino;}catch{return false;}}
 function cleanup(){if(!dir)return;try{if(bindPath&&dirFd!==null){const pinned=fs.lstatSync(bindPath);if(pinned.isSocket()&&socketIdentity&&pinned.dev===socketIdentity.dev&&pinned.ino===socketIdentity.ino)fs.unlinkSync(bindPath);}}catch{}try{const st=fs.lstatSync(dir);if(st.isDirectory()&&dirIdentity&&st.dev===dirIdentity.dev&&st.ino===dirIdentity.ino&&st.uid===process.getuid()&&(st.mode&0o777)===0o700){if(socketPath&&fs.existsSync(socketPath)){const s=fs.lstatSync(socketPath);if(s.isSocket()&&socketIdentity&&s.dev===socketIdentity.dev&&s.ino===socketIdentity.ino)fs.unlinkSync(socketPath);}fs.rmdirSync(dir);}}catch{}if(dirFd!==null)try{fs.closeSync(dirFd);}catch{}dirFd=null;bindPath=null;dir=null;socketPath=null;socketIdentity=null;dirIdentity=null;}
 function enable(){if(enableDone)throw error('OPERATION_BUSY');const work=enableInner();enableDone=work;work.finally(()=>{if(enableDone===work)enableDone=null;}).catch(()=>{});return work;}
 async function enableInner(){if(server||transition)throw error('OPERATION_BUSY');if(process.platform!=='linux'||process.getuid()===0)throw error('BROWSER_UNAVAILABLE');transition=true;try{dir=fs.mkdtempSync('/tmp/0xowl-');fs.chmodSync(dir,0o700);const st=fs.lstatSync(dir);dirIdentity=st;if(!st.isDirectory()||st.uid!==process.getuid()||(st.mode&0o777)!==0o700)throw error('BROWSER_UNAVAILABLE');socketPath=path.join(dir,'automation.sock');dirFd=fs.openSync(dir,fs.constants.O_RDONLY|fs.constants.O_DIRECTORY|fs.constants.O_NOFOLLOW);const pinned=fs.fstatSync(dirFd);if(pinned.dev!==st.dev||pinned.ino!==st.ino)throw error('BROWSER_UNAVAILABLE');bindPath='/proc/self/fd/'+dirFd+'/automation.sock';server=net.createServer(accept);server.on('error',()=>{if(!transition)void disable().catch(()=>{});});await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(bindPath,()=>{server.removeListener('error',reject);resolve();});});fs.chmodSync(bindPath,0o600);socketIdentity=fs.lstatSync(bindPath);if(!socketIdentity.isSocket()||socketIdentity.uid!==process.getuid()||(socketIdentity.mode&0o777)!==0o600)throw error('BROWSER_UNAVAILABLE');if(!socketValid())throw error('BROWSER_UNAVAILABLE');timer=setInterval(()=>{if(!socketValid()){void disable().catch(()=>{});return;}sweep();},500);timer.unref();}catch(e){if(server){const failed=server;server=null;try{await new Promise(resolve=>failed.close(()=>resolve()));}catch{}}cleanup();throw error('BROWSER_UNAVAILABLE');}finally{transition=false;notify();}return status();}
 function disable(){if(disableDone)return disableDone;const work=disableInner();disableDone=work;work.finally(()=>{if(disableDone===work)disableDone=null;}).catch(()=>{});return work;}
 async function disableInner(){if(enableDone){try{await enableDone;}catch{}}if(transition)throw error('OPERATION_BUSY');transition=true;try{stopAll();clearInterval(timer);timer=null;const previous=server;server=null;if(previous)await new Promise(resolve=>previous.close(()=>resolve()));cleanup();}finally{transition=false;notify();}return status();}
 return {enable,disable,status,issue,approve,revoke,stopAll,sweep,targetEvent:(id,name)=>{if(name==='page.loaded')sweep();for(const c of connections)if(c.session&&c.scope.tabId===id)event(c,name);},clientCount:id=>[...connections].filter(c=>c.session&&c.scope.tabId===id).length,clear:()=>{activity.length=0;notify();}};
}
module.exports={createServer};
