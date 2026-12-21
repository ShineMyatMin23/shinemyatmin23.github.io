// The three short pieces are generated on the device. Use the same audio element
// for them and saved files, so seeking, interruptions and the header stay in sync.
export const tunes=[
 {id:'box',title:'For us',caption:'Music box',cover:'lake',step:.49,
  chords:[48,45,41,43,48,45,41,43],
  notes:[72,76,79,83,81,79,76,0,69,72,76,79,77,76,72,0,65,69,72,76,74,72,69,0,67,71,74,79,76,74,71,0,
         76,79,83,86,84,79,76,0,72,76,79,81,79,76,72,0,69,72,77,81,79,77,76,0,74,71,67,74,72,0,0,0]},
 {id:'meadow',title:'Slow mornings',caption:'Plucked strings',cover:'field',step:.37,
  chords:[50,47,43,45,50,47,43,45],
  notes:[66,0,69,73,74,0,69,0,66,0,71,73,74,0,78,0,79,78,74,0,71,0,67,0,69,0,73,0,76,0,73,0,
         74,0,78,0,81,0,78,76,74,0,71,0,66,0,69,0,67,0,71,0,74,78,76,74,73,0,69,0,62,0,0,0]},
 {id:'dusk',title:'By the lake',caption:'Soft keys',cover:'blue',step:.56,
  chords:[53,52,50,48,53,52,50,48],
  notes:[81,0,79,0,76,77,0,0,79,0,76,0,72,0,0,0,74,0,77,0,81,79,77,0,76,0,72,0,67,0,0,0,
         69,0,72,0,77,0,76,0,79,0,83,81,79,0,0,0,77,0,76,0,74,72,69,0,72,0,0,0,0,0,0,0]}
]
// A lookup table keeps the first play gesture short on phones.
let sine
export function musicBox(tune){
 sine??=Float32Array.from({length:16384},(_,i)=>Math.sin(i*Math.PI/8192))
 const rate=22050,beat=Math.round(rate*tune.step),length=beat*tune.notes.length
 const mix=new Float32Array(length),cache=new Map()
 function strike(key,at,gain){
  if(!key)return
  let wave=cache.get(key)
  if(!wave){
   wave=new Float32Array(rate*3)
   const omega=16384*440*2**((key-69)/12)/rate
   const fall=Math.exp(-(key<60?2.2:tune.id==='meadow'?4.5:2.8)/rate)
   const harmonic=tune.id==='box'?2.008:2
   let env=1
   for(let i=0;i<wave.length;i++){
    const x=i*omega
    wave[i]=Math.min(1,i/230)*env*(sine[x&16383]+env*(.29*sine[(harmonic*x)&16383]+.12*sine[(3.005*x)&16383]))
    env*=fall
   }
   cache.set(key,wave)
  }
  for(let i=0;i<Math.min(wave.length,length-at);i++)mix[at+i]+=gain*wave[i]
 }
 tune.notes.forEach((note,i)=>{
  const root=tune.chords[i>>3]
  const pattern=[0,7,12,7,16,12,7,12]
  const minor=tune.id==='meadow'?root===47:[45,52,50].includes(root)
  const step=pattern[i%8]
  strike(root+step-(minor&&step===16?1:0),i*beat,i%8===0?.14:.07)
  strike(note,i*beat,i%2?.145:.175)
 })
 const buffer=new ArrayBuffer(44+length*2),view=new DataView(buffer)
 const ascii=(at,s)=>[...s].forEach((v,i)=>view.setUint8(at+i,v.charCodeAt(0)))
 const u32=(at,n)=>view.setUint32(at,n,true),u16=(at,n)=>view.setUint16(at,n,true)
 ascii(0,'RIFF');u32(4,buffer.byteLength-8);ascii(8,'WAVEfmt ');u32(16,16)
 u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16)
 ascii(36,'data');u32(40,length*2)
 for(let i=0;i<length;i++){
  if(i>6317)mix[i]+=.13*mix[i-6317]
  const fade=Math.min(1,(length-i)/beat)
  view.setInt16(44+i*2,Math.max(-1,Math.min(1,mix[i]*fade))*32767,true)
 }
 return new Blob([buffer],{type:'audio/wav'})
}

