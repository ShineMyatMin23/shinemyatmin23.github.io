import {icon} from './icons.js?v=11'
import {buildCalendar,validDay,dayLabel,countdown} from './dates.js?v=1'

const types={all:'All types',photo:'Photos',letter:'Letters',note:'Notes',voice:'Voice memos',
 music:'Songs',plans:'Date ideas',timeline:'Timeline',map:'Map pins',birthday:'Birthdays',anniversary:'Anniversaries'}
const tags={photo:'Photo',letter:'Letter',note:'Note',voice:'Voice memo',music:'Song',plans:'Date idea',
 timeline:'Milestone',birthday:'Birthday',anniversary:'Anniversary'}
const paths={
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6',
 heart:'M12 21C10 19 2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 6-8 11-10 13Z',
 back:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 15h2m4 0h2',
 shuffle:'M3 6h2c5 0 9 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c2-3 3-3 5-3h2m-3-3 3 3-3 3',
 sync:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 close:'m6 6 12 12M6 18 18 6',pin:'M12 22S4 13 4 9a8 8 0 1 1 16 0c0 4-8 13-8 13ZM15 9a3 3 0 1 0-6 0 3 3 0 1 0 6 0'
}
const glyph=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const special=r=>r.kind==='birthday'||r.kind==='anniversary'
const fold=s=>String(s??'').toLowerCase().normalize('NFD').replace(/([a-z])[\u0300-\u036f]+/g,'$1').normalize('NFC')
const tokens=q=>fold(q).trim().split(/\s+/).filter(Boolean)
const defaults=()=>({query:'',kind:'all',hearts:false,from:'',to:'',oldest:false})
const topic=r=>r.kind==='plans'?(r.stage==='done'?'Date together':r.stage==='planned'?'Date plan':'Date idea'):tags[r.kind]
const label=r=>r.kind==='birthday'?r.title+'’s birthday':r.title
const fullDate=day=>dayLabel(day,{day:'numeric',month:'long',year:'numeric'})
const invalid=f=>!!(f.from&&f.to&&f.from>f.to)

// Only permitted records enter this in-memory index. Birthdays use the next
// occurrence so the internal placeholder year never becomes searchable.
export function indexMemories(entries,dates,firstDay,now,partner){
 const result=[]
 function add(row,day){
  const keywords=[label(row),row.body,row.link,topic(row),types[row.kind],day,fullDate(day),
   row.milestone?'timeline milestone':'',row.stage,row.theme,row.place,row.album]
  if(row.kind==='anniversary')keywords.push(row.date,fullDate(row.date))
  result.push({row,day,text:fold(keywords.join(' '))})
 }
 for(const entry of entries){
  if(!Object.hasOwn(tags,entry.kind)||special(entry)||!validDay(entry.date)||entry.waiting||
     entry.deliver&&!(Date.parse(entry.deliver)<=Date.now())||!partner&&(!entry.shared||entry.id===firstDay))continue
  const row={...entry,favorite:partner&&!!entry.favorite}
  if(!partner){
   if(entry.shared!==true)continue
   delete row.gps;delete row.place;delete row.album
  }
  add(row,row.date)
 }
 if(partner){
  for(const item of buildCalendar([],dates,firstDay,now,true).upcoming)add({...item.row,shared:false},item.when)
 }
 return result.sort((a,b)=>b.day.localeCompare(a.day)||String(b.row.updated||'').localeCompare(String(a.row.updated||''))||
  String(a.row.id).localeCompare(String(b.row.id)))
}
export function filterIndex(index,filter){
 const {kind,from,to,hearts,oldest}=filter,words=tokens(filter.query)
 if(invalid(filter))return []
 const result=index.filter(({row,day,text})=>{
  if(hearts&&!row.favorite||from&&day<from||to&&day>to)return false
  if(kind==='map'){if(row.kind!=='photo'||!row.gps)return false}
  else if(kind!=='all'&&kind!==row.kind&&!(kind==='timeline'&&row.milestone))return false
  return words.every(word=>text.includes(word))
 })
 return oldest?result.reverse():result
}
export function canRevisit(item,now){
 return !special(item.row)&&item.day<=now&&(item.row.kind!=='plans'||item.row.stage==='done')
}
function excerpt(r,term){
 const source=[r.body,r.place,r.album].filter(Boolean).map(s=>String(s).trim().replace(/\s+/g,' '))
 const words=tokens(term)
 for(const value of source){
  const lower=fold(value)
  for(const word of words){
   const match=lower.indexOf(word)
   if(match<0)continue
   const start=Math.max(0,match-24)
   return (start?'…':'')+value.slice(start,start+125)
  }
 }
 return source[0]?.slice(0,125)||''
}

