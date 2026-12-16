'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {mapInspectionBatch}=require('../src/core/elements.cjs');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
test('inspection batches preserve discovery order and bound concurrent reads',async()=>{let active=0,peak=0;const rows=await mapInspectionBatch([0,1,2,3,4,5,6],async n=>{peak=Math.max(peak,++active);await wait(3*(4-(n%4)));active--;return n===2?null:n;});assert.deepEqual(rows,[0,1,3,4,5,6]);assert(peak>1&&peak<=4);assert.equal(active,0);});
test('failed batch drains in-flight reads and does not start another batch',async()=>{const started=[],finished=[];await assert.rejects(mapInspectionBatch([0,1,2,3,4],async n=>{started.push(n);await wait(n===1?1:5);finished.push(n);if(n===1)throw Error('stale');return n;}),/stale/);assert.deepEqual(started,[0,1,2,3]);assert.deepEqual(finished.sort(),[0,1,2,3]);});
