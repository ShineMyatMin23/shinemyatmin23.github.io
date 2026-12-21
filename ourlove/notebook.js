const papers={butter:'Butter',sage:'Sage',sky:'Sky',peach:'Peach'}
const stages={idea:'Ideas',planned:'Planned',done:'Done'}
const themes={any:'Any setting',home:'At home',out:'Going out',far:'Long distance'}
const captions={idea:'Idea',planned:'Planned',done:'Done'}
const normalize=(choices,key,fallback)=>typeof key==='string'&&Object.hasOwn(choices,key)?key:fallback
const paper=r=>normalize(papers,r?.paper,'butter')
const stage=r=>normalize(stages,r?.stage,'idea')
const theme=r=>normalize(themes,r?.theme,'any')
const validDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='0001-01-01'&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
const suggestions=[
 ['out','Sunset picnic','Bring a blanket and one snack each. Take a picture just as the last bit of sun disappears.'],
 ['out','A walk in one color','Pick a color for each other. Take five photos in that color on a walk and compare your finds over a drink.'],
 ['out','A coin-flip walk','Start somewhere familiar. At each corner, flip a coin for left or right. After five turns, stop for dessert.'],
 ['out','Two dishes, one table','Choose a market together. Each of you picks one dish for the other to try.'],
 ['out','Postcards from our town','Be tourists for an afternoon. Find two postcards and write a favorite memory on the back.'],
 ['home','The tiny café','One of you makes drinks, the other draws a menu. Give your café a name and take a photo of opening night.'],
 ['home','Portraits without looking','Draw each other without looking down at the paper. Sign and date both masterpieces.'],
 ['home','Our first date, replayed','Make a meal that reminds you of your first date. Tell each other one detail you still remember.'],
 ['home','A three-song concert','Pick a song for when you met, one for now and one for the future. Take turns playing your picks.'],
 ['home','Time capsule for two','Write down a wish and a prediction each. Seal them in an envelope and choose a day to open it.'],
 ['far','Same sky, two windows','Take a picture of the sky from each window. Swap photos on a call and share the best part of today.'],
 ['far','The same midnight snack','Choose a snack you can both find. Meet on a video call and watch the first episode of something new.'],
 ['far','Five-minute photo hunt','On a call, each find something blue, something funny and something that reminds you of the other. Share the stories.'],
 ['far','A playlist in turns','Trade songs on a call. Before each one, say which moment together it takes you back to.'],
 ['far','Plan our next hello','Each plan the first hour of your next visit. Compare your two lists and save one idea together.']
].map(([theme,title,body])=>({theme,title,body,stage:'idea'}))
const paths={
 plus:'M4 12h16M12 4v16',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',
 search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 sync:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5M4 14a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 pin:'M8 3h8l-1 8 4 3v1H5v-1l4-3-1-8ZM6 3h12M12 15v7',
 edit:'M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4',
 draw:'M10 4c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM19 2v6M16 5h6M19 17v5m-2.5-2.5h5',
 calendar:'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M9 15l2 2 4-4',
 check:'M4 12l5 5L20 6'
}
const glyph=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const checked=b=>b?'checked':''
const choices=(set,value)=>Object.entries(set).map(([id,label])=>`<option value="${id}" ${id===value?'selected':''}>${label}</option>`).join('')
const order={planned:0,idea:1,done:2}
function compare(a,b){
 if(a.kind==='note'){
  const pin=Number(!!b.pinned)-Number(!!a.pinned)
  if(pin)return pin
 }else{
  const delta=order[stage(a)]-order[stage(b)]
  if(delta)return delta
  if(stage(a)==='planned')return a.date.localeCompare(b.date)
 }
 return b.date.localeCompare(a.date)||String(b.updated).localeCompare(String(a.updated))
}
function countdown(day,today){
 const n=Math.round((Date.parse(day)-Date.parse(today))/86400000)
 return n===0?'Today':n===1?'Tomorrow':n>1?'In '+n+' days':'Past date'
}

