import {play,stopSound} from './art.js?v=9'
import {openComputer} from './computer.js?v=9'
import {apps,icon} from './icons.js?v=9'
import {api,cloud} from './store.js?v=5'
import {photo,dataURL,embed,musicLink} from './media.js'
import {drawMap} from './world.js?v=2'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const win=$('#win'),pane=$('#pane'),toast=$('#toast')
const demo=!!document.querySelector('meta[name=demo]')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const date=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
let user={slot:0},items=[],timer,gameTimer,recorder,screen=0
const notify=error=>{
 const msg=error?.message||String(error)
 toast.textContent=msg
 clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',4200)
}
const run=fn=>async e=>{try{await fn(e)}catch(err){notify(err)}}
function on(s,fn){const el=$(s);if(el)el.onclick=run(fn)}
function cleanup(){
 clearInterval(gameTimer);screen++
 if(recorder){recorder.onstop=null;recorder.stream.getTracks().forEach(t=>t.stop());recorder=null}
 toast.textContent=''
}
function show(title,html,small=false){
 cleanup()
 $('.bar strong').textContent=title
 pane.innerHTML=html;win.classList.toggle('small',small)
 win.append(toast)
 if(!win.open)win.showModal()
 win.scrollTop=0
}
win.onclose=()=>{if(!win.open){cleanup();document.body.append(toast);pane.replaceChildren()}}
$('#close').onclick=()=>win.close()
function stage(id){
 if(win.open)win.close()
 document.body.dataset.scene=id
 for(const main of all('main'))main.hidden=main.id!==id
 window.scrollTo(0,0)
}
function formSubmit(fn){
 const form=$('form')
 form.onsubmit=run(async e=>{
  e.preventDefault()
  const button=form.querySelector('[type=submit]')
  if(button.disabled)return
  button.disabled=true
  try{await fn(Object.fromEntries(new FormData(form)))}finally{button.disabled=false}
 })
}
function login(setup=false,partner=false){
 show(partner?'Second partner':setup?'Set up our space':'Partner sign in',
 '<p class="fine">'+(partner?'Your partner can set a separate password on this PC. Both accounts can edit all memories.':setup?'Create the first account on this PC. You can add the second account from the desktop.':cloud?'For the two invited partners.':'Use your account on this PC.')+'</p>'+
 '<form><label>Email<input name="email" type="email" required autocomplete="username"></label><label>Password<input name="password" type="password" required minlength="10" maxlength="256" autocomplete="'+(setup?'new':'current')+'-password" placeholder="At least 10 characters"></label><button type="submit" class="btn primary">'+(setup?'Create account':'Sign in')+'</button></form>',true)
 formSubmit(async fields=>{
  user=await api(setup?'setup':'login',fields)
  if(partner){win.close();identity();setTimeout(()=>notify('Second account added.'),100)}
  else boot()
 })
}
function cloudLogin(first=false,email=''){
 const submit=first?'Set password and sign in':'Sign in'
 show(first?'Set up your account':'Partner sign in',
  '<p class="fine">'+(first?'Use the one-time code for your own email. You will only need your password next time.':'For the two of you. Your memories stay private until you choose to share them.')+'</p>'+
  '<form id="access"><label>Email<input name="email" type="email" required autocomplete="username" autocapitalize="none" maxlength="254" value="'+esc(email)+'"></label>'+
  (first?'<label>Setup code<input name="code" required autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Paste your one-time code"></label>':'')+
  '<label>'+(first?'Choose a password':'Password')+'<input name="password" type="password" required minlength="12" maxlength="72" autocomplete="'+(first?'new':'current')+'-password" placeholder="At least 12 characters"></label>'+
  (first?'<label>Confirm password<input name="confirm" type="password" required autocomplete="new-password"></label>':'')+
  '<p id="feedback" role="alert" hidden></p><button type="submit" class="btn primary">'+submit+'</button></form>'+
  '<button class="link" id="switchLogin">'+(first?'Already set up? Sign in':'First time? Set up your account')+'</button>',true)
 const form=$('#access'),feedback=$('#feedback'),toggle=$('#switchLogin'),submitter=form.querySelector('[type=submit]')
 toggle.onclick=()=>cloudLogin(!first,form.elements.email.value)
 formSubmit(async fields=>{
  feedback.hidden=true
  try{
   const data={email:fields.email.trim().toLowerCase(),password:fields.password}
   if(first){
    if(fields.password!==fields.confirm)throw Error('The two passwords do not match.')
    if(new TextEncoder().encode(fields.password).length>72)throw Error('Please choose a shorter password.')
    data.code=fields.code.replace(/\s/g,'').toLowerCase()
    if(!/^[a-f0-9]{32}$/.test(data.code))throw Error('Paste all 32 characters of your private setup code.')
   }
   toggle.disabled=true;submitter.textContent=first?'Setting up…':'Signing in…'
   const account=await api(first?'activate':'login',data)
   if(!win.open||!form.isConnected){await api('logout');return}
   user=account;boot()
  }catch(e){
   feedback.textContent=e.message||'Please try again.'
   feedback.hidden=false
  }finally{toggle.disabled=false;submitter.textContent=submit}
 })
}
on('#signin',async()=>{
 if(demo){user={slot:1,count:2};return boot()}
 if(cloud)return cloudLogin()
 if(!['localhost','127.0.0.1'].includes(location.hostname)){
  show('Partner sign in','<p>Please open the main Our Love site to sign in.</p>',true)
  return
 }
 user=await api('status')
 if(user.slot)return boot()
 login(user.count===0)
})
on('#visit',async()=>{
 await api('logout')
 user={slot:0};boot()
})
function home(){
 note.hidden=true;firstMemory=null;note.querySelector('button').textContent='';note.querySelector('button').removeAttribute('title')
 user={slot:0};items=[];stopSound();$('#track').removeAttribute('src');$('#track').load();stage('home')
}
async function leave(){
 await api('logout');home()
}
on('.back',leave);on('#homeBtn',leave)
function boot(){
 stage('boot')
 openComputer(!!user.slot,()=>{
  identity()
  stage('desk')
  refreshKeepsake()
 })
}
function identity(){
 const id=$('#identity')
 id.innerHTML=user.slot?'Partner '+user.slot:'Guest · read only'
 if(demo)id.textContent=user.slot?'Demo · temporary':'Demo · guest'
 if(user.slot===1&&user.count===1&&!cloud){
  id.innerHTML='<button class="link" id="addPartner">+ Partner</button>';on('#addPartner',()=>login(true,true))
 }
 $('#homeBtn').lastChild.textContent=user.slot?' Sign out':' Home'
}
function clock(){$('time').textContent=new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}
clock();setInterval(clock,20000)
$('.icons').innerHTML=Object.keys(apps).map(k=>'<button data-k="'+k+'">'+icon(k)+'<span>'+apps[k]+'</span></button>').join('')
for(const btn of all('[data-k]'))btn.onclick=run(()=>folder(btn.dataset.k))

