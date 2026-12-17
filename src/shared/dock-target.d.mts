export type DockEdge='left'|'right'|'top'|'bottom';
export type DockRect={x:number;y:number;width:number;height:number};
export function dockTarget(rect:DockRect,x:number,y:number):DockEdge|null;
export function dockPreview(rect:DockRect,edge:DockEdge|null,size:number,kind:'workspace'|'terminal'):DockRect|null;
export function dragStarted(startX:number,startY:number,x:number,y:number):boolean;
