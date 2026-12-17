'use strict';
const {z}=require('zod'),{createHash}=require('node:crypto'),{execFileSync}=require('node:child_process'),fs=require('node:fs');
const {hello,request,methods,limits,capabilities,messages}=require('../src/core/protocol/schemas.cjs'),c=require('../src/core/protocol/contracts.cjs');
const schema=x=>z.toJSONSchema(x,{io:'input'});
const contract={version:1,platform:'linux-x64',limits,capabilities,connect:schema(hello),connectResult:schema(c.connect),request:schema(request),response:schema(c.response),failure:schema(c.failure),error:schema(c.error),errorCodes:messages,event:schema(c.event),events:Object.fromEntries(Object.entries(c.events).map(([name,data])=>[name,schema(data)])),methods:Object.fromEntries(Object.entries(methods).map(([name,m])=>[name,{capability:m.capability,kind:m.kind,params:schema(m.params),result:schema(c.results[name])}]))};
const output=JSON.stringify(contract,null,2)+'\n';
if(process.argv[2]==='--manifest'){const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();console.log(JSON.stringify({version:1,browserRevision:revision,schemaSha256:createHash('sha256').update(output).digest('hex'),platform:contract.platform,methods:['session.connect',...Object.keys(methods)],events:Object.keys(c.events),errorCodes:Object.keys(messages)},null,2));}else process.stdout.write(output);
