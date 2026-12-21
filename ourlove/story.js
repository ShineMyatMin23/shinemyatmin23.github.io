import {icon} from './icons.js?v=9'

// Calendar dates are local to the reader. Use UTC only for subtraction so
// a daylight-saving change never moves the countdown by one day.
const dayNumber=d=>Date.parse(d+'T00:00:00Z')/86400000
const difference=(a,b)=>dayNumber(a)-dayNumber(b)
const year=d=>d.slice(0,4)
const valid=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(dayNumber(d))&&new Date(dayNumber(d)*86400000).toISOString().startsWith(d)
const days=n=>n.toLocaleString('en-US')+(n===1?' day':' days')
const ordinal=n=>n+(['th','st','nd','rd'][n%100>=11&&n%100<=13?0:n%10]||'th')
export function anniversary(since,now){
 if(!valid(since)||!valid(now)||since>now)return null
 let n=Math.max(1,Number(year(now))-Number(year(since)))
 function occurrence(i){
  const y=String(Number(year(since))+i).padStart(4,'0')
  const candidate=y+since.slice(4)
  // Celebrate February 29 on the last day of February in other years.
  return valid(candidate)?candidate:y+'-02-28'
 }
 if(occurrence(n)<now)n++
 const next=occurrence(n)
 return {elapsed:difference(now,since),next,remaining:difference(next,now),number:n}
}

const kinds={timeline:'Milestone',letter:'Letter',note:'Note',voice:'Voice memo',music:'Song',photo:'Photo',plans:'Date idea'}
const symbols={
 heart:'M12 21C10 19 2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 6-8 11-10 13Z',
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',add:'M12 5v14M5 12h14',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 edit:'M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4',
 album:'M3 6h18v15H3zM7 3h10M4 18l5-6 4 4 3-3 4 5M16 10h.1',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M9 15l2 2 4-4',
 link:'M9 15l6-6M7 11l-2 2a4.2 4.2 0 0 0 6 6l2-2M11 7l2-2a4.2 4.2 0 0 1 6 6l-2 2'
}
const glyph=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>'
const templates=['When we met','Our first date','Our first trip','Our first home']
const byDate=(a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)