export function openSearch({pane,win,api,notify,esc,date,today,open,firstDay,media,partner,stopSound}){
 const $=s=>pane.querySelector(s),all=s=>[...pane.querySelectorAll(s)]
 const close=win.querySelector('#close')
 const name=partner?'Search & favorites':'Search memories'
 const batch=20
 let alive=true,loading=false,busy=false,polling=false,revision=0,active=0,readAt=0,asOf=''
 let index=[],matches=[],dealt=new Set(),filters=defaults(),shown=batch,expanded=false
 let page='loading',current=null,previous=null,spot=null,spotFailed=false,watcher,queue=[],scroll=0,returnKey
 const cache=new Map()
 const act=fn=>async e=>{
  if(!alive||busy)return
  try{await fn(e)}catch(error){if(alive)notify(error)}
 }
 const on=(sel,fn)=>{const el=$(sel);if(el)el.onclick=act(fn)}
 const lock=async fn=>{
  if(busy||!alive)return
  pane.inert=true;close.disabled=true;busy=true
  try{await fn()}finally{
   if(alive){pane.inert=false;close.disabled=false;busy=false}
  }
 }
 function clear(){
  watcher?.disconnect();queue=[]
  for(const el of all('audio')){el.pause();el.removeAttribute('src')}
 }
 function render(which,html){
  clear();page=which
  win.classList.toggle('find-reading',which==='detail')
  win.querySelector('.bar strong').textContent=name
  pane.innerHTML=html;win.scrollTop=0
 }
 function dispose(){
  alive=false;revision++;clear();clearInterval(interval)
  document.removeEventListener('visibilitychange',visible)
  index=[];matches=[];cache.clear();dealt.clear()
  win.classList.remove('find-room','find-reading')
  close.disabled=false;pane.inert=false
 }
 function visible(){
  if(!alive||!win.isConnected||document.hidden||loading||busy)return
  if(page==='list'&&today()!==asOf)return start()
  if(partner)poll()
 }
 const interval=setInterval(visible,partner?8000:30000)
 document.addEventListener('visibilitychange',visible)
 win.classList.add('photo-book','find-room')
 async function poll(){
  if(!partner||polling||!alive||loading||busy)return
  polling=true
  const mark=revision
  try{
   const latest=await api('spotlight')
   if(!alive||busy||mark!==revision)return
   if(latest?.token!==spot?.token||spotFailed){
    spot=latest;spotFailed=false;paintPick()
   }
  }catch{
   if(alive&&mark===revision&&!spotFailed){spotFailed=true;paintPick()}
  }finally{polling=false}
 }
 function paintPick(){
  const el=$('#findPick')
  if(!el)return
  if(page==='list'&&$('#findRandom').disabled){
   $('.find-feature').hidden=!partner||(!spot&&!spotFailed)
  }
  el.hidden=!partner||(!spot&&!spotFailed)||(!spotFailed&&current?.row.id===spot?.entry)
  if(el.hidden){el.replaceChildren();return}
  el.innerHTML=spotFailed?'<button id="findReconnect" class="plain">'+glyph('sync')+'Retry shared pick</button>':
   `<button id="openPick" class="leaf">${glyph('heart')}Open our pick${glyph('next')}</button>`
  on('#findReconnect',poll)
  on('#openPick',async()=>{
   const target=spot?.entry
   if(!target)return
   if(page==='list')scroll=win.scrollTop
   await lock(async()=>{
    const records=await api('list')
    if(!alive)return
    const item=indexMemories(records.filter(r=>r.id===target),[],firstDay,today(),true)[0]
    if(!item||!canRevisit(item,today())){
     await start();notify('That pick is no longer available. Try a new one.')
     return
    }
    const old=index.find(i=>i.row.id===target&&!special(i.row))
    if(old)Object.assign(old,item)
    else index.unshift(item)
    detail(old||item,true)
   })
  })
 }
 async function start(focus=false){
  const mark=++revision
  loading=true
  const reopen=current?.row
  const savedScroll=win.scrollTop
  render('loading','<div class="book-blank" role="status">Gathering memories…</div>')
  try{
   const [rows,annual]=await Promise.all([api('list'),partner?api('occasions'):[]])
   if(!alive||mark!==revision)return
   asOf=today();readAt=Date.now()
   index=indexMemories(rows,annual,firstDay,asOf,partner)
   cache.clear();current=null
   const fresh=reopen&&index.find(i=>i.row.id===reopen.id&&i.row.kind===reopen.kind)
   if(fresh&&!focus){detail(fresh);win.scrollTop=savedScroll}
   else{
    library(focus)
    if(!focus)win.scrollTop=reopen?scroll:savedScroll
   }
  }catch(error){
   if(!alive||mark!==revision)return
   index=[];matches=[];current=null
   render('error','<div class="book-blank">Couldn’t open your memories.<br><button id="findRetry" class="leaf">Try again</button></div>')
   on('#findRetry',()=>start(true));notify(error)
  }finally{
   if(mark===revision){loading=false;if(partner)poll()}
  }
 }
 function resume(stale,focus){
  if(loading||busy)return
  if(stale||Date.now()-readAt>30000||asOf!==today())return start(focus)
  if(focus){
   if(page!=='list')library(true)
   else $('#findText')?.focus()
  }
  if(partner)return poll()
 }
 function heart(item,n){
  if(!partner)return ''
  const loved=!!item.row.favorite
  return `<button type="button" class="find-heart" data-heart="${n}" aria-pressed="${loved}"
    aria-label="${esc((loved?'Remove from favorites, ':'Add to favorites, ')+label(item.row))}">${glyph('heart')}</button>`
 }
 async function favorite(item,b){
  const row=item.row,wanted=!row.favorite
  await lock(async()=>{
   await api('favorite',{id:row.id,kind:row.kind,wanted})
   if(!alive)return
   row.favorite=wanted
   b.setAttribute('aria-pressed',String(wanted))
   b.setAttribute('aria-label',(wanted?'Remove from favorites, ':'Add to favorites, ')+label(row))
   if(page==='list'&&filters.hearts&&!wanted)results()
   else if(page==='list')heartCount()
   notify(wanted?'Saved to your shared favorites.':'Removed from favorites.')
  })
 }
 function heartCount(){
  const count=$('#findCount')
  if(count)count.textContent=String(index.filter(i=>i.row.favorite).length)
 }
 function restore(){
  library(false)
  win.scrollTop=scroll
  if(returnKey)all('[data-result]').find(b=>matches[b.dataset.result]?.row.id===returnKey)?.focus({preventScroll:true})
 }
 function library(focus){
  current=null
  const options=Object.entries(types).filter(([key])=>partner||!['map','birthday','anniversary'].includes(key))
  render('list',`<div class="find-tools">
    <div class="find-query">${glyph('search')}<input type="search" id="findText" maxlength="250" autocomplete="off" enterkeyhint="search"
      placeholder="${partner?'Search titles, words, places…':'Search shared memories…'}" aria-label="Search all memories" value="${esc(filters.query)}">
     <button aria-label="Clear search text" id="clearFind">${glyph('close')}</button></div>
    <button class="plain" id="findRefresh" title="Refresh memories" aria-label="Refresh memories">${glyph('sync')}</button>
    <div class="find-options">
     <select id="findKind" aria-label="Memory type">${options.map(([id,text])=>`<option value="${id}" ${filters.kind===id?'selected':''}>${text}</option>`).join('')}</select>
     <button class="leaf" id="findDates" aria-controls="findRange" aria-expanded="${expanded}">${glyph('calendar')}Dates</button>
     ${partner?`<button class="leaf" id="findHearts" aria-label="Favorites" aria-pressed="${filters.hearts}">${glyph('heart')}Favorites <span id="findCount"></span></button>`:''}
    </div>
   </div>
   <div id="findRange" ${expanded?'':'hidden'}>
    <label>From<input id="findFrom" min="0001-01-01" max="9999-12-31" type="date" value="${filters.from}"></label>
    <label>Through<input id="findTo" min="0001-01-01" max="9999-12-31" type="date" value="${filters.to}"></label>
    <button id="clearDates" class="plain">Clear dates</button>
   </div>
   <div class="find-feature">
    <div><h2></h2><small></small></div>
    <div class="find-actions"><div id="findPick" aria-live="polite" hidden></div>
    <button class="leaf solid" id="findRandom">${glyph('shuffle')}${partner?'Surprise us':'Surprise me'}</button></div>
   </div>
   <div class="find-meta"><span id="findSummary" role="status"></span>
    <button id="findReset" class="plain">Clear all</button>
    <button class="plain" id="findOrder"></button></div>
   <div id="findResults"></div>`)
  const change=()=>{shown=batch;dealt.clear();results()}
  const input=$('#findText')
  input.oninput=()=>{filters.query=input.value;change()}
  on('#clearFind',()=>{input.value='';input.oninput();input.focus()})
  on('#findRefresh',()=>start())
  $('#findKind').onchange=e=>{filters.kind=e.target.value;change()}
  on('#findHearts',()=>{filters.hearts=!filters.hearts;change()})
  on('#findDates',()=>{
   expanded=!expanded
   $('#findRange').hidden=!expanded;$('#findDates').setAttribute('aria-expanded',String(expanded))
  })
  for(const [id,key] of [['#findFrom','from'],['#findTo','to']]){
   $(id).onchange=e=>{filters[key]=validDay(e.target.value)?e.target.value:'';change()}
  }
  on('#clearDates',()=>{$('#findFrom').value=$('#findTo').value=filters.from=filters.to='';change()})
  on('#findReset',()=>{filters=defaults();shown=batch;expanded=false;dealt.clear();library(false)})
  on('#findOrder',()=>{filters.oldest=!filters.oldest;change()})
  on('#findRandom',surprise)
  results();paintPick()
  if(focus&&window.matchMedia?.('(pointer:fine)').matches)input.focus({preventScroll:true})
 }
 function results(){
  watcher?.disconnect();queue=[]
  matches=filterIndex(index,filters)
  const {from,to,query,hearts,kind,oldest}=filters
  const activeFilter=!!(query.trim()||hearts||from||to||kind!=='all')
  $('#findReset').hidden=!activeFilter
  $('#clearFind').hidden=!query
  $('#findHearts')?.setAttribute('aria-pressed',String(hearts))
  heartCount()
  $('#findDates').classList.toggle('filtered',!!(from||to))
  $('#findOrder').textContent=oldest?'↑ Oldest first':'↓ Newest first'
  $('#findOrder').disabled=matches.length<2
  $('#findSummary').textContent=matches.length+(matches.length===1?' memory':' memories')
  const canPick=matches.some(item=>canRevisit(item,asOf))
  $('#findRandom').disabled=!canPick
  $('#findRandom').hidden=!canPick
  $('.find-feature h2').textContent=partner?(canPick?'Revisit a memory':'Our latest pick'):'A look back'
  $('.find-feature small').textContent=partner?(canPick?'Pick a past memory from these results for both of you.':'Your shared pick is separate from these filters.'):'Pick a random moment from the shared results.'
  $('.find-feature').hidden=!canPick&&(!partner||!spot&&!spotFailed)
  const root=$('#findResults')
  if(!matches.length){
   const msg=invalid(filters)?'Choose an end date on or after the start date.':
    !index.length?partner?'Add a memory in any folder to find it here.':'No memories have been shared yet.':
    hearts&&!index.some(i=>i.row.favorite)?'Tap a heart beside a memory to save it for both of you.':
    'Try a different word or clear a filter.'
   root.innerHTML=`<div class="find-blank">${icon(hearts?'letter':'search')}<h3>${invalid(filters)?'Check the dates':hearts?'No favorites here':'No memories found'}</h3>
    <small>${msg}</small></div>`
   if(invalid(filters)){$('#findRange').hidden=false;expanded=true;$('#findDates').setAttribute('aria-expanded','true')}
   return
  }
  root.innerHTML=`<div class="find-list">${matches.slice(0,shown).map((item,n)=>{
   const {row,day}=item
   const text=special(row)?countdown(day,asOf):excerpt(row,query)
   const pic=row.kind==='photo'&&row.hasMedia
   return `<div class="find-row">
    <button class="find-main" data-result="${n}">
     <span class="find-art">${icon(special(row)?'calendar':row.kind)}${pic?`<img alt="" data-find-img="${n}">`:''}</span>
     <span class="find-caption"><small>${topic(row)} · ${date(day)}</small>
      <b dir="auto">${esc(label(row))}</b>
      ${text?`<span dir="auto">${esc(text)}</span>`:''}
     </span>${partner?'':glyph('next')}
    </button>${heart(item,n)}
   </div>`
  }).join('')}</div>
  ${matches.length>shown?`<button id="findMore" class="leaf">Show more (${matches.length-shown})</button>`:''}`
  for(const b of all('[data-result]'))b.onclick=act(()=>{
   scroll=win.scrollTop
   const item=matches[b.dataset.result]
   returnKey=item.row.id
   detail(item)
  })
  for(const b of all('[data-heart]'))b.onclick=act(()=>favorite(matches[b.dataset.heart],b))
  on('#findMore',()=>{
   const n=shown;shown+=batch;results()
   $('[data-result="'+n+'"]')?.focus({preventScroll:true})
  })
  thumbnails()
 }
 // Load only the visible images. Two requests at a time keep the phone responsive.
 function thumbnails(){
  const include=el=>{
   if(!pane.contains(el))return
   queue.push({el,row:matches[el.dataset.findImg].row})
   drain()
  }
  if(typeof IntersectionObserver==='function'){
   const obs=new IntersectionObserver(changes=>{
    for(const hit of changes)if(hit.isIntersecting){obs.unobserve(hit.target);include(hit.target)}
   },{root:win,rootMargin:'80px'})
   watcher=obs
  }
  for(const el of all('[data-find-img]'))watcher?watcher.observe(el):include(el)
 }
 function drain(){
  while(alive&&active<2&&queue.length){
   const {el,row}=queue.shift()
   if(!pane.contains(el))continue
   const key=row.id+'-'+row.updated
   active++
   if(!cache.has(key)){
    if(cache.size>=12)cache.delete(cache.keys().next().value)
    cache.set(key,media(row))
   }
   cache.get(key).then(src=>{
    if(alive&&pane.contains(el)){
     el.onload=()=>el.classList.add('loaded')
     el.src=src
    }
   }).catch(()=>cache.delete(key)).finally(()=>{active--;drain()})
  }
 }
 async function surprise(){
  const pool=filterIndex(index,filters).filter(i=>canRevisit(i,today()))
  if(!pool.length)return
  const last=partner?spot?.entry||previous:previous
  let options=pool.filter(i=>!dealt.has(i.row.id)&&i.row.id!==last)
  if(!options.length){
   dealt.clear()
   options=pool.length>1?pool.filter(i=>i.row.id!==last):pool
  }
  const item=options[Math.floor(Math.random()*options.length)]
  if(page==='list'){scroll=win.scrollTop;returnKey=null}
  await lock(async()=>{
   if(partner){
    revision++
    spot=await api('spotlight',{id:item.row.id})
    spotFailed=false
   }
   if(!alive)return
   previous=item.row.id;dealt.add(previous)
   detail(item,true)
  })
 }
 function detail(item,picked=false){
  const {row,day}=item
  current=item
  const photo=row.kind==='photo'&&row.hasMedia,voice=row.kind==='voice'&&row.hasMedia
  const showMap=partner&&row.kind==='photo'&&row.gps
  const caption=partner?(row.shared?' · Shared with guests':' · Only us'):''
  const dates=special(row)?`<p class="find-annual">${countdown(day,today())}${row.kind==='anniversary'?' · Since '+date(row.date):''}</p>`:''
  const another=picked&&filterIndex(index,filters).some(i=>i.row.id!==row.id&&canRevisit(i,today()))
  render('detail',`<div class="book-nav">
    <button id="findBack" class="plain">${glyph('back')}Results</button>
    <div id="findPick" aria-live="polite" hidden></div>
    ${heart(item,0)}
   </div>
   <article class="find-page ${picked?'picked':''}">
    ${picked?`<span class="find-ribbon">${partner?'Picked for us':'A little surprise'}</span>`:''}
    ${photo?'<img class="find-full" hidden alt="'+esc(row.title)+'">':icon(special(row)?'calendar':row.kind)}
    <small>${topic(row)} · ${fullDate(day)}${caption}</small>
    <h2 dir="auto">${esc(label(row))}</h2>
    ${dates}
    ${voice?'<audio controls hidden aria-label="Play voice memo"></audio>':''}
    ${voice||photo?'<small class="find-loading" role="status">Opening…</small>':''}
    ${row.album||row.place?`<small>${esc([row.album,row.place].filter(Boolean).join(' · '))}</small>`:''}
    ${row.body?`<p dir="auto" class="find-text">${esc(row.body)}</p>`:''}
    <div class="find-links">
     ${row.kind==='photo'?'<button class="leaf" id="openPhoto">Open in Photos</button>':''}
     ${showMap?'<button class="leaf" id="openMap">'+glyph('pin')+'View on map</button>':''}
     ${row.kind==='music'?'<button class="leaf" id="openSong">Open in Our songs</button>':''}
     ${another?`<button class="leaf solid" id="findAgain">${glyph('shuffle')}Pick another</button>`:''}
    </div>
   </article>`)
  on('#findBack',restore)
  on('#findAgain',surprise)
  on('[data-heart]',e=>favorite(item,e.currentTarget))
  on('#openPhoto',()=>open('photo',{photoId:row.id}))
  on('#openMap',()=>open('map',{focus:row.gps}))
  on('#openSong',()=>open('music',{songId:row.id}))
  if(photo||voice){
   const el=$(photo?'.find-full':'audio'),status=$('.find-loading')
   if(voice)el.onplay=stopSound
   const fail=()=>{el.hidden=true;status.textContent='Unable to open this file. Go back and refresh to try again.'}
   el.onerror=fail
   media(row).then(src=>{
    if(!alive||!pane.contains(el))return
    el.src=src;el.hidden=false;status.textContent=''
   }).catch(fail)
  }
  paintPick()
  $('#findBack').focus({preventScroll:true})
 }
 return {start,dispose,resume}
}
