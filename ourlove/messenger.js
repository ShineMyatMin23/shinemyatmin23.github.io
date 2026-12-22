const icons={
 heart:'M12 21C9 18 2 14 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 6-7 10-10 13Z',
 mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0ZM5 11v1a7 7 0 1 0 14 0v-1M12 19v3M9 22h6',
 attach:'M21 11l-9 9a6 6 0 0 1-9-8L13 2a4 4 0 0 1 6 6L9 18a2 2 0 0 1-3-3l9-9',
 send:'M21 3 3 10l8 3 3 8ZM11 13 21 3',
 play:'M7 4v16l13-8Z',stop:'M6 6h12v12H6Z',close:'M6 6l12 12M18 6 6 18',
 smile:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 14q4 5 8 0M9 9v1m6-1v1',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3'
}
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>'
const faces={heart:'❤️',laugh:'😂',hug:'🤗',kiss:'😘',tear:'🥹'}
const button=(id,k,name)=>'<button type="button" id="'+id+'" aria-label="'+name+'" title="'+name+'">'+svg(k)+'</button>'

// Desktop polling only requests counters. The conversation itself is loaded
// inside the partner's tab and is discarded on close or sign-out.
export function createInbox({api,open}){
 const link=document.querySelector('#messages'),badge=link.querySelector('b'),heart=document.querySelector('#heartAlert')
 let enabled=false,reading=false,timer,hide,epoch=0,lastHeart=0
 link.onclick=heart.onclick=open
 function paint({unread,heart:seq}){
  if(!enabled)return
  badge.hidden=!unread
  badge.textContent=unread?String(Math.min(unread,99))+(unread>99?'+':''):''
  link.title=unread?unread+' unread · Messages':'Messages'
  link.setAttribute('aria-label',unread?'Messages, '+unread+' unread':'Messages')
  document.body.classList.toggle('chat-unread',!!unread)
  if(!seq||reading)heart.hidden=true
  if(seq>lastHeart&&!reading&&!document.hidden&&!document.body.classList.contains('folder-open')){
   lastHeart=seq
   heart.hidden=false
   clearTimeout(hide);hide=setTimeout(()=>heart.hidden=true,10000)
  }
 }
 async function check(){
  clearTimeout(timer)
  if(!enabled||reading||document.hidden)return
  const ticket=++epoch
  try{
   const info=await api('chat',{command:{action:'inbox'}})
   if(ticket===epoch)paint(info)
  }catch{/* Keep the last known count while offline. */}
  if(ticket===epoch)timer=setTimeout(check,7500)
 }
 function stop(){
  epoch++;enabled=false;reading=false;lastHeart=0
  clearTimeout(timer);clearTimeout(hide)
  heart.hidden=link.hidden=badge.hidden=true;badge.textContent=''
  link.title='Messages';link.setAttribute('aria-label','Messages')
  document.body.classList.remove('chat-unread')
 }
 document.addEventListener('visibilitychange',check)
 return {start(){stop();enabled=true;link.hidden=false;check()},stop,paint,
  reading(value){
   epoch++;clearTimeout(timer);reading=value
   if(value)heart.hidden=true
   else if(enabled)timer=setTimeout(check,500)
  }}
}

