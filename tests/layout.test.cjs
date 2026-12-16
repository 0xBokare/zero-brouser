'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{constrain,schema,defaults,action}=require('../src/main/browser/layout.cjs');
test('fresh layout is browser-first and independent tool modes validate',()=>{assert.equal(defaults.workspace,'hidden');assert.equal(defaults.terminal,'hidden');assert(schema.safeParse({...defaults,workspace:'floating',terminal:'docked'}).success);assert(!schema.safeParse({...defaults,side:'top'}).success);assert(!action.safeParse({action:'mode',kind:'arbitrary',mode:'floating'}).success);});
test('floating bounds clamp to selected monitor including negative origin',()=>{assert.deepEqual(constrain({x:500,y:-999,width:2000,height:1000},{x:-1024,y:0,width:1024,height:768}),{x:-1024,y:0,width:1024,height:768});});
