'use strict';
// Native X11 keyboard and Chromium accessibility tree observations; not Orca certification.
const {app,BrowserWindow}=require('electron'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{execFileSync}=require('node:child_process');
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'owl-a11y-probe-'));app.setPath('userData',profile);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,ms=12000){const end=Date.now()+ms;while(Date.now()<end){const v=await fn();if(v)return v;await sleep(100);}throw Error('Accessibility probe timed out');}
const x=(...args)=>execFileSync('xdotool',args,{timeout:3000});
function capture(name){fs.mkdirSync('test-diagnostics',{recursive:true});execFileSync('scrot',['-o',path.resolve('test-diagnostics',name+'.png')]);}
const ratio=(a,b)=>{const lum=x=>{assert.match(x,/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i);const hex=x.length===4?x.slice(1).split('').map(k=>k+k).join(''):x.slice(1);const v=hex.match(/[\da-f]{2}/gi).map(h=>parseInt(h,16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2];};const l=[lum(a),lum(b)].sort((a,b)=>a-b);return (l[1]+.05)/(l[0]+.05);};
async function main(){
 require('../src/main.cjs');await app.whenReady();const w=await until(()=>BrowserWindow.getAllWindows()[0]);const ui=s=>w.webContents.executeJavaScript(s);
 await until(()=>ui('Boolean(window.zero&&document.querySelector("#tabs button"))').catch(()=>false));w.focus();w.webContents.focus();
 await ui('window.zero.layout({action:"mode",kind:"workspace",mode:"hidden"})');await ui('window.zero.layout({action:"mode",kind:"terminal",mode:"hidden"})');
 await until(()=>ui('window.zero.getState().then(s=>s.layout.workspace==="hidden"&&s.layout.terminal==="hidden")'));
 const layouts=[];
 for(const [width,height] of [[1024,768],[1280,720],[1366,768],[1920,1080]]){
  w.setBounds({x:0,y:0,width,height});await sleep(250);
  const layout=await ui('(()=>{const nav=document.querySelector("#nav"),r=nav.getBoundingClientRect();return {width:innerWidth,height:innerHeight,navRight:r.right,navScroll:nav.scrollWidth,navClient:nav.clientWidth,controls:Array.from(nav.querySelectorAll("button,input")).map(e=>({name:e.getAttribute("aria-label"),right:e.getBoundingClientRect().right,left:e.getBoundingClientRect().left})),currentTab:document.querySelectorAll("#tabs [aria-current=page]").length};})()');
  assert.equal(layout.currentTab,1);assert(layout.navScroll<=layout.navClient+2,'Navigation clips at '+width);assert(layout.controls.every(c=>c.name&&c.left>=-1&&c.right<=layout.width+1),'Missing name or clipped browser control');
  layouts.push({requested:[width,height],actual:[layout.width,layout.height],controls:layout.controls.length});capture('phase102-a11y-'+width+'x'+height);
 }
 w.setBounds({x:0,y:0,width:1280,height:720});await sleep(200);w.focus();w.webContents.focus();x('key','ctrl+l');
 await until(()=>ui('document.activeElement?.id==="url"'));x('key','shift+Tab');
 await until(()=>ui('document.activeElement?.getAttribute("aria-label")==="Site connection information"'));
 const focus=await ui('(()=>{const s=getComputedStyle(document.activeElement);return {style:s.outlineStyle,width:parseFloat(s.outlineWidth),color:s.outlineColor}})()');assert.notEqual(focus.style,'none');assert(focus.width>=2);capture('phase102-a11y-keyboard-focus');
 x('key','Return');await until(()=>ui('document.activeElement?.id==="site-information-panel"'));
 w.webContents.debugger.attach('1.3');const ax=await w.webContents.debugger.sendCommand('Accessibility.getFullAXTree');w.webContents.debugger.detach();
 const names=ax.nodes.filter(n=>!n.ignored).map(n=>({role:n.role?.value,name:n.name?.value}));assert(names.some(n=>n.name==='Site information and permissions'));assert(names.some(n=>n.name==='Address and search'));assert(names.some(n=>n.name==='Downloads (Ctrl+J)'));capture('phase102-a11y-site-information');
 x('key','Escape');await until(()=>ui('!document.querySelector("#site-information-panel")&&document.activeElement?.getAttribute("aria-label")==="Site connection information"'));
 x('key','ctrl+j');await until(()=>ui('document.activeElement?.classList.contains("download-panel")'));
 capture('phase102-a11y-downloads');x('key','Escape');await until(()=>ui('!document.querySelector(".download-panel")&&document.activeElement?.id==="downloads-button"'));
 // Arrow-key tab selection must also move keyboard focus to the selected control.
 const initialTab=await ui('window.zero.getState().then(s=>s.active)');
 await ui('window.zero.command("tab new")');await until(()=>ui('document.querySelectorAll("#tabs .tab-title").length===2'));
 const newTab=await ui('window.zero.getState().then(s=>s.active)');assert.notEqual(newTab,initialTab);
 w.focus();w.webContents.focus();await ui('document.querySelector("#tabs [aria-current=page]").focus()');
 x('key','Left');await until(()=>ui('window.zero.getState().then(s=>s.active==='+initialTab+')'));await until(()=>ui('document.activeElement===document.querySelector("#tabs [aria-current=page]")'));
 x('key','Right');await until(()=>ui('window.zero.getState().then(s=>s.active==='+newTab+')'));await until(()=>ui('document.activeElement===document.querySelector("#tabs [aria-current=page]")'));
 await ui('window.zero.command("tab close '+newTab+'")');await until(()=>ui('document.querySelectorAll("#tabs .tab-title").length===1'));
 // Exercise actual Chromium CSS response to emulated preference, not physical OS scaling.
 w.webContents.debugger.attach('1.3');
 await w.webContents.debugger.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
 const reduced=await ui('(()=>{const el=document.querySelector("#tabs .tab-title"),s=getComputedStyle(el);return {matches:matchMedia("(prefers-reduced-motion: reduce)").matches,transition:s.transitionDuration,animation:s.animationDuration};})()');
 assert(reduced.matches);assert(parseFloat(reduced.transition)<=0.01);assert(parseFloat(reduced.animation)<=0.01);
 await w.webContents.debugger.sendCommand('Emulation.setEmulatedMedia',{features:[]});w.webContents.debugger.detach();
 // Change theme through visible settings controls, not through a fabricated CSS state.
 await ui('window.zero.layout({action:"mode",kind:"workspace",mode:"docked"})');await until(()=>ui('Boolean(document.querySelector(".phase8-tool-tabs"))'));
 await ui('window.zero.layout({action:"tool",tool:"settings"})');
 await until(()=>ui('Boolean(document.querySelector("select[aria-label=Theme]"))'));
 const colors=async()=>ui('(()=>{const s=getComputedStyle(document.documentElement);return Object.fromEntries(["--bg","--surface","--raised","--text","--muted","--accent","--focus"].map(k=>[k,s.getPropertyValue(k).trim()]));})()');
 const dark=await colors();const contrast={dark:{text:ratio(dark['--text'],dark['--surface']),muted:ratio(dark['--muted'],dark['--surface']),focus:ratio(dark['--focus'],dark['--surface'])}};
 await ui('(()=>{const el=document.querySelector("select[aria-label=Theme]");el.value="light";el.dispatchEvent(new Event("change",{bubbles:true}));})()');
 await ui('Array.from(document.querySelectorAll(".settings-workspace button")).find(b=>b.textContent==="Save settings").click()');
 await until(()=>ui('document.documentElement.dataset.theme==="light"'));const light=await colors();contrast.light={text:ratio(light['--text'],light['--surface']),muted:ratio(light['--muted'],light['--surface']),focus:ratio(light['--focus'],light['--surface'])};capture('phase102-a11y-light-theme');
 console.log('PHASE102_CONTRAST '+JSON.stringify({dark,light,contrast}));for(const c of Object.values(contrast)){assert(c.text>=4.5);assert(c.muted>=4.5);assert(c.focus>=3);}
 // Phase 11: exercise real tab selection and the Chromium accessibility tree.
 await ui('window.zero.layout({action:"reset"})');
 await ui('window.zero.layout({action:"group-add",tool:"network",side:"left"})');
 const id=await ui('window.zero.getState().then(s=>s.layout.groups[0].id)');
 await ui('window.zero.layout({action:"group-tab-add",id:'+JSON.stringify(id)+',tool:"security"})');
 const groupSelector='.aux-group[data-group-id="'+id+'"]';
 const groupEval=s=>ui('(()=>{const g=document.querySelector('+JSON.stringify(groupSelector)+');return g?('+s+'):null})()');
 await until(()=>groupEval('g.querySelector("[role=tab][aria-selected=true]")?.textContent==="Security"'));
 w.focus();w.webContents.focus();await groupEval('g.querySelector("[role=tab][aria-selected=true]").focus()');
 x('key','Home');await until(()=>groupEval('g.querySelector("[role=tab][aria-selected=true]")?.textContent==="Network"&&document.activeElement?.textContent==="Network"'));
 x('key','End');await until(()=>groupEval('g.querySelector("[role=tab][aria-selected=true]")?.textContent==="Security"&&document.activeElement?.textContent==="Security"'));
 x('key','Left');await until(()=>groupEval('g.querySelector("[role=tab][aria-selected=true]")?.textContent==="Network"&&document.activeElement?.textContent==="Network"'));
 const relation=await groupEval('(()=>{const t=g.querySelector("[role=tab][aria-selected=true]"),p=g.querySelector("[role=tabpanel]");return {labelled:p.getAttribute("aria-labelledby")===t.id,controls:t.getAttribute("aria-controls")===p.id,focusable:[...g.querySelectorAll("[role=tab]")].filter(e=>e.tabIndex===0).length}})()');
 assert.deepEqual(relation,{labelled:true,controls:true,focusable:1});
 w.webContents.debugger.attach('1.3');const groupAx=await w.webContents.debugger.sendCommand('Accessibility.getFullAXTree');w.webContents.debugger.detach();
 const groupNames=groupAx.nodes.filter(n=>!n.ignored).map(n=>({role:n.role?.value,name:n.name?.value}));
 assert(groupNames.some(n=>n.role==='tab'&&n.name==='Network'));assert(groupNames.some(n=>n.role==='tabpanel'&&n.name==='Network'));
 const sep='[role=separator][aria-label="Resize network group"]';
 await ui('document.querySelector('+JSON.stringify(sep)+').focus()');x('key','Home');await until(()=>ui('window.zero.getState().then(s=>s.layout.groups[0].size===140)'));x('key','End');await until(()=>ui('window.zero.getState().then(s=>s.layout.groups[0].size===600)'));x('key','Home');await until(()=>ui('window.zero.getState().then(s=>s.layout.groups[0].size===140)'));
 capture('phase11-a11y-group-tabs');
 await ui('window.zero.layout({action:"group-place",id:'+JSON.stringify(id)+',side:"overlay"})');const overlay=await until(()=>w.contentView.children.find(v=>v.webContents&&!v.webContents.isDestroyed()&&v.webContents.getURL().includes('groupId='+id))),wc=overlay.webContents;
 await until(()=>wc.executeJavaScript('!!document.querySelector(".overlay-move")').catch(()=>false));
 w.focus();wc.focus();await wc.executeJavaScript('document.querySelector(".overlay-move").focus()');await until(()=>w.isFocused()&&wc.isFocused());
 const b=overlay.getBounds();x('key','Right');await until(()=>overlay.getBounds().x===b.x+10);
 await wc.executeJavaScript('document.querySelector(".overlay-resize").focus()');const r=overlay.getBounds();x('key','Right');await until(()=>overlay.getBounds().width===r.width+10);
 const overlayFocus=await wc.executeJavaScript('(()=>{const s=getComputedStyle(document.activeElement);return {name:document.activeElement.getAttribute("aria-label"),outline:parseFloat(s.outlineWidth)}})()');assert.equal(overlayFocus.name,'Resize floating group');assert(overlayFocus.outline>=2);
 capture('phase11-a11y-overlay-focus');await ui('window.zero.layout({action:"reset"})');await until(()=>wc.isDestroyed());
 const phase11={groupTabHomeEnd:true,groupArrowFocus:true,relation,groupAx:groupNames.filter(n=>n.role==='tab'||n.role==='tabpanel'),separatorHomeEnd:true,overlayKeyboardMoveResize:true,overlayFocus};
 console.log('PHASE11_ACCESSIBILITY '+JSON.stringify(phase11));
 const report={phase11,layouts,focus,keyboard:{omnibox:true,siteInformation:true,downloads:true,escapeRestoration:true,selectedTabArrowFocus:true},reducedMotion:reduced,sampledAxNames:names.filter(n=>['Site information and permissions','Address and search','Downloads (Ctrl+J)'].includes(n.name)),contrast,limitations:'Sampled browser chrome and theme tokens, not full WCAG, Orca, physical scaling or accessibility certification.'};
 fs.writeFileSync('test-diagnostics/phase102-accessibility.json',JSON.stringify(report,null,2));console.log('PHASE102_ACCESSIBILITY '+JSON.stringify(report));const closed=new Promise(r=>w.once('closed',r));w.close();await closed;
}
const watchdog=setTimeout(()=>{console.error('PHASE102_ACCESSIBILITY_TIMEOUT');app.exit(1)},80000);
main().then(()=>{clearTimeout(watchdog);app.quit();},e=>{clearTimeout(watchdog);console.error(e.stack);app.exit(1)});
