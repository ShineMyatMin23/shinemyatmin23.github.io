import {apps} from './icons.js?v=13'
import {openMessages} from './messenger.js?v=1'

// One controller per tab. Async loads, game timers and editor callbacks belong
// to this particular window even while a different folder is in front.
export function createFolder({key,win,open,invalidate,user,demo,esc,date,today,player,dock,firstDay,syncDate,request,alertUser,inbox}){
 const pane=win.querySelector('#pane')
 const $=s=>win.querySelector(s)
 let alive=true,screen=0,book,storyPosition
 const notify=msg=>{if(alive&&win.isConnected)alertUser(msg)}
 const run=fn=>async e=>{try{if(alive)return await fn(e)}catch(err){notify(err)}}
 async function api(op,args){
  const data=await request(op,args)
  if(alive&&(op==='save'||op==='delete'))invalidate(args.item?.kind)
  if(alive&&(op==='saveOccasion'||op==='removeOccasion'))invalidate('calendar')
  if(alive&&op==='favorite'&&args.kind==='photo')invalidate('photo')
  return data
 }
 function cleanup(){
  book?.dispose();book=null
  win.classList.remove('photo-book','story-book','story-detail','postbox','post-page')
  screen++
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
  const {openBook}=await import('./photo-book.js?v=4')
  if(ticket!==screen||!win.open)return
  book=openBook({pane,win,esc,today,date,notify,api,media,partner:!!user.slot,
   open,options,timeline:run(()=>backTo('timeline'))})
  await book.start(kind,selected)
 }
 async function mailbox(kind,selected,options={}){
  show(apps[kind],'<p>Opening…</p>')
  const ticket=screen
  const {openMail}=await import('./mail.js?v=3')
  if(ticket!==screen||!win.open)return
  book=openMail({pane,win,esc,today,date,notify,api,media,slot:user.slot,stopSound:dock.stopSound,open,
   backToStory:()=>backTo('timeline')})
  await book.start(kind,selected,options.wish)
 }
 async function songs(selected,focusId){
  show(apps.music,'<p>Opening…</p>')
  const ticket=screen
  const {openSongs}=await import('./songs.js?v=3')
  if(ticket!==screen||!win.open)return
  book=openSongs({pane,win,esc,date,today,api,notify,player,dock,partner:!!user.slot,
   backToStory:()=>backTo('timeline')})
  await book.start(selected,focusId)
 }
 async function folder(kind,options={}){
  if(kind==='chat'&&user.slot&&!demo){
   show(apps.chat,'')
   book=openMessages({pane,win,api,inbox,slot:user.slot,stopSound:dock.stopSound})
   return book.start()
  }
  if(kind==='cinema'){
   show(apps.cinema,'<p>Opening…</p>')
   const ticket=screen
   const {openCinema}=await import('./cinema.js?v=2')
   if(ticket!==screen||!win.open)return
   book=openCinema({pane,win,esc,date,api,media,partner:!!user.slot,shared:!!user.slot&&!demo,player,dock,open})
   return book.start(options)
  }
  if(kind==='music')return songs(null,options.songId)
  if(kind==='search')return search(options)
  if(kind==='letter'||kind==='voice')return mailbox(kind,null,options)
  if(kind==='calendar')return calendar()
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
 async function search(options){
  show(apps.search,'<p>Opening…</p>')
  const ticket=screen
  const {openSearch}=await import('./search.js?v=1')
  if(ticket!==screen||!win.open)return
  book=openSearch({pane,win,api,notify,esc,date,today,open,firstDay,media,
   partner:!!user.slot,stopSound:dock.stopSound})
  await book.start(options.focus)
 }
 async function calendar(){
  show(apps.calendar,'<p>Opening…</p>')
  const ticket=screen
  const {openCalendar}=await import('./calendar.js?v=3')
  if(ticket!==screen||!win.open)return
  book=openCalendar({pane,win,api,notify,esc,date,today,open,firstDay,media,
   partner:!!user.slot,stopSound:dock.stopSound,syncDate})
  await book.start()
 }
 async function game(){
  show(apps.game,'<p>Opening…</p>')
  const ticket=screen
  const {openPlay}=await import('./play.js?v=2')
  if(ticket!==screen||!win.open)return
  book=openPlay({pane,win,api,notify,esc,slot:demo?0:user.slot})
  await book.start()
 }

 async function resume(options,stale){
  if(key==='chat')return book?.resume()
  if(key==='cinema')return book?.resume(options,stale)
  if(key==='game')return book?.resume?.()
  if(key==='calendar')return book?.resume?.(stale)
  if(key==='search')return book?.resume?.(stale,options.focus)
  if((key==='music'&&options.songId)||(key==='photo'&&options.photoId)){
   if($('form'))return notify('Your draft is still open. Finish it first to see this memory.')
   return folder(key,options)
  }
  if(key==='letter'&&options.wish){
   if($('form'))return notify('You have a letter in progress. Finish it first to start a new one.')
   return mailbox(key,null,options)
  }
  if($('form'))return
  if(key==='timeline'&&options.setup)return timeline(options)
  if((key==='photo'||key==='map')&&(options.focus||options.album))return folder(key,options)
  if(key==='note'||key==='plans')return book?.resume?.(stale)
  if(!stale)return
  // Requery list screens affected by edits in a different tab. Never replace
  // an open editor, a game in progress, or a detail being read.
  if(key==='timeline'&&$('.story-cover')){
   storyPosition.scroll=win.scrollTop
   return timeline(storyPosition)
  }
  if((key==='photo'||key==='map')&&$('.lightbox'))return book?.reload?.()
  if($('#edit')||$('.story-page')||$('.lightbox')||$('.letter-sheet')||$('.story-search'))return
  if(key==='music')return book?.refresh?.()
  if(key==='photo'||key==='map')return book?.reload?.()
  return folder(key)
 }
 return {start:options=>folder(key,options),resume,hasDraft:()=>book?.hasDraft?.(),suspend(){book?.suspend?.()},dispose(){alive=false;cleanup()}}
}