export function openNotebook({kind,pane,win,esc,date,today,api,notify,partner,open,backToStory}){
 const note=kind==='note',title=note?'Notes':'Date ideas'
 const $=s=>pane.querySelector(s),all=s=>[...pane.querySelectorAll(s)]
 const close=win.querySelector('#close')
 let rows=[],filter='all',query='',position=0,busy=false,alive=true,revision=0,lastRead=0,choice,deck=[],setting='any',source=''
 const art=note?'<div class="memo-stack" aria-hidden="true"><i></i><i></i><b>♥</b></div>':'<img src="date-jar.svg" alt="" class="date-jar">'
 win.classList.add('photo-book','notebook')
 const action=fn=>async e=>{
  if(!alive||busy)return
  try{await fn(e)}catch(err){if(alive)notify(err)}
 }
 function on(s,fn){const el=$(s);if(el)el.onclick=action(fn)}
 function screen(text,html,compact=false){
  revision++
  win.classList.toggle('single-sheet',compact)
  win.querySelector('.bar strong').textContent=text
  pane.innerHTML=html
  win.scrollTop=0
 }
 function dispose(){
  alive=false;revision++
  win.classList.remove('notebook','single-sheet')
  close.disabled=false;pane.inert=false
 }
 async function start(selected){
  if(selected)return read(selected)
  const ticket=++revision
  try{
   const records=await api('list')
   if(!alive||ticket!==revision)return
   rows=records.filter(r=>r.kind===kind&&validDate(r.date)&&(partner||r.shared===true)).sort(compare)
   lastRead=Date.now()
   if(!rows.length){filter='all';query=''}
   board()
  }catch(error){
   if(!alive||ticket!==revision)return
   screen(title,'<div class="book-blank">Couldn’t open this folder.<br><button id="retry" class="leaf">Try again</button></div>')
   on('#retry',()=>start());notify(error)
  }
 }
 function resume(stale){
  if(stale)lastRead=0
  if($('.memo-board')&&Date.now()-lastRead>30000){
   position=win.scrollTop
   return start()
  }
 }
 async function save(item,remove=false){
  if(!partner||busy||!alive)return
  busy=true;pane.inert=true;close.disabled=true
  try{
   if(remove)await api('delete',{id:item.id,updated:item.updated})
   else await api('save',{item})
   if(!alive)return
   if(backToStory)return await backToStory()
   if(!remove){query='';filter='all';position=0}
   await start()
   if(alive)notify(remove?'Removed from '+title:note?'Note saved':item.stage==='done'?'Date saved as done':item.stage==='planned'?'Date planned':'Idea saved')
  }finally{
   if(alive){busy=false;pane.inert=false;close.disabled=false}
  }
 }
 function privacy(r){return partner?(r.shared?' · Shared':' · Private'):''}
 function stamp(r){
  if(note)return date(r.date)
  if(stage(r)==='idea')return 'Idea'+(theme(r)==='any'?'':' · '+themes[theme(r)])
  return (stage(r)==='done'?'Done':countdown(r.date,today()))+' · '+date(r.date)
 }
 function board(){
  if(Date.now()-lastRead>30000)return start()
  const tabs=note?{all:'All notes',pinned:'Pinned',...(partner?{private:'Private',shared:'Shared'}:{})}:{all:'All',...stages}
  const info=note?(partner?'Keep a thought for each other. Pin the ones you want to see first.':rows.length?'A few words we wanted to share.':'No notes have been shared yet.'):
   (partner?'Draw from your ideas or try a new suggestion.':rows.length?'Explore the dates we’ve shared or draw a suggestion.':'No shared dates yet. Draw a suggestion just for fun.')
  const filters=`<div class="shelf">
    <div class="book-filters">${Object.entries(tabs).map(([id,name])=>`<button data-filter="${id}" aria-pressed="${id===filter}">${name}</button>`).join('')}</div>
    <label class="book-search">${glyph('search')}<input type="search" aria-label="Search ${title.toLowerCase()}" placeholder="Search ${title.toLowerCase()}" value="${esc(query)}"></label>
   </div>`
  screen(title,`<div class="memo-board">
   <div class="memo-intro ${note?'for-notes':'for-plans'}">
    ${art}
    <div class="memo-welcome">
     <small class="memo-kicker">${partner?(note?'Our noticeboard':'For the two of us'):'Guest · Read only'}</small>
     <h2>${note?'Little <em>notes</em>':'The date <em>jar</em>'}</h2>
     <p>${info}</p>
     <div class="memo-actions">
      ${!note?`<button id="pick" class="leaf solid">${glyph('draw')}Pick a date</button>`:''}
      ${partner?`<button id="add" class="leaf ${note?'solid':''}">${glyph('plus')}${note?'Write a note':'Add idea'}</button>`:
        note?`<button id="browseIdeas" class="leaf">Date ideas ${glyph('next')}</button>`:''}
     </div>
    </div>
    <button class="plain" id="reloadPages" aria-label="Refresh ${title.toLowerCase()}" title="Refresh">${glyph('sync')}</button>
   </div>
   ${rows.length?filters+'<div class="memo-list"></div>':''}
  </div>`)
  on('#pick',()=>{position=win.scrollTop;setting='any';source=rows.some(r=>stage(r)==='idea')?'ours':'suggested';draw(true)})
  on('#add',()=>{position=win.scrollTop;editor()})
  on('#browseIdeas',()=>open('plans'))
  on('#reloadPages',()=>{position=win.scrollTop;return start()})
  if(rows.length){
   for(const b of all('[data-filter]'))b.onclick=()=>{
    filter=b.dataset.filter
    for(const el of all('[data-filter]'))el.setAttribute('aria-pressed',String(el===b))
    results()
   }
   $('input[type=search]').oninput=e=>{query=e.target.value;results()}
   results()
  }
  win.scrollTop=position
 }
 function results(){
  const q=query.trim().toLowerCase()
  const matches=rows.filter(r=>{
   const ok=filter==='all'||(note?(filter==='pinned'?r.pinned:filter==='shared'?r.shared:!r.shared):stage(r)===filter)
   return ok&&[r.title,r.body,r.date,date(r.date),note?'':themes[theme(r)]].join(' ').toLowerCase().includes(q)
  })
  $('.memo-list').innerHTML=matches.map((r,i)=>`<button class="memo-card ${note?'memo-note':'memo-plan'}" data-i="${i}" data-tint="${note?paper(r):({idea:'butter',planned:'sky',done:'sage'})[stage(r)]}">
   <span class="memo-flag">${note?(r.pinned?glyph('pin')+' Pinned':date(r.date)):glyph(stage(r)==='done'?'check':stage(r)==='planned'?'calendar':'draw')+' '+captions[stage(r)]}</span>
   <strong>${esc(r.title)}</strong>
   ${r.body?`<span class="memo-snippet">${esc(String(r.body).slice(0,225))}</span>`:''}
   <small>${note?(r.pinned?date(r.date):r.milestone?'On timeline':'Note'):stamp(r)}${privacy(r)}</small>
  </button>`).join('')||'<div class="no-match">Nothing here yet. <button class="link" id="clearFilter">Show all</button></div>'
  on('#clearFilter',()=>{filter='all';query='';position=0;board()})
  for(const b of all('[data-i]'))b.onclick=action(()=>{position=win.scrollTop;read(matches[b.dataset.i],matches)})
 }


 function draw(reset=false){
  const saved=rows.filter(r=>stage(r)==='idea')
  const pool=(source==='ours'?saved:suggestions).filter(r=>setting==='any'||theme(r)===setting)
  if(reset||!deck.length)deck=[...pool]
  // Draw each slip once before refilling. Don't repeat the last draw at a refill.
  const options=deck.length>1?deck.filter(r=>r!==choice):deck
  choice=options[Math.floor(Math.random()*options.length)]
  if(choice)deck.splice(deck.indexOf(choice),1)
  const focus=pane.ownerDocument.activeElement?.id
  screen('The date jar',`<div class="book-nav">
    <button class="plain" id="list">${glyph('back')}Date ideas</button>
    ${saved.length?`<select id="jarSource" aria-label="Draw from">${choices({ours:partner?'Our ideas':'Shared ideas',suggested:'Suggestions'},source)}</select>`:'<small>Suggestions</small>'}
   </div>
   <div class="jar-scene">${art}
    <article class="date-slip" aria-live="polite" aria-atomic="true">
     ${choice?`<small class="memo-kicker">${choice.id?'Saved idea':'Suggestion'}${theme(choice)==='any'?'':' · '+themes[theme(choice)]}</small>
      <h2>${esc(choice.title)}</h2>
      ${choice.body?`<p>${esc(choice.body)}</p>`:''}`:
     '<h2>No slips here yet</h2><p>Choose a different setting or try the suggestions.</p>'}
    </article>
   </div>
   <div class="jar-buttons"><select id="jarSetting" aria-label="Date setting">${choices(themes,setting)}</select>
    ${pool.length>1?`<button class="leaf" id="again">${glyph('draw')}Draw again</button>`:source==='ours'?'<button class="leaf" id="more">Try suggestions</button>':''}
    ${partner&&choice?`<button class="leaf solid" id="plan">${glyph('calendar')}Plan this date</button>`:''}
   </div>`,true)
  if($('#jarSource'))$('#jarSource').onchange=e=>{source=e.target.value;draw(true)}
  $('#jarSetting').onchange=e=>{setting=e.target.value;draw(true)}
  on('#list',board)
  on('#again',()=>draw())
  on('#more',()=>{source='suggested';draw(true)})
  on('#plan',()=>editor(choice,'planned'))
  if(['jarSource','jarSetting','again'].includes(focus))$('#'+focus)?.focus({preventScroll:true})
 }
 function read(r,list=[r]){
  const index=list.indexOf(r),status=stage(r)
  screen(note?'Note':'Date idea',`<div class="book-nav">
    <button id="list" class="plain">${glyph('back')}${backToStory?'Timeline':title}</button>
    ${partner?`<button class="leaf" id="edit">${glyph('edit')}Edit</button>`:''}
   </div>
   <article class="memo-page" data-tint="${note?paper(r):status==='done'?'sage':status==='planned'?'sky':'butter'}">
    <small class="memo-flag">${note&&r.pinned?glyph('pin')+' Pinned · ':''}${stamp(r)}${privacy(r)}</small>
    <h2>${esc(r.title)}</h2>
    ${r.body?`<p>${esc(r.body)}</p>`:''}
    ${!note&&status!=='idea'&&theme(r)!=='any'?`<small>${themes[theme(r)]}</small>`:''}
   </article>
   ${list.length>1?`<div class="row memo-turn"><button class="plain" id="prev">${glyph('back')}Previous</button>
    <small>${index+1} / ${list.length}</small><button class="plain" id="next">Next${glyph('next')}</button></div>`:''}
   ${partner?`<div class="memo-footer">
     <button class="plain" id="del">${backToStory?'Remove from timeline':'Delete'}</button>
     ${note?`<button class="leaf" id="pin">${glyph('pin')}${r.pinned?'Unpin':'Pin note'}</button>`:
     status==='idea'?`<button class="leaf solid" id="plan">${glyph('calendar')}Plan this date</button>`:
     status==='planned'?`<button class="leaf solid" id="done">${glyph('check')}Mark as done</button>`:
     !r.milestone?'<button class="leaf" id="linkDate">Add to timeline</button>':''}
   </div>`:''}`,true)
  on('#list',backToStory||board)
  on('#prev',()=>read(list[(index+list.length-1)%list.length],list))
  on('#next',()=>read(list[(index+1)%list.length],list))
  on('#edit',()=>editor(r))
  on('#pin',()=>save({...r,pinned:!r.pinned}))
  on('#plan',()=>editor(r,'planned'))
  on('#done',()=>editor(r,'done'))
  on('#linkDate',()=>save({...r,milestone:true}))
  on('#del',()=>{
   if(backToStory){
    if(confirm('Remove this from the timeline? The original stays in '+title+'.'))return save({...r,milestone:false})
   }else if(confirm('Delete this '+(note?'note':'date idea')+' for both of you?'))return save(r,true)
  })
 }


 function editor(r,preset){
  if(!partner)return
  const status=preset||stage(r)
  const d=preset==='planned'?'':preset==='done'&&r.date>today()?today():r?.date||today()
  const label=note?(r?'Edit note':'New note'):preset==='planned'?'Plan this date':preset==='done'?'Remember this date':r?'Edit date idea':'New date idea'
  screen(label,`<form class="memo-editor">
    <label>Title<input name="title" required maxlength="120" placeholder="${note?'A little reminder':'Something to do together'}" value="${esc(r?.title)}"></label>
    ${note?`<fieldset class="paper-choice"><legend>Note paper</legend>
     ${Object.entries(papers).map(([id,name])=>`<button type="button" data-paper="${id}" data-tint="${id}" aria-pressed="${id===paper(r)}">${glyph('check')}${name}</button>`).join('')}
    </fieldset>`:`<div class="plan-fields">
      <label>Status<select name="stage">${choices({idea:'Idea',planned:'Planned',done:'Done'},status)}</select></label>
      <label>Setting<select name="theme">${choices(themes,theme(r))}</select></label>
     </div>`}
    <label><span id="dateLabel">Date</span><input name="date" required type="date" min="0001-01-01" max="9999-12-31" value="${esc(d)}"></label>
    <label><span id="memoLabel">${note?'Message':'Details (optional)'}</span>
     <textarea name="body" maxlength="15000" ${note?'required':''} data-tint="${note?paper(r):'butter'}" placeholder="${note?'A thought for you…':'What would make this special?'}">${esc(r?.body)}</textarea>
    </label>
    ${note?`<label class="book-check"><input name="pinned" type="checkbox" ${checked(r?.pinned)}>Pin to the top of Notes</label>`:''}
    <label class="book-check"><input name="milestone" type="checkbox" ${checked(r?.milestone)}>Show on our timeline</label>
    <label class="book-check"><input name="shared" type="checkbox" ${checked(r?.shared)}>Share with all visitors</label>
    <small id="memoPrivacy"></small>
    <div class="save-row">
     <button type="button" class="plain" id="cancel">Cancel</button>
     <button class="leaf solid" type="submit">${note?'Save note':'Save idea'}</button>
    </div>
   </form>`,true)
  const f=$('form').elements
  function privacyLabel(){
   $('#memoPrivacy').textContent=f.shared.checked?'Anyone with the link can read this, including the date and details.':'Only the two of you can see this, even on the timeline.'
  }
  f.shared.onchange=privacyLabel;privacyLabel()
  if(note){
   for(const button of all('[data-paper]'))button.onclick=()=>{
    for(const el of all('[data-paper]'))el.setAttribute('aria-pressed',String(button===el))
    f.body.dataset.tint=button.dataset.paper
   }
  }else{
   function changeStatus(){
    const status=f.stage.value
    $('#dateLabel').textContent={idea:'Date added',planned:'When are we going?',done:'When did we go?'}[status]
    f.date.max=status==='done'?today():'9999-12-31'
    $('#memoLabel').textContent=status==='done'?'What do we want to remember? (optional)':'Details (optional)'
    $('[type=submit]').textContent={idea:'Save idea',planned:'Save plan',done:'Save as done'}[status]
   }
   f.stage.onchange=()=>{if(f.stage.value==='idea'&&!f.date.value)f.date.value=today();changeStatus()}
   changeStatus()
  }
  on('#cancel',backToStory||board)
  $('form').onsubmit=e=>{
   e.preventDefault()
   return action(()=>{
    const title=f.title.value.trim(),body=f.body.value.trim(),day=f.date.value
    if(!title||note&&!body)throw Error(note?'Please add a title and a message.':'Please add a title.')
    if(!validDate(day)||(!note&&f.stage.value==='done'&&day>today()))throw Error('Please check the date.')
    const props=note?{paper:paper({paper:f.body.dataset.tint}),pinned:f.pinned.checked}:{stage:f.stage.value,theme:f.theme.value}
    return save({kind,title,body,date:day,...props,id:r?.id||crypto.randomUUID(),updated:r?.updated,
     shared:f.shared.checked,milestone:f.milestone.checked,link:r?.link||'',gps:null,hasMedia:false})
   })()
  }
  // A drawn suggestion already contains unsaved text even before typing.
  if(preset)f.title.dispatchEvent(new window.Event('input',{bubbles:true}))
 }
 return {start,resume,dispose}
}
