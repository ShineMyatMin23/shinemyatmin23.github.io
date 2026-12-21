import {createModel} from './botany.js?v=6'
import {duration,painter,project,shadeModel,software} from './petals.js?v=6'
export {duration}
const rest=.163
const clampTilt=t=>Math.max(-.42,Math.min(1.09,t))

export function makeGarden(home,reduce){
 const box=home.querySelector('.garden'),hint=home.querySelector('.turn-hint')
 const model=shadeModel(createModel())
 const artwork=home.querySelector('#bouquet')
 let canvas=home.querySelector('#flowers'),brush
 let yaw=0,pitch=rest,drag=null,spin=0,last=duration
 function useSoftware(){
  const copy=canvas.cloneNode()
  canvas.replaceWith(copy);canvas=copy
  brush=software(canvas,model)
 }
 try{brush=painter(canvas,model)}
 catch{useSoftware()}
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  useSoftware()
  draw(last)
 },{once:true})

 // Use the existing same-origin painting for the petal, rose and silk materials.
 // Keep the procedural palette if the browser cannot read canvas pixels.
 function loadPaint(){
  try{
   const surface=document.createElement('canvas')
   const w=surface.width=artwork.naturalWidth,h=surface.height=artwork.naturalHeight
   const ctx=surface.getContext('2d')
   ctx.drawImage(artwork,0,0)
   model.paint=ctx.getImageData(0,0,w,h)
   surface.width=surface.height=1
  }catch{}
  if(last===duration&&!home.classList.contains('opening'))draw()
 }
 if(artwork.complete&&artwork.naturalWidth)loadPaint()
 else artwork.addEventListener('load',loadPaint,{once:true})
 
 // Use the window during the bloom, then crop to the bouquet to save memory.
 // Project the exact same pose onto both drawings at the end of the animation.
 function draw(time=duration,moving=false){
  last=time
  if(home.hidden)return
  const rect=box.getBoundingClientRect(),s=rect.width
  if(!s)return
  const intro=time<duration
  // Replaying after a drag must grow toward the same painted front view.
  if(intro){yaw=0;pitch=rest}
  const w=intro?window.innerWidth:s*1.26,h=intro?window.innerHeight:w
  const x=intro?rect.left:s*.13,y=intro?rect.top:s*.13
  const cap=brush.hardware?(intro?1860:1230):(intro?925:moving?590:1040)
  const ratio=Math.min(cap/Math.max(w,h),Math.max(intro?1:1.85,window.devicePixelRatio||1))
  const pw=Math.round(w*ratio),ph=Math.round(h*ratio)
  if(canvas.width!==pw)canvas.width=pw
  if(canvas.height!==ph)canvas.height=ph
  canvas.style.width=w+'px';canvas.style.height=h+'px'
  canvas.style.left=-x+'px';canvas.style.top=-y+'px'
  project(model,pw,ph,s*ratio,(x+s/2)*ratio,(y+s/2)*ratio,time,yaw,pitch)
  brush.paint(pw,ph)
  // Keep the original watercolor when the bouquet faces straight ahead.
  // The side, back and all bloom frames are rendered from the flower meshes.
  const away=Math.hypot(Math.sin(yaw/2)*2,pitch-rest)
  const front=artwork.complete&&artwork.naturalWidth?
   Math.min(1,Math.max(0,(time-4.765)/.564),Math.max(0,1-away/.114)):0
  const opacity=front*front*(3-2*front)
  artwork.style.opacity=String(opacity)
  canvas.style.opacity=String(1-opacity*opacity)
  box.classList.add('modeled')
 }
 function stop(){
  cancelAnimationFrame(spin);spin=0
  drag=null;box.classList.remove('held')
 }
 function settle(){
  stop()
  yaw=0;pitch=rest
  box.classList.remove('turned')
  draw()
 }
 function turn(by,tilt,ms,reset=false){
  stop()
  const from=yaw,up=pitch,start=performance.now()
  const move=now=>{
   const t=reduce.matches||home.hidden?1:Math.min(1,Math.max(0,(now-start)/ms))
   const p=1-(1-t)**3
   yaw=reset&&t===1?0:from+p*by
   pitch=t===1?tilt:up+p*(tilt-up)
   draw(duration,t<1)
   spin=t<1?requestAnimationFrame(move):0
  }
  spin=requestAnimationFrame(move)
 }
 box.setAttribute('role','button')
 box.setAttribute('aria-label','Turn the bouquet of lilies and roses. Drag, tap or use the arrow keys. Home resets the view.')
 box.tabIndex=0
 box.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||home.classList.contains('opening'))return
  stop()
  box.setPointerCapture(e.pointerId)
  box.classList.add('held','turned')
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,time:e.timeStamp,
   unit:Math.PI*1.52/box.clientWidth,velocity:0,moved:false}
 })
 box.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<4)return
  drag.moved=true
  const dx=(e.clientX-drag.x)*drag.unit
  yaw+=dx
  pitch=clampTilt(pitch+(e.clientY-drag.y)*drag.unit*.48)
  drag.velocity=drag.velocity*.36+dx/Math.max(9,e.timeStamp-drag.time)*.64
  drag.x=e.clientX;drag.y=e.clientY;drag.time=e.timeStamp
  if(!spin)spin=requestAnimationFrame(()=>{spin=0;draw(duration,true)})
 })
 function release(e){
  if(!drag||e.pointerId!==drag.id)return
  const {velocity,moved,time}=drag
  stop()
  if(!moved&&e.type==='pointerup')turn(Math.PI/2,pitch,760)
  else if(e.type==='pointerup'&&Math.hypot(Math.sin(yaw/2)*2,pitch-rest)<.185)
   turn(-Math.atan2(Math.sin(yaw),Math.cos(yaw)),rest,260,true)
  else if(!reduce.matches&&e.type==='pointerup'&&e.timeStamp-time<110&&Math.abs(velocity)>.0006){
   turn(Math.max(-1.38,Math.min(1.38,velocity*144)),pitch,440)
  }else draw()
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(event,release)
 box.addEventListener('keydown',e=>{
  if(home.classList.contains('opening'))return
  switch(e.key){
   case ' ':case 'Enter':turn(Math.PI/2,pitch,740);break
   case 'ArrowLeft':turn(-Math.PI/6,pitch,300);break
   case 'ArrowRight':turn(Math.PI/6,pitch,300);break
   case 'ArrowUp':turn(0,clampTilt(pitch+.21),300);break
   case 'ArrowDown':turn(0,clampTilt(pitch-.21),300);break
   case 'Home':turn(-Math.atan2(Math.sin(yaw),Math.cos(yaw)),rest,480,true);break
   default:return
  }
  box.classList.add('turned');e.preventDefault()
 })
 box.addEventListener('click',e=>{
  if(e.detail===0&&!home.classList.contains('opening'))turn(Math.PI/2,pitch,700)
 })
 function resize(){
  if(!home.hidden&&last===duration)draw()
 }
 if(window.ResizeObserver)new window.ResizeObserver(resize).observe(box)
 else window.addEventListener('resize',resize)
 window.addEventListener('pageshow',resize)
 hint.hidden=false
 return {draw,settle,stop}
}
