'use strict';
// Run the control separately so all native protocol cases still run unchanged.
const fs=require('node:fs');
const source=fs.readFileSync('tests/phase13-desktop.cjs','utf8');
const a=source.indexOf(" await stage('document-events-and-keyboard-pairing'");
const b=source.indexOf(" await stage('disable-and-cleanup'");
if(a<0||b<a)throw Error('Missing fixture boundary');
fs.writeFileSync('tests/control-main.cjs',source.slice(0,a)+" await require('./renderer-control.cjs')({command,call,focus,origin,until,webContents});\n"+source.slice(b));
