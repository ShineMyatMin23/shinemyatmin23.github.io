import {makeGarden,duration} from './garden.js?v=6'
const $=s=>document.querySelector(s)
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const intro=$('#intro'), home=$('#home'), cv=$('#bloom')
const sheet=document.createElement('img')
let frame,sequence=0,garden
try{garden=makeGarden(home,reduce)}
catch{
 $('#letter').hidden=true
 $('#replay').lastChild.textContent='Replay intro'
 $('#flowers').hidden=true
}
const clamp=n=>Math.min(1,Math.max(0,n))
const ease=x=>x*x*(3-2*x)
const rand=Math.random
// Each blossom has its own launch time, depth, spin and trajectory.
// A staggered field in the camera plane guarantees coverage in portrait too.
function arrange(w,h){
 const step=Math.max(Math.sqrt(w*h/78),Math.max(w,h)/16)
 const flowers=[]
 const nx=Math.ceil(w/step),ny=Math.ceil(h/step)
 for(let row=0;row<=ny;row++){
  for(let col=0;col<=nx;col++){
   const x=(col-nx/2+(row%2)*.44+rand()*.22-.32)*step
   const y=(row-ny/2+rand()*.24-.12)*step
   const distance=Math.hypot(x,y)/Math.hypot(w/2,h/2)
   const z=rand()
   const type=Math.floor(rand()*9)
   flowers.push({x,y,z,type,side:step*(1.56+z*.68),phase:rand()*6.28,
    drift:(rand()-.5)*.7,turn:(rand()-.5)*2.5,
    delay:.08+rand()*.35+distance*.14,departure:distance*.52+rand()*.24})
  }
 }
 return flowers.sort((a,b)=>a.z-b.z)
}
function finish(){
 sequence++
 if(frame)cancelAnimationFrame(frame)
 const focused=intro.contains(document.activeElement)
 intro.hidden=true
 home.classList.remove('opening','unfold','uncover','growing')
 garden?.settle()
 $('.garden').inert=false
 $('#letter').disabled=false
 $('.actions').inert=false
 $('#replay').disabled=false
 cv.width=cv.height=1
 if(focused)$('#signin').focus({preventScroll:true})
}
function startIntro(growing){
 if(frame)cancelAnimationFrame(frame)
 garden?.stop()
 home.classList.remove('uncover','unfold')
 home.classList.toggle('growing',growing)
 home.classList.add('opening')
 intro.setAttribute('aria-label',growing?'Flowers in bloom':'Opening a letter')
 intro.hidden=false
 $('.actions').inert=$('.garden').inert=true
 $('#replay').disabled=$('#letter').disabled=true
 return ++sequence
}
function gather(){
 if(reduce.matches){finish();return}
 if(!garden)return bloom()
 const seq=startIntro(true)
 let start
 function tick(now){
  if(seq!==sequence)return
  start??=now
  const time=(now-start)/1000
  if(time>=duration||reduce.matches||home.hidden){finish();return}
  garden.draw(time)
  if(time>=4.57)home.classList.add('uncover')
  frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
export async function bloom(){
 if(reduce.matches){finish();return}
 const seq=startIntro(false)
 garden?.settle()
 if(!sheet.src)sheet.src='florets.webp'
 const start=performance.now()
 // Unseal the letter as soon as the page appears, even on a slow connection.
 home.classList.add('unfold')
 let timeout
 try{
  await Promise.race([Promise.all([sheet.decode(),$('#bouquet').decode()]),
   new Promise((_,reject)=>{timeout=setTimeout(reject,4500)})])
 }catch{if(sequence===seq)finish();return}
 finally{clearTimeout(timeout)}
 if(seq!==sequence)return
 const ctx=cv.getContext('2d')
 if(!ctx){finish();return}
 const w=intro.clientWidth,h=intro.clientHeight
 const ratio=Math.min(window.devicePixelRatio||1,1.6,1800/Math.max(w,h))
 cv.width=Math.round(w*ratio);cv.height=Math.round(h*ratio)
 const flowers=arrange(w,h)
 const sw=sheet.naturalWidth/3,sh=sheet.naturalHeight/3
 const launch=Math.max(start+930,performance.now()+50)
 function tick(now){
  if(seq!==sequence)return
  if(reduce.matches||home.hidden){finish();return}
  const t=(now-launch)/1000
  if(t>=3.14){finish();return}
  if(t>=1.42)home.classList.add('uncover')
  if(t>0){
   ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height)
   for(const f of flowers){
    const lift=clamp((t-f.delay)/1.06)
    if(!lift)continue
    const rush=clamp((t-1.54-f.departure)/.76)
    const reach=1-Math.pow(1-lift,2.3)
    const depth=1/(1-.8*rush*rush)
    const angle=f.phase+f.turn*(reach+(.12+t*.08)+rush*.46)
    const d=f.side*(.05+.95*ease(lift))*depth
    const arc=Math.sin(lift*Math.PI)
    const x=w/2+(f.x*reach+arc*f.drift*w*.38+Math.sin(angle)*d*.03)*depth
    const y=h/2+(f.y*reach-h*.22*arc+f.side*(.08*Math.cos(angle)+.2*rush*rush))*depth
    if(rush===1||x< -d||x>w+d||y< -d||y>h+d)continue
    const a=Math.cos(angle)*ratio,b=Math.sin(angle)*ratio
    ctx.setTransform(a,b,-b,a,x*ratio,y*ratio)
    ctx.globalAlpha=clamp(lift*6)*(1-ease(clamp((rush-.48)/.52)))
    ctx.drawImage(sheet,(f.type%3)*sw+1,Math.floor(f.type/3)*sh+1,sw-2,sh-2,-d/2,-d/2,d,d)
   }
  }
  frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
}
$('#skip').onclick=finish
$('#replay').onclick=gather
$('#letter').onclick=bloom
intro.onclick=e=>{if(e.target===cv||e.target===intro)finish()}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!intro.hidden)finish()})
gather()

$('#full').onclick=async()=>{
 try{
 if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()
 }catch{alert('For full screen on iPhone, use Safari’s Share menu and choose Add to Home Screen.')}
}
const audio=$('#track'),sound=$('#sound')
let ac,interval,active=false
export function stopSound(){
 clearInterval(interval);audio.pause()
 if(ac){ac.close();ac=null}
 active=false;display()
}
function display(){
 sound.setAttribute('aria-pressed',active)
 sound.innerHTML='<svg viewBox="0 0 20 20"><path d="M2 7h3l5-4v14l-5-4H2Z '+(active?'M13 6q4 4 0 8M16 3q6 7 0 14':'M14 8l4 4m-4 0 4-4')+'"/></svg>Sound '+(active?'on':'off')
}
export async function play(src){
 stopSound()
 if(src){
  audio.src=src
  try{await audio.play()}catch{throw Error('This audio could not play. Try an MP3 or M4A file.')}
 }else{
  ac=new AudioContext();await ac.resume()
  const melody=[72,76,79,83,81,79,76,0,69,72,76,79,77,76,72,0,65,69,72,76,74,72,69,0,67,71,74,79,76,74,71,0]
  let i=0
  function note(){
   const key=melody[i++%melody.length];if(!key)return
   const o=ac.createOscillator(),g=ac.createGain(),now=ac.currentTime
   o.frequency.value=440*2**((key-69)/12)
   g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.06,now+.04);g.gain.exponentialRampToValueAtTime(.0001,now+2)
   o.connect(g);g.connect(ac.destination);o.start();o.stop(now+2)
  }
  note();interval=setInterval(note,490)
 }
 active=true;display()
}
display();sound.onclick=()=>active?stopSound():play()
