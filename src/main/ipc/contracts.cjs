'use strict';
const {z}=require('zod');
const webURL=z.string().max(2048).refine(value=>{
  try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password;}catch{return false;}
},'Expected an HTTP(S) URL without credentials');
const settingsSchema=z.strictObject({
  homepage:webURL,
  startupMode:z.enum(['new','restore']).default('new'),
  searchEngine:z.enum(['duckduckgo','google','bing']),
  theme:z.enum(['dark','light']),
  terminalFontSize:z.number().int().min(11).max(24),
  inspectorVisible:z.boolean(),
  inspectorWidth:z.number().int().min(240).max(600),
  terminalHeight:z.number().int().min(140).max(600),
  activityCollapsed:z.boolean(),
  rememberHistory:z.boolean().default(true),
  onboardingDismissed:z.boolean().default(false),
  defaultZoom:z.number().min(0.75).max(2)
});
const defaults=Object.freeze({homepage:'https://duckduckgo.com/',startupMode:'new',searchEngine:'duckduckgo',theme:'dark',terminalFontSize:13,inspectorVisible:true,inspectorWidth:320,terminalHeight:230,activityCollapsed:false,rememberHistory:true,onboardingDismissed:false,defaultZoom:1});
const expectedContextSchema=z.strictObject({tabId:z.number().int().positive(),documentId:z.string().min(1).max(256)});
function requireContext(tab,input){if(input===undefined)return;const expected=expectedContextSchema.parse(input);if(tab.id!==expected.tabId||tab.refs.document!==expected.documentId)throw Error('Active document changed before dispatch');}
const commandSchema=z.string().min(1).max(4096);
const prefillSchema=commandSchema.refine(value=>!/[\x00-\x1f\x7f]/.test(value),'Invalid prefill');
const boundsSchema=z.strictObject(Object.fromEntries(['x','y','width','height'].map(k=>[k,z.number().int().min(0).max(9999)])));
const entrySchema=z.strictObject({url:webURL,title:z.string().max(200),visitedAt:z.number().int().nonnegative()});
const librarySchema=z.strictObject({history:z.array(entrySchema).max(500),bookmarks:z.array(entrySchema).max(500)});
const libraryActionSchema=z.enum(['toggle-bookmark','clear-history','clear-bookmarks','clear-cache']);
const copySchema=z.string().max(100000);
module.exports={requireContext,settingsSchema,defaults,commandSchema,prefillSchema,boundsSchema,librarySchema,libraryActionSchema,copySchema,webURL};
