import {createTabs} from './tabs.js?v=7'
import {createFolder} from './folders.js?v=11'
import {deskCard,showCard,closeCard} from './anniversary.js?v=1'
import {createInbox} from './messenger.js?v=1'
import {createDock} from './dock.js?v=1'
import {createPlayer} from './player.js?v=1'
import {openComputer} from './computer.js?v=10'
import {apps,icon} from './icons.js?v=13'
import {api,cloud} from './store.js?v=13'
import {buildCalendar,countdown,dayLabel,monthNames} from './dates.js?v=1'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const win=$('#win'),pane=$('#pane'),toast=$('#toast')
const demo=!!document.querySelector('meta[name=demo]')
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)
const date=d=>new Date(d+'T12:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
let user={slot:0},timer
const notify=error=>{
 const msg=error?.message||String(error)
 toast.textContent=msg
 clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',4200)
}
const run=fn=>async e=>{try{await fn(e)}catch(err){notify(err)}}
function on(s,fn){const el=$(s);if(el)el.onclick=run(fn)}
const player=createPlayer({audio:$('#track'),sound:$('#sound'),badge:$('#nowPlaying'),notify,
 load:r=>api('audio',{id:r.id,path:r.mediaPath})})
const dock=createDock({player,openMusic:()=>tabs.open('music')})
const inbox=createInbox({api,open:()=>tabs.open('chat')})
const tabs=createTabs({notify,changed:dock.draw,allowed:key=>key!=='chat'||!!user.slot&&!demo,spawn:(key,win,open,invalidate)=>createFolder({
 inbox,
 key,win,open,invalidate:kind=>{
  invalidate(kind)
  if(!kind||['plans','calendar','timeline'].includes(kind))refreshReminder()
 },user,demo,esc,date,today,player,dock,request:api,alertUser:notify,firstDay,
 syncDate:row=>{
  if(!user.slot)return
  refreshId++
  firstMemory=row?{date:row.date}:null
  note.hidden=false;paintKeepsake();paintReminder()
 }
})})
on('#nowPlaying',()=>tabs.open('music'))
function show(title,html,small=false){
 toast.textContent=''
 $('.bar strong').textContent=title
 pane.innerHTML=html;win.classList.toggle('small',small)
 win.append(toast)
 if(!win.open)win.showModal()
 win.scrollTop=0
}
win.onclose=()=>{if(!win.open){toast.textContent='';document.body.append(toast);pane.replaceChildren()}}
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
 closeCard()
 inbox.stop()
 tabs.clear();dock.close();toast.textContent=''
 note.hidden=true;firstMemory=null;$('#deskSince').textContent='';$('#deskSince').removeAttribute('title')
 user={slot:0};reminderId++;occasions=[];plans=[];paintReminder();player.reset();stage('home')
}
async function leave(){
 if(!tabs.canLeave())return
 await api('logout');home()
}
on('.back',leave);on('#homeBtn',leave)
function boot(){
 paintReminder()
 stage('boot')
 openComputer(!!user.slot,()=>{
  identity()
  stage('desk');dock.draw()
  if(user.slot&&!demo)inbox.start()
  refreshKeepsake();refreshReminder()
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
$('.icons').innerHTML=Object.keys(apps).filter(k=>!['calendar','search','cinema','chat'].includes(k)).map(k=>'<button data-k="'+k+'">'+icon(k)+'<span>'+apps[k]+'</span></button>').join('')
for(const btn of all('[data-k]'))btn.onclick=run(()=>tabs.open(btn.dataset.k))
on('#quickFind',()=>tabs.open('search',{focus:true}))
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.shiftKey||!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='k'||
  document.body.dataset.scene!=='desk'||win.open||$('#anniversaryCard')?.open)return
 e.preventDefault()
 tabs.open('search',{focus:true})
})

// One private Timeline milestone drives the optional counter on both partners' devices.
// Its fixed ID lets the existing version check protect concurrent edits.
const firstDay='15ab2474-8d35-4112-9c26-2565a63af913'
const note=$('.keepsake')
const gift=$('#ourGift')
let celebration=null
on('#ourGift',()=>{
 if(!user.slot||note.hidden||$('#desk').hidden||$('#desk').inert)return
 paintReminder()
 showCard(celebration,today(),tabs.open)
})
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
const tile=$('#calendarTile')
let reminderId=0,occasions=[],plans=[],lastDay='',lastCheck=0
function paintReminder(){
 const day=lastDay=today()
 tile.querySelector('b').textContent=monthNames[Number(day.slice(5,7))-1].slice(0,3)
 tile.querySelector('em').textContent=Number(day.slice(-2))
 const items=firstMemory?[...plans,{...firstMemory,kind:'timeline',id:firstDay}]:plans
 const upcoming=user.slot?buildCalendar(items,occasions,firstDay,day,true).upcoming:[]
 celebration=deskCard(upcoming,day)
 const due=celebration?.when===day
 gift.hidden=!user.slot
 gift.classList.toggle('celebrate',due)
 gift.querySelector('b').textContent=!user.slot?'':due?'Open our surprise':'Preview anniversary card'
 const next=upcoming[0]
 const others=next?upcoming.filter(i=>i.when===next.when).length-1:0
 const caption=next?countdown(next.when,day)+' · '+next.title+(others?' + '+others+' more':''):dayLabel(day,{weekday:'long',month:'long',day:'numeric'})
 tile.querySelector('small').textContent=caption
 tile.title=caption
 tile.setAttribute('aria-description',caption)
 tile.classList.toggle('due',next?.when===day)
}
async function refreshReminder(){
 const partner=user,ticket=++reminderId
 lastCheck=Date.now()
 if(!partner.slot||demo)return
 const [a,b]=await Promise.allSettled([api('occasions'),api('reminders',{day:today()})])
 if(partner!==user||ticket!==reminderId)return
 if(a.status==='fulfilled')occasions=a.value
 if(b.status==='fulfilled')plans=b.value
 paintReminder()
}
setInterval(()=>{
 if(document.hidden||$('#desk').hidden||$('#desk').inert)return
 if(lastDay!==today()||Date.now()-lastCheck>300000){paintReminder();refreshReminder();if(user.slot)refreshKeepsake()}
},15000)
function paintKeepsake(){
 if(!user.slot||note.hidden)return
 const now=new Date()
 const day=Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)
 note.querySelector('span').textContent=messages[day%messages.length]
 const since=firstMemory?.date
 const minutes=since&&(day-Date.parse(since+'T00:00Z')/86400000)*1440+now.getHours()*60+now.getMinutes()
 const output=$('#deskSince')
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
  paintKeepsake();paintReminder()
 }catch{/* A network interruption must not prevent the desktop opening. */}
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden&&!$('#desk').hidden&&!$('#desk').inert){
  paintReminder();refreshReminder();if(user.slot)refreshKeepsake()
 }
})
setInterval(paintKeepsake,15000)
on('#deskSince',()=>{
 if(!user.slot)return
 return tabs.open('timeline',{setup:!firstMemory})
})
