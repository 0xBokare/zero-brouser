import {useState} from 'react';
import type {WorkflowStatus,DatasetState} from '../../shared/contracts';
export function OperationsPanel({status,dataset,stop,command,compact=false}:{status?:WorkflowStatus|null;dataset?:DatasetState;stop:()=>void;command:(line:string)=>void;compact?:boolean}){
 const [filter,setFilter]=useState('');
 async function diagnostics(){
  if(!status)return;
  await window.zero.workflowLibrary({action:'diagnostics',id:status.operationId}).catch(()=>setProblem('Export unavailable. Stop the active job and retry.'));
 }
 const [problem,setProblem]=useState('');
 const [cleared,setCleared]=useState({id:'',length:0});
 const events=(status?.events||[]).slice(cleared.id===status?.operationId?cleared.length:0).filter(e=>(e.action+' '+e.status).includes(filter.toLowerCase()));
 return <section className={compact?'operation-compact':'settings-workspace'} aria-label="Operations monitor"><h1 className="workspace-heading">{compact?'Operation':'Operations'}</h1>{dataset&&<p className="muted">Dataset: {dataset.collecting?'operation in progress':dataset.producer?dataset.producer+' · revision '+dataset.revision:'none'}</p>}{!status?<p className="muted">No workflow or extension execution on this tab.</p>:<>
 <div className="settings-group"><strong>{status.workflowName}</strong><span>Type: {status.executionType||'workflow'}</span><span>Capabilities: {status.capabilities?.join(', ')||'See approval'}</span><span className="muted">{status.origin} · tab {status.tabId}</span><code>{status.operationId}</code><div className={status.status==='completed'?'accent':status.status==='running'?'busy':''}>{status.status.toUpperCase()}</div><progress max={Math.max(1,status.totalSteps)} value={status.completedSteps}/><p>{status.completedSteps} / {status.totalSteps} steps · current {status.currentStep} · {status.operations} operations · {(status.elapsedMs/1000).toFixed(1)}s</p>{status.errorCode&&<p role="alert">Error: {status.errorCode}</p>}{status.deadlineMs&&<><p>{status.action} {status.locator} · {status.iterations} iterations · {Math.max(0,status.deadlineMs-status.elapsedMs)} ms left at checkpoint</p><strong>Variables · values masked</strong>{status.variables?.map(v=><code key={v.name}>{v.name} ({v.type})</code>)}{status.returnType&&<span>Returned {status.returnType}</span>}</>}
 {['running','waiting','paused','pausing','resuming'].includes(status.status)&&<div className="workflow-actions">
 {status.deadlineMs&&(status.status==='paused'?<><button onClick={()=>command('workflow resume')}>Resume</button><button onClick={()=>command('workflow step')}>Step</button></>:<button onClick={()=>command('workflow pause')}>Pause</button>)}
 <button onClick={stop}>Stop operation</button><button onClick={()=>command('automation stop')}>Stop all</button></div>}</div>
 <div className="settings-group"><h2>Redacted step log</h2><input aria-label="Filter step log" placeholder="Filter by action or status" value={filter} onChange={e=>setFilter(e.target.value)}/><button onClick={()=>setCleared({id:status.operationId,length:status.events.length})}>Clear view</button><button onClick={()=>void diagnostics()}>Export diagnostics</button>{problem&&<p role="alert">{problem}</p>}{events.map((e,i)=><div className="operation-event" key={i}><span>{e.step}. {e.action}</span><span>{e.status}</span></div>)}</div><p className="muted">Completed means the registered operation returned successfully. A dispatch is not proof of a business outcome; use explicit assertions. Earlier effects are not reversible.</p></>}</section>;
}