export function createPlayer({audio,sound,badge,notify,load}){
 let uploads=[],track=tunes[0],active=false,pending=false,version=0,url='',repeat=false
 const listeners=new Set()
 const queue=()=>track.hasMedia?uploads:tunes
 function paint(){
  const on=active||pending
  sound.setAttribute('aria-pressed',String(on))
  sound.title=(on?'Pause ':'Play ')+track.title
  sound.innerHTML='<svg aria-hidden="true" viewBox="0 0 20 20"><path d="M2 7h3l5-4v14l-5-4H2Z '+(on?'M13 6q4 4 0 8M16 3q6 7 0 14':'M14 8l4 4m-4 0 4-4')+'"/></svg>Sound '+(on?'on':'off')
  badge.hidden=!on
  badge.textContent=on?'♫  '+track.title:''
  for(const fn of listeners)fn()
 }
 function pause(){
  version++
  pending=active=false
  audio.pause()
  paint()
 }
 function unload(){
  version++
  pending=active=false
  audio.pause()
  if(url){
   audio.removeAttribute('src');audio.load()
   if(url.startsWith('blob:'))URL.revokeObjectURL(url)
   url=''
  }
 }
 function reset(){
  unload()
  uploads=[];track=tunes[0];repeat=false
  paint()
 }
 function sync(rows){
  uploads=rows.filter(r=>r.hasMedia)
  if(track.hasMedia){
   const latest=uploads.find(r=>r.id===track.id)
   if(!latest||latest.mediaPath!==track.mediaPath||(!latest.mediaPath&&latest.updated!==track.updated))unload()
   track=latest||tunes[0]
  }
  paint()
 }
 async function play(){
  const request=++version
  pending=true;paint()
  try{
   if(!url){
    const source=track.hasMedia?await load(track):musicBox(track)
    if(request!==version)return
    if(!source)throw Error('Missing file')
    url=typeof source==='string'?source:URL.createObjectURL(source)
    audio.src=url
   }
   await audio.play()
   if(request!==version)return
   active=true;pending=false;paint()
  }catch(e){
   if(request!==version)return
   if(e.name!=='NotAllowedError')unload()
   pending=active=false;paint()
   notify(e.name==='NotAllowedError'?'Tap Play again to start the song.':'Couldn’t play this track. Check the connection or try an MP3 or M4A file.')
  }
 }
 function select(row,start=true){
  if(track.id!==row.id){unload();track=row}
  if(start)return play()
  paint()
 }
 function toggle(){return active||pending?pause():play()}
 function skip(dir){
  const items=queue(),i=items.findIndex(r=>r.id===track.id)
  if(items.length===1&&url)audio.currentTime=0
  return select(items[(i+dir+items.length)%items.length])
 }
 audio.onended=()=>{
  if(!url||!audio.ended)return
  if(!repeat)return skip(1)
  audio.currentTime=0
  return play()
 }
 audio.onpause=()=>{
  if(!audio.paused||audio.ended||pending||!active)return
  active=false;paint()
 }
 audio.onplaying=()=>{
  if(url&&!audio.paused){active=true;pending=false;paint()}
 }
 audio.onerror=()=>{
  if(!url||pending||!audio.error)return
  unload();paint();notify('This audio file couldn’t be played.')
 }
 sound.onclick=toggle
 paint()
 return {audio,pause,toggle,skip,select,sync,reset,
  get current(){return track},get active(){return active},get pending(){return pending},
  get repeating(){return repeat},toggleRepeat(){repeat=!repeat;paint()},
  subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
 }
}
