'use strict';
const {CommandError,guard}=require('../core/commands.cjs');
const {scopedDataset}=require('../core/datasets.cjs');
// Native dialog and writer are supplied only by the main process.
async function exportDataset({tab,format,signal,isActive,selectDestination,write,authorize}){
 if(!['csv','json'].includes(format))throw new CommandError('INVALID_ARGUMENTS','Unsupported export format');
 const data=tab.dataset;
 function checkTarget(){
  guard(signal);
  if(!isActive(tab.id)||tab.retiring||tab.contents.isDestroyed()||tab.contents.isCrashed())throw new CommandError('STALE','Export target changed');
 }
 checkTarget();
 const identity=scopedDataset(tab,data);
 function validate(){
  checkTarget();
  if(tab.dataset!==data||!data.matches(identity))throw new CommandError('STALE','Dataset changed during export');
  scopedDataset(tab,data);
  if(identity.producer==='extension'&&!authorize)throw new CommandError('DENIED','Use extension export for reviewed extension data, or manually extract a new dataset');
  if(authorize)authorize(identity);
 }
 validate();
 const response=await selectDestination({format,rowCount:data.rows.length,privateTab:!!tab.private});
 guard(signal);
 if(response.canceled||!response.filePath)throw new CommandError('CANCELLED','Export cancelled');
 validate();
 const payload=data.serialize(format),rows=data.rows.length;
 validate();
 await write(response.filePath,payload,validate);
 return {exported:true,format,rows,bytes:Buffer.byteLength(payload)};
}
module.exports={exportDataset};
