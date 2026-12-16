'use strict';
const fs=require('node:fs'),path=require('node:path');
const {webOrigin,stage,publish,cleanup}=require('./downloads.cjs');
const MAX_PDF=64*1024*1024;
// Browser chrome only. No silent printing, guest file API or printer enumeration IPC.
function createPrinting({eligible,dialog,window}){
 let pending=false;
 async function request(tab){
  if(pending||!tab||!eligible(tab))return false;
  const contents=tab.contents,document=tab.refs.document,url=contents.getURL(),origin=webOrigin(url);
  if(!origin)return false;
  const valid=()=>eligible(tab)&&tab.contents===contents&&tab.refs.document===document&&contents.getURL()===url;
  pending=true;
  try{
   const choice=await dialog.showMessageBox(window(),{type:'question',title:'Print current page',message:'Print the current document from '+origin+'?',detail:'Continue to the system print dialog, or explicitly save a PDF copy. '+(tab.private?'Private browsing does not hide saved files, printed documents or printer history. ':'')+'A submitted operating-system job cannot be recalled by 0xOwl.',buttons:['Cancel','Continue to print','Save page as PDF'],defaultId:0,cancelId:0});
   if(!valid()||![1,2].includes(choice.response))return false;
   if(choice.response===2){
    const selected=await dialog.showSaveDialog(window(),{title:'Save page as PDF',defaultPath:'0xOwl-page.pdf',buttonLabel:'Save PDF',filters:[{name:'PDF document',extensions:['pdf']}],properties:['createDirectory','showOverwriteConfirmation']});
    if(selected.canceled||!selected.filePath||!valid())return false;
    if(path.extname(selected.filePath).toLowerCase()!=='.pdf')throw Error('Choose a new PDF file');
    const target=stage(selected.filePath);
    try{
     const pdf=await contents.printToPDF({preferCSSPageSize:true,printBackground:false});
     if(!valid())return false;
     if(!Buffer.isBuffer(pdf)||pdf.length<5||pdf.length>MAX_PDF||!pdf.subarray(0,5).equals(Buffer.from('%PDF-')))throw Error('PDF output unavailable or oversized');
     const fd=fs.openSync(target.file,'wx',0o600);try{fs.writeFileSync(fd,pdf);fs.fsyncSync(fd);}finally{fs.closeSync(fd);}
     if(!valid())return false;
     publish(target,pdf.length);return true;
    }finally{cleanup(target);}
   }
   // Only the main process checks availability; printer names are never sent to the guest.
   let printers;try{printers=await contents.getPrintersAsync();}catch{printers=[];}
   if(!valid())return false;
   if(!Array.isArray(printers)||!printers.length){
    await dialog.showMessageBox(window(),{type:'info',title:'No printer available',message:'No native printer is available.',detail:'Connect or configure a printer, or use Save page as PDF from the Print menu.',buttons:['OK'],defaultId:0,cancelId:0});
    return false;
   }
   // Electron owns printer selection and native confirmation. Native OS jobs cannot be recalled.
   const result=await new Promise((resolve,reject)=>{
    let done=false;
    const cleanup=()=>contents.removeListener('destroyed',destroyed);
    const finish=(success,reason)=>{if(done)return;done=true;cleanup();resolve({success:success===true,cancelled:typeof reason==='string'&&/cancel/i.test(reason)});};
    const destroyed=()=>finish(false,'cancelled');
    contents.once('destroyed',destroyed);
    try{contents.print({silent:false,printBackground:false},finish);}
    catch{if(!done){done=true;cleanup();reject(Error('Native printing unavailable'));}}
   });
   if(!result.success&&!result.cancelled&&valid())await dialog.showMessageBox(window(),{type:'info',title:'Printing unavailable',message:'The native print operation did not complete.',detail:'Check the system printer configuration or save a PDF copy.',buttons:['OK'],defaultId:0,cancelId:0});
   return result.success;
  }finally{pending=false;}
 }
 return {request};
}
module.exports={createPrinting,MAX_PDF};
