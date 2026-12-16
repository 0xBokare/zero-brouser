'use strict';
const {randomUUID}=require('node:crypto');
const {CommandError,guard}=require('../commands.cjs');
const net=require('../network/capture.cjs');
const elements=require('../elements.cjs');
const REF='https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html';
const cookieRef='https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie';
const clean=(v,max=120)=>String(v??'').slice(0,max).replace(/[\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/gu,' ');
function finding(origin,category,title,evidence,explanation,remediation,{severity='informational',confidence='medium',status='observation',reference=REF}={}){
 return {id:randomUUID(),title,category,origin,observedAt:new Date().toISOString(),evidence, severity,confidence,explanation,remediation,verification:status,reference,limitations:'Passive or controlled local observation; not proof of exploitability or assessment completeness.'};
}
const controls=[
 ['content-security-policy','Content Security Policy','Restrict script and other resource sources with an application-specific policy.'],
 ['strict-transport-security','HTTP Strict Transport Security','For production HTTPS, configure HSTS after confirming all relevant hosts support HTTPS.'],
 ['x-content-type-options','MIME sniffing protection','Serve correct MIME types and X-Content-Type-Options: nosniff.'],
 ['referrer-policy','Referrer Policy','Choose an appropriate restrictive referrer policy.'],
 ['permissions-policy','Permissions Policy','Restrict browser features according to application requirements.'],
 ['x-frame-options','Frame embedding policy','Consider CSP frame-ancestors or X-Frame-Options for pages that should not be embedded.'],
 ['cross-origin-opener-policy','Cross-Origin Opener Policy','Assess cross-origin window isolation and compatibility.'],
 ['cross-origin-resource-policy','Cross-Origin Resource Policy','Choose a resource policy according to intended consumers.'],
 ['cross-origin-embedder-policy','Cross-Origin Embedder Policy','Consider only when required by the cross-origin isolation design.']
];
function analyzeHeaders(origin,row){
 if(!row||row.headersObserved===false)return {available:false,findings:[finding(origin,'headers','Document headers not observed','No matching captured main-document response','Capture before navigation or reload. No conclusion about missing headers is possible.','Start Network capture, reload, and inspect again.',{status:'insufficient-evidence',confidence:'high'})]};
 return {available:true,requestId:row.id,findings:controls.map(([key,title,fix])=>{
  const value=row.headers[key],http=origin?.startsWith('http:'),optional=key.startsWith('cross-origin-')||key==='permissions-policy'||key==='x-frame-options';
  let status=value?'present':'missing',explanation=value?'Header was observed; policy effectiveness has not been proven.':optional?'Header not observed; applicability depends on the application and other controls.':'Header not observed; assess the application context before treating this as a weakness.';
  if(key==='x-frame-options'&&!value&&row.headers['content-security-policy']?.includes('frame-ancestors directive observed')){status='not-applicable';explanation='X-Frame-Options not observed, but CSP frame-ancestors is present. Policy effectiveness was not evaluated.';}
  else if(key==='strict-transport-security'&&http){status='not-applicable';explanation='HSTS is not effective over plain HTTP; a local HTTP fixture does not establish a production HTTPS weakness.';}
  else if(value==='max-age=0'||value==='unrecognized'||value==='unsafe-url'||value?.includes('unsafe-inline/eval')){status='potentially-weak';explanation='Observed configuration merits review; context, other policies and browser behavior may change the impact.';}
  return finding(origin,'headers',title,value?key+': '+value:key+': not observed',explanation,fix,{status,confidence:'high',severity:status==='potentially-weak'?'low':'informational'});
 })};
}
function analyzeCookies(origin,cookies){
 const rows=cookies.slice(0,100).map((c,i)=>({id:i+1,secure:c.secure===true,httpOnly:c.httpOnly===true,sameSite:['unspecified','no_restriction','lax','strict'].includes(c.sameSite)?c.sameSite:'unknown',domain:clean(c.domain,253),hostOnly:c.hostOnly===true,path:c.path==='/'?'/':'[path redacted]',session:c.session===true,expires:Number.isFinite(c.expirationDate)?c.expirationDate:null}));
 const findings=[];
 for(const row of rows){
  if(!row.secure||!row.httpOnly||row.sameSite==='no_restriction')findings.push(finding(origin,'cookies','Cookie #'+row.id+' attributes require context',JSON.stringify(row),'A cookie may intentionally be readable by scripts or usable across sites. Its purpose is unknown; this is not a confirmed vulnerability.','For sensitive session cookies review Secure, HttpOnly, SameSite and narrowly scoped Domain/Path.',{reference:cookieRef,status:'review'}));
 }
 return {rows,truncated:cookies.length>100,findings};
}
// Fixed isolated-world expression: never read input values, cookie values, storage keys or contents.
function inspectPage(){
 const forms=[],walker=document.createTreeWalker(document,NodeFilter.SHOW_ELEMENT);let count=0;
 const origin=location.origin;
 const safeName=e=>{const label=e.getAttribute('aria-label')||e.labels?.[0]?.textContent||'';return String(label).slice(0,100);};
 for(let n=walker.nextNode();n&&count<12000&&forms.length<40;n=walker.nextNode()){
  count++;if(n.tagName!=='FORM')continue;
  let actionOrigin=null;try{const u=new URL(n.action,location.href);if(['http:','https:'].includes(u.protocol))actionOrigin=u.origin;}catch{}
  const fields=[];for(let i=0;i<Math.min(n.elements.length,40);i++){const e=n.elements[i];if(!['INPUT','TEXTAREA','SELECT','BUTTON'].includes(e.tagName))continue;
   const type=e.type||e.tagName.toLowerCase();
   fields.push({type:String(type).slice(0,30),name:safeName(e),required:!!e.required,readOnly:!!e.readOnly,disabled:!!e.disabled,autocomplete:['on','off','username','current-password','new-password','one-time-code','email','name'].includes(e.autocomplete)?e.autocomplete:e.autocomplete?'other':'unspecified',maxLength:Number.isInteger(e.maxLength)&&e.maxLength>=0?e.maxLength:null,patternPresent:!!e.getAttribute('pattern')});
  }
  forms.push({method:n.method==='post'?'POST':n.method==='dialog'?'DIALOG':'GET',actionOrigin,fields,truncated:n.elements.length>40,password:fields.some(f=>f.type==='password'),crossOrigin:!!actionOrigin&&actionOrigin!==origin});
 }
 let local=null,session=null;try{local=localStorage.length;}catch{}try{session=sessionStorage.length;}catch{}
 return {forms,storage:{localStorageEntries:local,sessionStorageEntries:session},truncated:count>=12000||forms.length>=40};
}
async function pageInspection(tab,signal){
 net.check(tab);if(tab.frameSelection)throw new CommandError('UNAVAILABLE','Reset frame selection before security inspection');
 const doc=tab.refs.document,frame=await elements.world(tab,doc,signal);
 if(!frame.main)throw new CommandError('DENIED','Main document only');
 const result=await elements.send(tab,doc,signal,'Runtime.evaluate',{expression:'('+inspectPage.toString()+')()',contextId:frame.contextId,returnByValue:true});
 if(result.exceptionDetails||!result.result.value)throw new CommandError('UNAVAILABLE','Page inspection unavailable');
 const v=result.result.value;
 return {forms:v.forms.slice(0,40).map((f,i)=>({id:i+1,method:f.method,actionOrigin:net.originOf(f.actionOrigin),password:f.password,crossOrigin:f.crossOrigin,truncated:f.truncated,fields:f.fields.slice(0,40).map(x=>({...x,name:clean(x.name),type:clean(x.type,30)}))})),storage:v.storage,truncated:v.truncated};
}
function analyzeForms(origin,forms){return forms.flatMap(f=>{
 const out=[];if(f.password&&f.actionOrigin?.startsWith('http:'))out.push(finding(origin,'forms','Password form has HTTP action','Form #'+f.id+' → '+f.actionOrigin,'The declared destination is unencrypted HTTP; JavaScript submission behavior was not tested.','Use HTTPS for sensitive form submissions.',{severity:'medium',confidence:'medium',status:'potentially-weak',reference:'https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security'}));
 if(f.crossOrigin)out.push(finding(origin,'forms','Cross-origin form destination','Form #'+f.id+' → '+f.actionOrigin,'Cross-origin form submission may be legitimate; verify intended recipient.','Confirm the destination and use an appropriate CSP form-action policy.',{status:'review'}));
 return out;
});}
function analyzeTransport(origin,rows){
 const byId=new Map(rows.map(r=>[r.id,r])),out=[];
 for(const row of rows){
  if(row.blockedReason==='mixed-content'&&row.documentOrigin===origin)out.push(finding(origin,'transport','Browser blocked mixed content',row.url+' · '+row.state,'Chromium reported mixed-content blocking; not a successfully loaded resource.','Serve resources over HTTPS.',{status:'blocked',confidence:'high'}));
  else if(row.documentOrigin===origin&&origin.startsWith('https:')&&row.origin?.startsWith('http:')&&row.type!=='Document')out.push(finding(origin,'transport','Observed HTTP subresource request',row.url+' · '+row.state,'HTTP resource request from an HTTPS document; successful loading is not inferred from request alone.','Use HTTPS resource URLs.',{status:'review'}));
  const prior=byId.get(row.redirectFrom);if(prior?.origin===origin&&origin.startsWith('https:')&&row.origin?.startsWith('http:'))out.push(finding(origin,'transport','HTTPS to HTTP redirect observed',prior.url+' → '+row.url,'Transport downgrade observed in captured redirect chain.','Keep redirects on HTTPS.',{status:'review'}));
 }
 return out.slice(0,100);
}
function origin(tab){const o=net.originOf(tab.contents.getURL());if(!o||!/^https?:/.test(o))throw new CommandError('UNAVAILABLE','Open an HTTP(S) page first');return o;}
async function headers(tab,signal){net.check(tab);const o=origin(tab),d=tab.contents.debugger,doc=tab.refs.document;if(!d.isAttached())d.attach('1.3');const {frameTree}=await elements.send(tab,doc,signal,'Page.getFrameTree');return analyzeHeaders(o,tab.network.document(frameTree.frame));}
async function cookies(tab,signal){net.check(tab);const o=origin(tab),doc=tab.refs.document;const cookies=await tab.session.cookies.get({url:tab.contents.getURL()});guard(signal);if(tab.refs.document!==doc)throw new CommandError('STALE','Document changed');return analyzeCookies(o,cookies);}
function retain(tab,category,findings){tab.findings=(tab.findings||[]).filter(f=>f.category!==category);tab.findings.push(...findings);tab.findings=tab.findings.slice(-200);return findings;}
async function inspect(tab,kind,signal){
 net.check(tab);const o=origin(tab);
 if(kind==='headers'){const result=await headers(tab,signal);retain(tab,'headers',result.findings);return result;}
 if(kind==='cookies'){const result=await cookies(tab,signal);retain(tab,'cookies',result.findings);return result;}
 if(kind==='forms'||kind==='storage'){const result=await pageInspection(tab,signal);if(kind==='storage')return result.storage;const findings=analyzeForms(o,result.forms);retain(tab,'forms',findings);return {...result,findings};}
 if(kind==='transport'){const rows=tab.network.list(),findings=analyzeTransport(o,rows);retain(tab,'transport',findings);return {origin:o,findings,tls:rows.filter(r=>r.origin===o&&r.tls).slice(0,30).map(r=>({id:r.id,origin:r.origin,tls:r.tls,state:r.securityState})),limitations:'Observed capture only; missing TLS metadata does not imply an insecure connection.'};}
 throw new CommandError('INVALID_ARGUMENTS','Unknown security analysis');
}
// Literal text in a Markdown paragraph or heading. Encode all ASCII punctuation
// as entities to prevent link/image/autolink, list, heading, HTML and GFM syntax.
// Normalize line breaks/control characters; leave Unicode text intact.
function markdownText(value){
 return String(value).replace(/\r\n|\r|\n|[\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/[!-/:-@[-`{-~]/g,c=>'&#'+c.charCodeAt(0)+';').replace(/^ +| +$/g,m=>'&#32;'.repeat(m.length));
}
function report(tab,format,browserVersion){
 net.check(tab);const data={format:'zero-security',version:1,assessmentDate:new Date().toISOString(),scope:origin(tab),browserVersion,methodology:'Bounded passive CDP and browser metadata; optional authorized local inert input checks.',limitations:'Not a comprehensive scan, compliance certification or proof of exploitability. No raw credentials, bodies or storage contents. Main document only; findings are snapshots.',findings:(tab.findings||[]).filter(f=>f.origin===origin(tab))};
 const md=markdownText;
 const json=JSON.stringify(data,null,2);
 if(Buffer.byteLength(json)>1024*1024)throw new CommandError('LIMIT','Report too large');
 if(format==='json')return json+'\n';
 if(format==='md')return '# 0xOwl Security observations\n\n'+['Scope: '+data.scope,'Date: '+data.assessmentDate,'Chromium: '+data.browserVersion,data.methodology,data.limitations].map(md).join('\n\n')+'\n\n'+data.findings.map(f=>'## '+md(f.title)+'\n\n'+['Severity: '+f.severity,'Confidence: '+f.confidence,'Status: '+f.verification,'Observed: '+f.observedAt,'Evidence: '+f.evidence,f.explanation,'Recommendation: '+f.remediation,'Reference: '+f.reference,f.limitations].map(md).join('\n\n')).join('\n\n')+'\n';
 const escape=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 if(format==='html')return '<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>0xOwl Security observations</title><style>body{font:15px system-ui;margin:2rem}pre{white-space:pre-wrap;overflow-wrap:anywhere}</style><h1>0xOwl Security observations</h1><p>'+escape(data.scope+' · '+data.assessmentDate+' · Chromium '+data.browserVersion)+'</p><p>'+escape(data.methodology)+'</p><p>'+escape(data.limitations)+'</p>'+data.findings.map(f=>'<section><h2>'+escape(f.title)+'</h2><p>'+escape(f.severity+' · '+f.confidence+' · '+f.verification+' · '+f.observedAt)+'</p><pre>'+escape(f.evidence)+'</pre><p>'+escape(f.explanation)+'</p><p>Recommendation: '+escape(f.remediation)+'</p><p>Reference: '+escape(f.reference)+'</p><p>'+escape(f.limitations)+'</p></section>').join('')+'</html>';
 throw new CommandError('INVALID_ARGUMENTS','Use json, md or html');
}
module.exports={markdownText,finding,analyzeHeaders,analyzeCookies,analyzeForms,analyzeTransport,inspect,origin,retain,report,pageInspection};
