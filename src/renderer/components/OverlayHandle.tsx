import {useRef,useState} from 'react';
import type {PointerEvent,KeyboardEvent} from 'react';
export function OverlayHandle({kind,groupId,resize=false,label}:{kind:'workspace'|'terminal'|'group';groupId?:string;resize?:boolean;label:string}){
 const drag=useRef<{id:number;x:number;y:number}|null>(null),[moving,setMoving]=useState(false);
 function apply(x:number,y:number){const delta={dx:resize?0:Math.round(x),dy:resize?0:Math.round(y),dw:resize?Math.round(x):0,dh:resize?Math.round(y):0};if(kind==='group'){if(groupId)void window.zero.layout({action:'group-geometry',id:groupId,...delta}).catch(()=>{});}else void window.zero.layout({action:'overlay-geometry',kind,...delta}).catch(()=>{});}
 function cancel(){drag.current=null;setMoving(false);}
 function start(e:PointerEvent<HTMLButtonElement>){if(e.button!==0||!e.isPrimary)return;e.currentTarget.focus();e.currentTarget.setPointerCapture(e.pointerId);drag.current={id:e.pointerId,x:e.screenX,y:e.screenY};setMoving(true);e.preventDefault();}
 function finish(e:PointerEvent<HTMLButtonElement>){const d=drag.current;if(!d||d.id!==e.pointerId)return;cancel();apply(e.screenX-d.x,e.screenY-d.y);}
 function key(e:KeyboardEvent<HTMLButtonElement>){if(e.key==='Escape'){cancel();return;}const n=e.shiftKey?40:10;const d:Record<string,[number,number]>={ArrowLeft:[-n,0],ArrowRight:[n,0],ArrowUp:[0,-n],ArrowDown:[0,n]};if(d[e.key]){e.preventDefault();e.stopPropagation();apply(...d[e.key]);}}
 return <button type="button" className={resize?'overlay-resize':'overlay-move'} aria-label={resize?'Resize floating '+kind:'Move floating '+kind} title="Drag or use arrow keys (Shift for larger steps); Escape cancels" onPointerDown={start} onPointerUp={finish} onPointerCancel={cancel} onLostPointerCapture={cancel} onKeyDown={key}>{moving?(resize?'Resizing…':'Moving…'):label}</button>;
}
