import {tunes} from './player.js?v=1'
import {watchTogether} from './watch.js?v=1'

const glyphs={
 play:'M7 4v16l13-8Z',pause:'M6 5h3v14H6zM15 5h3v14h-3z',
 prev:'M6 5v14M18 5v14L8 12Z',next:'M18 5v14M6 5v14l10-7Z',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q3 4 0 8M19 5q5 7 0 14',
 silent:'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5',
 close:'M6 6l12 12M6 18 18 6',cc:'M2 5h20v14H2zM10 10H7v4h3m7-4h-3v4h3',
 full:'M9 4H4v5m11-5h5v5M9 20H4v-5m11 5h5v-5',
 shrink:'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
 replay:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 refresh:'M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6m6 5a9 9 0 0 1-16 4l-2-3m0 6v-6h6'
}
const icon=k=>'<svg class="cine-'+k+'" aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg>'
const count=n=>n+(n===1?' photo':' photos')
const playing=p=>p.active||p.pending
function label(b,k,text){
 b.innerHTML=icon(k)
 b.setAttribute('aria-label',text)
 b.title=text
}

export function sequence(rows,order){
 const result=[...rows]
 if(order==='reverse')result.reverse()
 if(order==='shuffle'){
  for(let i=result.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   const swap=result[i];result[i]=result[j];result[j]=swap
  }
 }
 return result
}

