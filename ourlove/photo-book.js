import {photo} from './media.js?v=3'
import {globe,position,regionFor,validPin} from './world.js?v=3'

const icons={
 album:'M3 6h18v15H3zM7 3h10M4 18l5-6 4 4 3-3 4 5M16 10h.1',
 map:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 heart:'M12 21S2 14.5 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6.5-10 13-10 13Z',
 edit:'M4 16 16 4l4 4L8 20l-5 1Z M13 7l4 4',
 reset:'M21 12a9 9 0 1 1-9-9 9 9 0 0 1 9 9ZM15.5 8.5l-2.1 5-5 2 2.1-5z',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
 film:'M3 5h18v14H3zM10 9l5 3-5 3Z'
}
const svg=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[name]+'"/></svg>'
const count=n=>n+(n===1?' photo':' photos')
const check=(name,label,value)=>'<label class="book-check"><input type="checkbox" name="'+name+'" '+(value?'checked':'')+'>'+label+'</label>'
const addButton='<button class="leaf solid" id="add">'+svg('plus')+'Add photos</button>'
const atlasPanel=picker=>`<div class="atlas-panel ${picker?'picker':''}">
 <canvas id="world" tabindex="0" aria-label="Interactive globe. Use arrows to rotate, plus and minus to zoom, Home to reset."></canvas>
 <div class="zoom-keys">${[['in','plus','Zoom in'],['out','minus','Zoom out'],['reset','reset','Reset globe']].map(([op,i,name])=>'<button type="button" data-zoom="'+op+'" title="'+name+'" aria-label="'+name+'">'+svg(i)+'</button>').join('')}</div>
 ${picker?'<div class="sight" aria-hidden="true">+</div>':'<span class="north" aria-hidden="true">N<br>✧</span>'}
</div>`

