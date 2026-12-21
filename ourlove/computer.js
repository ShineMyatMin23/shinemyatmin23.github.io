import {usbClick} from './art.js?v=10'

const $=selector=>document.querySelector(selector)
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const room=$('#boot'),desk=$('#desk'),usb=$('#usb'),machine=$('.machine')
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let drag,entered,wallpaper

function clearDrag(){
 drag=null
 room.classList.remove('dragging','near')
 usb.style.removeProperty('left')
 usb.style.removeProperty('top')
}

export function openComputer(partner,onEnter){
 entered=onEnter
 room.className=''
 room.scrollTop=0
 clearDrag()
 usb.disabled=$('.back').disabled=false
 $('#welcome').textContent=partner?'Welcome back, my love':'Welcome to Our Love'
 if(!wallpaper){
  // Fetch only after entry, when the introduction has finished loading.
  wallpaper=['swanlake.webp','keepsakes.webp'].map(src=>{
   const asset=document.createElement('img')
   asset.src=src
   return asset
  })
 }
 usb.focus({preventScroll:true})
}

function closeToPort(e){
 const r=machine.getBoundingClientRect()
 const radius=Math.max(38,r.width*.16)
 const distance=(x,y)=>Math.hypot(x-r.left-.856*r.width,y-r.top-.82*r.height)
 const tip=usb.getBoundingClientRect()
 return distance(e.clientX,e.clientY)<radius || distance(tip.left,tip.top+tip.height/2)<radius
}
usb.onpointerdown=e=>{
 if(usb.disabled||drag||!e.isPrimary||e.button!==0)return
 usb.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:usb.offsetLeft,top:usb.offsetTop}
}
usb.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.moved&&Math.hypot(dx,dy)<7)return
 drag.moved=true
 room.classList.add('dragging')
 usb.style.left=drag.left+dx+'px'
 usb.style.top=drag.top+dy+'px'
 room.classList.toggle('near',closeToPort(e))
}
usb.onpointercancel=usb.onlostpointercapture=e=>{
 if(drag?.id===e.pointerId)clearDrag()
}
usb.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return
 if(!drag.moved||closeToPort(e))plug()
 else clearDrag()
}
// Keyboard and assistive technology activation have no pointer sequence.
usb.onclick=e=>{if(!e.detail)plug()}

async function plug(){
 if(usb.disabled)return
 usb.disabled=$('.back').disabled=true
 room.classList.add('aligning')
 clearDrag()
 if(!reduced.matches)await wait(350)
 room.classList.add('inserted')
 if(!reduced.matches)await wait(140)
 usbClick()
 room.classList.add('loading')
 if(!reduced.matches){
  await wait(1790)
  // Give slow devices a limited chance to decode the background before zooming.
  const lake=wallpaper[0]
  if(!lake.complete&&lake.decode)await Promise.race([lake.decode().catch(()=>{}),wait(800)])
  await zoom()
 }
 desk.classList.remove('preview')
 desk.inert=false
 entered()
 room.className=''
 $('.icons button').focus({preventScroll:true})
}

async function zoom(){
 const r=$('.crt').getBoundingClientRect()
 if(!r.width||!r.height||reduced.matches)return
 const w=window.innerWidth,h=window.innerHeight
 const scale=Math.max(r.width/w,r.height/h)
 const dx=r.left+r.width/2-w/2,dy=r.top+r.height/2-h/2
 const x=Math.max(0,(w-r.width/scale)/2),y=Math.max(0,(h-r.height/scale)/2)
 // The desktop begins behind the curved glass. Both layers move around its center.
 desk.style.setProperty('--start','translate('+dx+'px,'+dy+'px) scale('+scale+')')
 desk.style.setProperty('--crop','inset('+y+'px '+x+'px round '+r.width*.21/scale+'px / '+r.height*.18/scale+'px)')
 machine.style.setProperty('--dx',-dx+'px')
 machine.style.setProperty('--dy',-dy+'px')
 machine.style.setProperty('--mag',Math.max(w/r.width,h/r.height)*1.12)
 desk.inert=true
 desk.hidden=false
 desk.classList.add('preview')
 room.classList.add('zoom')
 await wait(1190)
}
