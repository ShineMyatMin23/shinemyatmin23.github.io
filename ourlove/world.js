import atlas from './atlas.js'

const rad=Math.PI/180
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const wrap=x=>((x+180)%360+360)%360-180
export const validPin=g=>Array.isArray(g)&&g.length===2&&g.every(Number.isFinite)&&Math.abs(g[0])<=90&&Math.abs(g[1])<=180
const arcs=atlas.arcs.map(arc=>{
 let x=0,y=0
 const {scale,translate}=atlas.transform
 return arc.map(([dx,dy])=>[(x+=dx)*scale[0]+translate[0],(y+=dy)*scale[1]+translate[1]])
})
function sphere(lat,lon){
 const c=Math.cos(lat*rad)
 return [c*Math.sin(lon*rad),Math.sin(lat*rad),c*Math.cos(lon*rad)]
}
const regions=[]
for(const [code,polygons] of atlas.countries){
 for(const polygon of polygons){
  const paths=polygon.map(ring=>ring.flatMap(n=>n<0?arcs[~n].slice().reverse():arcs[n]))
  const xs=paths[0].map(p=>p[0]),ys=paths[0].map(p=>p[1])
  regions.push({code,paths,west:Math.min(...xs),east:Math.max(...xs),north:Math.max(...ys),south:Math.min(...ys),
   curves:paths.map(path=>path.map(([lon,lat])=>sphere(lat,lon)))})
 }
}
function inside(ring,lat,lon){
 let hit=false
 for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [x,y]=ring[i],[u,v]=ring[j]
  if((y>lat)!==(v>lat)&&lon<x+(u-x)*(lat-y)/(v-y))hit=!hit
 }
 return hit
}
const names=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['en'],{type:'region'}):null
export function regionFor(g){
 if(!validPin(g))return ''
 const [lat,lon]=g
 const match=regions.find(r=>lat<=r.north&&lat>=r.south&&lon>=r.west&&lon<=r.east&&
  inside(r.paths[0],lat,lon)&&!r.paths.slice(1).some(path=>inside(path,lat,lon)))
 return match?(names?.of(match.code)||match.code):''
}
export function position([lat,lon]){
 return Math.abs(lat).toFixed(3)+'°'+(lat<0?'S':'N')+'  '+Math.abs(lon).toFixed(3)+'°'+(lon<0?'W':'E')
}
// Orthographic globe. Rotate precomputed points instead of distorting a flat map.
export function camera([lat,lon]){
 const s=Math.sin(lon*rad),c=Math.cos(lon*rad),u=Math.sin(lat*rad),v=Math.cos(lat*rad)
 function project([x,y,z]){
  const depth=x*s+z*c
  return [x*c-z*s,depth*u-y*v,depth*v+y*u]
 }
 function invert(x,y){
  if(x*x+y*y>1)return null
  const z=Math.sqrt(1-x*x-y*y)
  return [Math.asin(clamp(z*u-y*v,-1,1))/rad,wrap(lon+Math.atan2(x,z*v+y*u)/rad)]
 }
 return {project,invert}
}
const lines=[]
for(let meridian=-180;meridian<180;meridian+=15){
 const points=[]
 for(let lat=-90;lat<=90;lat+=3)points.push(sphere(lat,meridian))
 lines.push(points)
}
for(let parallel=-75;parallel<=75;parallel+=15){
 const points=[]
 for(let lon=-180;lon<=180;lon+=3)points.push(sphere(parallel,lon))
 lines.push(points)
}
const labels=[
 [23,83,'ASIA'],[11,19,'AFRICA'],[-26,134,'OCEANIA'],[52,17,'EUROPE'],[47,-107,'N. AMERICA'],[-13,-58,'S. AMERICA']
]
export function clusters(projected){
 const groups=[]
 for(const p of projected){
  const match=groups.find(g=>Math.hypot(g.x-p.x,g.y-p.y)<36)
  if(match)match.rows.push(p.row)
  else groups.push({...p,rows:[p.row]})
 }
 return groups
}
// Connect the visible runs of a country along the horizon, never across the globe.
function outline(c,points,project,r){
 let first=-1
 for(let i=0;i<points.length;i++)if(project(points[i])[2]>=0){first=i;break}
 if(first<0)return
 let prev=project(points[first]),edge
 c.moveTo(prev[0]*r,prev[1]*r)
 for(let j=1;j<=points.length;j++){
  const p=project(points[(first+j)%points.length])
  if((prev[2]>=0)!==(p[2]>=0)){
   const t=prev[2]/(prev[2]-p[2])
   const angle=Math.atan2(prev[1]+(p[1]-prev[1])*t,prev[0]+(p[0]-prev[0])*t)
   if(p[2]<0){edge=angle;c.lineTo(r*Math.cos(angle),r*Math.sin(angle))}
   else c.arc(0,0,r,edge,angle,Math.sin(angle-edge)<0)
  }
  if(p[2]>=0)c.lineTo(p[0]*r,p[1]*r)
  prev=p
 }
 c.closePath()
}

