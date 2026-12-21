const $=s=>document.querySelector(s)
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const letter={
 O:['001111100','011111110','111000111','110000011','110000011','110000011','110000011','110000011','111000111','011111110','001111100'],
 u:['1100011','1100011','1100011','1100011','1100011','1100111','1111111','0111011'],
 r:['110111','111111','111001','110000','110000','110000','110000','110000'],
 L:['11000000','11000000','11000000','11000000','11000000','11000000','11000000','11000000','11000000','11111111','11111111'],
 o:['0111110','1111111','1100011','1100011','1100011','1100011','1111111','0111110'],
 v:['1100011','1100011','1100011','1100011','1100011','0110110','0111110','0011100'],
 e:['0111110','1111111','1100011','1111111','1111111','1100000','1111110','0111111']
}
let path='',x=1
for(const c of 'Our Love'){
 if(c===' '){x+=4;continue}
 const rows=letter[c]
 rows.forEach((row,i)=>[...row].forEach((v,j)=>{if(v==='1')path+='M'+(x+j)+' '+(12-rows.length+i)+'h1v1h-1Z'}))
 x+=rows[0].length+1
}
$('h1').innerHTML='<svg aria-hidden="true" viewBox="0 0 '+x+' 15"><path fill="#47214f" stroke="#47214f" stroke-width="1.5" transform="translate(0 1)" d="'+path+'"/><path stroke="#47214f" stroke-width="1.5" d="'+path+'"/><path fill="#ff92a9" transform="translate(0 1)" d="'+path+'"/><path fill="#fff3d8" d="'+path+'"/></svg>'
for(let i=0;i<36;i++){
 const p=document.createElement('i'),star=i>16
 p.className=star?'star':'petal'
 p.style.cssText='left:'+Math.random()*99+'%;top:'+(star?Math.random()*96:-5)+'%;animation-duration:'+(star?2+Math.random()*3:11+Math.random()*12)+'s;animation-delay:-'+Math.random()*20+'s;scale:'+(0.45+Math.random()*.8)
 $('#petals').append(p)
}
for(const [l,t,s] of [[3,25,1],[-3,60,.65],[95,48,1.25],[103,20,.54],[14,80,.62],[75,84,.82],[86,9,.55]]){
 const a=document.createElement('i');a.className='star';a.style.cssText='left:'+l+'%;top:'+t+'%;scale:'+s+';animation-delay:-'+l/11+'s';$('.garden').append(a)
}
let last
export async function bloom(){
 const img=$('#bouquet'), cv=$('#bloom'), home=$('#home')
 cancelAnimationFrame(last)
 if(reduce.matches) return
 home.classList.add('revealing')
 try{await img.decode()}catch{home.classList.remove('revealing');return}
 const ctx=cv.getContext('2d'),n=112
 cv.width=cv.height=n
 ctx.drawImage(img,0,0,n,n)
 const px=ctx.getImageData(0,0,n,n).data, parts=[]
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4
  if(px[i+3]>75)parts.push([x,y,(n-y)/n*.62+Math.random()*.2,'rgb('+px.slice(i,i+3).join(',')+')'])
 }
 const start=performance.now()
 function tick(now){
  const t=(now-start)/2100
  ctx.clearRect(0,0,n,n)
  for(const [x,y,d,color] of parts){
   const r=Math.max(0,(d-t)*5)
   if(r>1)continue
   ctx.fillStyle=r>.22?'#ffedb0':color
   ctx.fillRect(x,Math.floor(y*(1-r*r)),1,r>.1?2:1)
  }
  if(t<.86&&!home.hidden)last=requestAnimationFrame(tick)
  else home.classList.remove('revealing')
 }
 tick(start)
}
bloom()
$('#replay').onclick=bloom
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
