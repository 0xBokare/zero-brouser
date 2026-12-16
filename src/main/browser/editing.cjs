'use strict';
// Native context menus target the WebContents that emitted the event, not whichever
// window became active after the menu was opened. No clipboard content is logged.
function installEditing(contents,Menu,getWindow){
 contents.on('context-menu',(_event,p)=>{if(contents.isDestroyed())return;const flags=p.editFlags||{};const template=[['Cut','cut',!!flags.canCut],['Copy','copy',!!flags.canCopy||!!p.selectionText],['Paste','paste',!!flags.canPaste],['Select all','selectAll',!!flags.canSelectAll]].map(([label,method,enabled])=>({label,enabled,click:()=>{if(!contents.isDestroyed())contents[method]();}}));if(!template.some(x=>x.enabled))return;Menu.buildFromTemplate(template).popup({window:getWindow()});});
}
function chromeShortcut(input){if(input.type!=='keyDown'||!input.control||input.alt||input.meta)return null;const k=input.key.toLowerCase();if(input.shift)return k==='e'?'workspace':null;return ({l:'address',t:'new',w:'close',r:'reload','`':'terminal'})[k]||null;}
const editMethods=new Set(['copy','cut','paste','selectAll']);
function editShortcut(input){if(input.type!=='keyDown'||!input.control||input.alt||input.meta||input.shift)return null;return ({c:'copy',x:'cut',v:'paste',a:'selectAll'})[input.key.toLowerCase()]||null;}
function performEdit(contents,method){if(!editMethods.has(method)||contents.isDestroyed()||!contents.isFocused())throw Error('Editing requires focused contents');contents[method]();}
function installPageShortcuts(contents,send){contents.on('before-input-event',(event,input)=>{const edit=editShortcut(input);if(edit&&['paste','selectAll'].includes(edit)&&contents.isFocused()){event.preventDefault();setImmediate(()=>{if(!contents.isDestroyed()&&contents.isFocused())performEdit(contents,edit);});return;}const action=chromeShortcut(input);if(action){event.preventDefault();send(action);}});}
module.exports={installEditing,installPageShortcuts,chromeShortcut,editShortcut,performEdit};
