// Everything on both screens is derived from one playback position and the
// server time when it changed. A slow image never advances the shared clock.
export function playhead(state,reel,now){
 const duration=reel.speed*1000,total=duration*reel.ids.length
 const elapsed=state.position+(state.running?Math.max(0,now-state.anchor):0)
 const position=reel.loop?elapsed%total:Math.min(total,elapsed)
 const ended=position>=total
 const index=ended?reel.ids.length-1:Math.floor(position/duration)
 return {index,position,ended,running:state.running&&!ended,remain:(index+1)*duration-position}
}

export function watchTogether({pane,win,api,prepare,project,collection}){
 const $=s=>pane.querySelector(s)
 let alive=true,active=false,version=0,timer,state,session,film,busy=false,sending=false
 let offset=0,best=Infinity,sample=0,message=''
 const visible=()=>alive&&active&&win.isConnected&&!document.hidden
 function schedule(ms=film?1050:5000){
  clearTimeout(timer)
  if(visible())timer=setTimeout(poll,ms)
 }
 function draw(){
  const bar=$('.watch-bar')
  if(!bar||!alive)return
  const joined=!!state?.room
  bar.classList.toggle('watch-live',joined)
  $('#watchLabel').textContent=joined?(state.other?'Your partner is here':'Your shared slideshow'):'A screening for two'
  $('#watchNote').textContent=message||(joined?
   state.count+' '+(state.count===1?'photo':'photos')+' · Join at the current moment.':
   'Your show starts paused. Your partner can join from Cinema.')
  const button=$('#watchStart')
  button.textContent=busy?'Connecting…':!state?'Try again':joined?'Join':'Watch together'
  button.disabled=busy||(!joined&&!!state&&!collection().length)
  $('#watchEnd').hidden=!joined
  $('#watchEnd').disabled=busy
 }
 async function call(command,v){
  const start=performance.now()
  let timeout
  try{
   const result=await Promise.race([api('watch',{command}),
    new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Timeout')),9000)})])
   if(v!==version||!alive)return null
   const end=performance.now(),delay=end-start
   // Use the lowest-latency sample in a short window, not the phone's date.
   if(delay<best||end-sample>30000){
    best=delay;sample=end;offset=result.now-(start+end)/2
   }
   return result
  }finally{clearTimeout(timeout)}
 }
 function update(r){
  state=r
  if(!film){draw();return}
  if(r.room!==session.room){
   message='The shared show ended.'
   film.close()
   return
  }
  film.sync()
 }
 async function poll(){
  if(!visible()||busy||sending)return
  const v=version
  try{
   const r=await call(session?{action:'pulse',room:session.room}:{action:'check'},v)
   if(!r)return
   message=''
   update(r)
  }catch{
   if(version!==v)return
   message='Connection lost. Retrying…'
   if(film)film.offline()
   else draw()
  }finally{if(version===v)schedule()}
 }
 async function command(position,running){
  if(!film||sending||!visible())return
  const v=++version
  clearTimeout(timer);sending=true
  try{
   const r=await call({action:'set',room:session.room,rev:state.rev,position:Math.round(position),running},v)
   if(r)update(r)
  }catch{if(version===v)film?.offline()}
  finally{if(version===v){sending=false;schedule()}}
 }
 function leave(){
  const room=session?.room
  version++;film=null;session=null;busy=sending=false
  if(room&&room===state?.room)api('watch',{command:{action:'leave',room}}).catch(()=>{})
  if(active){draw();schedule(900)}
 }
 async function act(end=false){
  if(!visible()||busy||film)return
  if(!state){poll();return}
  if(end&&!confirm('End this slideshow for both of you?'))return
  const v=++version
  clearTimeout(timer);busy=true;message='';draw()
  try{
   const action=end?'end':state.room?'join':'start'
   const cmd={action,room:state.room}
   if(action==='start')cmd.reel=prepare()
   const r=await call(cmd,v)
   if(!r)return
   state=r
   if(!r.accepted){message='The room changed. Check the new selection.';return}
   if(end){message='The shared show ended.';return}
   if(!visible())return
   const data=await api('list')
   if(v!==version||!visible())return
   const photos=new Map(data.filter(row=>row.kind==='photo').map(row=>[row.id,row]))
   const rows=r.reel.ids.map(id=>photos.get(id))
   if(rows.some(row=>!row)){
    message='A photo is missing. End this show and start a new one.'
    return
   }
   session={room:r.room,reel:r.reel,command,leave,
    current:()=>({...playhead(state,r.reel,performance.now()+offset),other:state.other,rev:state.rev})}
   film=project(rows,r.reel,data.filter(row=>row.kind==='music'&&row.hasMedia),session)
  }catch{
   if(version===v){
    session=null
    message='Couldn’t connect. Refresh Cinema and try again.'
   }
  }finally{
   if(version===v){busy=false;draw();schedule(film?250:5000)}
  }
 }
 function visibility(){
  if(!active)return
  if(document.hidden){
   clearTimeout(timer)
   film?.offline(true)
  }else{
   best=Infinity
   if(!busy&&!sending)poll()
  }
 }
 function resume(){
  if(!alive||!$('.watch-bar'))return
  active=true;best=Infinity
  $('#watchStart').onclick=()=>act()
  $('#watchEnd').onclick=()=>act(true)
  draw();poll()
 }
 function suspend(){
  active=false;version++;clearTimeout(timer);busy=sending=false
  film?.close()
 }
 document.addEventListener('visibilitychange',visibility)
 return {resume,suspend,draw,dispose(){
  alive=false;suspend()
  document.removeEventListener('visibilitychange',visibility)
 }}
}