export function openCinema({win,pane,api,partner,shared=false,media,player,dock,open,esc,date}){
 const $=s=>pane.querySelector(s)
 let alive=true,request=0,film=null,choices=[],songs=[],selection,trackId,speed='7',order='oldest',captions=true,loop=false
 win.classList.add('photo-book','cinema')
 const collection=()=>choices[$('#cinemaPhotos').selectedIndex]?.rows||[]
 const watch=partner&&shared?watchTogether({win,pane,api,collection,
  prepare(){
   const ids=sequence(collection(),order).map(row=>row.id)
   return {ids,loop:loop&&ids.length>1,speed:Number(speed),song:trackId}
  },
  project(rows,reel,music,session){
   player.sync(music)
   const song=[...tunes,...music].find(t=>t.id===reel.song)
   film=project({pane,rows,speed:reel.speed,loop:reel.loop,captions,media,date,player,dock,song,session,
    done:()=>{film=null;session.leave();soundChoice()}})
   return film
  }
 }):null
 const option=(value,name)=>'<option value="'+esc(value)+'">'+esc(name)+'</option>'
 function ticket(){
  const choice=choices[$('#cinemaPhotos').selectedIndex]
  selection=choice.key
  const rows=choice.rows,n=rows.length
  $('#cinemaTitle').textContent=choice.name
  $('#cinemaCount').textContent=n?count(n)+'  ·  '+date(rows[0].date)+(rows[0].date===rows[n-1].date?'':' – '+date(rows[n-1].date)):'No photos yet'
  $('#cinemaHelp').hidden=!!n
  $('#cinemaHelp').textContent=!partner?'Shared photos will appear here.':
   selection==='favorites'?'Tap a heart in Photos or choose another collection.':
   selection.startsWith('album:')?'This album is no longer available. Choose another collection.':'Add a photograph in Photos to start your story.'
  $('#cinemaStart').disabled=!n
  $('#cinemaOrder').disabled=n<2
  $('#cinemaLoop').disabled=n<2
  watch?.draw()
 }
 function soundChoice(){
  if(!$('#cinemaSong'))return
  if(!songs.some(s=>s.id===trackId)&&trackId!=='silent')trackId=player.current.id
  $('#cinemaSong').value=trackId
  $('#cinemaWarning').hidden=!dock.linked
 }
 function lobby(){
  pane.innerHTML=`<div class="cinema-ticket">
    <div><small>Now showing</small><h2 id="cinemaTitle"></h2><span id="cinemaCount"></span></div>
    <div class="cinema-stub" aria-hidden="true"><span>Admit two</span><i>♥</i><b>OUR LOVE</b></div>
   </div>
   <div class="cinema-options">
    <label>Collection<select id="cinemaPhotos">${choices.map((c,i)=>option(i,c.label+' ('+c.rows.length+')')).join('')}</select></label>
    <label>Soundtrack<select id="cinemaSong">${option('silent','No music')}<optgroup label="Instrumentals">${tunes.map(t=>option(t.id,t.title)).join('')}</optgroup>${songs.length>tunes.length?'<optgroup label="Our songs">'+songs.slice(tunes.length).map(t=>option(t.id,t.title)).join('')+'</optgroup>':''}</select></label>
    <label>Photo order<select id="cinemaOrder"><option value="oldest">Oldest first</option><option value="reverse">Newest first</option><option value="shuffle">Shuffle</option></select></label>
    <label>Time per photo<select id="cinemaSpeed">${[4,7,12,20].map(n=>option(n,n+' seconds')).join('')}</select></label>
   </div>
   <div class="cinema-switches">
    <label><input type="checkbox" id="cinemaCC">Captions</label>
    <label><input type="checkbox" id="cinemaLoop">Loop</label>
    <button id="cinemaRefresh" class="plain">${icon('refresh')}Refresh</button>
   </div>
   <p id="cinemaWarning" hidden>Starting Cinema will close the linked music player.</p>
   <p id="cinemaHelp" role="status"></p>
   ${watch?`<div class="watch-bar">
    <div role="status"><strong id="watchLabel">Watch together</strong><span id="watchNote"></span></div>
    <button id="watchEnd" class="plain" hidden>End for both</button>
    <button id="watchStart" class="leaf" disabled>Connecting…</button>
   </div>`:''}
   <div class="cinema-actions">
    <button class="plain" id="cinemaBrowse">View photos</button>
    <button class="leaf solid" id="cinemaStart">${icon('play')}${watch?'Play solo':'Play slideshow'}</button>
   </div>`
  $('#cinemaPhotos').selectedIndex=choices.findIndex(c=>c.key===selection)
  $('#cinemaPhotos').onchange=ticket
  $('#cinemaSong').onchange=e=>trackId=e.target.value
  $('#cinemaSpeed').value=speed
  $('#cinemaSpeed').onchange=e=>speed=e.target.value
  $('#cinemaOrder').value=order
  $('#cinemaOrder').onchange=e=>order=e.target.value
  $('#cinemaCC').checked=captions
  $('#cinemaCC').onchange=e=>captions=e.target.checked
  $('#cinemaLoop').checked=loop
  $('#cinemaLoop').onchange=e=>loop=e.target.checked
  $('#cinemaRefresh').onclick=()=>refresh()
  $('#cinemaBrowse').onclick=()=>open('photo')
  $('#cinemaStart').onclick=()=>{
   const rows=choices[$('#cinemaPhotos').selectedIndex].rows
   if(!rows.length||film||!alive)return
   watch?.suspend()
   film=project({pane,rows:sequence(rows,order),speed:Number(speed),captions,loop:loop&&rows.length>1,
    media,date,player,dock,song:songs.find(t=>t.id===trackId),done:()=>{film=null;soundChoice();if(alive&&win.isConnected)watch?.resume()}})
  }
  ticket();soundChoice()
  if(win.isConnected)watch?.resume()
 }
 async function refresh(options={}){
  watch?.suspend()
  const ticket=++request
  pane.innerHTML='<p role="status">Getting your photos…</p>'
  try{
   const data=await api('list')
   if(!alive||request!==ticket)return
   const visible=data.filter(r=>partner||r.shared===true)
   const photos=visible.filter(r=>r.kind==='photo').sort((a,b)=>a.date.localeCompare(b.date)||String(a.updated).localeCompare(String(b.updated)))
   const music=visible.filter(r=>r.kind==='music'&&r.hasMedia)
   songs=[...tunes,...music]
   if(win.isConnected)player.sync(music)
   choices=[{key:'all',label:partner?'All photos':'Shared photos',name:partner?'Our story':'Shared moments',rows:photos}]
   if(partner){
    const hearts=photos.filter(r=>r.favorite)
    const albums=new Map()
    for(const r of photos)if(r.album){
     if(!albums.has(r.album))albums.set(r.album,[])
     albums.get(r.album).push(r)
    }
    choices.push({key:'favorites',label:'Favorites',name:'Our favorites',rows:hearts})
    for(const [name,rows] of albums)choices.push({key:'album:'+name,name,label:'Album · '+name,rows})
    if(options.album)selection='album:'+options.album
    else if(options.favorites||(!selection&&hearts.length))selection='favorites'
    if(selection?.startsWith('album:')&&!choices.some(c=>c.key===selection)){
     choices.push({key:selection,label:'Unavailable album',name:selection.slice(6),rows:[]})
    }
   }
   if(!choices.some(c=>c.key===selection))selection='all'
   lobby()
  }catch{
   if(!alive||request!==ticket)return
   pane.innerHTML='<p>Couldn’t open Cinema. Check your connection.</p><button class="leaf">Try again</button>'
   $('button').onclick=()=>refresh(options)
  }
 }
 function suspend(){film?.close();watch?.suspend()}
 return {start:refresh,suspend,
  resume(options={},stale){
   if(stale||options.album||options.favorites)return refresh(options)
   if(playing(player))trackId=player.current.id
   soundChoice();watch?.resume()
  },
  dispose(){alive=false;suspend();watch?.dispose();choices=[];songs=[];win.classList.remove('cinema','photo-book')}
 }
}

