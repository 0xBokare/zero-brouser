'use strict';
const {z}=require('zod'),{randomUUID}=require('node:crypto');
const groupTool=z.enum(['workflows','operations','scripts','network','security','extensions','datasets','library','settings','help']);
const side=z.enum(['left','right','top','bottom','center','overlay','detached']),id=z.string().uuid(),size=z.number().int().min(140).max(600);
const rect=z.strictObject({x:z.number().int().min(-30000).max(30000),y:z.number().int().min(-30000).max(30000),width:z.number().int().min(300).max(4000),height:z.number().int().min(200).max(3000)});
const external=g=>['overlay','detached'].includes(g.side),mainOnly=t=>['library','settings','help'].includes(t);
const group=z.strictObject({id,tabs:z.array(groupTool).min(1).max(10),active:groupTool,side,size,overlayRect:rect.optional(),detachedRect:rect.optional()}).refine(g=>g.tabs.includes(g.active)&&new Set(g.tabs).size===g.tabs.length&&(!external(g)||!g.tabs.some(mainOnly)));
const groups=z.array(group).max(4).refine(gs=>new Set(gs.map(g=>g.id)).size===gs.length&&new Set(gs.flatMap(g=>g.tabs)).size===gs.flatMap(g=>g.tabs).length&&gs.filter(g=>g.side==='center').length<=1);
const groupActions=[
 z.strictObject({action:z.literal('group-add'),tool:groupTool,side}),z.strictObject({action:z.literal('group-select'),id,tool:groupTool}),
 z.strictObject({action:z.literal('group-tab-add'),id,tool:groupTool}),z.strictObject({action:z.literal('group-tab-remove'),id,tool:groupTool}),
 z.strictObject({action:z.literal('group-remove'),id}),z.strictObject({action:z.literal('group-place'),id,side}),
 z.strictObject({action:z.literal('group-size'),id,size}),z.strictObject({action:z.literal('group-merge'),id,target:id}),
 z.strictObject({action:z.literal('group-split'),id,tool:groupTool,side}),z.strictObject({action:z.literal('group-center'),open:z.boolean()}),z.strictObject({action:z.literal('group-geometry'),id,dx:z.number().int().min(-4000).max(4000),dy:z.number().int().min(-4000).max(4000),dw:z.number().int().min(-1600).max(1600),dh:z.number().int().min(-1200).max(1200)}),z.strictObject({action:z.literal('group-open-inspector'),id})];
function applyGroup(value,a){
 let gs=structuredClone(value.groups||[]),centerOpen=!!value.centerOpen;
 const find=id=>{const g=gs.find(x=>x.id===id);if(!g)throw Error('Unknown panel group');return g;};
 const free=t=>{if(t===value.tool||gs.some(g=>g.tabs.includes(t)))throw Error('Tool already belongs to a group');};
 const remove=id=>{gs=gs.filter(g=>g.id!==id);};
 const create=(t,side)=>{if(gs.length>=4)throw Error('Four additional panel groups supported');const g={id:randomUUID(),tabs:[t],active:t,side,size:280};gs.push(g);return g;};
 const merge=(from,to)=>{if(from===to)throw Error('Cannot merge group into itself');to.tabs.push(...from.tabs);to.active=from.active;remove(from.id);if(to.side==='center')centerOpen=true;};
 const place=(g,where)=>{const center=gs.find(x=>x.side==='center'&&x.id!==g.id);if(where==='center'&&center){merge(g,center);return;}g.side=where;if(where==='center')centerOpen=true;};
 const dropTab=(g,t)=>{if(!g.tabs.includes(t))throw Error('Tool is not in group');g.tabs=g.tabs.filter(x=>x!==t);if(!g.tabs.length)remove(g.id);else if(g.active===t)g.active=g.tabs[0];};
 switch(a.action){
 case 'group-add':free(a.tool);{const center=a.side==='center'&&gs.find(g=>g.side==='center');if(center){center.tabs.push(a.tool);center.active=a.tool;centerOpen=true;}else{create(a.tool,a.side);if(a.side==='center')centerOpen=true;}}break;
 case 'group-center':centerOpen=a.open&&gs.some(g=>g.side==='center');break;
 case 'group-select':{const g=find(a.id);if(!g.tabs.includes(a.tool))throw Error('Tool is not in group');g.active=a.tool;if(g.side==='center')centerOpen=true;}break;
 case 'group-tab-add':{const g=find(a.id);free(a.tool);g.tabs.push(a.tool);g.active=a.tool;}break;
 case 'group-tab-remove':dropTab(find(a.id),a.tool);break;
 case 'group-remove':find(a.id);remove(a.id);break;
 case 'group-place':place(find(a.id),a.side);break;
 case 'group-size':find(a.id).size=a.size;break;
 case 'group-merge':merge(find(a.id),find(a.target));break;
 case 'group-split':{const g=find(a.id);if(g.tabs.length<2||!g.tabs.includes(a.tool))throw Error('Split requires another tab');if(a.side==='center'&&gs.some(x=>x.side==='center'))throw Error('Center group already exists');if(gs.length>=4)throw Error('Panel group limit');dropTab(g,a.tool);create(a.tool,a.side);if(a.side==='center')centerOpen=true;}break;
 default:throw Error('Invalid group action');
 }
 if(!gs.some(g=>g.side==='center'))centerOpen=false;
 return {...value,groups:groups.parse(gs),centerOpen,preset:'custom'};
}
module.exports={groupTool,groups,groupActions,applyGroup,external,mainOnly};
