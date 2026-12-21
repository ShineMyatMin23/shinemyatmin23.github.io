import {apps} from './icons.js?v=9'

// One controller per tab. Async loads, game timers and editor callbacks belong
// to this particular window even while a different folder is in front.
export function createFolder({key,win,open,invalidate,user,demo,esc,date,today,player,dock,firstDay,syncDate,request,alertUser}){
 const pane=win.querySelector('#pane')
 const $=s=>win.querySelector(s),all=s=>[...win.querySelectorAll(s)]
 let alive=true,screen=0,gameTimer,book,storyPosition
 const notify=msg=>{if(alive&&win.isConnected)alertUser(msg)}
 const run=fn=>async e=>{try{if(alive)return await fn(e)}catch(err){notify(err)}}
 function on(s,fn){const el=$(s);if(el)el.onclick=run(fn)}
 async function api(op,args){
  const data=await request(op,args)
  if(alive&&(op==='save'||op==='delete'))invalidate(args.item?.kind)
  return data
 }
 function cleanup(){
  book?.dispose();book=null
  win.classList.remove('photo-book','story-book','story-detail','postbox','post-page')
  clearInterval(gameTimer);screen++
 }
 function show(title,html,small=false){
  cleanup()
  $('.bar strong').textContent=title
  pane.innerHTML=html;win.classList.toggle('small',small)
  win.scrollTop=0
 }
 function media(row){return api('media',{id:row.id,path:row.mediaPath})}
 async function timeline(position={}){
  show(apps.timeline,'<p>Opening…</p>')
  const ticket=screen
  const {openStory}=await import('./story.js?v=3')
  if(ticket!==screen||!win.open)return
  storyPosition=position
  book=openStory({pane,win,esc,date,today,notify,api,media,partner:!!user.slot,firstDay,position,
   syncDate:row=>{if(ticket===screen)syncDate(row)},
   openPhotos:()=>open('photo'),
   openMemory:r=>detail(r)
  })
  await book.start()
 }
 function backTo(kind){return kind==='timeline'?timeline(storyPosition):folder(kind)}
 async function photos(kind,selected,options={}){
  show(apps[kind],'<p>Opening…</p>')
  const ticket=screen
  const {openBook}=await import('./photo-book.js?v=2')
  if(ticket!==screen||!win.open)return
  book=openBook({pane,win,esc,today,date,notify,api,media,partner:!!user.slot,
   open,options,timeline:run(()=>backTo('timeline'))})
  await book.start(kind,selected)
 }
 async function mailbox(kind,selected){
  show(apps[kind],'<p>Opening…</p>')
  const ticket=screen
  const {openMail}=await import('./mail.js?v=2')
  if(ticket!==screen||!win.open)return
  book=openMail({pane,win,esc,today,date,notify,api,media,slot:user.slot,stopSound:dock.stopSound,open,
   backToStory:()=>backTo('timeline')})
  await book.start(kind,selected)
 }
 async function songs(selected){
  show(apps.music,'<p>Opening…</p>')
  const ticket=screen
  const {openSongs}=await import('./songs.js?v=2')
  if(ticket!==screen||!win.open)return
  book=openSongs({pane,win,esc,date,today,api,notify,player,dock,partner:!!user.slot,
   backToStory:()=>backTo('timeline')})
  await book.start(selected)
 }
 async function folder(kind,options={}){
  if(kind==='music')return songs()
  if(kind==='letter'||kind==='voice')return mailbox(kind)
  if(kind==='game')return game()
  if(kind==='timeline')return timeline(options)
  if(kind==='photo'||kind==='map')return photos(kind,null,options)
  return notebook(kind)
 }
 async function notebook(kind,selected){
  show(apps[kind],'<p>Opening…</p>')
  const ticket=screen
  const {openNotebook}=await import('./notebook.js?v=1')
  if(ticket!==screen||!win.open)return
  book=openNotebook({kind,pane,win,esc,date,today,api,notify,partner:!!user.slot,open,
   backToStory:selected?()=>backTo('timeline'):null})
  await book.start(selected)
 }
 function detail(r){
  if(r.kind==='photo')return photos('photo',r)
  if(r.kind==='letter'||r.kind==='voice')return mailbox(r.kind,r)
  if(r.kind==='music')return songs(r)
  return notebook(r.kind,r)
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
  gameTimer=setInterval(()=>{if(online&&win.isConnected&&document.visibilityState==='visible')move().catch(notify)},2200)
  return move()
 }

 async function resume(options,stale){
  if($('form'))return
  if((key==='photo'||key==='map')&&(options.focus||options.album))return folder(key,options)
  if(key==='note'||key==='plans')return book?.resume?.(stale)
  if(!stale)return
  // Requery list screens affected by edits in a different tab. Never replace
  // an open editor, a game in progress, or a detail being read.
  if(key==='timeline'&&$('.story-cover')){
   storyPosition.scroll=win.scrollTop
   return timeline(storyPosition)
  }
  if(key==='game'||$('#edit')||$('.story-page')||$('.lightbox')||$('.letter-sheet')||$('.story-search'))return
  if(key==='music')return book?.refresh?.()
  if(key==='photo'||key==='map')return book?.reload?.()
  return folder(key)
 }
 return {start:options=>folder(key,options),resume,dispose(){alive=false;cleanup()}}
}
