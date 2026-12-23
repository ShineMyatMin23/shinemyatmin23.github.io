import {icon} from './icons.js?v=10'
import {showCard} from './anniversary.js?v=1'
import {validDay,ymd,shift,changeMonth,monthNames,dayLabel,labels,buildCalendar,countdown,eventFile} from './dates.js?v=1'

const symbols={
 back:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',add:'M5 12h14M12 5v14',
 sync:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 heart:'M12 21C10 19 2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 6-8 11-10 13Z',
 cake:'M3 19h18M4 19v-8h16v8M4 14q2 3 4 0 2 3 4 0 2 3 4 0 2 3 4 0M12 11V7m-4 4V8m8 3V8m-4-4V3',
 save:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M9 15l2 2 4-4',
 letter:'M3 5h18v14H3z M3 6l9 7 9-7',down:'m6 9 6 6 6-6'
}
const glyph=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${symbols[k]}"/></svg>`
const longDate=day=>dayLabel(day,{weekday:'long',day:'numeric',month:'long',year:'numeric'})
const ribbon=kind=>kind==='birthday'?'cake':kind==='anniversary'?'heart':'save'
const yearsText=n=>n===1?'1 year':n+' years'
const recurring=i=>i.kind==='birthday'||i.kind==='anniversary'
const kindText=i=>i.years?yearsText(i.years)+(i.row.kind==='timeline'?' together':' since then'):i.row.stage==='done'?'Date together':labels[i.kind]
const badge=i=>recurring(i)?`<i class="date-seal">${glyph(ribbon(i.kind))}</i>`:icon(i.kind)
const titleFor={plans:'Date plan',birthday:'Birthday',anniversary:'Anniversary',start:'Our first day'}
const opt=(value,label,selected)=>`<option value="${value}" ${value===selected?'selected':''}>${label}</option>`

