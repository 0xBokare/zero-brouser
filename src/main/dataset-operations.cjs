'use strict';
const {CommandError,guard}=require('../core/commands.cjs');
const {currentDataset,scopedDataset,stageDataset}=require('../core/datasets.cjs');
function createDatasetOperations(executor){
 function jobFor(t,signal){const job=executor.jobs.get(t.id);if(!job||signal&&job.controller.signal!==signal)throw new CommandError('DENIED','Dataset operation requires its executor lock');return job;}
 function owner(t,job){return {...(job.datasetOwner||{producer:'manual',producerId:null}),operationId:job.operationId,tabId:t.id,documentId:t.refs.document};}
 function read(t){const d=currentDataset(t,jobFor(t));if(d.identity())scopedDataset(t,d);return d;}
 async function capture(t,signal,kind,readSource){
  const job=jobFor(t,signal),doc=t.refs.document,origin=new URL(t.contents.getURL()).origin;
  guard(signal);
  const value=await readSource(doc);
  guard(signal);
  if(jobFor(t,signal)!==job||t.retiring||t.contents.isDestroyed()||t.contents.isCrashed()||t.refs.document!==doc||new URL(t.contents.getURL()).origin!==origin)throw new CommandError('STALE','Extraction target changed');
  const d=job.datasetOwner?stageDataset(t,job):t.dataset;
  d.load(kind,value,origin,owner(t,job));
  if(!job.datasetOwner)t.extensionResult=null;
  return value;
 }
 function transform(t,fn){
  const job=jobFor(t),original=read(t),d=job.datasetOwner?stageDataset(t,job):original.fork();
  guard(job.controller.signal);
  const value=fn(d);
  if(d.identity()&&!job.preserveDatasetOwner)d.adopt(owner(t,job));
  if(!job.datasetOwner){t.dataset=d;if(!job.preserveDatasetOwner)t.extensionResult=null;}
  return value;
 }
 function summary(t){const d=read(t),m=d.identity();return {...d.summary(),datasetId:m?.datasetId||null,producer:m?.producer||null,revision:m?.revision??null,status:m?'committed':'empty',manualExportAvailable:!!m&&m.producer!=='extension'};}
 function committedPreview(t,offset,limit){
  if(t.retiring||t.contents.isDestroyed()||t.contents.isCrashed())throw new CommandError('STALE','Dataset target unavailable');
  const d=t.dataset,m=d.identity();if(m)scopedDataset(t,d);
  return {...d.preview(offset,limit),datasetId:m?.datasetId||null,producer:m?.producer||null,revision:m?.revision??null,status:m?'committed':'empty',extensionId:m?.producer==='extension'?m.producerId:null,manualExportAvailable:!!m&&m.producer!=='extension'};
 }
 return {read,capture,transform,summary,committedPreview};
}
module.exports={createDatasetOperations};
