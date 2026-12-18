'use strict';
// Inventory retained history, stable runtime identifiers, repository references and visible brand drift.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),root=path.resolve(__dirname,'..');
const files=cp.execFileSync('git',['ls-files','-z'],{cwd:root}).toString().split('\0').filter(Boolean);
const re=/0xBrowser|0xowl(?:-sdk)?|0xO >|@0xowl\/sdk|\boxowl\b|zero brouser|zero browser|zero-brouser|zero terminal|owl-symbol|\bowl-art|persist:zero|window\.zero|zero:[a-z-]+/gi;
const entries=[],skipped=[],violations=[];
function category(f,l,m){
 if(/branding-audit|prepare-bowl-brand|bowl-inventory/.test(f))return 'audit-pattern';
 if(/github\.com\/0xBokare\/(?:zero-brouser|0xOwl-SDK)|repository: 0xBokare\/|cd zero-brouser/.test(l))return 'repository-reference';
 if(/^src\/.*\.(?:tsx?|cjs|html|js)$/.test(f)&&/0xOwl|0xO >|Zero Brouser|Zero Terminal/.test(m))return 'visible-review';
 if(/window\.zero|zero:|persist:zero|\/tmp\/0xowl-|0XOWL_|\.0xowl-|0xowl-transfer-|zero-brouser|owl-symbol|SPDXRef-0xOwl|LICENSE\.0xOwl/i.test(m)||/SPDXRef-0xOwl|LICENSE\.0xOwl|\/tmp\/0xowl-|0XOWL_|\.0xowl-|0xowl-transfer-/.test(l))return 'compatibility-identifier';
 if(/^tests\/|^docs\/(?:phase|history|assets|release|maintainer|security-review|rebranding-migration)|\bowl-art/.test(f))return 'historical-or-test';
 if(f==='package.json'||f==='package-lock.json'||f==='scripts/package-linux.cjs')return 'bootstrap-identity';
 if(/^\.github\/workflows\/(ci|documentation-screenshots)\.yml$/.test(f)||f==='.gitignore')return 'legacy-fixture';
 if(f==='THIRD_PARTY_NOTICES.md'||f==='CHANGELOG.md'||(f==='README.md'&&l.includes('Historical'))||/^docs\/(browser-compatibility|integration-plan|legal-and-naming-review|physical-acceptance-phase-|getting-started\/installation)/.test(f))return 'historical-record';
 if(f==='docs/bowl-identity-migration.md'||f==='scripts/release-inventory.cjs')return 'migration-compatibility';
 if(f==='scripts/docs-check.cjs')return 'audit-pattern';
 return 'manual-review';
}
for(const f of files){let s;try{s=new TextDecoder('utf8',{fatal:true}).decode(fs.readFileSync(path.join(root,f)));}catch{skipped.push(f);continue;}
 for(const [i,l] of s.split(/\r?\n/).entries())for(const m of new Set(l.match(re)||[])){
 const c=category(f,l,m);entries.push({file:f,line:i+1,match:m,category:c});
 if(c==='visible-review'&&!/https:\/\/github\.com|0XOWL_|\.0xowl-|\/tmp\/0xowl-|0xowl-transfer-/.test(l))violations.push({file:f,line:i+1,match:m});
 }}
const counts={};for(const e of entries)counts[e.category]=(counts[e.category]||0)+1;
const dir=path.join(root,'test-diagnostics');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'branding-inventory.json'),JSON.stringify({trackedFiles:files.length,skipped,counts,entries,violations},null,2)+'\n');
console.log('BRANDING_INVENTORY '+JSON.stringify({trackedFiles:files.length,skipped:skipped.length,counts,violations}));if(violations.length)process.exitCode=1;
