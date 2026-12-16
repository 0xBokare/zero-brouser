'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createStore}=require('../src/main/settings/store.cjs');
const {settingsSchema,defaults,commandSchema,boundsSchema}=require('../src/main/ipc/contracts.cjs');
function temp(t){const root=fs.mkdtempSync(path.join(os.tmpdir(),'zero-store-'));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));return root;}
test('settings schema rejects untrusted and invalid payloads',()=>{
  assert(!settingsSchema.safeParse({...defaults,homepage:'file:///etc/passwd'}).success);
  assert(!settingsSchema.safeParse({...defaults,theme:'unknown'}).success);
  assert(!settingsSchema.safeParse({...defaults,extra:true}).success);
  assert(!commandSchema.safeParse({script:'arbitrary'}).success);
  assert(!boundsSchema.safeParse({x:0,y:0,width:-1,height:20}).success);
});
test('settings survive restart and corrupt files fall back safely',t=>{
  const root=temp(t),store=createStore(root);
  store.saveSettings({...defaults,theme:'light',terminalFontSize:17});
  assert.equal(createStore(root).settings().theme,'light');
  fs.writeFileSync(path.join(root,'zero-settings.json'),'{bad json');
  assert.deepEqual(createStore(root).settings(),defaults);
});
test('private history and bookmarks are excluded from persistent storage',t=>{
  const root=temp(t),store=createStore(root);
  assert.equal(store.record({private:true,url:'https://private.example/path',title:'Private'}),false);
  assert(!fs.existsSync(path.join(root,'zero-library.json')));
  store.record({private:false,url:'https://example.com/path?q=secret#token',title:'Public'});
  assert.equal(createStore(root).library().history[0].url,'https://example.com/path');
  assert.throws(()=>store.bookmark({private:true,url:'https://private.example/',title:'Private'}));
  store.bookmark({private:false,url:'https://example.com/path',title:'Public'});
  assert.equal(createStore(root).library().bookmarks.length,1);
  store.clearHistory();assert.equal(createStore(root).library().history.length,0);
});

test('history opt-out persists and does not erase bookmarks or previous history',t=>{const root=temp(t),store=createStore(root);const page={private:false,url:'https://example.com/old',title:'Old'};store.record(page);store.bookmark(page);store.saveSettings({...defaults,rememberHistory:false});const again=createStore(root);assert.equal(again.record({...page,url:'https://example.com/new'}),false);assert.equal(again.library().history.length,1);assert.equal(again.library().bookmarks.length,1);});
test('older settings gain default history preference without resetting appearance',t=>{const root=temp(t);const old={...defaults,theme:'light'};delete old.rememberHistory;fs.writeFileSync(path.join(root,'zero-settings.json'),JSON.stringify(old));const s=createStore(root).settings();assert.equal(s.theme,'light');assert.equal(s.rememberHistory,true);});

test('onboarding dismissal survives restart without changing version or history preference',t=>{const root=temp(t),store=createStore(root);assert.equal(store.settings().onboardingDismissed,false);store.saveSettings({...store.settings(),onboardingDismissed:true});assert.equal(createStore(root).settings().onboardingDismissed,true);});

test('clearing bookmarks does not delete history or change settings',t=>{const root=temp(t),store=createStore(root),page={private:false,url:'https://example.com/',title:'Example'};store.record(page);store.bookmark(page);const before=store.settings();store.clearBookmarks();assert.equal(store.library().bookmarks.length,0);assert.equal(store.library().history.length,1);assert.deepEqual(store.settings(),before);assert.equal(createStore(root).library().history.length,1);});


test('loaded title updates existing public history without restoring cleared or private entries',t=>{const root=temp(t),store=createStore(root),page={private:false,url:'https://example.com/path?q=secret#private',title:'example.com'};store.record(page);const before=store.library().history[0];assert.equal(store.updateHistoryTitle({...page,title:'Finished page'}),true);const after=createStore(root).library().history[0];assert.deepEqual(after,{...before,title:'Finished page'});assert.equal(store.updateHistoryTitle({...page,private:true,title:'Private'}),false);assert.equal(store.updateHistoryTitle({...page,url:'https://other.example/',title:'Never visited'}),false);store.saveSettings({...defaults,rememberHistory:false});assert.equal(store.updateHistoryTitle({...page,title:'Disabled'}),false);store.saveSettings({...defaults,rememberHistory:true});store.clearHistory();assert.equal(store.updateHistoryTitle({...page,title:'Cleared'}),false);assert.equal(store.library().history.length,0);});
