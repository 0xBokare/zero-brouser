import {readFileSync} from 'node:fs';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({root:'src/renderer',base:'./',plugins:[tailwindcss(),{name:'zero-renderer-inventory',generateBundle(_options,bundle){const packages=new Map<string,object>();for(const item of Object.values(bundle)){if(item.type!=='chunk')continue;for(const id of Object.keys(item.modules)){const match=id.match(/\/node_modules\/((?:@[^/]+\/)?[^/]+)/);if(!match)continue;const base=id.slice(0,id.indexOf('/node_modules/')+14)+match[1];try{const p=JSON.parse(readFileSync(base+'/package.json','utf8'));packages.set(p.name,{name:p.name,version:p.version,license:p.license||'NOASSERTION'});}catch{packages.set(match[1],{name:match[1],version:'NOASSERTION',license:'NOASSERTION'});}}}this.emitFile({type:'asset',fileName:'renderer-inventory.json',source:JSON.stringify([...packages.values()],null,2)});}}],build:{
 // Keep both theme assets byte-identical to the generator. Vite otherwise
 // emits the favicon as a file but rewrites quotes in the inline light SVG.
 assetsInlineLimit:file=>/\/icon(?:-light)?\.svg$/.test(file)?false:undefined,
 outDir:'../renderer-dist',emptyOutDir:true,sourcemap:false,target:'es2022'},server:{host:'127.0.0.1',strictPort:true}});
