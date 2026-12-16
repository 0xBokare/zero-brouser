'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{performance}=require('node:perf_hooks');
const root=path.resolve(__dirname,'..'),profile=fs.mkdtempSync(path.join(os.tmpdir(),'zero-benchmark-')),electron=require('electron');
const median=values=>{const a=[...values].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;};
function sample(values){return {samples:values,median:median(values),min:Math.min(...values),max:Math.max(...values)};}
function run(label){return new Promise((resolve,reject)=>{
 const start=performance.now(),child=spawn(electron,[path.join(root,'tests/performance-probe.cjs')],{cwd:root,env:{...process.env,ZERO_BENCH_PROFILE:profile},stdio:['ignore','pipe','pipe']});
 let buffer='',data=null,startup=null,shutdown=null;const timer=setTimeout(()=>child.kill('SIGKILL'),110000);
 child.stdout.on('data',b=>{buffer+=b;for(;;){const i=buffer.indexOf('\n');if(i<0)break;const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1);if(line.startsWith('BENCH_READY '))startup=performance.now()-start;if(line.startsWith('BENCH_MEASURE '))data=JSON.parse(line.slice(14));if(line==='BENCH_SHUTDOWN_BEGIN')shutdown=performance.now();console.log(line);}});
 child.stderr.on('data',b=>process.stderr.write(b));child.once('error',e=>{clearTimeout(timer);reject(e);});child.once('exit',(code,signal)=>{clearTimeout(timer);if(code!==0||!data||startup===null||shutdown===null)return reject(Error('Benchmark '+label+' failed: '+code+' '+signal));resolve({label,startupMs:Math.round(startup),shutdownMs:Math.round(performance.now()-shutdown),...data});});
});}
(async()=>{try{
 const cold=await run('cold fresh profile'),warm=await run('warm reused profile');const combined={method:'Fresh profile first launch and reused profile second launch; not OS disk-cache controlled. Same bounded synthetic workload, no external sites. Working set is process aggregate and can double-count shared pages; CPU sum is a sampled observation, not system-wide CPU.',runs:[cold,warm],summary:Object.fromEntries(Object.keys(cold.measures).map(k=>[k,sample([...cold.measures[k],...warm.measures[k]])]))};
 const dir=path.join(root,'test-diagnostics');fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'performance.json'),JSON.stringify(combined,null,2)+'\n');console.log('PHASE7_BENCHMARK '+JSON.stringify({environment:cold.environment,startupMs:[cold.startupMs,warm.startupMs],shutdownMs:[cold.shutdownMs,warm.shutdownMs],idle:[cold.idle,warm.idle],secondTab:[cold.secondTab,warm.secondTab],afterClose:[cold.afterClose,warm.afterClose],afterBrowsing:[cold.afterBrowsing,warm.afterBrowsing],summary:combined.summary}));
 }finally{fs.rmSync(profile,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