export function openBook({win,pane,partner,esc,api,media,timeline,today,date,notify,open,options={}}){
 const $=s=>pane.querySelector(s)
 const title=win.querySelector('.bar strong')
 const cache=new Map()
 let alive=true,ticket=0,view,observer,moveKeys,rows=[],mode='all',album='',search='',mapReturn=null
 let busy=false,reading
 function reset(){
  reading=null
  ticket++
  view?.dispose();view=null
  observer?.disconnect()
  if(moveKeys)document.removeEventListener('keydown',moveKeys)
  moveKeys=null
 }
 function render(heading,html){
  reset()
  title.textContent=heading
  pane.innerHTML=html
  win.scrollTop=0
 }
 function action(fn){
  return async e=>{try{await fn(e)}catch(err){if(alive)notify(err)}}
 }
 function on(sel,fn){
  const el=$(sel)
  if(el)el.onclick=action(fn)
 }
 function dispose(){
  alive=false;reset();cache.clear()
  win.oncancel=null
  win.querySelector('#close').disabled=false
 }
 async function write(task){
  if(busy||!alive||!partner)return
  busy=true
  const close=win.querySelector('#close')
  close.disabled=true
  win.oncancel=e=>e.preventDefault()
  pane.inert=true
  try{await task()}finally{
   busy=false;pane.inert=false;close.disabled=false;win.oncancel=null
  }
 }
 function loadImage(img,r){
  const key=r.id+'-'+r.updated
  if(!cache.has(key)){
   if(cache.size>=16)cache.delete(cache.keys().next().value)
   cache.set(key,media(r))
  }
  cache.get(key).then(src=>{
   if(alive&&pane.contains(img)&&!img.hasAttribute('src'))img.src=src
  }).catch(()=>{
   cache.delete(key)
   if(pane.contains(img))img.alt='Photo unavailable'
  })
 }
 function images(root){
  observer?.disconnect()
  const load=img=>loadImage(img,rows[Number(img.dataset.img)])
  if(typeof IntersectionObserver==='function'){
   observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
     observer.unobserve(entry.target)
     if(pane.contains(entry.target))load(entry.target)
    }
   },{root:win,rootMargin:'150px'})
  }
  for(const img of root.querySelectorAll('img[data-img]')){
   if(observer)observer.observe(img)
   else load(img)
  }
 }
 const thumbnail=r=>'<img alt="" decoding="async" data-img="'+rows.indexOf(r)+'">'
 const place=r=>r.place||r.country||(r.gps?position(r.gps):'')
 async function refresh(){
  const data=await api('list')
  if(!alive)return
  rows=data.filter(r=>r.kind==='photo'&&(partner||r.shared)).map(r=>{
   const gps=partner&&validPin(r.gps)?r.gps:null
   return {...r,gps,country:regionFor(gps),album:partner?r.album||'':'',place:partner?r.place||'':'',favorite:partner&&!!r.favorite}
  }).sort((a,b)=>b.date.localeCompare(a.date)||String(b.updated).localeCompare(String(a.updated)))
 }
 async function start(kind,selected){
  win.classList.add('photo-book')
  try{
   if(partner||kind==='photo')await refresh()
   if(!alive)return
   if(kind==='map')return map(options.focus)
   if(options.album)album=options.album
   if(options.photoId){
    const row=rows.find(r=>r.id===options.photoId)
    if(row)return viewer(row,rows,library,'Photos')
    notify('That photo is no longer available.')
   }
   if(selected){
    const row=rows.find(r=>r.id===selected.id)
    if(row)return viewer(row,[row],timeline,'Timeline')
   }
   library()
  }catch(err){
   if(!alive)return
   render('Photos','<div class="book-blank">Couldn’t open your memories.<br><button class="leaf" id="retry">Try again</button></div>')
   on('#retry',()=>start(kind,selected))
   throw err
  }
 }
 function albums(){
  return [...new Set(rows.map(r=>r.album).filter(Boolean))].sort((a,b)=>a.localeCompare(b))
 }
 function navigation(isMap=false){
  return `<div class="book-nav">
   <div class="section-tabs"><button id="toPhotos" aria-pressed="${!isMap}">${svg('album')}Photos</button><button id="toMap" aria-pressed="${isMap}">${svg('map')}Memory map</button>${!isMap&&open?'<button id="toCinema">'+svg('film')+'Cinema</button>':''}</div>
   ${partner?addButton:'<small>Guest · Read only</small>'}
  </div>`
 }
 function wireNav(){
  on('#toPhotos',()=>open?open('photo'):library())
  on('#toMap',()=>open?open('map'):map())
  on('#toCinema',()=>open('cinema',{album,favorites:mode==='favorites'}))
  on('#add',()=>edit(null,()=>library(),[],album))
 }
 function library(){
  mapReturn=null
  if(album&&!albums().includes(album)){mode='all';album=''}
  render('Photo albums',navigation()+(rows.length?`<div class="shelf">
   <div class="book-filters">${album?'<button id="shelves">'+svg('back')+'Albums</button><strong>'+esc(album)+'</strong>':
    [['all','All photos'],...(partner?[['albums','Albums'],['favorites','Favorites']]:[]),['months','Months']].map(([v,n])=>'<button data-mode="'+v+'" aria-pressed="'+(mode===v)+'">'+n+'</button>').join('')}</div>
   <label class="book-search">${svg('find')}<input type="search" aria-label="Search photos" placeholder="Search photos" maxlength="120" value="${esc(search)}"></label>
  </div><div id="sheets"></div>`:`<div class="book-blank">
    <div class="prints" aria-hidden="true"><i></i><i></i></div>
    <h2>${partner?'Your first photograph':'Our photo album'}</h2>
    <p>${partner?'Choose a favorite moment. Give it an album name and a place on your map.':'Photos the two of us share with visitors will appear here.'}</p>
    ${partner?'':'<button class="leaf" id="globeLink">'+svg('map')+'Explore the globe</button>'}
  </div>`))
  wireNav()
  on('#globeLink',()=>open?open('map'):map())
  if(!rows.length)return
  for(const b of pane.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;search='';library()}
  on('#shelves',()=>{mode='albums';album='';search='';library()})
  $('.book-search input').oninput=e=>{search=e.target.value;paintPhotos()}
  paintPhotos()
 }
 function paintPhotos(){
  const needle=search.trim().toLowerCase()
  const list=rows.filter(r=>(!album||r.album===album)&&(mode!=='favorites'||r.favorite)&&
   [r.title,r.album,r.body,r.date,r.place,r.country,date(r.date)].some(v=>v?.toLowerCase().includes(needle)))
  const root=$('#sheets')
  const scroll=()=>{const y=win.scrollTop;return ()=>{library();win.scrollTop=y}}
  if(mode==='albums'){
   const groups=albums().map(name=>({name,photos:list.filter(r=>r.album===name)})).filter(a=>a.photos.length)
   root.innerHTML=groups.length?'<div class="print-grid covers">'+groups.map(({name,photos},i)=>
    '<button class="print" data-album="'+i+'">'+thumbnail(photos[0])+'<b>'+esc(name)+'</b><small>'+count(photos.length)+'</small></button>').join('')+'</div>':
    '<p class="no-match">'+(needle?'No albums match.':'Name an album when adding or editing a photo. Photos with the same album name appear together.')+'</p>'
   for(const b of root.querySelectorAll('[data-album]'))b.onclick=()=>{
    album=groups[b.dataset.album].name;mode='all';search='';library()
   }
  }else{
   let month=''
   root.innerHTML=list.length?'<div class="print-grid">'+list.map((r,i)=>{
    const group=mode==='months'?r.date.slice(0,7):''
    const heading=month!==group?'<h3>'+new Date(r.date+'T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</h3>':''
    month=group
    return heading+'<button class="print" data-photo="'+i+'">'+thumbnail(r)+(r.favorite?'<i class="loved" aria-label="Favorite">♥</i>':'')+
     '<b>'+esc(r.title)+'</b><small>'+date(r.date)+(partner?' · '+(r.shared?'Shared':'Private'):'')+'</small></button>'
   }).join('')+'</div>':'<p class="no-match">'+(needle?'No matching photos.':mode==='favorites'?'Tap the heart on a photo to save it here.':'No photos yet.')+'</p>'
   for(const b of root.querySelectorAll('[data-photo]'))b.onclick=()=>viewer(list[b.dataset.photo],list,scroll(),album||'Photos')
  }
  images(root)
 }
 function map(focus){
  mapReturn=true
  const pinned=rows.filter(r=>r.gps)
  render('Memory map',navigation(true)+`<div class="atlas-spread">
    <div class="map-leaf">${atlasPanel(false)}
     <div class="atlas-hint">Drag to turn · Pinch or use + to zoom</div>
    </div>
    <section class="places"></section>
   </div>`)
  wireNav()
  on('#add',()=>edit(null,()=>map(),[],album))
  const side=$('.places')
  function showPins(list,group=false){
   side.innerHTML=partner?`<div class="place-title"><h2>${group?'At this spot':'Our places'}</h2>${group?'<button class="plain" id="allPins">All pins</button>':'<span>'+count(pinned.length)+'</span>'}</div>
     ${list.length?'<div class="pin-list">'+list.map((r,i)=>'<button class="pin-card" data-pin="'+i+'">'+thumbnail(r)+'<span><b>'+esc(place(r))+'</b><small>'+esc(r.title)+' · '+date(r.date)+'</small></span>'+svg('next')+'</button>').join('')+'</div>':
      '<p>Photos with location data appear as pins. You can also pick a spot when you edit a photo.</p><button id="seePhotos" class="leaf">Browse photos</button>'}
     <small class="map-private">${svg('lock')}Only you two can see these pins.</small>`:
    `<div class="private-globe">${svg('lock')}<h2>A world for two</h2><p>Location pins are private to the two partners.</p><button id="seePhotos" class="leaf">${svg('album')}View shared photos</button></div>`
   on('#seePhotos',()=>open?open('photo'):library())
   on('#allPins',()=>{showPins(pinned);view?.reset()})
   for(const b of side.querySelectorAll('[data-pin]'))b.onclick=()=>{
    const r=list[b.dataset.pin]
    viewer(r,list,()=>map(r.gps),'Memory map')
   }
   images(side)
  }
  showPins(pinned)
  view=globe($('#world'),pinned,{focus,select:list=>{
   if(list.length===1)return viewer(list[0],pinned,()=>map(list[0].gps),'Memory map')
   view.set(list[0].gps,5)
   showPins(list,true)
   if(window.innerWidth<700)side.scrollIntoView({block:'nearest'})
  }})
  if(!view)$('.map-leaf').innerHTML='<p>The globe needs a browser with canvas support.</p>'
 }
 function viewer(row,list,back,label){
  const index=list.indexOf(row)
  render('Photograph',`<div class="book-nav"><button class="plain" id="list">${svg('back')}${esc(label)}</button>
    ${partner?'<div class="view-actions"><button id="fav" class="leaf" aria-label="Favorite" aria-pressed="'+!!row.favorite+'">'+svg('heart')+'</button><button class="leaf" id="edit">'+svg('edit')+'Edit</button></div>':''}
   </div>
   <div class="lightbox">
    <div class="exposure"><img class="picture" alt="${esc(row.title)}">
     ${list.length>1?'<button aria-label="Previous photo" id="prev">'+svg('back')+'</button><button aria-label="Next photo" id="next">'+svg('next')+'</button>':''}
    </div>
    <article><small>${date(row.date)}${partner?' · '+(row.shared?'Shared':'Private'):''}</small>
     <h2>${esc(row.title)}</h2>${row.body?'<p>'+esc(row.body)+'</p>':''}
     ${row.album?'<button id="folderLink" class="plain">'+svg('album')+esc(row.album)+'</button>':''}
     ${row.gps?'<button class="plain" id="locate">'+svg('map')+esc(place(row))+'</button><a class="plain external" target="_blank" rel="noreferrer noopener" href="https://maps.apple.com/?ll='+encodeURIComponent(row.gps.join(','))+'&amp;q=Memory">Open in Apple Maps ↗</a>':row.place?'<small>'+esc(row.place)+'</small>':''}
     ${partner?'<button id="del" class="plain">Delete photo</button>':''}
    </article>
   </div><div class="page-number">${index+1} / ${list.length}</div>`)
  reading={id:row.id,list,back,label}
  loadImage($('.picture'),row)
  const turn=step=>{if(list.length>1)viewer(list[(index+step+list.length)%list.length],list,back,label)}
  on('#prev',()=>turn(-1));on('#next',()=>turn(1));on('#list',back)
  on('#folderLink',()=>{
   if(open&&(mapReturn||label==='Timeline'))return open('photo',{album:row.album})
   mode='all';album=row.album;search='';library()
  })
  on('#locate',()=>open&&!mapReturn?open('map',{focus:row.gps}):map(row.gps))
  moveKeys=e=>{if(win.isConnected&&!e.defaultPrevented&&!busy&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)}}
  document.addEventListener('keydown',moveKeys)
  let down
  const picture=$('.picture')
  picture.ondragstart=e=>e.preventDefault()
  picture.onpointerdown=e=>{if(e.isPrimary){down=e;picture.setPointerCapture(e.pointerId)}}
  picture.onpointerup=e=>{
   if(!down||down.pointerId!==e.pointerId)return
   const dx=e.clientX-down.clientX
   if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(e.clientY-down.clientY)*1.5)turn(dx<0?1:-1)
   down=null
  }
  on('#edit',()=>edit(row,()=>viewer(row,list,back,label)))
  on('#del',async()=>{
   if(!confirm('Delete this photo for both of you?'))return
   await write(async()=>{
    await api('delete',{id:row.id,updated:row.updated,path:row.mediaPath})
    cache.clear();await refresh();back()
   })
  })
  on('#fav',()=>write(async()=>{
   await save({...row,favorite:!row.favorite})
   const updated=rows.find(r=>r.id===row.id)
   if(updated){Object.assign(row,updated);$('#fav').setAttribute('aria-pressed',String(!!row.favorite))}
  }))
 }
 async function save(row,content=null){
  const {id,title,body,date,updated,album,place,favorite,gps,shared,milestone}=row
  const item={id,kind:'photo',title,body:body||'',date,updated,album,place,favorite,gps,shared,milestone:!!milestone,link:'',hasMedia:true}
  await api('save',{item,media:content,oldPath:row.mediaPath})
  if(content)cache.clear()
  await refresh()
 }
 function edit(row,cancel,queue=[],defaultAlbum=''){
  if(!partner)return
  const pin=row?.gps
  render(row?'Edit photograph':'Add photos',`<form class="photo-form">
   <div class="draft">
    <label class="choose">
     <img alt="Photo preview" ${row?'':'hidden'}>
     <span>${svg('album')}${row?'Replace photo':'Choose photos'}</span>
     <input type="file" id="file" accept="image/*,.heic,.heif" ${row?'':'multiple'}>
    </label>
    <small id="fileinfo" role="status">${row?'Leave the photo as it is or choose a new one.':'Choose one or more photos. Review each before saving.'}</small>
    <label>Album<input name="album" maxlength="80" placeholder="Choose or name an album" list="album-list" autocomplete="off" value="${esc(row?.album??defaultAlbum)}"></label>
    <datalist id="album-list">${albums().map(a=>'<option value="'+esc(a)+'"></option>').join('')}</datalist>
   </div>
   <div class="fields">
    <label>Title<input name="title" maxlength="120" value="${esc(row?.title)}" placeholder="A moment to remember"></label>
    <label>Date<input name="date" required type="date" value="${esc(row?.date||today())}"></label>
    <label>Caption<textarea name="body" maxlength="15000" placeholder="What made this day special?">${esc(row?.body)}</textarea></label>
    <details class="pin-editor" ${pin||row?.place?'open':''}>
     <summary>Private location</summary>
     <label>Place name<input name="place" maxlength="120" placeholder="Our favorite café" value="${esc(row?.place)}"></label>
     <div class="coord-fields">
      <label>Latitude<input type="number" step="any" min="-90" max="90" name="lat" placeholder="−90 to 90" value="${esc(pin?.[0])}"></label>
      <label>Longitude<input type="number" step="any" min="-180" max="180" name="lon" placeholder="−180 to 180" value="${esc(pin?.[1])}"></label>
     </div>
     <div class="pin-tools"><button id="pick" class="plain" type="button">${svg('map')}Pick on globe</button><button id="clearPin" class="plain" type="button">Clear pin</button></div>
     <div id="pickArea"></div>
     <small>Only you two can see the place name and map pin. The globe is approximate. Use GPS for exact locations.</small>
    </details>
    ${check('favorite','Add to favorites',row?.favorite)}
    ${check('milestone','Show on our timeline',row?.milestone)}
    ${check('shared','Share with all visitors',row?.shared)}
    <small>Sharing shows the photo, title, date and caption to anyone with the link. Keep private details out of the caption.</small>
   </div>
   <div class="save-row"><button type="button" id="cancel" class="plain">Cancel</button><button id="skipPhoto" hidden type="button" class="plain">Skip photo</button><button type="submit" class="leaf solid">Save photo</button></div>
  </form>`)
  const form=$('.photo-form'),f=form.elements,info=$('#fileinfo'),preview=$('.choose img'),submit=$('.save-row [type=submit]')
  let content=null,remaining=[],preparing=false,version=0
  const current=ticket
  if(row)loadImage(preview,row)
  const coords=()=>f.lat.value!==''&&f.lon.value!==''?[Number(f.lat.value),Number(f.lon.value)]:null
  function hidePicker(){
   view?.dispose();view=null
   $('#pickArea').replaceChildren()
   $('#pick').setAttribute('aria-expanded','false')
  }
  function setPin(g){
   f.lat.value=g?.[0]??'';f.lon.value=g?.[1]??''
   if(g)$('.pin-editor').open=true
   hidePicker()
  }
  on('#pick',()=>{
   if(view)return hidePicker()
   $('#pickArea').innerHTML=atlasPanel(true)+'<div class="aim-controls"><output></output><button class="leaf" id="usePin" type="button">Use center</button></div>'
   $('#pick').setAttribute('aria-expanded','true')
   const start=coords()
   view=globe($('#world'),[],{focus:validPin(start)?start:null,aim:center=>{
    const name=regionFor(center)
    $('#pickArea output').textContent=(name?name+' · ':'')+position(center)
   }})
   if(!view){hidePicker();throw Error('Enter the coordinates manually on this device.')}
   on('#usePin',()=>setPin(view.center().map(n=>Number(n.toFixed(6)))))
  })
  on('#clearPin',()=>setPin(null))
  on('#cancel',cancel)
  on('#skipPhoto',()=>edit(null,cancel,remaining,f.album.value.trim()))
  async function prepare(files){
   if(!files.length)return
   remaining=files.slice(1)
   const seq=++version
   preparing=true;submit.disabled=true
   $('#skipPhoto').hidden=!remaining.length
   info.textContent='Preparing photo…'
   content=null
   submit.textContent=remaining.length?'Save & next':'Save photo'
   try{
    const p=await photo(files[0])
    if(!alive||current!==ticket||seq!==version)return
    content=p.media
    preview.src=content;preview.hidden=false
    if(p.date)f.date.value=p.date
    else if(!row)f.date.value=today()
    setPin(p.gps||null)
    if(row)f.place.value=''
    const gps=p.gps?'GPS found. Review the private pin below.':'No GPS found. Add a private pin if you like.'
    info.textContent=(remaining.length?remaining.length+' more in this batch. ':'')+gps
   }catch(e){
    if(!alive||current!==ticket||seq!==version)return
    f.file.value=''
    info.textContent=e.message
    if(row){preview.removeAttribute('src');loadImage(preview,row)}
    else preview.hidden=true
   }finally{
    if(seq===version){preparing=false;submit.disabled=!row&&!content}
   }
  }
  submit.disabled=!row
  f.file.onchange=()=>prepare(Array.from(f.file.files))
  if(queue.length)prepare(queue)
  form.onsubmit=action(async e=>{
   e.preventDefault()
   if(preparing||(!row&&!content))return
   const gps=coords()
   if((f.lat.value!==''||f.lon.value!=='')&&!validPin(gps))throw Error('Enter both coordinates or clear the pin.')
   if(view)throw Error('Choose Use center or close the globe before saving.')
   const entered=f.album.value.trim()
   const name=albums().find(a=>a.toLowerCase()===entered.toLowerCase())||entered
   const item={id:row?.id||crypto.randomUUID(),title:f.title.value.trim()||date(f.date.value),date:f.date.value,
    place:f.place.value.trim(),album:name,body:f.body.value.trim(),gps,favorite:f.favorite.checked,
    milestone:f.milestone.checked,shared:f.shared.checked,updated:row?.updated,mediaPath:row?.mediaPath}
   await write(async()=>{
    const original=submit.textContent
    submit.textContent='Saving…'
    try{await save(item,content)}finally{submit.textContent=original}
    if(remaining.length)return edit(null,cancel,remaining,name)
    search='';mode='all';album=name
    if(mapReturn)map(gps||undefined)
    else library()
    notify(row?'Photo updated':'Photo saved')
   })
  })
 }
 async function reload(){
  const current=ticket,scroll=win.scrollTop
  await refresh()
  if(!alive||ticket!==current)return
  const photo=reading&&rows.find(r=>r.id===reading.id)
  if(photo){
   const fresh=new Map(rows.map(r=>[r.id,r]))
   viewer(photo,reading.list.map(r=>fresh.get(r.id)).filter(Boolean),reading.back,reading.label)
  }else if(mapReturn)map()
  else library()
  win.scrollTop=scroll
 }
 return {start,dispose,reload}
}