export function globe(canvas,rows,{select,aim,focus}={}){
 const c=canvas.getContext('2d')
 if(!c)return null
 const pins=rows.filter(r=>validPin(r.gps)).map(row=>({row,point:sphere(...row.gps)}))
 const initial=focus||pins[0]?.row.gps||[21,99]
 let center=initial.slice(),zoom=focus?2.6:1,width,height,radius,markers=[],frame,disposed=false
 const controls=canvas.parentElement
 const projectPin=(p,project)=>{
  const [x,y,z]=project(p.point)
  return {...p,x:x*radius,y:y*radius,z}
 }
 function paint(){
  frame=null
  if(disposed||!canvas.isConnected)return
  width=canvas.clientWidth;height=canvas.clientHeight
  if(!width||!height)return
  const dpr=Math.min(2,window.devicePixelRatio||1)
  if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){
   canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr)
  }
  c.setTransform(dpr,0,0,dpr,0,0)
  c.clearRect(0,0,width,height)
  c.translate(width/2,height/2)
  const r=radius=Math.min(width,height)*.446*zoom
  const {project}=camera(center)
  c.save()
  const sea=c.createRadialGradient(-r*.38,-r*.42,0,0,0,r*1.08)
  sea.addColorStop(0,'#a7dedc');sea.addColorStop(.56,'#67adb6');sea.addColorStop(1,'#275d72')
  c.beginPath();c.arc(0,0,r,0,Math.PI*2)
  c.shadowColor='#1d493d60';c.shadowBlur=17*dpr;c.shadowOffsetY=8*dpr
  c.fillStyle=sea;c.fill()
  c.shadowColor='transparent';c.clip()
  c.strokeStyle='#e8faff55';c.lineWidth=.65;c.beginPath()
  for(const line of lines){
   let down=false
   for(const pt of line){
    const [x,y,z]=project(pt)
    if(z>0){
     if(down)c.lineTo(x*r,y*r)
     else c.moveTo(x*r,y*r)
    }
    down=z>0
   }
  }
  c.stroke()
  c.lineWidth=.68;c.lineJoin='round';c.strokeStyle='#8b996d'
  const tones=['#e8dfad','#dde1a8','#f2deac','#e2d9a6','#e9e7bd']
  for(const region of regions){
   c.beginPath()
   for(const path of region.curves)outline(c,path,project,r)
   c.fillStyle=tones[(region.code.charCodeAt(0)+region.code.charCodeAt(1))%tones.length]
   c.fill('evenodd');c.stroke()
  }
  const wash=c.createRadialGradient(-r*.25,-r*.32,r*.22,0,0,r)
  wash.addColorStop(0,'#fffff11a');wash.addColorStop(.73,'#36543704');wash.addColorStop(.97,'#1c39344d');wash.addColorStop(1,'#eafdfa55')
  c.fillStyle=wash;c.fillRect(-r,-r,2*r,2*r)
  const projected=pins.map(p=>projectPin(p,project)).filter(p=>p.z>.005&&Math.abs(p.x)<=width/2+10&&Math.abs(p.y)<=height/2+34)
  markers=clusters(projected)
  c.textAlign='center';c.textBaseline='middle'
  if(zoom<2.7&&!aim){
   c.fillStyle='#434d32';c.font='bold 10px Georgia'
   for(const [lat,lon,name] of labels){
    const [x,y,z]=project(sphere(lat,lon))
    if(z>.48&&!markers.some(m=>Math.hypot(m.x-x*r,m.y-16-y*r)<50))c.fillText(name,x*r,y*r)
   }
  }
  c.restore()
  for(const [extra,color,weight] of [[0,'#fff8dc',2],[3,'#ac8e52',1.4],[7,'#b2935666',1]]){
   c.strokeStyle=color;c.lineWidth=weight;c.beginPath();c.arc(0,0,r+extra,0,Math.PI*2);c.stroke()
  }
  for(const m of markers){
   c.save();c.translate(m.x,m.y)
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-4,-6,-14,-12,-14,-21)
   c.arc(0,-21,14,Math.PI,2*Math.PI);c.bezierCurveTo(14,-12,4,-6,0,0)
   c.lineWidth=2;c.strokeStyle='#fffce9';c.fillStyle='#b6452c';c.shadowColor='#342c2b6e';c.shadowBlur=4*dpr
   c.fill();c.stroke();c.shadowColor='transparent'
   c.fillStyle='#fffbec';c.font='bold 14px system-ui';c.textBaseline='middle';c.textAlign='center'
   c.fillText(m.rows.length>1?String(m.rows.length):'♥',0,-21);c.restore()
  }
  if(aim)aim(center.slice())
 }
 const queue=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(paint)}
 const change=f=>{zoom=clamp(zoom*f,1,80);queue()}
 const set=(coords,z=zoom)=>{center=coords.slice();zoom=z;queue()}
 const reset=()=>set(initial,1)
 controls.querySelector('[data-zoom=in]').onclick=()=>change(1.65)
 controls.querySelector('[data-zoom=out]').onclick=()=>change(1/1.65)
 controls.querySelector('[data-zoom=reset]').onclick=reset
 const touches=new Map()
 let moved=false
 const span=()=>{
  const [a,b]=touches.values()
  return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))
 }
 function pan(dx,dy){
  center=[clamp(center[0]+dy/radius/rad,-90,90),wrap(center[1]-dx/radius/rad/Math.max(.3,Math.cos(center[0]*rad)))]
  queue()
 }
 canvas.onpointerdown=e=>{
  if(!radius||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  moved=touches.size>1
 }
 canvas.onpointermove=e=>{
  const last=touches.get(e.pointerId)
  if(!last)return
  const dx=e.clientX-last.x,dy=e.clientY-last.y
  if(!moved&&Math.hypot(dx,dy)<5)return
  moved=true
  const before=touches.size===2?span():0
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
  if(before)change(span()/before)
  else if(touches.size===1)pan(dx,dy)
 }
 canvas.onpointercancel=canvas.onlostpointercapture=e=>touches.delete(e.pointerId)
 canvas.onpointerup=e=>{
  if(!touches.delete(e.pointerId)||moved)return
  const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left-width/2,y=e.clientY-rect.top-height/2
  const distance=m=>Math.hypot(m.x-x,m.y-y-17)
  const hit=markers.filter(m=>distance(m)<24).sort((a,b)=>distance(a)-distance(b))[0]
  if(hit&&select){select(hit.rows);return}
  const point=camera(center).invert(x/radius,y/radius)
  if(point)set(point)
 }
 canvas.onwheel=e=>{e.preventDefault();change(Math.exp(-clamp(e.deltaY,-100,100)*.004))}
 canvas.onkeydown=e=>{
  const key=e.key
  const arrows={ArrowUp:[0,22],ArrowDown:[0,-22],ArrowLeft:[22,0],ArrowRight:[-22,0]}
  if(arrows[key])pan(...arrows[key])
  else if(key==='+'||key==='=')change(1.65)
  else if(key==='-')change(1/1.65)
  else if(key==='Home')reset()
  else return
  e.preventDefault()
 }
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(queue):null
 observer?.observe(canvas)
 paint()
 return {set,reset,center:()=>center.slice(),dispose(){disposed=true;observer?.disconnect();if(frame)cancelAnimationFrame(frame)}}
}
