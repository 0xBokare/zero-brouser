import {useEffect,useRef} from 'react';
import type {WorkflowApproval} from '../../shared/contracts';
export function ApprovalPanel({approval,confirm,cancel}:{approval:WorkflowApproval;confirm:()=>void;cancel:()=>void}){
 const cancelRef=useRef<HTMLButtonElement>(null);useEffect(()=>{cancelRef.current?.focus();},[approval]);
 return <section className="operation-compact" aria-label="Workflow approval"><div className="eyebrow">EXPLICIT APPROVAL</div><h1>{approval.workflowName}</h1><div className="settings-group"><strong>{approval.origin}</strong><span>{approval.operationCount} operations · {Math.round(approval.deadlineMs/1000)}s maximum</span><p>Capabilities: {approval.capabilities.join(', ')}</p><h2>Review intended actions</h2><ol>{approval.steps.map((step,i)=><li key={i}>{step}</li>)}</ol><p className="muted">{approval.warning}</p><button className="primary" onClick={confirm}>Run approved workflow</button><button ref={cancelRef} onClick={cancel}>Cancel approval</button></div></section>;
}
