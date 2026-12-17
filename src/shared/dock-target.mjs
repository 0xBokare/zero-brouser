// Pure CSS-pixel geometry; independent of Chromium device scale.
export function dockTarget(rect,x,y){
 if(!rect||rect.width<=0||rect.height<=0||x<rect.x||y<rect.y||x>rect.x+rect.width||y>rect.y+rect.height)return null;
 const dx=x-rect.x,dy=y-rect.y,edges=[['left',dx/rect.width],['right',(rect.width-dx)/rect.width],['top',dy/rect.height],['bottom',(rect.height-dy)/rect.height]];
 edges.sort((a,b)=>a[1]-b[1]);return edges[0][1]<=.18?edges[0][0]:null;
}
export function dockPreview(rect,edge,size,kind){
 if(!edge||rect.width<=0||rect.height<=0)return null;
 const horizontal=edge==='left'||edge==='right',extent=horizontal?rect.width:rect.height,minimum=kind==='terminal'?140:horizontal?220:120,max=extent*(kind==='terminal'?.65:.55),actual=Math.min(extent,Math.max(minimum,Math.min(size,max)));
 const width=horizontal?actual/rect.width:1,height=horizontal?1:actual/rect.height;
 return {x:edge==='right'?1-width:0,y:edge==='bottom'?1-height:0,width,height};
}
export function dragStarted(startX,startY,x,y){return Math.hypot(x-startX,y-startY)>=6;}
