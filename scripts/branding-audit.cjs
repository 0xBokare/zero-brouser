'use strict';
// Inventory all tracked paths and UTF-8 content. Never modify files or log their contents.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const files=cp.execFileSync('git',['ls-files','-z'],{cwd:root}).toString().split('\0').filter(Boolean);
const pattern=/0xBrowser|0xbrowser|Zero Brouser|ZERO BROUSER|Zero Browser|Zero-Brouser|zero-brouser|Zero Terminal|ZERO TERMINAL|Zero Workspace|Zero Extensions|Zero Security|Zero Script|zero-icon|zero-layout\.json|zero-settings\.json|zero-library\.json|zero-workflows\.json|zero-scripts\.json|zero-extensions\.json|persist:zero|window\.zero|zero:[a-z-]+/g;
function category(file,line,match){
 if(file==='scripts/branding-audit.cjs')return 'audit-pattern';
 if(/^tests\/(?:packaged-default-profile\.sh|phase9-profile-probe\.cjs)$/.test(file))return 'historical-or-fixture';
 if(/0xBrowser|0xbrowser/.test(match)&&/^docs\/(?:phase-9|branding|rebranding-migration|known-issues)\.md$/.test(file))return 'withdrawn-history-review';
 if(/github\.com\/0xBokare\/zero-brouser|cd zero-brouser|git clone/.test(line)&&match==='zero-brouser')return 'repository-reference';
 if(/^docs\/phase-(?:[2-8]|2\.2)\b|^docs\/(?:dependency-audit|dependency-remediation|performance-benchmark|stability-qualification|testing|release-readiness|security-review-phase-7)\.md$|^tests\/fixtures\//.test(file))return 'historical-or-fixture';
 if(/^(?:window\.zero|zero:|persist:zero|zero-(?:layout|settings|library|workflows|scripts|extensions)\.json)/.test(match))return 'compatibility-identifier';
 if(/zero-icon/.test(match))return 'internal-asset-alias';
 if(/^(?:package\.json|scripts\/package-linux\.cjs|scripts\/AppRun|scripts\/release-inventory\.cjs|tests\/branding\.test\.cjs|tests\/release-inventory\.test\.cjs|tests\/phase9-profile-upgrade\.sh|\.github\/workflows\/ci\.yml)$/.test(file))return 'identity-compatibility-review';
 if(/^(?:docs\/(?:branding|rebranding-migration|phase-9|release-plan)\.md|CHANGELOG\.md|README\.md)$/.test(file))return 'documentation-review';
 return 'manual-review-required';
}
const entries=[],skipped=[];
function scan(file,line,lineNumber){for(const match of new Set(line.match(pattern)||[]))entries.push({file,line:lineNumber,match,category:category(file,line,match)});}
for(const file of files){scan(file,file,0);let source;try{source=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(path.join(root,file)));}catch{skipped.push(file);continue;}source.split(/\r?\n/).forEach((line,i)=>scan(file,line,i+1));}
const counts={};for(const e of entries)counts[e.category]=(counts[e.category]||0)+1;
const dir=path.join(root,'test-diagnostics');fs.mkdirSync(dir,{recursive:true});
fs.writeFileSync(path.join(dir,'branding-inventory.json'),JSON.stringify({trackedFiles:files.length,skipped,counts,entries},null,2)+'\n');console.log('BRANDING_INVENTORY '+JSON.stringify({trackedFiles:files.length,skipped,counts}));
