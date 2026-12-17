import {useEffect,useRef,useState} from 'react';
import type {PointerEvent} from 'react';
import {createPortal} from 'react-dom';
import {dockTarget,dockPreview,dragStarted} from '../../shared/dock-target.mjs';
import type {DockEdge,DockRect} from '../../shared/dock-target.mjs';
type Drag={id:number;node:HTMLSpanElement;rect:DockRect;x:number;y:number;active:boolean;edge:DockEdge|null};
export function DockTitle({label,kind,size,onDock}:{label:string;kind:'workspace'|'terminal';size:number;onDock:(edge:DockEdge)=>void}){
 const drag=useRef<Drag|null>(null),[preview,setPreview]=useState<{edge:DockEdge|null;rect:DockRect}|null>(null);
 function cancel(){const d=drag.current;drag.current=null;setPreview(null);if(d?.node.hasPointerCapture(d.id))d.node.releasePointerCapture(d.id);}
 useEffect(()=>{const escape=(e:KeyboardEvent)=>{if(drag.current&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();}};const stop=()=>{if(drag.current)cancel();};window.addEventListener('keydown',escape,true);window.addEventListener('blur',stop);window.addEventListener('resize',stop);return()=>{window.removeEventListener('keydown',escape,true);window.removeEventListener('blur',stop);window.removeEventListener('resize',stop);};},[]);
 function start(e:PointerEvent<HTMLSpanElement>){if(e.button!==0||!e.isPrimary||drag.current)return;const area=kind==='terminal'?document.querySelector('.workspace-column'):document.getElementById('workspace');if(!area)return;const rect=area.getBoundingClientRect();drag.current={id:e.pointerId,node:e.currentTarget,rect:{x:rect.x,y:rect.y,width:rect.width,height:rect.height},x:e.clientX,y:e.clientY,active:false,edge:null};e.preventDefault();e.currentTarget.focus({preventScroll:true});e.currentTarget.setPointerCapture(e.pointerId);}
 function move(e:PointerEvent<HTMLSpanElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;if(!d.active&&!dragStarted(d.x,d.y,e.clientX,e.clientY))return;const edge=dockTarget(d.rect,e.clientX,e.clientY);if(!d.active||d.edge!==edge){d.active=true;d.edge=edge;setPreview({edge,rect:d.rect});}}
 function end(e:PointerEvent<HTMLSpanElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;const edge=d.active?dockTarget(d.rect,e.clientX,e.clientY):null;cancel();if(edge)onDock(edge);}
 const geometry=preview&&dockPreview(preview.rect,preview.edge,size,kind);
 return <span className="dock-title" title="Drag to an edge to dock; use placement control for keyboard access" data-dock-kind={kind} tabIndex={-1} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={cancel} onLostPointerCapture={()=>{if(drag.current)cancel();}}>{label}{preview&&createPortal(<span className="dock-preview-indicator" role="status"><svg aria-hidden="true" viewBox="0 0 100 48" width="70" height="30"><rect x="1" y="1" width="98" height="46" rx="2" fill="var(--raised)" stroke="var(--muted)"/>{geometry&&<rect x={1+geometry.x*98} y={1+geometry.y*46} width={geometry.width*98} height={geometry.height*46} fill="var(--focus)" fillOpacity=".45" stroke="var(--focus)"/>}</svg><span>{preview.edge?'Dock '+preview.edge:'Move to an edge'}</span></span>,document.body)}</span>;
}
