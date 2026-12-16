'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomUUID}=require('node:crypto');
const {settingsSchema,defaults,librarySchema,webURL}=require('../ipc/contracts.cjs');
function read(file,schema,fallback){
  try{
    if(fs.statSync(file).size>2_000_000)return structuredClone(fallback);
    const parsed=schema.safeParse(JSON.parse(fs.readFileSync(file,'utf8')));
    return parsed.success?parsed.data:structuredClone(fallback);
  }catch{return structuredClone(fallback);}
}
function write(file,value){
  fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});
  const temporary=file+'.'+randomUUID()+'.tmp';
  try{
    fs.writeFileSync(temporary,JSON.stringify(value,null,2)+'\n',{mode:0o600,flag:'wx'});
    fs.renameSync(temporary,file);
  }finally{try{fs.unlinkSync(temporary);}catch{}}
}
function entry(url,title){
  if(!webURL.safeParse(url).success)return null;
  const u=new URL(url);
  // Query strings and fragments often carry credentials or personal identifiers.
  u.search='';u.hash='';
  return {url:u.href,title:String(title||u.hostname).slice(0,200),visitedAt:Date.now()};
}
function createStore(root){
  const settingsFile=path.join(root,'zero-settings.json'),libraryFile=path.join(root,'zero-library.json');
  let settings=read(settingsFile,settingsSchema,defaults);
  let library=read(libraryFile,librarySchema,{history:[],bookmarks:[]});
  const snapshot=()=>structuredClone(library);
  function updateLibrary(next){const safe=librarySchema.parse(next);write(libraryFile,safe);library=safe;return snapshot();}
  return {
    settings:()=>structuredClone(settings),
    saveSettings(input){const safe=settingsSchema.parse(input);write(settingsFile,safe);settings=safe;return structuredClone(settings);},
    library:snapshot,
    record({private:isPrivate,url,title}){
      if(isPrivate||!settings.rememberHistory)return false;
      const item=entry(url,title);if(!item)return false;
      updateLibrary({...library,history:[item,...library.history.filter(r=>r.url!==item.url)].slice(0,500)});return true;
    },
    updateHistoryTitle({private:isPrivate,url,title}){
      if(isPrivate||!settings.rememberHistory||typeof title!=='string'||!title.trim())return false;
      const item=entry(url,title);if(!item)return false;
      const existing=library.history.find(r=>r.url===item.url);
      if(!existing||existing.title===item.title)return false;
      updateLibrary({...library,history:library.history.map(r=>r.url===item.url?{...r,title:item.title}:r)});return true;
    },
    bookmark({private:isPrivate,url,title}){
      if(isPrivate)throw Error('Bookmarks unavailable in private tabs');
      const item=entry(url,title);if(!item)throw Error('No bookmarkable page');
      const exists=library.bookmarks.some(r=>r.url===item.url);
      return updateLibrary({...library,bookmarks:exists?library.bookmarks.filter(r=>r.url!==item.url):[item,...library.bookmarks].slice(0,500)});
    },
    clearHistory(){return updateLibrary({...library,history:[]});},
    clearBookmarks(){return updateLibrary({...library,bookmarks:[]});}
  };
}
module.exports={createStore,entry};
