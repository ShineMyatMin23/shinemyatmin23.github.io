import {tunes} from './player.js?v=1'
import {musicLink,embed} from './media.js?v=2'

const paths={
 play:'M6 4v16l14-8Z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',
 next:'M4 5v14l12-7ZM18 5h2v14h-2Z',prev:'M20 5v14L8 12ZM4 5h2v14H4Z',
 repeat:'M19 6H6a3 3 0 0 0-3 3v3m13-9 3 3-3 3M5 18h13a3 3 0 0 0 3-3v-3m-13 3-3 3 3 3',
 link:'M9 15l6-6m-5-3 2-2a5.6 5.6 0 0 1 8 8l-2 2M6 10l-2 2a5.6 5.6 0 0 0 8 8l2-2',
 plus:'M5 12h14M12 5v14',back:'M10 5l-7 7 7 7M3 12h18',
 pen:'M4 16 16 4l4 4L8 20l-5 1Z M13 7l4 4',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 open:'M12 5H4v15h15v-8M14 3h7v7m0-7L10 14'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>'
const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
const nameOf=url=>{
 const host=url.hostname.replace(/^www\./,'')
 if(host==='open.spotify.com')return 'Spotify'
 if(['youtube.com','youtu.be','music.youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host))return 'YouTube'
 if(host==='music.apple.com')return 'Apple Music'
 return host
}
const labelFor=r=>r.caption||(r.hasMedia?'Audio':musicLink(r.link)?nameOf(musicLink(r.link)):'Link')
const deck=`<div class="plinth" aria-hidden="true">
 <div class="platter"><div class="lp"><i></i></div></div>
 <div class="tonearm"><i></i></div><b class="power"></b><span>Our Love</span>
</div>`

export function openSongs({pane,win,esc,date,today,api,notify,player,dock,partner,backToStory}){
 const $=s=>pane.querySelector(s),audio=player.audio,close=win.querySelector('#close')
 const on=(s,fn)=>{const el=$(s);if(el)el.onclick=fn}
 const button=(id,key,label)=>`<button id="${id}" aria-label="${label}" title="${label}">${icon(key)}</button>`
 const checked=b=>b?' checked':''
 let rows=[],query='',fromStory=false,view,alive=true,busy=false,problem=false,previewURL=''
 win.classList.add('photo-book','songbook')
 function previewOff(){
  const preview=$('.song-form audio')
  if(preview){preview.pause();preview.removeAttribute('src')}
  if(previewURL)URL.revokeObjectURL(previewURL)
  previewURL=''
 }
 function dispose(){
  alive=false;unsubscribe();offDock();previewOff()
  for(const event of events)audio.removeEventListener(event,progress)
  win.classList.remove('songbook','song-writing')
  lock(false)
 }
 function lock(value){
  busy=value;close.disabled=value;pane.inert=value
  win.oncancel=value?e=>e.preventDefault():null
 }
 function render(heading,html,writing=false){
  previewOff()
  win.classList.toggle('song-writing',writing)
  win.querySelector('.bar strong').textContent=heading
  pane.innerHTML=html
  win.scrollTop=0
 }
 async function start(selected,focusId){
  fromStory=!!selected
  try{
   const results=await api('songs')
   if(!alive)return
   rows=results.sort((a,b)=>b.date.localeCompare(a.date)||String(b.updated).localeCompare(String(a.updated)))
   player.sync(rows);dock.sync(rows)
  }catch{
   if(!alive)return
   problem=true
  }
  const row=rows.find(r=>r.id===(selected?.id||focusId))
  if((selected||focusId)&&!row&&!problem)notify('That song is no longer in the collection.')
  library(row||rows.find(r=>r.id===dock.linked?.id))
 }
 async function write(fn){
  if(!partner||busy||!alive)return
  lock(true)
  try{await fn()}catch(e){if(alive)notify(e)}
  finally{if(alive)lock(false)}
 }
 function library(row){
  render('Our songs',`<div class="music-room">
   <section class="song-stage" aria-label="Player"></section>
   <section class="song-shelf" aria-label="Song collection">
    <div class="song-heading">
     ${fromStory?'<button class="plain" id="list">'+icon('back')+'Timeline</button>':'<h2>Our collection</h2>'}
     ${partner?'<button class="leaf solid" id="add">'+icon('plus')+'Add song</button>':'<small>Guest · Read only</small>'}
    </div>
    ${problem?'<div class="song-retry">Couldn’t load saved songs. <button class="link" id="retry">Retry</button></div>':''}
    ${rows.length>4?'<label class="book-search">'+icon('search')+'<input type="search" aria-label="Search songs" placeholder="Find a song" value="'+esc(query)+'"></label>':''}
    <div class="song-list"></div>
   </section>
  </div>`)
  if(rows.length<=4)query=''
  on('#list',backToStory)
  on('#add',()=>edit())
  on('#retry',()=>{problem=false;start(fromStory?view:null)})
  if($('input[type=search]'))$('input[type=search]').oninput=e=>{query=e.target.value;list()}
  list()
  if(row&&row.id!==player.current.id){
   if(row.hasMedia)player.select(row,false)
   else player.pause()
  }
  stage(row||player.current)
 }
 function list(){
  const target=$('.song-list')
  const matches=r=>(r.title+' '+labelFor(r)+' '+(r.body||'')).toLowerCase().includes(query.trim().toLowerCase())
  const group=(tracks,heading)=>tracks.length?`<div class="track-group"><div class="side-label">${heading}<i></i>${tracks.length}</div>
    ${tracks.map(r=>`<button class="song-row" data-song="${esc(r.id)}">
     <span class="record-cover ${r.cover||'gold'}"></span>
     <span class="track-name"><strong>${esc(r.title)}</strong>
     <small>${esc(labelFor(r))}${r.date?' · '+esc(date(r.date)):''}${partner&&r.date?' · '+(r.shared?'Shared':'Private'):''}</small></span>
     <span class="row-symbol${!r.hasMedia&&!r.notes?' is-link':''}">${icon(!r.hasMedia&&!r.notes?'link':'play')}</span>
    </button>`).join('')}</div>`:''
  const saved=rows.filter(matches),pieces=tunes.filter(matches)
  const welcome=!rows.length&&!problem?`<div class="song-welcome">${partner?'Add a song and write down why it reminds you of each other.':'No songs shared yet. Try one of the melodies below.'}</div>`:''
  target.innerHTML=welcome+group(saved,'Saved songs')+group(pieces,'Instrumentals')+
   (!saved.length&&!pieces.length?'<div class="song-welcome">No songs match your search.</div>':'')
  const all=new Map([...rows,...tunes].map(r=>[r.id,r]))
  for(const el of target.querySelectorAll('[data-song]')){
   const r=all.get(el.dataset.song)
   el.onclick=()=>{
    if(!r.hasMedia&&!r.notes){player.pause();stage(r)}
    else if(player.current.id===r.id){stage(r);player.toggle()}
    else player.select(r)
    if(win.scrollTop>30)win.scrollTop=0
   }
  }
  highlight()
 }
 function highlight(){
  for(const el of pane.querySelectorAll('[data-song]')){
   const selected=el.dataset.song===view?.id
   el.setAttribute('aria-current',String(selected))
   const glyph=el.querySelector('.row-symbol')
   if(glyph.classList.contains('is-link'))continue
   glyph.innerHTML=icon(selected&&(player.active||player.pending)?'pause':'play')
  }
 }
 function stage(row){
  view=row
  const link=musicLink(row.link),provider=link?nameOf(link):'',src=embed(row.link)
  const playable=row.hasMedia||row.notes
  const target=$('.song-stage')
  target.innerHTML=`<div class="song-art ${row.cover||'gold'}">${deck}</div>
   <div class="song-title" aria-live="polite"><small>${esc(labelFor(row))}${row.date?' · '+esc(date(row.date)):''}</small><h2>${esc(row.title)}</h2></div>
   ${playable?`<div class="song-seek">
    <span id="elapsed">0:00</span><input type="range" min="0" max="100" value="0" step="0.1" aria-label="Song position" disabled><span id="length">–:––</span>
   </div>
   <div class="transport">
    ${button('prev','prev','Previous track')}${button('playSong','play','Play')}${button('next','next','Next track')}
    ${button('repeat','repeat','Repeat one')}
   </div>
   <small class="song-hint" role="status"></small>
   <button class="leaf background-play" id="background">Play in background</button>`:''}
   ${link?`<div class="song-links">
    ${src?'<button class="leaf" id="embed">'+icon('play')+'Open mini player</button>':''}
    <a class="plain" href="${esc(link.href)}" target="_blank" rel="noopener noreferrer">Open ${esc(provider)} ${icon('open')}</a>
   </div><small id="streamTip" hidden>Press Play in the player below. It stays open when you switch folders.</small>`:''}
   ${row.body?'<div class="dedication">'+esc(row.body)+'</div>':''}
   ${partner&&row.date?`<div class="song-manage"><button class="plain" id="edit">${icon('pen')} Edit</button>
    <button class="plain" id="del">${fromStory&&row.milestone?'Remove from timeline':'Delete song'}</button></div>`:''}`
  on('#playSong',player.toggle)
  on('#background',()=>{
   if(!player.active&&!player.pending)player.toggle()
   win.querySelector('.minimize').click()
  })
  on('#prev',()=>player.skip(-1))
  on('#next',()=>player.skip(1))
  on('#repeat',player.toggleRepeat)
  const range=$('.song-seek input')
  if(range)range.oninput=()=>{
   if(Number.isFinite(audio.duration))audio.currentTime=Math.min(audio.duration,Number(range.value))
   progress()
  }
  on('.song-links a',dock.stopSound)
  on('#embed',()=>dock.show(row,provider,src))
  on('#edit',()=>edit(row))
  on('#del',()=>write(async()=>{
   const unlink=fromStory&&row.milestone
   if(!confirm(unlink?'Remove this from the timeline? It will stay in Our songs.':'Delete this song for both of you?'))return
   if(unlink){
    await api('save',{item:{...row,milestone:false}})
    return backToStory()
   }
   await api('delete',{id:row.id,updated:row.updated})
   const remaining=rows.filter(r=>r.id!==row.id)
   player.sync(remaining);dock.sync(remaining)
   if(fromStory)return backToStory()
   await start()
  }))
  paint()
  streamState()
 }
 function streamState(){
  const button=$('#embed')
  if(!button)return
  const loaded=view.id===dock.linked?.id
  button.hidden=loaded
  $('#streamTip').hidden=!loaded
  if(loaded&&$('#background'))$('#background').hidden=true
  else if($('#background'))$('#background').hidden=false
 }
 function progress(){
  const range=$('.song-seek input')
  if(!range||view?.id!==player.current.id)return
  const length=Number.isFinite(audio.duration)&&audio.duration>0?audio.duration:0
  const at=length?audio.currentTime:0
  range.disabled=!length
  range.max=length||100;range.value=at
  range.setAttribute('aria-valuetext',time(at)+' of '+time(length))
  $('#elapsed').textContent=time(at)
  $('#length').textContent=length?time(length):view.notes?time(view.step*view.notes.length):'–:––'
 }
 function paint(){
  if(!alive||!$('.song-stage')||!view)return
  if(player.current.id!==view.id&&(player.active||player.pending)){
   stage(player.current);return
  }
  highlight()
  if(!$('#playSong'))return
  const playing=player.active||player.pending
  $('.plinth').classList.toggle('spinning',player.active)
  const label=player.pending?'Cancel loading':playing?'Pause':'Play'
  $('#playSong').setAttribute('aria-label',label)
  $('#playSong').title=label
  $('#playSong').innerHTML=icon(playing?'pause':'play')
  $('#repeat').setAttribute('aria-pressed',String(player.repeating))
  $('#background').textContent=playing?'Keep playing & browse':'Play in background'
  $('.song-hint').textContent=player.pending?'Loading song…':player.repeating?'Repeating this track':player.active?'Music stays on as you switch tabs.':view.hasMedia?'Plays your uploads in order.':'Plays all three instrumentals in order.'
  progress()
 }
 const unsubscribe=player.subscribe(paint),offDock=dock.subscribe(streamState)
 const events=['timeupdate','loadedmetadata','durationchange','emptied']
 for(const event of events)audio.addEventListener(event,progress)
 function edit(row){
  const original=view
  render(row?'Edit song':'Add song',`<form class="song-form">
   <div class="song-source">
    <label for="file">${row?.hasMedia?'Replace audio (optional)':'Audio file'}
     <input type="file" id="file" accept="audio/*,.m4a,.mp3,.wav,.aac">
    </label>
    <small id="fileinfo" role="status">${row?.hasMedia?'Leave this empty to keep the current recording. ':''}Up to 16 MB. MP3 or M4A works well.</small>
    <audio aria-label="Audio preview" controls hidden preload="metadata"></audio>
    <label>${row?.hasMedia?'Song link (optional)':'Or paste a song link'}<input name="link" type="url" inputmode="url" maxlength="2000" autocomplete="off" placeholder="https://…" value="${esc(row?.link)}"></label>
    <small id="linkinfo"></small>
   </div>
   <div class="song-details">
    <label>Song title<input required name="title" maxlength="120" placeholder="The song we danced to" value="${esc(row?.title)}"></label>
    <label>Memory date<input type="date" name="date" required value="${esc(row?.date||today())}"></label>
    <label>Dedication (optional)<textarea maxlength="15000" name="body" placeholder="This always makes me think of you because…">${esc(row?.body)}</textarea></label>
    <label class="check"><input type="checkbox" name="milestone"${checked(row?.milestone)}>Show on our timeline</label>
    <label class="check"><input type="checkbox" name="shared"${checked(row?.shared)}>Share with all visitors</label>
    <small id="privacy"></small>
   </div>
   <div class="save-row"><button class="plain" id="cancel" type="button">Cancel</button><button class="leaf solid" type="submit">Save song</button></div>
  </form>`,true)
  const form=$('form'),fields=form.elements,file=$('#file'),preview=$('audio'),button=$('[type=submit]')
  let upload=null,autoTitle=''
  on('#cancel',()=>library(original))
  function hint(){
   const link=musicLink(fields.link.value.trim())
   $('#linkinfo').textContent=!link?'YouTube and Spotify players load on request. Other HTTPS links open in a new tab.':
    embed(link.href)?nameOf(link)+' · Play here or open the original link.':'Opens on '+nameOf(link)+' in a new tab.'
   $('#privacy').textContent=fields.shared.checked?
    'Anyone visiting can see your title, date, dedication, link and any attached audio.':'Private to the two of you.'
  }
  fields.link.oninput=fields.shared.onchange=hint;hint()
  preview.onplay=dock.stopSound
  file.onchange=()=>{
   previewOff();preview.hidden=true;upload=null
   const chosen=file.files[0],status=$('#fileinfo')
   status.textContent=row?.hasMedia?'The current audio will be kept.':'Choose an audio file up to 16 MB.'
   if(!chosen)return
   const ext=chosen.name.split('.').pop().toLowerCase()
   const mime=chosen.type||({mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',aac:'audio/aac'})[ext]
   if(!chosen.size||chosen.size>16000000||!mime?.startsWith('audio/')){
    status.textContent='Choose a nonempty audio file up to 16 MB.'
    file.value='';return
   }
   upload=chosen.type?chosen:chosen.slice(0,chosen.size,mime)
   if(!fields.title.value||fields.title.value===autoTitle){
    autoTitle=chosen.name.replace(/\.[^.]+$/,'').slice(0,120)
    fields.title.value=autoTitle
   }
   previewURL=URL.createObjectURL(upload)
   preview.src=previewURL;preview.hidden=false
   preview.onerror=()=>{if(preview.isConnected&&preview.src===previewURL)status.textContent='Preview unavailable on this device. Try an MP3 or M4A.'}
   status.textContent=chosen.name+' · '+(chosen.size/1000000).toFixed(1)+' MB'
  }
  form.onsubmit=e=>{
   e.preventDefault()
   return write(async()=>{
    const title=fields.title.value.trim(),link=fields.link.value.trim()
    if(!title)throw Error('Give this song a title.')
    if(link&&!musicLink(link))throw Error('Use an HTTPS link without login details.')
    if(!upload&&!row?.hasMedia&&!link)throw Error('Choose an audio file or paste a song link.')
    const item={id:row?.id||crypto.randomUUID(),kind:'music',title,link,date:fields.date.value,
     body:fields.body.value.trim(),milestone:fields.milestone.checked,shared:fields.shared.checked,
     updated:row?.updated,hasMedia:!!(upload||row?.hasMedia)}
    preview.pause();button.textContent=upload?'Uploading…':'Saving…'
    try{await api('save',{item,media:upload,oldPath:row?.mediaPath})}
    finally{button.textContent='Save song'}
    if(!alive)return
    if(fromStory&&row)return backToStory()
    query='';problem=false
    await start()
    if(!alive)return
    const saved=rows.find(r=>r.id===item.id)
    if(saved){
     if(saved.hasMedia)player.select(saved,false)
     else player.pause()
     stage(saved)
    }
    notify(item.shared?'Song saved and shared with visitors.':'Song saved for the two of you.')
   })
  }
 }
 return {start,dispose,refresh:()=>start()}
}