export function openCalendar({pane,win,api,media,notify,esc,today,date,open,partner,firstDay,syncDate,stopSound}){
 const $=s=>pane.querySelector(s),all=s=>[...pane.querySelectorAll(s)]
 const close=win.querySelector('#close')
 let alive=true,busy=false,ticket=0,now=today(),selected=now,model,screen='',lastRead=0,scroll=0
 let observer,queue=[],active=0,more=false,refreshDue=false
 const thumbs=new Map()
 win.classList.add('photo-book','calendar-book')
 const act=fn=>async e=>{
  if(!alive||busy)return
  try{await fn(e)}catch(error){if(alive)notify(error)}
 }
 const on=(s,fn)=>{const el=$(s);if(el)el.onclick=act(fn)}
 function cleanup(){
  observer?.disconnect();queue=[]
  for(const el of all('audio')){el.pause();el.removeAttribute('src')}
 }
 function show(view,name,html){
  ticket++
  cleanup()
  screen=view
  win.classList.toggle('calendar-detail',view==='detail'||view==='editor')
  win.querySelector('.bar strong').textContent=name
  pane.innerHTML=html
  win.scrollTop=0
 }
 function dispose(){
  alive=false;ticket++;cleanup()
  clearInterval(timer);thumbs.clear()
  document.removeEventListener('visibilitychange',checkDay)
  win.classList.remove('calendar-book','calendar-detail')
  close.disabled=false;pane.inert=false
 }
 function checkDay(){
  if(!alive||busy||document.hidden||!win.isConnected||screen!=='month')return
  if(today()!==now)return start()
 }
 const timer=setInterval(checkDay,20000)
 document.addEventListener('visibilitychange',checkDay)
 function resume(stale){
  if(stale)refreshDue=true
  if(screen==='month'&&(refreshDue||today()!==now||Date.now()-lastRead>60000))return start()
 }
 async function start(){
  show('loading','Memory calendar','<div class="book-blank" role="status">Opening the calendar…</div>')
  const mark=ticket
  try{
   const [rows,dates]=await Promise.all([api('list'),partner?api('occasions'):[]])
   if(!alive||mark!==ticket)return
   if(selected===now)selected=today()
   now=today()
   model=buildCalendar(rows,dates,firstDay,now,partner)
   if(partner)syncDate(model.origin)
   lastRead=Date.now();refreshDue=false
   thumbs.clear()
   month()
  }catch(error){
   if(!alive||ticket!==mark)throw error
   show('error','Memory calendar','<div class="book-blank">Couldn’t open the calendar.<br><button class="leaf" id="retry">Try again</button></div>')
   on('#retry',start);notify(error)
  }
 }
 function back(){
  if(refreshDue||today()!==now||Date.now()-lastRead>60000)return start()
  month();win.scrollTop=scroll
 }
 // Limit concurrent full photo reads. Keep only small previews in this tab.
 async function preview(row){
  const img=new Image()
  img.src=await media(row)
  await img.decode()
  const canvas=document.createElement('canvas'),size=144
  canvas.width=canvas.height=size
  const w=img.naturalWidth,h=img.naturalHeight,side=Math.min(w,h)
  canvas.getContext('2d').drawImage(img,(w-side)/2,(h-side)/2,side,side,0,0,size,size)
  return canvas.toDataURL('image/jpeg',.82)
 }
 function drain(){
  while(alive&&active<2&&queue.length){
   const {el,row}=queue.shift()
   if(!pane.contains(el))continue
   active++
   const id=row.id+':'+row.updated
   if(!thumbs.has(id)){
    if(thumbs.size>=50)thumbs.delete(thumbs.keys().next().value)
    thumbs.set(id,preview(row))
   }
   thumbs.get(id).then(src=>{
    if(alive&&pane.contains(el)){el.onload=()=>el.parentElement?.classList.add('has-print');el.src=src}
   }).catch(()=>thumbs.delete(id)).finally(()=>{active--;drain()})
  }
 }
 function loadPhotos(photos){
  const enqueue=el=>{queue.push({el,row:photos[el.dataset.print]});drain()}
  if(typeof IntersectionObserver==='function'){
   const watcher=new IntersectionObserver(items=>{
    for(const i of items)if(i.isIntersecting){watcher.unobserve(i.target);enqueue(i.target)}
   },{root:win,rootMargin:'64px'})
   observer=watcher
  }
  for(const el of all('[data-print]'))observer?observer.observe(el):enqueue(el)
 }
 function go(day,focus=false){
  if(!validDay(day))return
  selected=day
  month()
  if(focus)$('[data-day][aria-pressed=true]')?.focus({preventScroll:true})
 }
 function month(){
  const [year,m]=selected.split('-').map(Number)
  const first=ymd(year,m,1),last=Number(shift(changeMonth(first,1),-1).slice(8))
  const count=year===9999&&m===12?31:last
  const lead=new Date(first).getUTCDay()
  const photos=[],list=[]
  const print=row=>`<img alt="" data-print="${photos.push(row)-1}" decoding="async">`
  const week='Sun Mon Tue Wed Thu Fri Sat'.split(' ').map(d=>`<span>${d}</span>`).join('')
  let grid=''
  for(let i=0;i<Math.ceil((lead+count)/7)*7;i++){
   const num=i-lead+1
   if(num<1||num>count){
    const day=shift(first,num-1)
    grid+=`<span class="cal-out" aria-hidden="true">${day===first?'':Number(day.slice(8))}</span>`
    continue
   }
   const day=ymd(year,m,num),items=model.events(day),photo=items.find(e=>e.kind==='photo'&&e.row.hasMedia)
   const special=items.find(recurring),plan=items.some(e=>e.kind==='plans'&&e.row.stage==='planned')
   const type=special?'special':plan?'plan':items.length?'memory':model.echoes(day).length?'echo':''
   const desc=items.length?', '+items.length+(items.length===1?' event':' events'):type==='echo'?', on this day':''
   grid+=`<button data-day="${day}" aria-label="${longDate(day)+desc}" aria-pressed="${day===selected}" ${day===now?'aria-current="date"':''}
    tabindex="${day===selected?0:-1}" class="cal-day ${type}">${photo?print(photo.row):''}<b>${num}</b>
    ${type?`<i aria-hidden="true">${special?'♥':''}</i>`:''}</button>`
  }
  function rowView(item,upcoming=false,old=false){
   const {row,when,title}=item
   const image=item.kind==='photo'&&row.hasMedia
   const line=upcoming?dayLabel(when,{day:'numeric',month:'short',...(when.slice(0,4)!==now.slice(0,4)?{year:'numeric'}:{})})+' · '+countdown(when,now):
    old?kindText(item)+' · '+date(when):item.kind==='birthday'&&when===now?'Open your birthday card':kindText(item)
   return `<button class="cal-row" data-show="${list.push(item)-1}">
    ${image?`<span class="cal-print">${icon('photo')}${print(row)}</span>`:badge(item)}
    <span><b dir="auto">${esc(title)}</b><small>${line}</small></span>${glyph('next')}</button>`
  }
  const items=model.events(selected),echoes=model.echoes(selected)
  const next=model.upcoming.filter(e=>e.when!==selected)
  const latest=!items.length&&!echoes.length&&model.latest
  const aside=`<div class="agenda" aria-live="polite">
    <div class="agenda-date"><div><small>${selected===now?'Today':dayLabel(selected,{weekday:'long'})}</small>
     <h2>${dayLabel(selected,{month:'long',day:'numeric'})}</h2></div>
     ${partner?`<button class="leaf solid" id="calAdd">${glyph('add')}Add date</button>`:`<small>Guest · Read only</small>`}
    </div>
    ${items.length?items.map(item=>rowView(item)).join(''):
     `<div class="cal-empty">${partner?'Nothing planned for this day.':'No shared memories for this day.'}</div>`}
    ${echoes.length?`<h3>On this day</h3>${echoes.map(item=>rowView(item,false,true)).join('')}`:''}
    ${next.length?`<h3>Coming up</h3>${next.slice(0,more?next.length:3).map(item=>rowView(item,true)).join('')}
     ${next.length>3?`<button id="calMore" class="plain">${more?'Show fewer':'See all '+next.length+' dates'}</button>`:''}`:''}
    ${latest&&!next.length?`<button id="latest" class="cal-postcard" aria-label="Go to latest memory">
     <img src="posy.webp" alt=""><span><small>${date(latest.date)}</small>
     <em>Our latest memory</em><b>View this day ${glyph('next')}</b></span></button>`:''}
    ${partner&&!model.origin?`<button id="calFirst" class="plain">${glyph('heart')}Set our first day</button>`:''}
    ${!partner&&!model.latest&&!model.upcoming.length?`<div class="cal-postcard"><img src="posy.webp" alt=""><em>Our little collection</em>
     <small>Photos, letters and special dates will appear here when we share them.</small></div>`:''}
   </div>`
  show('month','Memory calendar',`<div class="cal-layout">
   <section class="wall-month" aria-label="Month view">
    <div class="cal-landscape"><div class="cal-binding" aria-hidden="true"></div>
     <button id="calMonth" aria-expanded="false" aria-label="Jump to month, ${monthNames[m-1]} ${year}">
      <small>${year}</small><span>${monthNames[m-1]} ${glyph('down')}</span></button>
     <div class="cal-arrows">
      <button id="calPrev" aria-label="Previous month" ${year===1&&m===1?'disabled':''}>${glyph('back')}</button>
      <button id="calNext" aria-label="Next month" ${year===9999&&m===12?'disabled':''}>${glyph('next')}</button>
     </div></div>
    <form id="calJump" hidden>
     <select name="month" aria-label="Month">${monthNames.map((name,j)=>opt(j+1,name,m)).join('')}</select>
     <input type="number" required aria-label="Year" name="year" min="1" max="9999" value="${year}">
     <button class="leaf solid" type="submit">Go</button>
    </form>
    <div class="cal-week" aria-hidden="true">${week}</div>
    <div class="cal-grid" role="group" aria-label="${monthNames[m-1]} ${year}">${grid}</div>
    <div class="cal-foot"><button id="calToday" class="leaf">Today</button>
     <span><i></i>Memory</span><span><i></i>Plan</span><span><b>♥</b>Special</span>
     <button id="calSync" aria-label="Refresh calendar" title="Refresh calendar">${glyph('sync')}</button></div>
   </section>${aside}</div>`)
  on('#calMonth',()=>{
   const form=$('#calJump')
   form.hidden=!form.hidden;$('#calMonth').setAttribute('aria-expanded',String(!form.hidden))
   if(!form.hidden)form.elements.month.focus()
  })
  $('#calJump').onsubmit=act(e=>{
   e.preventDefault()
   const f=e.target.elements
   go(changeMonth(selected,(Number(f.year.value)-year)*12+Number(f.month.value)-m),true)
  })
  on('#calPrev',()=>{go(changeMonth(selected,-1));$('#calPrev').focus({preventScroll:true})})
  on('#calNext',()=>{go(changeMonth(selected,1));$('#calNext').focus({preventScroll:true})})
  on('#calToday',()=>{if(now!==today()){selected=today();return start()}go(now,true)})
  on('#calSync',start)
  on('#latest',()=>go(model.latest.date,true))
  on('#calFirst',()=>{scroll=win.scrollTop;edit(null,'start')})
  on('#calAdd',()=>{scroll=win.scrollTop;edit()})
  on('#calMore',()=>{
   const y=win.scrollTop
   more=!more;month();win.scrollTop=y
   if(!more)$('.agenda').scrollTop=0
  })
  for(const b of all('[data-show]'))b.onclick=act(()=>{scroll=win.scrollTop;detail(list[b.dataset.show])})
  for(const b of all('[data-day]'))b.onclick=act(()=>go(b.dataset.day,true))
  $('.cal-grid').onkeydown=e=>{
   if(!e.target.dataset.day)return
   const k=e.key
   const steps={ArrowDown:7,ArrowUp:-7,ArrowRight:1,ArrowLeft:-1}
   const day=Object.hasOwn(steps,k)?shift(selected,steps[k]):k==='PageUp'?changeMonth(selected,-1):k==='PageDown'?changeMonth(selected,1):null
   if(day){e.preventDefault();go(day,true)}
  }
  loadPhotos(photos)
 }
 function cake(){
  return `<div class="birthday-scene">
   <div class="cake-art" aria-hidden="true">
    <div class="icing"><i></i><i></i><i></i></div>
    <div class="candle"><i></i></div>
    <div class="sprinkles">${Array.from({length:24},(_,j)=>`<i style="--x:${Math.round(129*Math.cos(j*2.4))}px;--y:${Math.round(94*Math.sin(j*2.4))}px;--n:${j%4};--color:${['#c47439','#778754','#a7422a','#5491ae'][j%4]}"></i>`).join('')}</div>
   </div>
   <button id="makeWish" class="leaf solid">Make a wish &amp; blow out the candle</button>
   <div role="status" class="birthday-wish"></div>
  </div>`
 }
 function detail(item){
  const {row,kind,when,title}=item
  const special=recurring(item),custom=recurring(row),plan=kind==='plans'&&row.stage==='planned'
  const birthday=kind==='birthday'&&when===today()
  const downloadable=partner&&when>today()&&(special||plan||kind==='timeline')
  const writable=partner&&(custom||plan)
  const audio=(kind==='voice'||kind==='music')&&row.hasMedia
  const photo=kind==='photo'&&row.hasMedia
  const greeting=birthday?'Happy birthday, '+row.title+'!':kind==='anniversary'&&item.years&&when===today()?'Happy anniversary!':title
  const heading=kind==='anniversary'&&item.years&&when===today()?title+' · '+yearsText(item.years):kindText(item)
  const privateTag=partner?(row.shared?' · Shared':' · Only us'):''
  show('detail',birthday?'For you':labels[kind],`<div class="book-nav">
   <button id="calBack" class="plain">${glyph('back')}Calendar</button>
   ${writable?'<button id="calEdit" class="leaf">Edit date</button>':''}
  </div>
  <article class="date-page">
   <small>${esc(heading)+privateTag}</small>
   <h2 dir="auto">${esc(greeting)}</h2>
   <button class="plain" id="calFind">${glyph('save')}${date(when)}${when>=now?' · '+countdown(when,now):''}</button>
   ${birthday?cake():''}
   ${partner&&kind==='anniversary'&&item.years?`<button id="calCard" class="leaf">${glyph('heart')}${when>today()?'Preview':'Open'} anniversary card</button>`:''}
   ${photo?'<img class="cal-full" alt="" hidden>':''}
   ${audio?'<audio controls hidden></audio>':''}
   ${audio||photo?'<small class="cal-loading" role="status">Opening…</small>':''}
   ${row.body?`<p dir="auto">${esc(row.body)}</p>`:''}
   ${kind==='music'&&!audio?'<button class="leaf" id="calSong">Open Our songs</button>':''}
   ${partner&&special?`<button class="leaf solid" id="calWish">${glyph('letter')}Write ${kind==='birthday'?'a birthday':'an anniversary'} letter</button>`:''}
   ${partner&&plan&&when<=today()?'<button class="leaf" id="calDone">Mark date as done</button>':''}
   ${downloadable?`<div class="cal-alarm"><button id="calSaveFile" class="plain">${glyph('save')}Save to device calendar</button>
    <small>Import this date and title with a reminder one day before. Alerts depend on your calendar settings.</small></div>`:''}
  </article>
  ${partner&&custom?'<button class="plain" id="calDelete">Delete yearly date</button>':''}`)
  on('#calBack',back)
  on('#calCard',()=>{if(partner)showCard(item,today(),open)})
  on('#calFind',()=>go(when,true))
  on('#calEdit',()=>edit(item,kind))
  on('#calDelete',()=>{if(confirm('Remove this yearly date for both of you? Any letters will stay in Letters.'))return change('removeOccasion',row,selected)})
  on('#calDone',()=>change('save',{...row,stage:'done'},when))
  on('#calSong',()=>open('music'))
  on('#calWish',()=>open('letter',{wish:{title:kind==='birthday'?'Open on your birthday':'Open on our anniversary',day:when}}))
  on('#calSaveFile',()=>{
   const url=URL.createObjectURL(new Blob([eventFile(item)],{type:'text/calendar;charset=utf-8'}))
   const a=document.createElement('a')
   a.href=url;a.download='Our-Love-'+when+'.ics';pane.append(a);a.click();a.remove()
   setTimeout(()=>URL.revokeObjectURL(url),60000)
  })
  on('#makeWish',()=>{
   $('.birthday-scene').classList.add('wished');$('#makeWish').hidden=true
   $('.birthday-wish').textContent='Of all the days in the year, I’m so glad there’s one that brought you here. ♥'
  })
  if(audio||photo){
   const node=$(audio?'audio':'.cal-full'),status=$('.cal-loading')
   if(audio)node.onplay=stopSound
   const fail=()=>{node.hidden=true;status.textContent='Couldn’t open this memory. Please go back and refresh.'}
   node.onerror=fail
   media(row).then(src=>{
    if(!alive||!pane.contains(node))return
    node.src=src;node.hidden=false;status.textContent=''
   }).catch(fail)
  }
 }
 async function change(op,item,day){
  if(!partner||busy||!alive)return
  busy=true;pane.inert=true;close.disabled=true
  try{
   await api(op,{item})
   if(!alive)return
   if(item.id===firstDay)syncDate(item)
   selected=day
   await start()
   notify(op==='removeOccasion'?'Yearly date removed.':item.kind==='plans'?'Updated in Date ideas.':'Date saved for both of you.')
  }finally{
   if(alive){busy=false;pane.inert=false;close.disabled=false}
  }
 }
 function edit(item,type='plans'){
  if(!partner)return
  const row=item?.row
  const day=row?.date||selected
  const types=Object.entries(titleFor).filter(([k])=>k!=='start'||!model.origin)
  const yearless=row?.kind==='birthday'
  const value=yearless?selected:day
  const maxLength=type==='plans'?120:100
  show('editor',row?'Edit date':'Add a date',`<form class="cal-form">
   ${row?'':`<label>What are we saving?<select name="kind">${types.map(([key,text])=>opt(key,text,type)).join('')}</select></label>`}
   <label id="calName"><span></span><input name="title" required value="${esc(row?.title)}" maxlength="${maxLength}"></label>
   <label id="calDay"><span>Date</span><input name="date" type="date" required min="0001-01-01" max="9999-12-31" value="${value}"></label>
   <div class="cal-birth" hidden><label>Month<select name="month">
    ${monthNames.map((name,j)=>opt(j+1,name,Number(day.slice(5,7)))).join('')}</select></label>
    <label>Day<select name="day"></select></label></div>
   <label id="planBody">Details (optional)<textarea name="body" rows="3" maxlength="15000" placeholder="Where should we meet?">${esc(row?.body)}</textarea></label>
   <div class="cal-privacy">${glyph('heart')}<small></small></div>
   <div class="save-row"><button type="button" class="plain" id="calCancel">Cancel</button>
    <button class="leaf solid" type="submit"></button></div></form>`)
  const form=$('form'),f=form.elements
  function birthDays(){
   const current=Number(f.day.value||day.slice(8))
   const count=new Date(Date.UTC(2000,Number(f.month.value),0)).getUTCDate()
   f.day.innerHTML=Array.from({length:count},(_,n)=>opt(n+1,n+1,Math.min(count,current))).join('')
  }
  f.month.onchange=birthDays;birthDays()
  function choose(){
   type=f.kind?.value||type
   const birth=type==='birthday',plan=type==='plans',first=type==='start'
   $('#calDay').hidden=f.date.disabled=birth
   $('.cal-birth').hidden=!birth
   $('#planBody').hidden=!plan
   $('#calName').hidden=f.title.disabled=first
   f.date.max=first||type==='anniversary'?today():'9999-12-31'
   if(!birth&&f.date.value>f.date.max)f.date.value=''
   $('#calDay span').textContent=first?'When did we get together?':plan?'Date':'Original date'
   $('#calName span').textContent=birth?'Whose birthday?':'Title'
   f.title.placeholder=birth?'First name':plan?'Dinner by the river':'Our first trip'
   f.title.maxLength=plan?120:100
   $('.cal-privacy small').textContent=(row?.shared?'Shared with all visitors. ':'Only the two of you can see this. ')+
    (plan?'This plan also appears in Date ideas.':first?'Starts your desktop counter and anniversary countdown.':
     birth?'Repeats every year. A birthday card opens on the day.':'Counts down to this day every year.')
   $('button[type=submit]').textContent=row?'Save changes':plan?'Save plan':birth?'Save birthday':first?'Save our date':'Save anniversary'
  }
  if(f.kind)f.kind.onchange=choose
  choose()
  on('#calCancel',()=>item?detail(item):back())
  form.onsubmit=e=>{
   e.preventDefault()
   return act(()=>{
    const first=type==='start',plan=type==='plans',birth=type==='birthday'
    const title=first?'Our first day':f.title.value.trim()
    const date=birth?ymd(2000,Number(f.month.value),Number(f.day.value)):f.date.value
    if(!title||title.length>(plan?120:100))throw Error('Please check the name or title.')
    if(!validDay(date)||(!plan&&!birth&&date>today()))throw Error('Please check the date.')
    const id=first?firstDay:row?.id||crypto.randomUUID()
    if(plan||first){
     return change('save',{id,title,date,kind:plan?'plans':'timeline',updated:row?.updated,shared:!!row?.shared,
      body:plan?f.body.value.trim():'The day we got together.',link:'',gps:null,hasMedia:false,
      milestone:first||!!row?.milestone,...(plan?{stage:'planned',theme:row?.theme||'any'}:{})},date)
    }
    const record={id,title,date,kind:type,revision:row?.revision}
    const event=buildCalendar([],[record],firstDay,today(),true).upcoming[0]
    return change('saveOccasion',record,event.when)
   })()
  }
 }
 return {start,dispose,resume}
}
