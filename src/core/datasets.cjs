'use strict';
const {randomUUID}=require('node:crypto');
const {CommandError}=require('./commands.cjs');
const MAX_ROWS=2000,MAX_BYTES=512*1024,MAX_CELL=4096,MAX_EXPORT_BYTES=2*1024*1024;
const fail=message=>{throw new CommandError('INVALID_ARGUMENTS',message);};
function cell(value){return String(value??'').slice(0,MAX_CELL);}
function column(name){if(!/^[a-zA-Z0-9_ -]{1,80}$/.test(name)||['__proto__','constructor','prototype'].includes(name))fail('Invalid column');return name;}
function ownerRecord(owner,origin){
 const producer=owner.producer??'manual',producerId=owner.producerId??null,operationId=owner.operationId??randomUUID(),tabId=owner.tabId??null,documentId=owner.documentId??null;
 const bounded=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max;
 if(!['manual','workflow','extension'].includes(producer)||!bounded(operationId,128)||producer!=='manual'&&!bounded(producerId,128)||producer==='manual'&&producerId!==null||tabId!==null&&(!Number.isSafeInteger(tabId)||tabId<1)||documentId!==null&&!bounded(documentId,256)||producer!=='manual'&&(tabId===null||documentId===null))fail('Invalid dataset owner');
 const record={producer,producerId,operationId,tabId,documentId,origin};
 if(producer==='extension'){
  if(!bounded(owner.extensionVersion,80)||! /^[a-f0-9]{64}$/.test(owner.manifestDigest||''))fail('Invalid extension dataset owner');
  record.extensionVersion=owner.extensionVersion;record.manifestDigest=owner.manifestDigest;
 }
 return record;
}
class Dataset{
 constructor(){this.revision=0;this.clear();}
 identity(){return this.metadata||null;}
 fork(){const d=new Dataset();d.revision=this.revision;d.metadata=this.metadata;d.rows=this.rows;d.columns=this.columns;d.origin=this.origin;d.kind=this.kind;return d;}
 adopt(owner){if(!this.metadata)return;const record=ownerRecord(owner,this.origin);if(this.metadata.operationId===record.operationId&&this.metadata.producer===record.producer&&this.metadata.producerId===record.producerId)return;this.metadata=Object.freeze({...record,datasetId:randomUUID(),revision:++this.revision,createdAt:Date.now(),modifiedAt:Date.now()});}
 matches(reference){return !!reference&&!!this.metadata&&reference.datasetId===this.metadata.datasetId&&reference.revision===this.metadata.revision;}
 touch(){if(this.metadata)this.metadata=Object.freeze({...this.metadata,revision:++this.revision,modifiedAt:Date.now()});}
 clear(){this.metadata=null;this.revision++;this.rows=[];this.columns=[];this.origin=null;this.kind=null;return this.summary();}
 load(kind,data,url,owner={}){
  const origin=new URL(url).origin,record=ownerRecord(owner,origin),bounded=[];let columns=[],bytes=0,truncated=false;
  function append(row){const size=Buffer.byteLength(JSON.stringify(row))+1;if(bounded.length>=MAX_ROWS||bytes+size>MAX_BYTES){truncated=true;return false;}bounded.push(row);bytes+=size;return true;}
  if(kind==='text'||kind==='element'){if(typeof data!=='string')fail('Invalid text extraction');columns=['text'];append({text:cell(data)});}
  else if(kind==='table'){
   if(!Array.isArray(data))fail('Invalid table extraction');
   let width=0,seen=0;
   for(const table of data){if(!Array.isArray(table))fail('Invalid table extraction');for(const row of table){if(!Array.isArray(row))fail('Invalid table row');width=Math.max(width,Math.min(20,row.length));if(++seen>MAX_ROWS)break;}if(seen>MAX_ROWS)break;}
   columns=['table','row',...Array.from({length:width},(_,i)=>'column'+(i+1))];
   outer:for(const [i,table] of data.entries()){if(!Array.isArray(table))fail('Invalid table extraction');for(const [j,values] of table.entries()){if(!Array.isArray(values))fail('Invalid table row');if(!append({table:String(i+1),row:String(j+1),...Object.fromEntries(columns.slice(2).map((key,k)=>[key,cell(values[k])]))}))break outer;}}
  }else if(kind==='selection'){
   if(!Array.isArray(data?.columns)||!data.columns.length||data.columns.length>10||!Array.isArray(data.records)||data.records.length>20)fail('Invalid projection');columns=data.columns.map(column);
   for(const values of data.records){if(!Array.isArray(values)||values.length!==columns.length)fail('Invalid cells');if(!append(Object.fromEntries(columns.map((k,i)=>[k,cell(values[i])]))))break;}
  }else if(kind==='links'||kind==='images'){
   if(!Array.isArray(data))fail('Invalid list extraction');columns=kind==='links'?['text','href']:['alt','width','height'];
   for(const item of data){if(!item||typeof item!=='object'||Array.isArray(item))fail('Invalid extraction row');if(!append(Object.fromEntries(columns.map(k=>[k,cell(item[k])]))))break;}
  }else fail('Unsupported dataset type');
  this.rows=bounded;this.columns=columns;this.origin=origin;this.kind=kind;this.metadata=Object.freeze({...record,datasetId:randomUUID(),revision:++this.revision,createdAt:Date.now(),modifiedAt:Date.now()});return {...this.summary(),truncated};
 }
 summary(){return {kind:this.kind,origin:this.origin,columns:[...this.columns],rowCount:this.rows.length};}
 requireColumn(name){column(name);if(!this.columns.includes(name))fail('Unknown dataset column');return name;}
 preview(offset=0,limit=20){if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>100)fail('Use offset >= 0 and limit 1–100');return {...this.summary(),offset,rows:this.rows.slice(offset,offset+limit)};}
 filter(key,value){this.requireColumn(key);this.rows=this.rows.filter(row=>row[key].toLowerCase().includes(value.toLowerCase()));this.touch();return this.summary();}
 sort(key,direction='asc'){this.requireColumn(key);if(!['asc','desc'].includes(direction))fail('Use asc or desc');this.rows=this.rows.map((row,i)=>({row,i})).sort((a,b)=>{const x=a.row[key],y=b.row[key];return (x<y?-1:x>y?1:0)*(direction==='asc'?1:-1)||a.i-b.i;}).map(x=>x.row);this.touch();return this.summary();}
 deduplicate(){const seen=new Set();this.rows=this.rows.filter(row=>{const k=JSON.stringify(this.columns.map(c=>row[c]));if(seen.has(k))return false;seen.add(k);return true;});this.touch();return this.summary();}
 select(keys){if(!keys.length||new Set(keys).size!==keys.length)fail('Select unique columns');keys.forEach(k=>this.requireColumn(k));this.rows=this.rows.map(row=>Object.fromEntries(keys.map(k=>[k,row[k]])));this.columns=keys;this.touch();return this.summary();}
 serialize(format){if(!this.kind)fail('Extract a dataset first');let output;if(format==='json')output=JSON.stringify({...this.summary(),rows:this.rows},null,2)+'\n';else if(format==='csv')output=[this.columns.map(csvCell).join(','),...this.rows.map(row=>this.columns.map(k=>csvCell(row[k])).join(','))].join('\r\n')+'\r\n';else fail('Unsupported export format');if(Buffer.byteLength(output)>MAX_EXPORT_BYTES)throw new CommandError('LIMIT','Dataset export exceeds byte limit');return output;}
}
function csvCell(value){let s=cell(value);if(/^[\s\u0000-\u001f\u007f-\u009f\ufeff]*[=+\-@＝＋－＠]/u.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';}
// Staging is held by the trusted executor job, not by a renderer or page.
function currentDataset(tab,job){return job?.datasetStage||tab.dataset;}
function scopedDataset(tab,data){const m=data.identity();if(!m||m.tabId!==tab.id||m.documentId!==tab.refs.document||m.origin!==new URL(tab.contents.getURL()).origin)throw new CommandError('STALE','Dataset document or origin changed');return m;}
function stageDataset(tab,job){if(!job)throw new CommandError('DENIED','Dataset mutation requires an executor job');return job.datasetStage||(job.datasetStage=tab.dataset.fork());}
function commitDataset(tab,job,signal){if(signal.aborted)throw new CommandError('CANCELLED','Dataset operation cancelled');if(!job.datasetStage)return null;if(job.datasetStage.identity())scopedDataset(tab,job.datasetStage);tab.dataset=job.datasetStage;job.datasetStage=null;tab.extensionResult=null;return tab.dataset.identity();}
module.exports={Dataset,csvCell,MAX_ROWS,MAX_BYTES,currentDataset,scopedDataset,stageDataset,commitDataset};