export function openMessages({pane,win,slot,api,inbox,stopSound}){
 if(!slot)throw Error('Partner sign in required.')
 win.classList.add('photo-book','messenger')
 pane.innerHTML=`<div class="chat-banner">
   <div>${svg('lock')} Just the two of us</div>
   <button id="chatHeart">${svg('heart')}Thinking of you</button>
  </div>
  <section class="chat-log" aria-label="Conversation" tabindex="0">
   <button class="plain" id="chatOlder" hidden>Earlier messages</button>
   <div id="chatEmpty"><img src="posy.webp" alt=""><h2>Just us</h2><span>Opening messages…</span></div>
   <div id="chatRows"></div>
  </section>
  <div class="chat-compose">
   <button id="chatLatest" hidden>New messages ↓</button>
   <div class="chat-draft" hidden><audio controls preload="metadata" aria-label="Voice message preview"></audio>${button('chatDiscard','close','Remove voice clip')}</div>
   <div class="chat-entry">
    ${button('chatMic','mic','Record voice message')}
    ${button('chatAttach','attach','Attach audio')}
    <input id="chatFile" hidden type="file" accept="audio/*,.m4a,.mp3,.aac,.wav,.webm,.ogg">
    <textarea id="chatInput" rows="1" maxlength="4000" aria-label="Message" placeholder="Write a message…" dir="auto"></textarea>
    ${button('chatSend','send','Send message')}
   </div>
   <div class="chat-foot"><small id="chatHint" role="status"></small><button id="chatRefresh">Refresh</button></div>
  </div>`
 const $=s=>pane.querySelector(s),log=$('.chat-log'),root=$('#chatRows'),empty=$('#chatEmpty')
 const input=$('#chatInput'),send=$('#chatSend'),mic=$('#chatMic'),heart=$('#chatHeart'),hint=$('#chatHint')
 const file=$('#chatFile'),preview=$('.chat-draft audio'),older=$('#chatOlder'),latest=$('#chatLatest')
 const records=new Map(),close=win.querySelector('#close')
 const current=()=>alive&&active&&!document.hidden&&win.isConnected
 const nearEnd=()=>log.scrollHeight-log.clientHeight-log.scrollTop<52
 const chat=(command,media)=>api('chat',{command,media,slot})
 let alive=true,active=false,busy=false,version='',epoch=0,timer,seen=0,otherSeen=0,last=0,reading=0
 let clip=null,previewURL='',pending=null,heartNonce=null,recorder,stream,waitMic=false,tick,recordId=0
 let palette=null,readingAudio=0
 const stamp=new Intl.DateTimeFormat(undefined,{hour:'numeric',minute:'2-digit'})
 const day=new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'})
 function notice(text=''){
  if(!recorder&&!waitMic)hint.textContent=text
 }
 function controls(){
  const capturing=!!recorder||waitMic
  send.disabled=busy||capturing||(!clip&&!input.value.trim())
  mic.disabled=busy||waitMic||!!clip
  $('#chatAttach').disabled=busy||capturing||!!clip
  heart.disabled=busy||capturing
  $('#chatDiscard').disabled=busy
  input.readOnly=busy
  close.disabled=busy
 }
 function silence(except){
  for(const a of pane.querySelectorAll('audio'))if(a!==except)a.pause()
  stopSound()
 }
 function bottom(){log.scrollTop=log.scrollHeight;latest.hidden=true;mark()}
 async function mark(){
  if(!current()||!nearEnd()||!last||last<=seen||reading)return
  const through=reading=last
  try{
   const r=await chat({action:'read',through})
   if(!alive)return
   seen=Math.max(seen,r.seen)
   if(current()&&through===last)inbox.paint(r)
  }catch{/* The next refresh retries an unacknowledged read. */}
  finally{reading=0}
 }
 function receipt(){
  const mine=root.querySelectorAll('.chat-me')
  const tail=mine[mine.length-1]
  for(const el of root.querySelectorAll('.chat-seen'))if(el.parentElement!==tail)el.remove()
  if(!tail)return
  let el=tail.querySelector('.chat-seen')
  if(!el){el=document.createElement('small');el.className='chat-seen';tail.append(el)}
  el.textContent=Number(tail.dataset.seq)<=otherSeen?'Seen':'Sent'
 }
 function reactions(rec){
  const {node,row}=rec
  const target=node.querySelector('.chat-faces')
  target.replaceChildren()
  for(const [key,face] of Object.entries(faces)){
   const actors=Object.keys(row.reactions||{}).filter(id=>row.reactions[id]===key)
   if(!actors.length)continue
   const mine=actors.includes(String(slot))
   const b=document.createElement('button')
   b.textContent=face+(actors.length===2?' 2':'')
   b.title=(actors.length===2?'Both of you':mine?'You':'Your partner')+' · '+key
   b.setAttribute('aria-label',b.title)
   b.setAttribute('aria-pressed',String(mine))
   b.onclick=()=>react(rec,mine?null:key)
   target.append(b)
  }
 }
 function hidePalette(){palette?.remove();palette=null}
 function choose(rec){
  const {node,row}=rec
  const same=palette?.parentElement===node
  hidePalette()
  if(same)return
  palette=document.createElement('div')
  palette.className='chat-palette'
  for(const [key,face] of Object.entries(faces)){
   const b=document.createElement('button'),selected=row.reactions?.[slot]===key
   b.textContent=face;b.title=key
   b.setAttribute('aria-label',(selected?'Remove ':'React with ')+key)
   b.setAttribute('aria-pressed',String(selected))
   b.onclick=()=>react(rec,selected?null:key)
   palette.append(b)
  }
  node.append(palette)
  palette.scrollIntoView?.({block:'nearest'})
 }
 async function listen(node,row){
  const btn=node.querySelector('.chat-listen')
  btn.disabled=true;btn.textContent='Loading…'
  const ticket=++readingAudio
  try{
   const src=await api('chatAudio',{id:row.clip})
   if(!current()||ticket!==readingAudio||!root.contains(node))return
   const audio=document.createElement('audio')
   audio.setAttribute('aria-label','Voice message')
   audio.controls=true;audio.src=src
   audio.onplay=()=>silence(audio)
   audio.onerror=()=>{audio.replaceWith(btn);notice('Couldn’t play this voice message.')}
   btn.replaceWith(audio)
   await audio.play().catch(()=>notice('Tap play on the voice message.'))
  }catch{if(current())notice('Couldn’t load this clip. Tap to retry.')}
  finally{btn.disabled=false;btn.innerHTML=svg('play')+'Voice message'}
 }
 function make(row){
  const node=document.createElement('article'),mine=row.author===slot
  const sent=new Date(row.sent)
  node.dataset.seq=row.seq
  node.className='chat-line '+(mine?'chat-me':'chat-them')
  node.innerHTML=`<div class="chat-day"></div><div class="chat-pair">
    <div class="chat-bubble">
     ${row.kind==='heart'?'<div class="chat-kiss"><i aria-hidden="true">♥</i>Thinking of you</div>':''}
     ${row.kind==='voice'?'<button class="chat-listen">'+svg('play')+'Voice message</button>':''}
     ${row.body?'<div class="chat-body" dir="auto"></div>':''}
     <time></time>
    </div>
    <button class="chat-react" aria-label="React to message" title="React">${svg('smile')}</button>
   </div><div class="chat-faces"></div>`
  if(row.body)node.querySelector('.chat-body').textContent=row.body
  node.querySelector('time').textContent=stamp.format(sent)
  node.querySelector('time').dateTime=row.sent
  node.querySelector('time').setAttribute('aria-label',(mine?'You':'Your partner')+' at '+stamp.format(sent))
  const rec={node,row,date:day.format(sent)}
  node.querySelector('.chat-react').onclick=()=>choose(rec)
  if(row.kind==='voice')node.querySelector('.chat-listen').onclick=()=>listen(node,row)
  reactions(rec)
  records.set(row.seq,rec)
  return rec
 }
 function merge(data,mode='poll'){
  const rows=data.rows,back=mode==='older'
  const follow=nearEnd()||!last||mode==='sent',oldHeight=log.scrollHeight,oldTop=log.scrollTop
  seen=Math.max(seen,data.seen);otherSeen=Math.max(otherSeen,data.otherSeen)
  if(current())inbox.paint(data)
  if(rows){
   if(!back)version=data.version
   if(!last||back)older.hidden=rows.length<40
   if(!back&&last&&rows.length===40&&rows[0].seq>last){
    hidePalette();root.replaceChildren();records.clear();older.hidden=false
   }
   const fragment=document.createDocumentFragment()
   for(const row of rows){
    const prior=records.get(row.seq)
    if(prior){
     prior.row=row;reactions(prior)
    }else fragment.append(make(row).node)
    last=Math.max(last,row.seq)
   }
   if(back)root.prepend(fragment)
   else root.append(fragment)
   let previous=''
   for(const el of root.children){
    const date=records.get(Number(el.dataset.seq)).date
    const heading=el.querySelector('.chat-day')
    heading.hidden=previous===date
    if(!heading.hidden)heading.textContent=date
    previous=date
   }
   empty.hidden=!!records.size
   empty.querySelector('span').textContent='Write the first message or send a little heart.'
  }
  receipt()
  if(!current())return
  if(back)log.scrollTop=oldTop+log.scrollHeight-oldHeight
  else if(follow)bottom()
  else if(data.unread)latest.hidden=false
 }

 function schedule(){
  clearTimeout(timer)
  if(current()&&!busy)timer=setTimeout(()=>refresh(),3200)
 }
 async function refresh(back=false,force=false){
  if(!current()||busy)return
  clearTimeout(timer)
  const ticket=++epoch
  const before=back?Number(root.firstElementChild?.dataset.seq):undefined
  older.disabled=true
  try{
   const data=await chat({action:'thread',before,known:force||back?undefined:version})
   if(ticket!==epoch||!current())return
   if(hint.dataset.retry){delete hint.dataset.retry;notice()}
   merge(data,back?'older':'poll')
  }catch{
   if(current()&&ticket===epoch){
    hint.dataset.retry='1'
    notice('Reconnecting… Tap Refresh to try now.')
    if(!last)empty.querySelector('span').textContent='Waiting for a connection…'
   }
  }finally{
   if(ticket===epoch){older.disabled=false;schedule()}
  }
 }
 async function write(fn){
  if(!current()||busy)return
  busy=true;epoch++;clearTimeout(timer);older.disabled=true
  delete hint.dataset.retry;controls();hidePalette()
  try{await fn()}
  catch{if(alive)notice('Couldn’t confirm. Check your connection and try again.')}
  finally{busy=false;older.disabled=false;controls();schedule()}
 }
 function react(rec,choice){
  return write(async()=>{
   const data=await chat({action:'react',seq:rec.row.seq,reaction:choice})
   if(!alive)return
   if(!data.rows.some(r=>r.seq===rec.row.seq)){
    rec.row.reactions={...rec.row.reactions,[slot]:choice}
    reactions(rec)
   }
   merge(data)
  })
 }
 function discard(){
  preview.pause();preview.removeAttribute('src')
  if(previewURL)URL.revokeObjectURL(previewURL)
  previewURL='';clip=null;pending=null;file.value=''
  $('.chat-draft').hidden=true
  input.placeholder='Write a message…'
  notice();controls()
 }
 function attach(blob){
  if(!blob?.size||blob.size>16000000||!blob.type.startsWith('audio/')){
   file.value='';notice('Choose an audio file up to 16 MB.');return
  }
  discard()
  clip=blob
  previewURL=URL.createObjectURL(blob);preview.src=previewURL
  $('.chat-draft').hidden=false
  input.placeholder='Add a caption…'
  notice('Listen first, then tap Send.');controls()
 }
 function resize(){
  input.style.height='auto'
  input.style.height=Math.min(106,Math.max(42,input.scrollHeight))+'px'
 }
 function submit(isHeart=false){
  if(waitMic||recorder)return
  const body=isHeart?'':input.value.trim()
  if(!isHeart&&!body&&!clip)return
  return write(async()=>{
   const kind=isHeart?'heart':clip?'voice':'text'
   const nonce=isHeart?(heartNonce??=crypto.randomUUID()):(pending??=crypto.randomUUID())
   if(!isHeart)preview.pause()
   notice('Sending…')
   const data=await chat({action:'send',kind,body,nonce},isHeart?null:clip)
   if(!alive)return
   if(isHeart)heartNonce=null
   else{
    input.value='';discard();resize()
   }
   merge(data,'sent')
   notice(isHeart?'Heart sent ♥':'')
  })
 }
 function resetMic(){
  clearInterval(tick)
  stream?.getTracks().forEach(t=>t.stop())
  stream=null;recorder=null;waitMic=false
  mic.classList.remove('on-air')
  mic.setAttribute('aria-label','Record voice message');mic.title='Record voice message'
  mic.innerHTML=svg('mic')
  controls()
 }
 function finish(){
  if(recorder?.state==='recording'){
   mic.disabled=true;clearInterval(tick)
   recorder.stop()
   stream?.getTracks().forEach(t=>t.stop())
  }
 }
 async function capture(){
  if(recorder)return finish()
  if(!current()||busy||waitMic||clip)return
  if(!window.navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
   notice('Recording unavailable. Attach an audio file instead.');return
  }
  const token=++recordId
  silence();waitMic=true;controls();hint.textContent='Waiting for microphone access…'
  try{
   const source=await window.navigator.mediaDevices.getUserMedia({audio:true})
   if(!current()||token!==recordId){source.getTracks().forEach(t=>t.stop());return}
   stream=source
   const mime=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(t=>window.MediaRecorder.isTypeSupported?.(t))
   const rec=new window.MediaRecorder(source,mime?{mimeType:mime}:undefined)
   const chunks=[]
   recorder=rec;waitMic=false
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   rec.onstop=()=>{
    if(!alive||token!==recordId||recorder!==rec)return
    const type=(rec.mimeType||chunks[0]?.type||'').split(';')[0]
    resetMic();attach(new Blob(chunks,{type}))
   }
   rec.onerror=()=>{if(alive&&token===recordId){resetMic();notice('Recording failed. Please try again.')}}
   rec.start()
   const started=Date.now()
   const display=()=>{
    const secs=Math.floor((Date.now()-started)/1000)
    hint.textContent='Recording · '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')+' / 1:30 · Tap Stop'
    if(secs>=90)finish()
   }
   mic.classList.add('on-air');mic.innerHTML=svg('stop')
   mic.setAttribute('aria-label','Stop recording');mic.title='Stop recording'
   controls();display();tick=setInterval(display,250)
  }catch{
   if(!alive||token!==recordId)return
   resetMic();notice('Allow microphone access or attach an audio file.')
  }
 }
 function pauseCapture(){
  if(waitMic){
   recordId++;resetMic();notice()
  }else finish()
  for(const a of pane.querySelectorAll('audio'))a.pause()
 }
 // iOS can pan the page or shrink just the visual viewport for the keyboard.
 // Limit the overlay to the visible area without resizing other open folders.
 const viewport=window.visualViewport
 let fitted=null
 function clearFit(){
  if(!fitted)return
  fitted.style.removeProperty('--chat-top')
  fitted.style.removeProperty('--chat-bottom')
  fitted.classList.remove('chat-keyboard')
  fitted=null
 }
 function fit(){
  const surface=win.parentElement
  if(!current()||surface?.id!=='surface'||!viewport||viewport.scale>1.05||
     window.innerHeight-viewport.height<100){clearFit();return}
  const follow=nearEnd()
  fitted=surface
  const top=Math.max(0,viewport.offsetTop)
  surface.style.setProperty('--chat-top',top+'px')
  surface.style.setProperty('--chat-bottom',Math.max(0,window.innerHeight-viewport.height-top)+'px')
  surface.classList.add('chat-keyboard')
  if(follow)log.scrollTop=log.scrollHeight
 }
 function visibility(){
  if(!active)return
  if(document.hidden){clearTimeout(timer);pauseCapture()}
  else {fit();refresh()}
 }
 function start(){
  active=true;inbox.reading(true);resize();controls()
  viewport?.addEventListener('resize',fit)
  viewport?.addEventListener('scroll',fit)
  fit()
  return refresh()
 }
 function suspend(){
  if(!active)return
  active=false;epoch++;readingAudio++
  viewport?.removeEventListener('resize',fit)
  viewport?.removeEventListener('scroll',fit)
  clearFit()
  hidePalette();pauseCapture();clearTimeout(timer)
  inbox.reading(false)
 }
 function dispose(){
  alive=false;suspend();recordId++
  document.removeEventListener('visibilitychange',visibility)
  resetMic();discard();records.clear();root.replaceChildren()
  win.classList.remove('messenger')
 }
 older.onclick=()=>refresh(true)
 latest.onclick=bottom
 log.onscroll=()=>{if(nearEnd()){latest.hidden=true;mark()}}
 $('#chatRefresh').onclick=()=>refresh(false,true)
 send.onclick=()=>submit()
 heart.onclick=()=>submit(true)
 mic.onclick=capture
 $('#chatAttach').onclick=()=>file.click()
 file.onchange=()=>{if(file.files[0])attach(file.files[0])}
 $('#chatDiscard').onclick=discard
 preview.onplay=()=>silence(preview)
 input.oninput=()=>{pending=null;resize();controls()}
 input.onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey&&(e.ctrlKey||e.metaKey||!window.matchMedia?.('(pointer: coarse)').matches)){
   e.preventDefault();submit()
  }
 }
 pane.onkeydown=e=>{
  if(e.key==='Escape'&&palette){e.preventDefault();e.stopPropagation();hidePalette()}
 }
 pane.onpointerdown=e=>{if(!e.target.closest('.chat-react,.chat-palette'))hidePalette()}
 document.addEventListener('visibilitychange',visibility)
 controls()
 return {start,resume:start,suspend,dispose,hasDraft:()=>!!(clip||recorder||input.value.trim())}
}