// A native modal keeps taps and keyboard focus inside the show, including on
// phones where browser fullscreen isn't available. The audio element stays put.
function project({pane,rows,speed,captions,loop,media,date,player,dock,song,done,session}){
 const screen=document.createElement('dialog')
 screen.className='cinema-screen'
 screen.setAttribute('aria-label','Our memory cinema')
 screen.innerHTML=`<div class="cine-stage"></div>
  <div class="cine-info"><small></small><h2></h2><p></p></div>
  <div class="cine-top">
   <button id="cineClose" autofocus></button><span aria-live="polite"></span>
   <button id="cineSound"></button><button id="cineCC"></button><button id="cineFull"></button>
  </div>
  <div class="cine-notice" role="status"></div>
  ${session?'<div class="cine-together" role="status"></div>':''}
  <div class="cine-transport">
   <button id="cinePrev"></button><button id="cinePlay"></button><button id="cineNext"></button>
  </div>
  <div class="cine-progress"><i></i></div>`
 pane.append(screen)
 const $=s=>screen.querySelector(s)
 const stage=$('.cine-stage'),info=$('.cine-info'),progress=$('.cine-progress i'),status=$('.cine-notice')
 const duration=speed*1000,cache=new Map(),before=!session&&playing(player)&&player.current.id===song?.id
 let closed=false,serial=0,index=0,ready=false,paused=false,ended=false,failed=false
 let remain=duration,since,clock,hide,loading,down,ownFull=false,frame=null
 let wantMusic=!!song,managed=!before,changedRepeat=false,starting=false
 let revision=0,online=true
 function soundState(){
  const on=session&&paused?wantMusic:playing(player)
  label($('#cineSound'),on?'sound':'silent',session?(on?'Mute on this device':'Enable music on this device'):(on?'Pause soundtrack':'Play soundtrack'))
  $('#cineSound').setAttribute('aria-pressed',String(on))
  $('#cineSound').hidden=!song
 }
 function startSound(){
  if(!song||!wantMusic||closed||starting)return
  if(session&&(!online||document.hidden))return
  if(playing(player)&&!managed)return
  if(playing(player)&&player.current.id===song.id)return
  managed=true
  if(!player.repeating){player.toggleRepeat();changedRepeat=true}
  starting=true
  Promise.resolve(player.select(song)).finally(()=>{
   starting=false
   if(!closed&&!paused&&wantMusic&&!playing(player)){
    wantMusic=false
    status.textContent='Tap the speaker to try the music again.'
    reveal()
   }else if(session&&!closed)alignSound()
  })
 }
 function alignSound(){
  if(!session||!song||!player.active||player.current.id!==song.id||paused||!online)return
  const audio=player.audio
  if(!Number.isFinite(audio.duration)||!audio.duration||audio.seeking)return
  const target=(session.current().position/1000)%audio.duration
  if(Math.abs(audio.currentTime-target)>.8){
   try{audio.currentTime=target}catch{/* Streaming audio may not yet be seekable. */}
  }
 }
 function offline(hidden=false){
  if(closed||!session)return
  online=false
  pause()
  $('.cine-together').textContent=hidden?'Catching up…':'Reconnecting…'
 }
 function sync(){
  if(closed||!session||document.hidden)return
  const head=session.current()
  const changed=!online||revision!==head.rev
  online=true;revision=head.rev
  const badge=$('.cine-together')
  const note=head.other?(head.running?'Watching together':head.ended?'Together':'Both here · Press play'):
   head.running?'Waiting for your partner':'Your partner can join from Cinema'
  if(badge.textContent!==note)badge.textContent=note
  const stopped=!head.running
  if(changed||stopped!==paused||head.ended!==ended){
   if(stopped&&playing(player)){starting=false;player.pause()}
   if(!stopped&&!failed)startSound()
  }
  if(head.index!==index||!serial){
   paused=stopped
   show(head.index)
   return
  }
  if(failed)return
  if(!ready){paused=stopped;return}
  const remaining=since==null?remain:remain-(performance.now()-since)
  if(changed||paused!==stopped||ended!==head.ended||Math.abs(remaining-head.remain)>180||(!stopped&&since==null)){
   freeze()
   paused=stopped;ended=head.ended;remain=head.remain
   progress.style.transform='scaleX('+(1-remain/duration)+')'
   if(ended)status.textContent='The end'
   else if(status.textContent==='The end')status.textContent=''
   controls()
   if(!paused){startSound();run()}
  }
  alignSound()
 }
 function setCC(){
  info.hidden=!captions
  $('#cineCC').setAttribute('aria-pressed',String(captions))
  label($('#cineCC'),'cc',captions?'Hide captions':'Show captions')
 }
 function fullscreen(){
  const full=!!document.fullscreenElement
  if(!full)ownFull=false
  label($('#cineFull'),full?'shrink':'full',full?'Exit full screen':'Full screen')
 }
 function reveal(){
  screen.classList.remove('quiet')
  clearTimeout(hide)
  if(!paused&&ready&&!ended)hide=setTimeout(()=>screen.classList.add('quiet'),3000)
 }
 function controls(){
  const last=index===rows.length-1
  $('#cinePrev').disabled=index===0&&!loop
  $('#cineNext').disabled=last&&!loop
  $('#cineNext').hidden=$('#cinePrev').hidden=rows.length===1
  label($('#cinePlay'),failed||ended?'replay':paused?'play':'pause',
   failed?'Retry photo':ended?'Replay slideshow':paused?(session?'Play together':'Resume slideshow'):'Pause slideshow')
  $('.cine-top span').textContent=(index+1)+' / '+rows.length
  if(session)soundState()
  screen.classList.toggle('finished',ended)
  if(paused||!screen.classList.contains('quiet'))reveal()
 }
 function freeze(){
  clearTimeout(clock)
  if(since!=null)remain=Math.max(0,remain-(performance.now()-since))
  since=null
  progress.style.transition='none'
  progress.style.transform='scaleX('+(1-remain/duration)+')'
 }
 function run(){
  if(!ready||paused||closed||ended)return
  since=performance.now()
  progress.getBoundingClientRect()
  progress.style.transition='transform '+remain+'ms linear'
  progress.style.transform='scaleX(1)'
  if(session){
   clock=setTimeout(sync,remain+5)
   return
  }
  clock=setTimeout(()=>{
   if(index+1<rows.length||loop)show((index+1)%rows.length)
   else{
    ended=true
    pause()
    status.textContent='The end'
   }
  },remain)
 }
 function pause(){
  freeze();paused=true
  if(managed&&playing(player)){starting=false;player.pause()}
  controls()
 }
 function toggle(){
  if(session){
   if(!online)return
   if(failed)return show(index)
   const head=session.current()
   if(!head.running)startSound()
   session.command(head.ended?0:head.position,!head.running)
   return
  }
  if(failed||ended){
   paused=false;startSound()
   return show(ended?0:index)
  }
  if(!paused)return pause()
  paused=false;startSound();run();controls()
 }
 // Bound the decoded images to the current and upcoming photo. A stale
 // request must never replace a newer slide or restart a closed show.
 function load(i){
  if(!cache.has(i)){
   const image=media(rows[i]).then(src=>new Promise((resolve,reject)=>{
    const img=document.createElement('img')
    img.alt=rows[i].title
    img.draggable=false
    img.onload=()=>resolve(img)
    img.onerror=()=>reject(Error('Image unavailable'))
    img.src=src
   }))
   cache.set(i,image)
   image.catch(()=>{if(cache.get(i)===image)cache.delete(i)})
  }
  return cache.get(i)
 }
 async function show(i){
  const token=++serial,row=rows[i],next=i+1<rows.length?i+1:loop?0:-1
  freeze();index=i;remain=duration;ready=ended=failed=false
  progress.style.transform='scaleX(0)'
  clearTimeout(loading)
  status.textContent=''
  loading=setTimeout(()=>{status.textContent='Loading photo…';reveal()},450)
  controls()
  for(const k of cache.keys())if(k!==i&&k!==next)cache.delete(k)
  try{
   const image=await load(i)
   if(closed||token!==serial)return
   clearTimeout(loading)
   const old=frame
   frame=document.createElement('div')
   frame.className='cine-frame'
   const glow=image.cloneNode()
   glow.alt='';glow.className='cine-glow'
   frame.append(glow,image)
   stage.append(frame)
   if(old){
    old.setAttribute('aria-hidden','true')
    setTimeout(()=>old.remove(),750)
   }
   $('.cine-info small').textContent=date(row.date)
   $('.cine-info h2').textContent=row.title
   $('.cine-info p').textContent=row.body||''
   info.scrollTop=0
   status.textContent=''
   ready=true
   if(session){
    if(online)sync()
    if(closed||serial!==token)return
    controls()
   }else{controls();run()}
   if(next>=0)load(next)
  }catch{
   if(closed||token!==serial)return
   clearTimeout(loading)
   failed=true;pause()
   status.textContent=rows.length>1?'Photo unavailable. Try again or move to another photo.':'Photo unavailable. Tap retry to load it again.'
  }
 }
 function turn(step){
  reveal()
  if((step<0?$('#cinePrev'):$('#cineNext')).disabled||rows.length===1)return
  const target=(index+step+rows.length)%rows.length
  if(session){
   if(online)session.command(target*duration,session.current().running)
  }else show(target)
 }
 function visible(){if(!session&&document.hidden&&!closed&&!paused)pause()}
 function close(){
  if(closed)return
  closed=true;serial++
  clearTimeout(hide);clearTimeout(clock);clearTimeout(loading);cache.clear();off()
  document.removeEventListener('visibilitychange',visible)
  document.removeEventListener('fullscreenchange',fullscreen)
  if(ownFull&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  if(managed&&playing(player))player.pause()
  if(changedRepeat&&player.repeating)player.toggleRepeat()
  if(screen.open)screen.close()
  screen.remove()
  done()
 }
 label($('#cineClose'),'close',session?'Leave shared show':'Back to cinema')
 label($('#cinePrev'),'prev','Previous photo')
 label($('#cineNext'),'next','Next photo')
 $('#cineClose').onclick=close
 $('#cinePrev').onclick=()=>turn(-1)
 $('#cineNext').onclick=()=>turn(1)
 $('#cinePlay').onclick=toggle
 $('#cineCC').onclick=()=>{captions=!captions;setCC();reveal()}
 $('#cineSound').onclick=()=>{
  if(session&&paused){
   wantMusic=!wantMusic
   soundState()
   reveal()
   return
  }
  managed=true;wantMusic=!playing(player)
  if(wantMusic)startSound()
  else{starting=false;player.pause()}
  reveal()
 }
 $('#cineFull').hidden=!document.fullscreenEnabled
 $('#cineFull').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else{
    await document.documentElement.requestFullscreen()
    ownFull=true
    if(closed&&document.fullscreenElement)await document.exitFullscreen()
   }
  }catch{status.textContent='Full screen is unavailable in this browser.'}
 }
 screen.oncancel=e=>{e.preventDefault();close()}
 screen.onclose=close
 screen.onkeydown=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey){
   if(e.key.toLowerCase()==='k')e.stopPropagation()
   return
  }
  if(e.key==='Tab'){reveal();return}
  const fn={Escape:close,ArrowLeft:()=>turn(-1),ArrowRight:()=>turn(1),' ':toggle}[e.key]
  if(fn){e.preventDefault();e.stopPropagation();fn()}
 }
 screen.onpointermove=e=>{if(e.pointerType==='mouse')reveal()}
 stage.onpointerdown=e=>{
  if(!e.isPrimary)return
  down=e;stage.setPointerCapture(e.pointerId)
 }
 stage.onpointercancel=()=>{down=null}
 stage.onpointerup=e=>{
  if(!down||down.pointerId!==e.pointerId)return
  const dx=e.clientX-down.clientX,dy=e.clientY-down.clientY
  down=null
  if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.4)turn(dx<0?1:-1)
  else if(Math.abs(dx)+Math.abs(dy)<12)reveal()
 }
 info.onpointerdown=()=>{if(!paused)toggle()}
 document.addEventListener('visibilitychange',visible)
 document.addEventListener('fullscreenchange',fullscreen)
 const off=player.subscribe(soundState)
 screen.showModal()
 if(dock.linked)dock.close()
 if((session||!song)&&playing(player))player.pause()
 fullscreen();soundState();setCC()
 if(session)sync()
 else{startSound();show(0)}
 return {close,sync,offline}
}