// One private Timeline milestone drives the optional counter on both partners' devices.
// Its fixed ID lets the existing version check protect concurrent edits.
const firstDay='15ab2474-8d35-4112-9c26-2565a63af913'
const note=$('.keepsake')
const messages=[
 'I still get excited when your name lights up my phone.',
 'I love the way you make an ordinary day feel special.',
 'If I could be anywhere right now, I’d be next to you.',
 'Keep a little of today for us.',
 'My favorite sound is you laughing.',
 'I’d pick you in every lifetime.',
 'One day we’ll look back at all these little moments.',
 'I want a hundred more slow mornings with you.',
 'You’re the first person I want to tell.',
 'Here’s a tiny kiss for the next time you miss me.',
 'My favorite plans are the ones with you.',
 'There’s a place for you in every daydream of mine.',
 'I love you on the quiet days, too.',
 'I can’t wait for our next hello.'
]
let firstMemory=null,refreshId=0
function paintKeepsake(){
 if(!user.slot||note.hidden)return
 const now=new Date()
 const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)
 note.querySelector('span').textContent=messages[day%messages.length]
 const since=firstMemory?.date
 const start=since?new Date(since+'T00:00:00'):null
 const minutes=start&&Math.floor((now-start)/60000)
 const output=note.querySelector('button')
 output.textContent=!since?'Set our date':minutes<0?'Our day · '+date(since):
  Math.floor(minutes/1440)+'d '+Math.floor(minutes/60)%24+'h '+minutes%60+'m together'
 output.title=since?'Together since '+date(since)+' · Open timeline':'Set the day we got together'
}
async function refreshKeepsake(){
 const partner=user,request=++refreshId
 if(!partner.slot)return
 try{
  const memory=cloud?await api('milestone',{id:firstDay}):
   (await api('list')).find(r=>r.id===firstDay&&r.kind==='timeline')
  if(request!==refreshId||user!==partner||$('#desk').hidden)return
  firstMemory=memory
  note.hidden=false
  paintKeepsake()
 }catch{/* A network interruption must not prevent the desktop opening. */}
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!$('#desk').hidden&&!$('#desk').inert&&user.slot)refreshKeepsake()
})
setInterval(paintKeepsake,15000)
on('.keepsake button',()=>{
 if(!user.slot)return
 if(firstMemory)return folder('timeline')
 show('Our first day','<p class="fine">When did you get together? This adds a private milestone to your timeline and starts the counter for both of you.</p>'+
  '<form><label>Our date<input type="date" name="date" required max="'+today()+'"></label><button class="btn primary" type="submit">Save our date</button></form>',true)
 formSubmit(async fields=>{
  const item={id:firstDay,kind:'timeline',date:fields.date,title:'Our first day',body:'The day we got together.',shared:false,gps:null,hasMedia:false,milestone:true,link:''}
  try{await api('save',{item})}finally{await refreshKeepsake()}
  win.close()
 })
})
const empty={letter:'Write a letter for the next time you miss each other.',note:'Keep the little things you want to remember.',photo:'Choose a favorite moment from your camera roll.',voice:'Leave a message in your own voice.',plans:'Where should we go on our next date?',timeline:'Start with the day you met, then add your first date.',music:'Upload a song or save a link to your playlist.'}
const names={letter:'letter',note:'note',photo:'photo',voice:'voice memo',plans:'date idea',timeline:'milestone',music:'song'}
function media(row){return api('media',{id:row.id,path:row.mediaPath})}
async function folder(kind){
 if(kind==='game')return game()
 if(kind==='map'&&!user.slot)return show(apps.map,'<div class="empty">'+icon(kind)+'Location pins are private to the two partners.</div>',true)
 show(apps[kind],'<p>Opening…</p>')
 const ticket=screen
 const rows=await api('list')
 if(ticket!==screen)return
 items=rows.filter(r=>r.kind===kind||(kind==='timeline'&&r.milestone)||(kind==='map'&&r.gps))
 items.sort((a,b)=>(kind==='timeline'?1:-1)*a.date.localeCompare(b.date))
 const add=user.slot?'<button class="btn primary" id="add">+ Add '+(kind==='map'?'photo':names[kind])+'</button>':'<small>Guest · Read only</small>'
 const intro=kind==='map'?'<canvas id="world" aria-label="World map with private memory pins"></canvas><div class="row"><span><button class="btn" id="minus">−</button> <button class="btn" id="plus">+</button> <button class="link" id="reset">Reset</button></span><small>Drag to explore</small></div>':''
 const music=kind==='music'?'<div class="row"><button id="melody" class="btn">♫ Play music box</button><button id="quiet" class="link">Stop music</button></div>':''
 const cards=items.map((r,i)=>'<button class="entry" data-i="'+i+'">'+(kind==='photo'||kind==='map'?'<img alt="" loading="lazy">':'')+'<small>'+date(r.date)+(user.slot?(r.shared?' · Shared':' · Private'):'')+'</small>'+esc(r.title)+'</button>').join('')
 const blank=kind==='map'?'Photos with saved coordinates will appear here.':user.slot?empty[kind]:'No memories have been shared here yet.'
 show(apps[kind],'<div class="row"><small>'+items.length+' '+(items.length===1?'item':'items')+'</small>'+add+'</div>'+music+intro+(cards?'<div class="'+(kind==='photo'?'gallery':kind==='timeline'?'road stack':'stack')+'">'+cards+'</div>':'<div class="empty">'+(kind==='map'?'':icon(kind))+blank+'</div>'))
 on('#melody',()=>play());on('#quiet',stopSound)
 const open=run(r=>detail(r,kind))
 if(kind==='map'){
  const zoom=drawMap($('#world'),items,open)
  on('#minus',()=>zoom(.5));on('#plus',()=>zoom(2));on('#reset',()=>zoom(0))
 }
 on('#add',()=>edit(kind==='map'?'photo':kind,null,kind))
 for(const el of all('[data-i]')){
  const r=items[el.dataset.i];el.onclick=()=>open(r)
  const image=el.querySelector('img')
  if(image)media(r).then(src=>{if(el.isConnected)image.src=src}).catch(()=>image.alt='Photo unavailable')
 }
}
async function detail(r,from){
 const i=items.indexOf(r),audio=['music','voice'].includes(r.kind)
 const nav='<div class="row"><button class="link" id="list">‹ '+apps[from]+'</button><span>'+date(r.date)+'</span></div>'
 const actions=user.slot?'<div class="row"><button class="btn" id="edit">Edit</button><button class="link" id="del">Delete</button></div>':''
 const gallery=items.length>1?'<div class="row"><button class="btn" id="prev">‹ Prev</button><small>'+(i+1)+' / '+items.length+'</small><button class="btn" id="next">Next ›</button></div>':''
 const link=musicLink(r.link),player=embed(r.link)
 show(r.title,nav+'<div class="stack">'+(r.kind==='photo'?'<img class="picture" alt="Loading photo…">':'')+
 (r.body?'<div class="paper">'+esc(r.body)+'</div>':'')+
 (audio&&r.hasMedia?'<audio controls preload="metadata"></audio>'+(r.kind==='music'?'<button class="btn" id="bgmusic">Play in background</button>':''):'')+
 (link?'<a href="'+esc(link.href)+'" target="_blank" rel="noopener noreferrer">Open song ↗</a>':'')+
 (player?'<button class="btn" id="embed">Load player</button>':'')+
 (r.gps&&user.slot?'<a target="_blank" rel="noopener noreferrer" href="https://maps.apple.com/?ll='+encodeURIComponent(r.gps.join(','))+'&q=Memory">See this place in Maps ↗</a>':'')+gallery+actions+'</div>')
 on('#list',()=>folder(from));on('#prev',()=>detail(items[(i-1+items.length)%items.length],from));on('#next',()=>detail(items[(i+1)%items.length],from))
 on('#embed',()=>{$('#embed').outerHTML='<iframe title="Song player" height="240" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin" src="'+esc(player)+'"></iframe>'})
 on('#edit',()=>edit(r.kind,r,from))
 on('#del',async()=>{if(confirm('Delete this memory for both of you?')){await api('delete',{id:r.id,updated:r.updated});if(r.id===firstDay)refreshKeepsake();await folder(from)}})
 const target=$('#pane audio')||$('.picture')
 if(target){
  const src=await media(r)
  if(!target.isConnected)return
  target.src=src;target.alt=r.title
  on('#bgmusic',()=>{target.pause();return play(src)})
 }
}

