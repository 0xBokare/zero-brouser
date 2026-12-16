'use strict';
const {CommandError}=require('./commands.cjs');
const {world,send}=require('./elements.cjs');
// Fixed isolated-world function. Never returns text, attribute values, scripts,
// input values, page object IDs, or executable markup.
function describeDOM(limit){
 const rows=[],stack=[{node:document.documentElement,depth:0,shadow:false}];let truncated=false;
 while(stack.length&&rows.length<limit){
  const {node,depth,shadow}=stack.pop();if(!node)continue;if(depth>16){truncated=true;continue;}
  const tag=String(node.localName||'unknown').toLowerCase().replace(/[^a-z0-9:_-]/g,'').slice(0,64)||'unknown';
  rows.push({tag,depth,shadow,children:Math.min(node.children.length,100000),openShadow:!!node.shadowRoot});
  const budget=Math.max(0,limit-rows.length-stack.length),children=node.children,open=node.shadowRoot?.children;
  let remaining=budget;const normal=Math.min(children.length,remaining);remaining-=normal;const shadows=Math.min(open?.length||0,remaining);
  if(normal<children.length||shadows<(open?.length||0))truncated=true;
  for(let i=shadows-1;i>=0;i--)stack.push({node:open[i],depth:depth+1,shadow:true});
  for(let i=normal-1;i>=0;i--)stack.push({node:children[i],depth:depth+1,shadow});
 }
 return {rows,truncated:truncated||stack.length>0};
}
async function tree(tab,limit,signal){const doc=tab.refs.document,frame=await world(tab,doc,signal);const result=await send(tab,doc,signal,'Runtime.evaluate',{expression:'('+describeDOM.toString()+')('+limit+')',contextId:frame.contextId,returnByValue:true});if(result.exceptionDetails||!result.result?.value)throw new CommandError('BROWSER_ERROR','DOM structure unavailable');return result.result.value;}
module.exports={describeDOM,tree};
