import {dataURL} from './media.js'
const paths={
 letter:'M3 5h18v14H3z M3 6l9 7 9-7',mic:'M9 5a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0zM5 10v1a7 7 0 1 0 14 0v-1M12 18v4M9 22h6',
 pen:'M4 16 16 4l4 4L8 20l-5 1Z M13 7l4 4',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
 heart:'M12 21C10 19 2 14 2 8a5.4 5.4 0 0 1 10-2 5.4 5.4 0 0 1 10 2c0 6-8 11-10 13Z',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3M12 14v3'
}
const svg=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const papers={garden:'Wildflowers',lake:'Swan lake',meadow:'Meadow'}
const prompts=['Open when you miss me','Open when you need a hug','Open on our anniversary','Open on your birthday','Open before you fall asleep']
const theme=r=>Object.hasOwn(papers,r?.design)?r.design:'garden'
const timeLabel=d=>new Date(d).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'})
export function localTime(value){
 const d=new Date(value)
 return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
const art=voice=>voice?`<span class="tape-art" aria-hidden="true"><i><b></b><b></b></i><em>♥</em></span>`:
 `<span class="seal-art" aria-hidden="true"><span>For you</span><i></i><b></b><em>♥</em></span>`
const checked=v=>v?' checked':''
const clock=seconds=>String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')

export function openMail({pane,win,esc,today,date,notify,api,media,slot,stopSound,backToStory,open}){
 const $=s=>pane.querySelector(s)
 const all=s=>[...pane.querySelectorAll(s)]
 const close=win.querySelector('#close')
 let kind,voice,heading,fromStory=false,rows=[],viewRows=[],filter='all',scroll=0
 let alive=true,busy=false,generation=0,refresh,releaseAudio
 win.classList.add('photo-book','postbox')
 function clear(){
  generation++
  clearInterval(refresh)
  releaseAudio?.();releaseAudio=null
  for(const player of all('audio')){player.pause();player.removeAttribute('src')}
 }
 function dispose(){
  alive=false;clear();close.disabled=false;win.oncancel=null;pane.inert=false
 }
 function render(title,body,compact=false){
  clear()
  win.classList.toggle('post-page',compact)
  win.querySelector('.bar strong').textContent=title
  pane.innerHTML=body
  win.scrollTop=0
 }
 function action(fn){
  const ticket=generation
  return async e=>{
   if(!alive||busy||generation!==ticket)return
   try{await fn(e)}catch(err){if(alive&&generation===ticket)notify(err)}
  }
 }
 function on(s,fn){const el=$(s);if(el)el.onclick=action(fn)}
 async function write(task){
  if(!slot||busy||!alive)return
  busy=true;close.disabled=true;win.oncancel=e=>e.preventDefault();pane.inert=true
  try{await task()}finally{
   if(alive){busy=false;close.disabled=false;win.oncancel=null;pane.inert=false}
  }
 }
 const byNewest=(a,b)=>Number(!!b.waiting)-Number(!!a.waiting)||
  (a.waiting?Date.parse(a.deliver)-Date.parse(b.deliver):b.date.localeCompare(a.date))||
  String(b.updated).localeCompare(String(a.updated))
 async function fetchRows(){
  const data=await api('mail',{kind})
  return data.filter(r=>r.kind===kind&&(slot||r.shared===true)&&(!r.waiting||slot&&r.sender===slot)).sort(byNewest)
 }
 async function start(type,selected,wish){
  kind=type;voice=kind==='voice';heading=voice?'Voice memos':'Letters'
  fromStory=!!selected
  const ticket=generation
  try{
   const result=await fetchRows()
   if(!alive||ticket!==generation)return
   rows=result
   if(selected){
    const row=rows.find(r=>r.id===selected.id&&!r.waiting)
    if(row){viewRows=[row];return read(0)}
    return backToStory()
   }
   if(wish&&slot&&!voice){
    compose()
    const f=$('form').elements
    f.title.value=wish.title
    if(wish.day>today()){
     f.schedule.checked=true
     f.deliver.value=wish.day+'T09:00'
     f.schedule.onchange()
    }
    f.title.dispatchEvent(new window.Event('input',{bubbles:true}))
    return
   }
   inbox()
  }catch(err){
   if(!alive||ticket!==generation)return
   render(heading,'<div class="book-blank">Couldn’t open your messages.<br><button class="leaf" id="retry">Try again</button></div>')
   on('#retry',()=>start(type,selected,wish));notify(err)
  }
 }
 async function reload(){
  if(fromStory)return backToStory()
  filter='all';scroll=0
  await start(kind)
 }
 const privacy=r=>slot?(r.shared?'Shared':'Private'):''
 const source=r=>!slot?'':!r.sender?'':r.sender===slot?'From me':'From my partner'
 const line=r=>[source(r),privacy(r)].filter(Boolean).join(' · ')
 function inbox(){
  const create=voice?'New voice memo':'Write a letter'
  const intro=voice?'A voice to keep':'Sealed with love'
  const invite=slot?(voice?'Record a goodnight, a little joke or an “I miss you”.':'Write a letter for today or seal one for a day to come.'):(voice?'Voice memos we share will appear here.':'Letters we share will appear here.')
  const filters=[['all','All'],['received','For me'],['mine','From me'],...(!voice?[['waiting','Scheduled']]:[])]
  if(!slot)filter='all'
  render(heading,`<div class="book-nav">
    <div class="section-tabs">
     <button id="toLetters" aria-pressed="${!voice}">${svg('letter')}Letters</button>
     <button id="toVoice" aria-pressed="${voice}">${svg('mic')}Voice memos</button>
    </div>
    ${slot?`<button id="add" class="leaf solid">${svg(voice?'mic':'pen')}${create}</button>`:'<small>Guest · Read only</small>'}
   </div>
   ${rows.length?`<div class="post-controls">
    ${slot?'<div class="book-filters">'+filters.map(([key,text])=>'<button data-filter="'+key+'" aria-pressed="'+(filter===key)+'">'+text+'</button>').join('')+'</div>':''}
    <small id="letterCount" role="status"></small></div><div class="post-grid"></div>`:
    `<div class="post-empty ${voice?'quiet':''}"><div class="post-keepsake">${art(voice)}</div>
      <h2>${intro}</h2><p>${invite}</p></div>`}
   ${slot&&!voice?'<small class="mail-note">'+svg('clock')+'Scheduled letters arrive here at the time you choose.</small>':''}`)
  for(const [id,type] of [['#toLetters','letter'],['#toVoice','voice']])on(id,()=>{
   if(kind===type)return
   if(open)return open(type)
   filter='all';scroll=0;render(type==='letter'?'Letters':'Voice memos','<p>Opening…</p>')
   return start(type)
  })
  on('#add',()=>{scroll=win.scrollTop;compose()})
  for(const b of all('[data-filter]'))b.onclick=action(()=>{filter=b.dataset.filter;draw()})
  if(rows.length)draw()
  win.scrollTop=scroll
  if(slot&&!voice){
   const ticket=generation
   let checking=false
   // Check for arrived letters only while the letter list is on screen.
   refresh=setInterval(async()=>{
    if(checking||busy||document.hidden||!win.isConnected||!alive)return
    checking=true
    try{
     const latest=await fetchRows()
     if(!alive||ticket!==generation||busy)return
     if(latest.length!==rows.length||latest.some((r,i)=>r.id!==rows[i].id||r.updated!==rows[i].updated||r.waiting!==rows[i].waiting)){
      scroll=win.scrollTop;rows=latest;inbox()
     }
    }catch{/* Keep the currently loaded letters during an interruption. */}
    finally{checking=false}
   },30000)
  }
 }
 function draw(){
  for(const b of all('[data-filter]'))b.setAttribute('aria-pressed',String(filter===b.dataset.filter))
  viewRows=rows.filter(r=>filter==='all'||(filter==='waiting'?r.waiting:filter==='mine'?r.sender===slot:r.sender&&r.sender!==slot))
  const n=viewRows.length
  $('#letterCount').textContent=n+(voice?' memo':' letter')+(n===1?'':'s')
  $('.post-grid').innerHTML=viewRows.map((r,i)=>`<button class="entry post-item ${theme(r)}" data-post="${i}">
    ${art(voice)}
    <span class="post-label"><small>${r.waiting?'Scheduled · '+timeLabel(r.deliver):date(r.date)}</small>
    <strong>${esc(r.title)}</strong>${slot?'<span>'+line(r)+'</span>':''}</span>
    ${svg(r.waiting?'clock':'next')}
   </button>`).join('')||'<p class="no-match">No letters here yet.</p>'.replace('letters',voice?'voice memos':'letters')
  for(const b of all('[data-post]'))b.onclick=action(()=>{scroll=win.scrollTop;return read(Number(b.dataset.post))})
 }
 function read(index){
  const row=viewRows[index]
  const last=viewRows.length-1
  const name=row.waiting?'Scheduled letter':voice?'Voice memo':'Love letter'
  render(name,`<div class="book-nav"><button id="list" class="plain">${svg('back')}${fromStory?'Timeline':heading}</button>
    ${slot?'<button class="leaf" id="edit">'+svg('pen')+'Edit</button>':''}</div>
   ${row.waiting?'<div class="mail-delivery">'+svg('clock')+'<span>Only you can see this preview. Your partner can open it on '+timeLabel(row.deliver)+'.</span></div>':''}
   <article class="letter-sheet ${theme(row)}">
    ${voice?'':'<div class="post-intro" aria-hidden="true">'+art(false)+'</div>'}
    <div class="letter-stamp" aria-hidden="true">${svg('heart')}</div>
    <small>${date(row.date)}${line(row)?' · '+line(row):''}</small>
    <h2>${esc(row.title)}</h2>
    ${voice?'<div class="tape-player">'+art(true)+'<audio controls preload="metadata" aria-label="Voice memo"></audio><small role="status">Loading voice memo…</small></div>':''}
    ${row.body?'<div class="paper" dir="auto">'+esc(row.body)+'</div>':''}
    <div class="post-end" aria-hidden="true">${svg('heart')}</div>
   </article>
   ${last>0?`<div class="post-turn"><button class="plain" id="prev" ${!index?'disabled':''}>${svg('back')}Previous</button>
    <small>${index+1} / ${last+1}</small><button class="plain" id="next" ${index===last?'disabled':''}>Next${svg('next')}</button></div>`:''}
   ${slot?'<button class="plain" id="del">'+(fromStory?'Remove from timeline':voice?'Delete voice memo':'Delete letter')+'</button>':''}`,true)
  on('#list',()=>fromStory?backToStory():inbox())
  on('#edit',()=>compose(row,index))
  on('#prev',()=>read(index-1));on('#next',()=>read(index+1))
  on('#del',async()=>{
   if(!confirm(fromStory?'Remove this from the timeline? The original stays in '+heading+'.':row.waiting?'Cancel delivery and delete this letter?':'Delete this message for both of you?'))return
   await write(async()=>{
    if(fromStory)await api('save',{item:{...row,milestone:false,deliver:null},mail:true})
    else await api('delete',{id:row.id,updated:row.updated})
    await reload()
   })
  })
  if(voice){
   const audio=$('audio'),status=$('.tape-player small')
   audio.onplay=()=>{stopSound();audio.parentElement.classList.add('playing')}
   audio.onpause=()=>audio.parentElement?.classList.remove('playing')
   audio.onerror=()=>{status.textContent='This device couldn’t play the recording.'}
   media(row).then(src=>{if(alive&&pane.contains(audio)){status.textContent='';audio.src=src}})
    .catch(()=>{if(alive&&pane.contains(audio))status.textContent='Couldn’t load the recording. Reopen it to try again.'})
  }
 }

 function compose(row,index){
  if(!slot)return
  const timing=!voice&&(!row||row.waiting)
  const subject=voice?'voice memo':'letter'
  const nextHour=localTime(Date.now()+3600000)
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'device time'
  render((row?'Edit ':'New ')+subject,`<form class="mail-form">
   ${voice?`<div class="record-box">
    <div class="record-tools"><button type="button" class="leaf" id="record">${svg('mic')}Record</button>
     <output id="elapsed">00:00</output>
     <label class="leaf" id="upload">Choose audio<input type="file" id="file" accept="audio/*,.m4a,.mp3,.wav,.webm,.aac"></label>
    </div><audio hidden controls aria-label="Recording preview"></audio>
    <small id="fileinfo" role="status">${row?'Keep the saved memo or replace it. ':''}Record up to 3 minutes or choose an audio file up to 16 MB.</small>
   </div>`:''}
   <label>Title<input name="title" required maxlength="120" value="${esc(row?.title)}" placeholder="${voice?'A little goodnight':'To my favorite person'}"></label>
   ${!row?`<div class="mail-prompts">${prompts.map((t,i)=>'<button type="button" data-prompt="'+i+'">'+t+'</button>').join('')}</div>`:''}
   <label>${voice?'A little note (optional)':'Your letter'}<textarea dir="auto" name="body" maxlength="15000" ${voice?'':'required'} placeholder="${voice?'A few words to go with your voice…':'My love,'}">${esc(row?.body)}</textarea></label>
   <fieldset class="paper-options"><legend>Stationery</legend>
    ${Object.entries(papers).map(([key,title])=>'<label class="'+key+'"><input type="radio" name="design" value="'+key+'"'+checked(theme(row)===key)+'><span>'+title+'</span></label>').join('')}
   </fieldset>
   <label>${voice?'Date':'Date written'}<input type="date" name="date" required value="${esc(row?.date||today())}"></label>
   ${timing?`<label class="book-check"><input name="schedule" type="checkbox"${checked(row?.waiting)}>Schedule for later</label>
    <div class="delivery-picker" hidden><label>Deliver to my partner (${esc(zone)})<input type="datetime-local" name="deliver" value="${row?.deliver?localTime(row.deliver):nextHour}"></label>
    <small>Private until delivery. Your partner can read it in Letters from that time. No email is sent.</small></div>`:''}
   <label class="book-check"><input type="checkbox" name="milestone"${checked(row?.milestone)}>Show on our timeline</label>
   <label class="book-check" id="visibility"><input type="checkbox" name="shared"${checked(row?.shared)}>Share with all visitors</label>
   <small id="sharing"></small>
   <div class="save-row"><button type="button" class="plain" id="cancel">Cancel</button>
    <button class="leaf solid" type="submit"></button></div>
   </form>`,true)
  const form=$('form'),f=form.elements,save=$('[type=submit]')
  function update(){
   const later=!!f.schedule?.checked
   if(timing){
    $('.delivery-picker').hidden=!later
    f.deliver.disabled=!later;f.deliver.required=later
    if(later)f.shared.checked=false
    f.shared.disabled=later
    $('#visibility').hidden=later
   }
   $('#sharing').textContent=later?'Your letter stays private after delivery.':f.shared.checked?
    'Anyone with the link can read this message'+(voice?' and play its audio.':'.'):'Only the two of you can open this '+subject+'.'
   save.textContent=later?(row?'Update delivery':'Schedule letter'):row?.waiting?'Deliver now':row?'Save changes':voice?'Save voice memo':'Seal letter'
  }
  if(timing)f.schedule.onchange=update
  f.shared.onchange=update;update()
  for(const b of all('[data-prompt]'))b.onclick=()=>{f.title.value=prompts[b.dataset.prompt];f.body.focus()}
  on('#cancel',()=>row?read(index):inbox())
  const capture=voice?recording(save):null
  form.onsubmit=e=>{
   e.preventDefault()
   if(save.disabled)return
   return action(async()=>{
    const title=f.title.value.trim(),body=f.body.value.trim()
    if(!title||!voice&&!body)throw Error('Please enter a title and a message.')
    const content=capture?.content()
    if(voice&&!content&&!row?.hasMedia)throw Error('Record a message or choose an audio file first.')
    let deliver=null
    if(f.schedule?.checked){
     const value=new Date(f.deliver.value)
     if(!(value.getTime()>Date.now())||localTime(value)!==f.deliver.value)throw Error('Please choose a valid time in the future.')
     deliver=value.toISOString()
    }
    if(row?.waiting&&!deliver&&!confirm('Deliver the letter now? Your partner will be able to read it immediately.'))return
    const item={id:row?.id||crypto.randomUUID(),kind,title,body,date:f.date.value,
     design:f.design.value,deliver,shared:!deliver&&f.shared.checked,milestone:f.milestone.checked,
     updated:row?.updated,gps:null,link:'',hasMedia:voice}
    await write(async()=>{
     await api('save',{item,media:content,oldPath:row?.mediaPath,mail:true})
     await reload()
     notify(deliver?'Scheduled for '+timeLabel(deliver):'Saved ♥')
    })
   })()
  }
 }
 function recording(save){
  const file=$('#file'),status=$('#fileinfo'),button=$('#record'),elapsed=$('#elapsed'),preview=$('audio')
  let content=null,recorder,stream,tick,ended=false,started,version=0
  preview.onplay=stopSound
  function reset(){
   clearInterval(tick)
   if(stream)stream.getTracks().forEach(track=>track.stop())
   stream=recorder=null
   button.innerHTML=svg('mic')+(content?'Record again':'Record')
   file.disabled=save.disabled=button.disabled=false
   button.classList.remove('capturing')
  }
  releaseAudio=()=>{
   ended=true;version++
   if(recorder){recorder.onstop=null;recorder.onerror=null;if(recorder.state==='recording')recorder.stop()}
   reset()
  }
  async function prepare(blob){
   const ticket=++version
   button.disabled=file.disabled=save.disabled=true
   try{
    if(!blob.size||blob.size>16000000||!blob.type.startsWith('audio/'))throw Error('Choose a playable audio file up to 16 MB.')
    const src=await dataURL(blob)
    if(ended||ticket!==version)return
    preview.pause()
    content=src;preview.src=src;preview.hidden=false
    status.textContent='Listen before saving. You can record again or choose another file.'
   }catch(err){
    if(!ended)status.textContent=err.message+(content?' Your last preview is still selected.':'')
   }finally{if(!ended&&ticket===version){file.value='';reset()}}
  }
  file.onchange=action(()=>{if(file.files[0]){elapsed.value='00:00';return prepare(file.files[0])}})
  const stop=()=>{
   if(recorder?.state==='recording'){button.disabled=true;clearInterval(tick);recorder.stop()}
  }
  button.onclick=action(async()=>{
   if(recorder)return stop()
   if(!window.navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
    status.textContent='Recording is unavailable here. Choose an audio file instead.';return
   }
   stopSound();preview.pause()
   button.disabled=save.disabled=file.disabled=true
   status.textContent='Waiting for microphone access…'
   try{
    stream=await window.navigator.mediaDevices.getUserMedia({audio:true})
    if(ended||!win.isConnected){reset();status.textContent='Tap Record when you’re ready.';return}
    const chunks=[]
    const mime=['audio/mp4','audio/webm;codecs=opus','audio/ogg;codecs=opus'].find(t=>window.MediaRecorder.isTypeSupported?.(t))
    const rec=new window.MediaRecorder(stream,mime?{mimeType:mime}:undefined)
    recorder=rec
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    rec.onstop=()=>{
     if(ended||recorder!==rec)return
     clearInterval(tick)
     stream.getTracks().forEach(t=>t.stop())
     const type=(rec.mimeType||chunks[0]?.type||'').split(';')[0]
     prepare(new Blob(chunks,{type}))
    }
    rec.onerror=()=>{if(!ended){status.textContent='Recording stopped. Please try again.';reset()}}
    rec.start();started=Date.now()
    elapsed.value='00:00';button.disabled=false
    button.textContent='Stop';button.classList.add('capturing')
    status.textContent='Recording… Tap Stop when you’re finished.'
    tick=setInterval(()=>{
     const seconds=Math.floor((Date.now()-started)/1000)
     elapsed.value=clock(seconds)
     if(seconds>=180)stop()
    },250)
   }catch{
    if(!ended)status.textContent='Couldn’t start recording. Allow microphone access or choose an audio file.'
    reset()
   }
  })
  return {content:()=>content}
 }
 return {start,dispose}
}