function edit(kind,r,from){
 const picture=kind==='photo',audio=kind==='voice'||kind==='music',music=kind==='music'
 const upload=picture||audio?'<label>'+(r?'Replace file (optional)':picture?'Choose a photo':'Audio file · up to 16 MB')+'<input type="file" id="file" accept="'+(picture?'image/*,.heic,.heif':'audio/*,.m4a,.mp3')+'"></label><small id="fileinfo"></small>':''
 const check=(name,label,v)=>'<label class="check"><input type="checkbox" name="'+name+'" '+(v?'checked':'')+'>'+label+'</label>'
 const location=picture?'<details '+(r?.gps?'open':'')+'><summary>Private map location</summary><small>Only you two can see the pin. Clear both fields to remove it.</small><div class="row"><label>Latitude<input type="number" step="any" min="-90" max="90" name="lat" value="'+esc(r?.gps?.[0])+'"></label><label>Longitude<input type="number" step="any" min="-180" max="180" name="lon" value="'+esc(r?.gps?.[1])+'"></label></div></details>':''
 const record=kind==='voice'?'<button type="button" class="btn" id="record">● Record a message</button><audio hidden controls></audio>':''
 show((r?'Edit ':'New ')+names[kind],'<form>'+upload+record+(music?'<label>Or paste an HTTPS song link<input type="url" name="link" placeholder="YouTube, Spotify or another link" value="'+esc(r?.link)+'"></label>':'')+
 '<label>Title<input required name="title" maxlength="120" value="'+esc(r?.title)+'" placeholder="'+(kind==='timeline'?'Our first date':'Give this memory a name')+'"></label>'+
 '<label>Date<input required type="date" name="date" '+(r?.id===firstDay?'max="'+today()+'" ':'')+'value="'+esc(r?.date||today())+'"></label>'+
 '<label>'+(picture?'Caption':'Message')+'<textarea name="body" maxlength="15000" '+(!audio&&!picture?'required':'')+'>'+esc(r?.body)+'</textarea></label>'+location+
 (kind!=='timeline'?check('milestone','Show on our timeline',r?.milestone):'')+(r?.id===firstDay?'<small>This private date sets your desktop counter.</small>':check('shared','Share with all visitors',r?.shared))+
 '<small>Private by default. Sharing makes the text, date and attached file visible to anyone with the link.</small><div class="row"><button class="link" id="cancel" type="button">Cancel</button><button class="btn primary" type="submit">Save memory</button></div></form>')
 on('#cancel',()=>folder(from))
 const f=$('form'),input=$('#file'),info=$('#fileinfo'),save=$('form [type=submit]')
 let content=null
 if(input)input.onchange=run(async()=>{
  const file=input.files[0];content=null
  if(!file)return
  save.disabled=true;info.textContent='Preparing file…'
  try{
   if(picture){
    const p=await photo(file)
    if(!f.isConnected)return
    content=p.media
    if(p.date)f.elements.date.value=p.date
    f.elements.lat.value=p.gps?.[0]??'';f.elements.lon.value=p.gps?.[1]??''
    $('details').open=!!p.gps
    info.textContent=p.gps?'Location found. Review your private pin below.':'No GPS found. Add coordinates below if you like.'
   }else{
    if(file.size>16000000||!file.type.startsWith('audio/'))throw Error('Choose an audio file up to 16 MB.')
    content=await dataURL(file);info.textContent='Ready to save.'
   }
  }catch(e){input.value='';info.textContent=e.message;throw e}
  finally{save.disabled=false}
 })
 on('#record',async()=>{
  if(recorder){recorder.stop();return}
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error('Recording requires localhost or HTTPS. You can upload an audio file instead.')
  const stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(!f.isConnected){stream.getTracks().forEach(t=>t.stop());return}
  try{
   const rec=new MediaRecorder(stream),chunks=[]
   recorder=rec
   rec.ondataavailable=e=>chunks.push(e.data)
   rec.onstop=run(async()=>{
    stream.getTracks().forEach(t=>t.stop());recorder=null
    const blob=new Blob(chunks,{type:rec.mimeType.split(';')[0]})
    try{
     if(blob.size>16000000)throw Error('That recording is too long. Please try a shorter one.')
     content=await dataURL(blob)
     if(!f.isConnected)return
     const player=$('#pane audio');player.src=content;player.hidden=false
     input.value='';info.textContent='Recording ready.'
    }finally{save.disabled=false;input.disabled=false;if(f.isConnected)$('#record').textContent='● Record again'}
   })
   rec.start();input.disabled=true;save.disabled=true;$('#record').textContent='■ Stop recording'
   setTimeout(()=>{if(rec.state==='recording')rec.stop()},180000)
  }catch(e){stream.getTracks().forEach(t=>t.stop());recorder=null;throw e}
 })
 formSubmit(async fields=>{
  const link=fields.link?.trim()||''
  if(link&&!musicLink(link))throw Error('Use a secure https:// link.')
  if((picture||audio)&&!content&&!r?.hasMedia&&!link)throw Error('Add a file'+(music?' or a link':'')+' first.')
  if(picture&&!!fields.lat!==!!fields.lon)throw Error('Please enter both coordinates.')
  const item={id:r?.id||crypto.randomUUID(),kind,title:fields.title.trim(),date:fields.date,body:fields.body.trim(),link,
   shared:!!fields.shared,milestone:!!fields.milestone,gps:picture&&fields.lat?[Number(fields.lat),Number(fields.lon)]:null,
   updated:r?.updated,hasMedia:!!content||!!r?.hasMedia}
  if(!item.title)throw Error('Please enter a title.')
  await api('save',{item,media:content,oldPath:r?.mediaPath})
  if(item.id===firstDay)refreshKeepsake()
  await folder(from);notify('Memory saved ♥')
 })
}
function game(){
 const marks=['','♥','★']
 let online=!!user.slot&&!demo,board='.........',turn=1,version=-1,done=false
 show('Hearts & stars','<p class="fine">Take turns placing a heart or a star. Get three in a row to win.</p>'+
 (user.slot&&!demo?'<div class="row"><button id="mode" class="link">Play on one screen</button></div>':'<p class="fine">Two players on this screen</p>')+
 '<strong id="turn"></strong><div class="board"></div><button class="btn" id="again">New round</button>',true)
 const ticket=screen
 function paint(){
  const match=['012','345','678','036','147','258','048','246'].find(l=>board[l[0]]!=='.'&&[...l].every(i=>board[i]===board[l[0]]))
  done=match||!board.includes('.')
  $('#turn').textContent=match?marks[board[match[0]]]+' wins!':done?'A draw!':online?(turn===user.slot?'Your turn ':'Partner’s turn ')+marks[turn]:marks[turn]+' to play'
  $('.board').innerHTML=[...board].map((v,i)=>'<button data-n="'+i+'" data-v="'+v+'" aria-label="Square '+(i+1)+' '+(marks[v]||'empty')+'" '+(done||v!=='.'||online&&turn!==user.slot?'disabled':'')+'>'+(marks[v]||'')+'</button>').join('')
  for(const b of all('[data-n]'))b.onclick=run(()=>move(Number(b.dataset.n)))
 }
 async function move(index){
  if(online){
   const g=await api('game',{index,version})
   if(ticket!==screen||!online||g.version<=version)return
   board=g.board;turn=g.turn;version=g.version
  }else if(index===-1){board='.........';turn=1}
  else if(index!==undefined&&!done&&board[index]==='.'){board=board.slice(0,index)+turn+board.slice(index+1);turn=3-turn}
  paint()
 }
 on('#mode',()=>{online=!online;version=-1;$('#mode').textContent=online?'Play on one screen':'Play across devices';return move(online?undefined:-1)})
 on('#again',()=>{if(!online||done||confirm('Reset the shared board for both players?'))return move(-1)})
 gameTimer=setInterval(()=>{if(online&&document.visibilityState==='visible')move().catch(notify)},2200)
 return move()
}
