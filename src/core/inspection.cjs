"use strict";
const { randomBytes } = require("node:crypto");
const { z } = require("zod");
const { CommandError } = require("./commands.cjs");
const { world, send } = require("./elements.cjs");
const id = z.string().min(1).max(64),
  short = z.string().max(160),
  pair = z.strictObject({ key: id, value: short });
const node = z.strictObject({
  ref: id,
  parent: id.nullable(),
  tag: id,
  depth: z.int().min(0).max(64),
  children: z.int().min(0).max(50001),
  visible: z.boolean(),
  enabled: z.boolean(),
  focused: z.boolean(),
  text: short,
  attributes: z.array(pair).max(12),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
});
const response = z.strictObject({
  document: id,
  frame: id,
  rows: z.array(node).max(20),
  more: z.boolean(),
  details: z.array(pair).max(40),
});
const params = z.strictObject({
  ref: id.optional(),
  query: short.optional(),
  offset: z.int().min(0).max(50000).optional(),
});
const contexts = new WeakMap();
//DATA161
const dataResponse=z.strictObject({kind:z.enum(['table','list','repeated']),headers:z.array(short).max(10),records:z.array(z.array(short).max(10)).max(20),merged:z.boolean(),truncated:z.boolean(),more:z.boolean(),count:z.int().min(0).max(500)});
function project(value,input){
 const map=z.array(z.strictObject({index:z.int().min(0).max(9),name:z.string().regex(/^[A-Za-z][A-Za-z0-9_ -]{0,38}$/)})).min(1).max(10).safeParse(input);
 if(!map.success||new Set(map.data.map(x=>x.name)).size!==map.data.length||map.data.some(x=>['constructor','prototype'].includes(x.name)||x.index>=value.headers.length))throw new CommandError('INVALID_ARGUMENTS','Choose distinct safe column names');
 return {columns:map.data.map(x=>x.name),records:value.records.map(r=>map.data.map(x=>r[x.index]||''))};
}
function inspectPage(key, op, { ref, query = "", offset = 0,plan }, picked) {
  const scopes = (globalThis.__bowlInspection ??= new Map());
  let state = scopes.get(key);
  if (!state) {
    if (scopes.size >= 6) {
      const oldest = scopes.keys().next().value,
        old = scopes.get(oldest);
      old.observer?.disconnect();
      clearTimeout(old.timer);
      scopes.delete(oldest);
    }
    state = { refs: new Map(), ids: new WeakMap() };
    scopes.set(key, state);
  }
  function identify(n) {
    if (!n) return null;
    let id = state.ids.get(n);
    if (!id) {
      id =
        "n" +
        key +
        "-" +
        Array.from(crypto.getRandomValues(new Uint32Array(3)), (v) =>
          v.toString(36),
        ).join("");
      state.ids.set(n, id);
    }
    if (state.refs.size >= 1024)
      state.refs.delete(state.refs.keys().next().value);
    state.refs.set(id, new WeakRef(n));
    return id;
  }
  const parent = (n) => (n instanceof ShadowRoot ? n.host : n.parentNode);
  const restricted =
    "script,style,template,noscript,object,embed,meta,link,base,textarea,[contenteditable],input[type=hidden],input[type=password],input[type=file],[autocomplete*=password i],[autocomplete*=one-time i],[autocomplete*=cc- i]";
  function allowed(n) {
    if (!n?.isConnected || (n !== document && n.ownerDocument !== document))
      return false;
    let d = 0;
    for (let p = n; p; p = parent(p)) {
      if (
        ++d > 64 ||
        (p instanceof ShadowRoot && p.mode !== "open") ||
        (p.nodeType === 1 &&
          (p.namespaceURI !== "http://www.w3.org/1999/xhtml" ||
            p.matches(restricted)))
      )
        return false;
      if (p === document) return true;
    }
    return false;
  }
  if (op === "picker" && !picked) return null;
  const root = picked || (ref ? state.refs.get(ref)?.deref() : document);
  if (!allowed(root)) return null;
  if (op === "highlight" || op === "control" || op==="identity")
    return root.nodeType === 1 ? root : null;
  const rows = [],
    details = [],
    deadline = performance.now() + 60;
  let more = false,
    seen = 0,
    visited = 0;
  const clean = (s) => {
    s = String(s ?? "").slice(0, 320);
    return /password|token|secret|bearer|cookie|api.key|session|[a-z0-9_=-]{32}|:\/\//i.test(
      s,
    )
      ? ""
      : s
          .replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g, " ")
          .trim()
          .slice(0, 160);
  };
  const add = (key, value) => details.push({ key, value: clean(value) });
  const tag = (n) =>
    n instanceof ShadowRoot
      ? "#shadow-root"
      : n.nodeName.toLowerCase().slice(0, 64);
  function* children(n) {
    if (n.shadowRoot) yield n.shadowRoot;
    for (let c = n.firstChild; c; c = c.nextSibling) yield c;
  }
  function roleHint(n, tag, attrs) {
    if (attrs.role) return attrs.role;
    if (tag === "input")
      return (
        {
          checkbox: "checkbox",
          radio: "radio",
          range: "slider",
          submit: "button",
          button: "button",
          search: "searchbox",
          number: "spinbutton",
        }[attrs.type] || "textbox"
      );
    if (/^h[1-6]$/.test(tag)) return "heading";
    if (tag === "a") return n.hasAttribute("href") ? "link" : "";
    return (
      {
        button: "button",
        select: "combobox",
        img: "img",
        table: "table",
        ul: "list",
        ol: "list",
        li: "listitem",
        nav: "navigation",
        main: "main",
      }[tag] || ""
    );
  }
  function describe(n) {
    const e = n.nodeType === 1 ? n : n.parentElement;
    const rect = e?.getBoundingClientRect(),
      style = e && getComputedStyle(e);
    const visible = !!(
      rect?.width &&
      rect.height &&
      e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
      style.visibility === "visible"
    );
    let depth = 0;
    for (let p = parent(n); p; p = parent(p)) depth++;
    let text = "";
    if (visible) {
      if (n.nodeType === 3) text = clean(n.substringData(0, 160));
      else
        for (let i = 0; i < 12 && i < n.childNodes.length; i++) {
          const c = n.childNodes[i];
          if (c.nodeType === 3) text += c.substringData(0, 160);
        }
    }
    const attributes = [];
    if (n === e && visible)
      for (const key of [
        "id",
        "class",
        "role",
        "aria-label",
        "aria-expanded",
        "aria-checked",
        "aria-required",
        "placeholder",
        "title",
        "alt",
        "data-testid",
        "type",
      ]) {
        const value = clean(e.getAttribute(key));
        if (value) attributes.push({ key, value });
      }
    return {
      ref: identify(n),
      parent: identify(parent(n)),
      tag: tag(n),
      depth,
      children: Math.min(50001, n.childNodes.length + Number(!!n.shadowRoot)),
      visible,
      enabled: !!e && !e.matches(":disabled,[aria-disabled=true],[inert]"),
      focused: n === document.activeElement,
      text: clean(text),
      attributes,
      x: rect?.x || 0,
      y: rect?.y || 0,
      width: rect?.width || 0,
      height: rect?.height || 0,
    };
  }
  function take(n) {
    if (++visited > 50000 || performance.now() > deadline) {
      more = true;
      return false;
    }
    if (
      ![1, 3, 9, 11].includes(n.nodeType) ||
      !allowed(n) ||
      (n.nodeType === 3 && !n.substringData(0, 160).trim())
    )
      return true;
    if (seen++ < offset) return true;
    if (rows.length === 20) {
      more = true;
      return false;
    }
    rows.push(describe(n));
    return true;
  }
  //SEARCH
 if(op==='data'){
  if(root.nodeType!==1||!describe(root).visible)return null;
  let kind,headers=[],items=[],merged=false,truncated=false;
  const usable=n=>allowed(n)&&!n.matches('input,textarea,select,option,button,form,[contenteditable]')&&describe(n).visible;
  function value(n){
   let count=0,str='';
   function collect(p,depth){
    if(depth>5||count>48||str.length>=160){truncated=true;return;}
    for(let child=p.firstChild;child;child=child.nextSibling){
     if(++count>48||performance.now()>deadline){truncated=true;return;}
     if(child.nodeType===3&&allowed(child))str+=' '+child.substringData(0,160);
     else if(child.nodeType===1&&usable(child)&&!child.matches('ol,ul,table'))collect(child,depth+1);
    }
   }
   collect(n,0);
   return clean(str);
  }
  const limit=500;
  if(root.matches('table')){
   kind='table';
   const source=root.rows;
   const header=source[0]&&source[0].cells[0]?.localName==='th'&&usable(source[0]);
   if(header)for(let i=0;i<Math.min(10,source[0].cells.length);i++){
     const c=source[0].cells[i];headers.push(usable(c)?value(c):'');
   }
   for(let i=header?1:0;i<source.length;i++){
    if(i>=limit||performance.now()>deadline){truncated=true;break;}
    if(usable(source[i]))items.push(source[i]);
   }
  }else if(root.matches('ul,ol')){
   kind='list';headers=['Item'];
   for(let i=0;i<root.children.length;i++){
     if(i>=limit||performance.now()>deadline){truncated=true;break;}
     const child=root.children[i];if(child.localName==='li'&&usable(child))items.push(child);
   }
  }else{
   kind='repeated';
   const groups=new Map();
   for(let i=0;i<root.children.length;i++){
    if(i>=limit||performance.now()>deadline){truncated=true;break;}
    const child=root.children[i];if(!usable(child))continue;
    const key=[tag(child),...Array.prototype.slice.call(child.children,0,10).map(tag)].join('|');
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(child);
   }
   items=[...groups.values()].sort((a,b)=>b.length-a.length)[0]||[];
   if(items.length<2)items=[];
   if(items.length)headers=Array.prototype.slice.call(items[0].children,0,10).map((c,i)=>tag(c)+' '+(i+1));
  }
  const records=[];
  for(const item of items.slice(offset,offset+20)){
    if(performance.now()>deadline){truncated=true;break;}
    const cells=[];
    if(kind==='list'||!item.children.length)cells.push(value(item));
    else{
     const parts=kind==='table'?item.cells:item.children;
     if(parts.length>10)truncated=true;
     for(let i=0;i<Math.min(parts.length,10);i++){
       const part=parts[i];
       if(kind==='table'&&(part.colSpan!==1||part.rowSpan!==1))merged=true;
       cells.push(usable(part)?value(part):'');
     }
    }
    records.push(cells);
  }
  const width=Math.max(headers.length,...records.map(r=>r.length));
  return {kind,headers:Array.from({length:width},(_,i)=>headers[i]||'Field '+(i+1)),records:records.map(r=>Array.from({length:width},(_,i)=>r[i]||'')),merged,truncated,count:items.length,more:offset+records.length<items.length};
 }
  const kinds = {
    tables: "table",
    lists: "ul,ol",
    links: "a[href]",
    forms: "form",
  };
  if (op === "watch" || op === "changes" || op === "unwatch") {
    if (op !== "changes") {
      state.observer?.disconnect();
      clearTimeout(state.timer);
      state.changes = 0;
      state.dirty=new Set();state.overflow=false;state.counts={};
      state.observer = null;
    }
    if (op === "watch") {
      state.counts = { added: 0, removed: 0, attributes: 0, text: 0 };
      state.subject = new WeakRef(root);
      state.observer = new MutationObserver((records) => {
        for (let i = 0; i < Math.min(128, records.length); i++) {
          const change = records[i];
          if(records.length>128)state.overflow=true;
          for(let anchor=change.target,k=0;anchor&&k<3;k++,anchor=parent(anchor)){const id=state.ids.get(anchor);if(id){if(state.dirty.size<24)state.dirty.add(id);else state.overflow=true;}}
          if (change.type === "childList") {
            state.counts.added += change.addedNodes.length;
            state.counts.removed += change.removedNodes.length;
          } else
            state.counts[
              change.type === "attributes" ? "attributes" : "text"
            ]++;
        }
        state.changes = Math.min(100000, state.changes + records.length);
      });
      state.observer.observe(root, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["class", "hidden", "disabled", "aria-expanded","style","aria-hidden","aria-checked","role","aria-label","id"],
      });
      state.timer = setTimeout(() => {
        state.observer?.disconnect();
        state.observer = null;
      }, 30000);
    }
    if (state.observer && !allowed(state.subject.deref())) {
      clearTimeout(state.timer);
      state.observer.disconnect();
      state.observer = null;
      add("active", false);
      add("changes", state.changes);
      add("selection", "detached");
      return { rows, more, details };
    }
    add("active", !!state.observer);
    add("changes", state.changes || 0);
    for (const [kind, total] of Object.entries(state.counts || {}))
      add(kind, total);
    if(op==='changes'){
     for(const id of state.dirty||[])details.push({key:'dirty'+details.length,value:id});
     if(state.overflow)add('overflow','Refresh expanded branches');
     state.dirty?.clear();state.overflow=false;
    }
  } else if (op === "find" || op === "search" || Object.hasOwn(kinds, op)) {
    const selector=kinds[op];
    const {parts=[],fields=[],visible,interactive,position}=plan||{};
    let matched=0;
    function chain(n){
      if(!parts.length)return true;
      let p=n;
      for(let i=parts.length-1;i>=0;i--){
        if(!p||p===root||!p.matches(parts[i].css))return false;
        if(i===0)return true;
        p=p.parentElement;
        if(parts[i].axis===' ')while(p&&p!==root&&!p.matches(parts[i-1].css))p=p.parentElement;
      }
      return true;
    }
    const needle = query.toLowerCase();
    function fieldMatch(n,filter) {
      const [, key, mode, value] = filter;
      const row = describe(n);
      if (!row.visible) return false;
      const attrs = Object.fromEntries(
        row.attributes.map((a) => [a.key, a.value]),
      );
      const label = n.labels?.[0];
      const labelText = label && allowed(label) ? describe(label).text : "";
      const fields = {
        ...attrs,
        text: row.text,
        role: attrs.role || roleHint(n, row.tag, attrs),
        label: labelText,
        name: attrs["aria-label"] || labelText || attrs.alt || row.text,
      };
      const norm = (s) => (mode.includes("i") ? s.toLowerCase() : s);
      const actual = norm(fields[key] || "");
      return mode.startsWith("~")
        ? actual.includes(norm(value))
        : actual === norm(value);
    }
    function walk(base, depth) {
      if (depth >= 63) {
        more = true;
        return false;
      }
      for (const n of children(base)) {
        if (++visited > 50000 || performance.now() > deadline) {
          more = true;
          return false;
        }
        if ((n.nodeType !== 1 && !(n instanceof ShadowRoot)) || !allowed(n))
          continue;
        if (n.nodeType === 1) {
          let match = false;
          if (op === "search") {
            const r = describe(n);
            match =
              r.visible &&
              [r.text, ...r.attributes.map((a) => a.value)].some((v) =>
                v.toLowerCase().includes(needle),
              );
          } else {
            match = selector?n.matches(selector):chain(n)&&fields.every(f=>fieldMatch(n,f));
            if (match && visible) match = describe(n).visible;
            if (match && interactive)
              match = n.matches(
                "input,select,button,a[href],[role=button],[tabindex]",
              );
          }
          if(match&&(!position||++matched===position)){if(!take(n)||position)return false;}
        }
        if (!walk(n, depth + 1)) return false;
      }
      return true;
    }
    walk(root, 0);
  } else if (op === "children" || op === "siblings") {
    const base = op === "siblings" ? parent(root) : root;
    if (base)
      for (const c of children(base))
        if ((op !== "siblings" || c !== root) && !take(c)) break;
  } else if (op === "ancestors" || op === "parent") {
    for (let p = parent(root); p; p = parent(p))
      if (!take(p) || op === "parent") break;
  } else take(root);
  const row = rows[0];
  if (row && root.nodeType === 1) {
    const attrs = Object.fromEntries(
      row.attributes.map(({ key, value }) => [key, value]),
    );
    if (op === "style" || op === "box") {
      const style = getComputedStyle(root);
      for (const field of "display position overflow box-sizing width height padding margin border-width border-style border-color color background-color opacity visibility font-size font-weight font-family line-height text-align flex-direction flex-wrap justify-content align-items grid-template-columns gap z-index transform transform-origin".split(
        " ",
      ))
        add(field, style.getPropertyValue(field));
      add("scrollWidth", root.scrollWidth);
      add("scrollHeight", root.scrollHeight);
    }
    if (op === "html") {
      const escape = (s) =>
        s
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;");
      add(
        "opening",
        "<" +
          escape(row.tag) +
          row.attributes
            .map((a) => " " + a.key + '="' + escape(a.value) + '"')
            .join("") +
          ">",
      );
      add("directText", escape(row.text));
      add("closing", "</" + escape(row.tag) + ">");
    }
    if (op === "accessibility") {
      add("boundary",root.getRootNode() instanceof ShadowRoot?"shadow":"document");
      add("domChildren",row.children);
      if(row.parent)details.push({key:'domParent',value:row.parent});
      const role = roleHint(root, row.tag, attrs);
      if (row.tag === "img" && !root.hasAttribute("alt"))
        add("warning", "Missing image alternative");
      if (/^h[1-6]$/.test(row.tag)) add("level", row.tag[1]);
      add("selected", root.matches("option:checked,[aria-selected=true]"));
      add("focusableHint", row.visible && row.enabled && root.tabIndex >= 0);
      for (const key of ["aria-labelledby", "aria-describedby"]) {
        const ids = (root.getAttribute(key) || "")
          .slice(0, 512)
          .trim()
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 8);
        if (!ids.length) continue;
        const targets = ids.map((id) =>
          root.getRootNode().getElementById?.(id),
        );
        if (targets.some((t) => !t))
          add(key + "Warning", "Unresolved reference");
        add(
          key,
          targets
            .filter(allowed)
            .map((t) => describe(t).text)
            .join(" "),
        );
      }
      const label = root.labels?.[0];
      if(label&&allowed(label))add("label",describe(label).text);
      add("roleHint", role);
      add(
        "nameHint",
        attrs["aria-label"] ||
          attrs.alt ||
          (label && allowed(label) && describe(label).text) ||
          row.text,
      );
      if (
        row.visible &&
        ["input", "button", "select"].includes(row.tag) &&
        !details.find((d) => d.key === "nameHint")?.value &&
        !details.find((d) => d.key === "aria-labelledby")?.value
      )
        add("nameWarning", "Check accessible name");
      add("tabIndex", root.tabIndex);
      add("required", root.matches(":required,[aria-required=true]"));
      add("checked", root.matches(":checked,[aria-checked=true]"));
      add("expanded", attrs["aria-expanded"]);
    }
    if (op === "selector") {
      for (const [field, value] of [
        ["testId", attrs["data-testid"]],
        ["id", attrs.id],
        ["name", attrs["aria-label"]],
        ["placeholder", attrs.placeholder],
        ["text", row.text],
        ["css", row.tag],
      ]) {
        if (
          value &&
          value.length < 90 &&
          JSON.stringify({ [field]: value }).length <= 160
        )
          add(field, JSON.stringify({ [field]: value }));
      }
    }
  }
  return { rows, more, details };
}
const colors = {
  showInfo: false,
  contentColor: { r: 70, g: 140, b: 210, a: 0.25 },
  paddingColor: { r: 80, g: 200, b: 110, a: 0.28 },
  borderColor: { r: 240, g: 190, b: 90, a: 0.45 },
  marginColor: { r: 230, g: 130, b: 70, a: 0.26 },
};
const overlays = new WeakMap();
async function clear(t) {
  clearTimeout(overlays.get(t));
  overlays.delete(t);
  await t.view.webContents.debugger
    .sendCommand("Overlay.hideHighlight")
    .catch(() => {});
}
async function computed(t,doc,signal,backendNodeId,value){
 const row=value.rows[0];
 if(!row?.visible||row.tag.startsWith('#'))return;
 const add=(key,v)=>{if(v!==undefined&&value.details.length<40)value.details.push({key,value:String(v).slice(0,160)});};
 try{
 const {nodes}=await send(t,doc,signal,'Accessibility.getPartialAXTree',{backendNodeId,fetchRelatives:false});
 const ax=nodes.find(n=>n.backendDOMNodeId===backendNodeId);
 if(!ax||ax.ignored){add('computedStatus','Unavailable or ignored');return;}
 // AX names may contain hidden descriptions and embedded input values.
 // Return strings only when corroborated by already projected visible content.
 const safe=new Set([row.text,...row.attributes.filter(a=>['aria-label','title','alt','placeholder'].includes(a.key)).map(a=>a.value),...value.details.filter(a=>['aria-labelledby','aria-describedby','nameHint','label'].includes(a.key)).map(a=>a.value)]);
 add('computedRole',ax.role?.value);
 for(const key of ['name','description']){
 const text=ax[key]?.value||'';
 add(key==='name'?'computedName':'computedDescription',safe.has(text)||!text?text:'Unavailable (restricted source)');
 }
 for(const {name,value:v} of ax.properties||[]){
 if(['focusable','focused','checked','selected','disabled','expanded','required','readonly','level','pressed','multiselectable','modal','invalid'].includes(name)&&/^(?:true|false|mixed|[0-9]{1,3})$/.test(String(v.value)))add('computed.'+name,v.value);
 }
 add('computedStatus','Chromium · supported fields');
 }catch{add('computedStatus','Unavailable');}
}
async function hover(t,doc,signal,frame,key,x,y){
 let {backendNodeId,frameId}=await send(t,doc,signal,'DOM.getNodeForLocation',{x,y,includeUserAgentShadowDOM:false});
 if(!backendNodeId||frame.frameId!==frameId)return;
 const group='tip-'+randomBytes(8).toString('hex');
 try{
 let {object}=await send(t,doc,signal,'DOM.resolveNode',{backendNodeId,executionContextId:frame.contextId,objectGroup:group});
 if(!object.objectId)return;
 if(object.subtype==='node'&&object.className==='Text'){
  const parent=await send(t,doc,signal,'Runtime.callFunctionOn',{objectId:object.objectId,objectGroup:group,functionDeclaration:'function(){return this.parentElement}'});
  object=parent.result;
  if(!object.objectId)return;
  backendNodeId=(await send(t,doc,signal,'DOM.describeNode',{objectId:object.objectId,depth:0})).node.backendNodeId;
 }
 const r=await send(t,doc,signal,'Runtime.callFunctionOn',{executionContextId:frame.contextId,functionDeclaration:inspectPage.toString(),arguments:[{value:key},{value:'accessibility'},{value:{}},{objectId:object.objectId}],returnByValue:true});
 const value=r.result.value;
 if(!value)return;
 await computed(t,doc,signal,backendNodeId,value);
 return response.parse({...value,document:doc,frame:key});
 }finally{await t.contents.debugger.sendCommand('Runtime.releaseObjectGroup',{objectGroup:group}).catch(()=>{});}
}
async function pick(t, doc, signal,frame,key) {
 let closeTip;
  const d = t.view.webContents.debugger;
  await send(t, doc, signal, "Overlay.enable");
  let listener, cancel, timer;
  const selected = new Promise((resolve) => {
    cancel = () => resolve(null);
    listener = (_e, method, p) => {
      if (method === "Overlay.inspectNodeRequested") resolve(p.backendNodeId);
      if (method === "Overlay.inspectModeCanceled") cancel();
    };
    d.on("message", listener);
    signal.addEventListener("abort", cancel, { once: true });
    timer = setTimeout(cancel, 20000);
  });
  try {
    await send(t, doc, signal, "Overlay.setInspectMode", {
      mode: "searchForNode",
      highlightConfig: colors,
    });
    closeTip=require('./inspection-tip.cjs').tooltip(t,frame,signal,(x,y)=>hover(t,doc,signal,frame,key,x,y),cancel);
    const id = await selected;
    if (!id) throw new CommandError("CANCELLED", "Picker cancelled or expired");
    return id;
  } finally {
    closeTip?.();clearTimeout(timer);
    d.off("message", listener);
    signal.removeEventListener("abort", cancel);
    await d
      .sendCommand("Overlay.setInspectMode", { mode: "none" })
      .catch(() => {});
    await clear(t);
  }
}
async function inspect(t, op, input, signal, owner = t) {
  const parsed = params.safeParse(input);
  if (!parsed.success)
    throw new CommandError("INVALID_ARGUMENTS", "Invalid DOM query");
  if (t.private || !/^https?:\/\//.test(t.contents.getURL()))
    throw new CommandError("DENIED", "Inspection requires a regular web page");
  if(op==="find")parsed.data.plan=require("./inspection-query.cjs").parseQuery(parsed.data.query);
  if(op==="search"&&!parsed.data.query?.trim())throw new CommandError("INVALID_ARGUMENTS","Enter visible text");
  const doc = t.refs.document,
    frame = await world(t, doc, signal);
  const identity = JSON.stringify([doc, frame.frameId, frame.loaderId]);
  let ctx = contexts.get(owner);
  if (ctx?.identity !== identity) {
    ctx = { identity, key: randomBytes(12).toString("hex") };
    contexts.set(owner, ctx);
  }
  if (op === "clear") {
    await clear(t);
    return {
      rows: [],
      details: [],
      more: false,
      document: doc,
      frame: ctx.key,
    };
  }
  const args = [ctx.key, op, parsed.data].map((value) => ({ value }));
  const group = "inspection-" + randomBytes(8).toString("hex"),
    d = t.view.webContents.debugger;
  try {
    if (op === "picker") {
      const backendNodeId = await pick(t, doc, signal,frame,ctx.key);
      const { object } = await send(t, doc, signal, "DOM.resolveNode", {
        backendNodeId,
        executionContextId: frame.contextId,
        objectGroup: group,
      });
      if (!object.objectId)
        throw new CommandError("STALE", "Selection unavailable");
      args.push({ objectId: object.objectId });
    }
    const result = await send(t, doc, signal, "Runtime.callFunctionOn", {
      executionContextId: frame.contextId,
      functionDeclaration: inspectPage.toString(),
      arguments: args,
      objectGroup: group,
      returnByValue: op !== "highlight" && op !== "control",
    });
    if (
      op === "highlight" &&
      result.result.objectId &&
      !result.exceptionDetails
    ) {
      await clear(t);
      await send(t, doc, signal, "Overlay.enable");
      try {
        await send(t, doc, signal, "Overlay.highlightNode", {
          objectId: result.result.objectId,
          highlightConfig: colors,
        });
      } finally {
        overlays.set(
          t,
          setTimeout(() => void clear(t), 1200),
        );
      }
      return {
        rows: [],
        details: [],
        more: false,
        document: doc,
        frame: ctx.key,
      };
    }
    if (
      op === "control" &&
      !result.exceptionDetails &&
      result.result.objectId
    ) {
      const { node } = await send(t, doc, signal, "DOM.describeNode", {
        objectId: result.result.objectId,
      });
      const rows = await require("./elements.cjs").candidates(
        t,
        doc,
        signal,
        500,
      );
      const row = rows.find(
        (r) =>
          r.backendNodeId === node.backendNodeId &&
          r.frameId === frame.frameId &&
          r.frameDocument === frame.loaderId,
      );
      if (
        !row ||
        !row.visible ||
        !row.enabled ||
        row.sensitive ||
        row.protocolRestrictedName
      )
        throw new CommandError(
          "DENIED",
          "Select a visible, enabled, permitted control",
        );
      const [control] = t.refs.commit(t.refs.begin(), [row]);
      return { id: control.id, actions: control.supportedActions };
    }
    if (result.result.value?.invalid)
      throw new CommandError(
        "INVALID_ARGUMENTS",
        "Use tag, #id, .class, tag.class or //tag",
      );
    if (result.exceptionDetails || !result.result.value)
      throw new CommandError(
        "STALE",
        "Node unavailable. Refresh this document.",
      );
    if(op==="data")return dataResponse.parse(result.result.value);
    if(op==="accessibility"&&result.result.value.rows[0]?.visible){
     const object=await send(t,doc,signal,"Runtime.callFunctionOn",{executionContextId:frame.contextId,functionDeclaration:inspectPage.toString(),arguments:[{value:ctx.key},{value:"identity"},{value:parsed.data}],objectGroup:group});
     if(!object.result?.objectId)throw new CommandError("STALE","Element changed");
     const {node}=await send(t,doc,signal,"DOM.describeNode",{objectId:object.result.objectId});
     await computed(t,doc,signal,node.backendNodeId,result.result.value);
    }
    return response.parse({
      ...result.result.value,
      document: doc,
      frame: ctx.key,
    });
  } finally {
    await d
      .sendCommand("Runtime.releaseObjectGroup", { objectGroup: group })
      .catch(() => {});
  }
}
module.exports = { dataResponse,project,inspect, params, response, inspectPage };