export function openStory({pane,win,esc,date,today,api,media,partner,notify,firstDay,syncDate,position,openMemory,openPhotos}){
 const $=s=>pane.querySelector(s)
 const close=win.querySelector('#close')
 let alive=true,busy=false,observer,rollover,rows=[],events=[],available=[],origin,now
 win.classList.add('photo-book','story-book')
 function dispose(){
  alive=false;observer?.disconnect();clearInterval(rollover)
  close.disabled=false;win.oncancel=null;pane.inert=false
 }
 function render(title,body,compact=false){
  observer?.disconnect();clearInterval(rollover)
  win.classList.toggle('story-detail',compact)
  win.querySelector('.bar strong').textContent=title
  pane.innerHTML=body
  win.scrollTop=0
 }
 const action=fn=>async e=>{
  if(!alive||busy)return
  try{await fn(e)}catch(err){if(alive)notify(err)}
 }
 const on=(s,fn)=>{const element=$(s);if(element)element.onclick=action(fn)}
 const privacy=row=>!partner?'':row.shared?' · Shared':' · Private'
 async function start(focusId){
  try{
   const result=await api('list')
   if(!alive)return
   rows=result.filter(r=>Object.hasOwn(kinds,r.kind)&&valid(r.date)&&(partner||(r.shared===true&&r.id!==firstDay)))
   events=rows.filter(r=>r.kind==='timeline'||r.milestone).sort(byDate)
   available=partner?rows.filter(r=>r.kind!=='timeline'&&!r.milestone).sort((a,b)=>byDate(b,a)):[]
   origin=events.find(r=>r.id===firstDay)
   if(partner)syncDate(origin)
   if(position.setup&&partner&&!origin)return editor(null,true)
   position.setup=false
   overview(focusId)
  }catch(err){
   if(!alive)return
   render('Timeline','<div class="book-blank">Couldn’t open the timeline.<br><button id="retry" class="leaf">Try again</button></div>')
   on('#retry',()=>start(focusId));notify(err)
  }
 }
 async function change(op,item){
  if(!partner||busy||!alive)return
  busy=true;close.disabled=true;pane.inert=true;win.oncancel=e=>e.preventDefault()
  try{
   await api(op,op==='save'?{item}:{id:item.id,updated:item.updated})
   if(!alive)return
   if(item.id===firstDay)syncDate(op==='save'?item:null)
   if(position.setup){win.close();return}
   if(op==='save'&&position.year!==year(item.date))position.year=''
   await start(op==='save'?item.id:null)
  }finally{
   if(alive){busy=false;close.disabled=false;pane.inert=false;win.oncancel=null}
  }
 }
 function hero(){
  const count=origin&&anniversary(origin.date,now)
  if(!partner)return `<div class="story-copy">
    <span class="story-kicker">Guest · Read only</span>
    <h2>Our <em>story</em></h2>
    <p>${events.length?'A few moments we’d like to share.':'We haven’t shared any milestones yet.'}</p>
    ${events.length?'':'<button class="leaf" id="sharedPhotos">'+glyph('album')+'View shared photos</button>'}
   </div>`
  if(!count)return `<div class="story-copy">
    <span class="story-kicker">Our story</span>
    <h2>When did <em>we</em> begin?</h2>
    <p>Set the day we got together to start our anniversary countdown.</p>
    <button class="leaf" id="ourDate">${glyph('calendar')}Set our date</button>
   </div>`
  const label=ordinal(count.number)+' anniversary'
  return `<div class="story-copy">
    <button id="ourDate" aria-label="Edit our date, ${date(origin.date)}" class="story-kicker">Since ${date(origin.date)} ${glyph('edit')}</button>
    <h2>${count.elapsed===0?'Our first <em>day</em>':days(count.elapsed)+' <em>together</em>'}</h2>
    <div class="anniversary${count.remaining?'':' celebrating'}">${glyph('heart')}<span>
     <strong>${count.remaining?'Our '+label+' in '+days(count.remaining):'Happy '+label+'!'}</strong>
     <small>${date(count.next)} · Only us</small></span>
    </div>
   </div>`
 }
 function visual(r,i){
  if(r.kind==='photo'&&r.hasMedia)return '<img alt="" decoding="async" class="story-print" data-shot="'+i+'">'
  return icon(r.kind)
 }
 function loadShots(list){
  observer?.disconnect()
  const load=async img=>{
   if(!alive||!pane.contains(img))return
   try{
    const src=await media(list[img.dataset.shot])
    if(alive&&pane.contains(img))img.src=src
   }catch{if(pane.contains(img))img.outerHTML=icon('photo')}
  }
  if(typeof IntersectionObserver==='function'){
   const watcher=new IntersectionObserver(changes=>{
    for(const item of changes)if(item.isIntersecting){watcher.unobserve(item.target);load(item.target)}
   },{root:win,rootMargin:'120px'})
   observer=watcher
  }
  for(const img of pane.querySelectorAll('[data-shot]'))observer?observer.observe(img):load(img)
 }
 function overview(focusId){
  now=today()
  const years=[...new Set(events.map(r=>year(r.date)))]
  if(!years.includes(position.year))position.year=''
  const filters=events.length>1?`<div class="story-filters">
    ${years.length>1?`<select id="storyYear" aria-label="Filter by year"><option value="">All years</option>
    ${years.map(y=>'<option '+(y===position.year?'selected':'')+'>'+y+'</option>').join('')}</select>`:''}
    <button class="plain" id="reverse">${position.reverse?'↓ Newest first':'↑ Oldest first'}</button>
   </div>`:''
  const controls=partner?`<div class="story-actions">
    ${available.length?'<button id="linkMemory" class="leaf">'+glyph('link')+'Link a memory</button>':''}
    <button id="add" class="leaf solid">${glyph('add')}Add milestone</button>
   </div>`:''
  render('Timeline',`<section class="story-cover${events.length?'':' story-cover-empty'}">${hero()}</section>
   ${controls||filters?'<div class="story-tools">'+filters+controls+'</div>':''}
   <div id="chapters"></div>`)
  on('#ourDate',()=>{position.scroll=win.scrollTop;editor(origin,true)})
  on('#sharedPhotos',openPhotos)
  on('#add',()=>{position.scroll=win.scrollTop;editor()})
  on('#linkMemory',()=>{position.scroll=win.scrollTop;picker()})
  on('#reverse',()=>{
   position.reverse=!position.reverse
   $('#reverse').textContent=position.reverse?'↓ Newest first':'↑ Oldest first'
   draw()
  })
  if($('#storyYear'))$('#storyYear').onchange=e=>{position.year=e.target.value;draw()}
  const draw=()=>{
   const list=events.filter(r=>!position.year||year(r.date)===position.year)
   if(position.reverse)list.reverse()
   if(!list.length){
    $('#chapters').innerHTML=partner?'<div class="first-chapter">'+glyph('heart')+'<h3>Our first chapter</h3><p>Add the day we met, our first date, or a little moment we still talk about.</p></div>':''
    return
   }
   let lastYear='',html=''
   for(const [i,r] of list.entries()){
    if(year(r.date)!==lastYear){
     lastYear=year(r.date)
     html+='<h3 class="chapter-year">'+lastYear+'</h3>'
    }
    const offset=difference(r.date,now)
    const badge=offset===0?'Today':offset>0?'In '+days(offset):r.date.slice(5)===now.slice(5)?'On this day':''
    const label=r.id===firstDay?'Our start':kinds[r.kind]
    const stamp=new Date(r.date+'T12:00').toLocaleDateString('en-GB',{month:'long',day:'numeric'})
    html+=`<div class="story-stop${offset>0?' upcoming':''}">
     <span class="story-stamp" aria-hidden="true">${stamp}${badge?'<b>'+badge+'</b>':''}</span>
     <span class="story-node" aria-hidden="true">${glyph('heart')}</span>
     <button class="entry" data-event="${i}" ${focusId===r.id?'data-current':''}>
      ${visual(r,i)}
      <span class="story-caption">
       <small>${date(r.date)}${badge?'<b>'+badge+'</b>':''}</small>
       <strong>${esc(r.title)}</strong>
       ${r.body&&!['letter','voice'].includes(r.kind)?'<span class="excerpt">'+esc(String(r.body).slice(0,180))+'</span>':''}
       <span class="story-kind">${label+privacy(r)}</span>
      </span>${glyph('next')}
     </button>
    </div>`
   }
   $('#chapters').innerHTML='<div class="road">'+html+'</div>'
   for(const b of pane.querySelectorAll('[data-event]'))b.onclick=action(()=>{
    position.scroll=win.scrollTop
    return read(list,Number(b.dataset.event))
   })
   loadShots(list)
  }
  draw()
  win.scrollTop=position.scroll||0
  const current=$('[data-current]')
  if(current){
   const bounds=current.getBoundingClientRect(),frame=win.getBoundingClientRect()
   if(bounds.bottom>frame.bottom||bounds.top<frame.top+60)current.scrollIntoView?.({block:'center'})
   current.focus({preventScroll:true})
  }
  rollover=setInterval(()=>{
   if(!document.hidden&&today()!==now){position.scroll=win.scrollTop;overview()}
  },15000)
 }
 function read(list,index){
  const row=list[index]
  if(row.kind!=='timeline')return openMemory(row)
  const first=row.id===firstDay
  render('Milestone',`<div class="book-nav">
   <button id="list" class="plain">${glyph('back')}Timeline</button>
   ${partner?'<button class="leaf" id="edit">'+glyph('edit')+'Edit</button>':''}
   </div>
   <article class="story-page">
    <span class="story-kicker">${date(row.date)+privacy(row)}</span>
    <h2>${esc(row.title)}</h2>
    ${row.body?'<p>'+esc(row.body)+'</p>':''}
    ${glyph('heart')}
   </article>
   ${list.length>1?`<div class="story-turn">
    <button id="prev" class="plain" ${index===0?'disabled':''}>${glyph('back')}Previous</button>
    <small>${index+1} / ${list.length}</small>
    <button id="next" class="plain" ${index===list.length-1?'disabled':''}>Next${glyph('next')}</button>
   </div>`:''}
   ${partner?'<button id="del" class="plain">'+(first?'Remove our date':'Delete milestone')+'</button>':''}`,true)
  on('#list',()=>overview(row.id))
  on('#prev',()=>read(list,index-1))
  on('#next',()=>read(list,index+1))
  on('#edit',()=>editor(row,first))
  on('#del',()=>{
   if(confirm(first?'Remove this milestone and stop the anniversary and desktop counters for both of you?':'Delete this milestone for both of you?'))return change('delete',row)
  })
 }
 function editor(row,first=false){
  if(!partner)return
  const title=first?(row?'Edit our date':'Our first day'):(row?'Edit milestone':'New milestone')
  const examples=!row&&!first?`<div class="story-ideas">${templates.map((t,i)=>'<button type="button" data-idea="'+i+'">'+t+'</button>').join('')}</div>`:''
  render(title,`<form class="story-form">
    ${first?'<div class="story-guidance">'+glyph('lock')+'<span>Only you two can see this date. It sets the desktop counter and your yearly anniversary.</span></div>':''}
    ${examples}
    ${!first||row?`<label>Title<input name="title" maxlength="120" required placeholder="A moment to remember" value="${esc(row?.title)}"></label>`:''}
    <label>${first?'When did we get together?':'Date'}<input name="date" required type="date" min="0001-01-01" max="${first?today():'9999-12-31'}" value="${esc(row?.date)}"></label>
    <label>Our story (optional)<textarea name="body" maxlength="15000" placeholder="What do we want to remember about this day?">${esc(row?.body)}</textarea></label>
    ${first?'':`<label class="book-check"><input type="checkbox" name="shared" ${row?.shared?'checked':''}>Share with all visitors</label>
    <small>Sharing lets anyone with the link read the title, date and story.</small>`}
    <div class="save-row"><button id="cancel" type="button" class="plain">Cancel</button>
     <button class="leaf solid" type="submit">${first?'Save our date':'Save milestone'}</button></div>
   </form>`,true)
  const f=$('form').elements
  for(const button of pane.querySelectorAll('[data-idea]'))button.onclick=()=>{
   f.title.value=templates[button.dataset.idea]
   f.date.focus()
  }
  on('#cancel',()=>position.setup?win.close():overview(row?.id))
  $('form').onsubmit=e=>{
   e.preventDefault()
   return action(()=>{
    const title=first&&!row?'Our first day':f.title.value.trim()
    if(!title)throw Error('Please enter a title.')
    if(!valid(f.date.value)||(first&&f.date.value>today()))throw Error('Please check the date.')
    const body=f.body.value.trim()
    return change('save',{id:first?firstDay:row?.id||crypto.randomUUID(),kind:'timeline',date:f.date.value,
     title,body:first&&!body&&!row?'The day we got together.':body,shared:!first&&f.shared.checked,
     milestone:true,updated:row?.updated,gps:null,link:'',hasMedia:false})
   })()
  }
 }
 function picker(){
  if(!partner)return
  render('Link a memory',`<div class="book-nav"><button id="list" class="plain">${glyph('back')}Timeline</button></div>
   <p>Choose a memory to add to the timeline. Its privacy stays the same.</p>
   <input class="story-search" type="search" aria-label="Search memories" placeholder="Search by title, type or date">
   <div class="story-options"></div>`,true)
  on('#list',()=>overview())
  const search=$('.story-search')
  function results(){
   const q=search.value.trim().toLowerCase()
   const matches=available.filter(r=>[r.title,kinds[r.kind],date(r.date),r.date].join(' ').toLowerCase().includes(q))
   $('.story-options').innerHTML=matches.map((r,i)=>`<button data-choice="${i}" class="story-option">
     ${visual(r,i)}
     <span><small>${kinds[r.kind]+privacy(r)}</small><b>${esc(r.title)}</b><small>${date(r.date)}</small></span>
     ${glyph('add')}</button>`).join('')||'<p>No matching memories.</p>'
   for(const b of pane.querySelectorAll('[data-choice]'))b.onclick=action(()=>change('save',{...matches[b.dataset.choice],milestone:true}))
   loadShots(matches)
  }
  search.oninput=results
  results()
 }
 return {start,dispose}
}
