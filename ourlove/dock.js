// The provider frame has a permanent parent. Moving a playing iframe between
// windows would unload the Spotify preview or YouTube video on every switch.
export function createDock({player,openMusic}){
 const $=s=>document.querySelector(s),dock=$('#musicDock'),frame=$('#stream')
 const toggle=$('#compactToggle'),label=$('#returnMusic span')
 let linked=null,dismissed=false
 const listeners=new Set()
 function draw(){
  const playing=player.pending||player.active
  if(playing)dismissed=false
  if(playing&&linked)detach()
  const native=!dismissed&&(playing||player.audio.hasAttribute('src'))
  const kind=linked?.provider==='Spotify'?'spotify':linked?'video':native?'audio':''
  const show=document.body.dataset.scene==='desk'&&kind
  dock.hidden=!show
  document.body.dataset.dock=show||''
  $('#compact').hidden=!!linked
  frame.hidden=!linked
  label.textContent=native?player.current.title:''
  toggle.title=player.pending?'Cancel loading':playing?'Pause music':'Resume music'
  toggle.setAttribute('aria-label',toggle.title)
  toggle.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+(playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 4v16l14-8Z')+'"/></svg>'
  for(const fn of listeners)fn()
 }
 function detach(){
  linked=null
  frame.replaceChildren()
 }
 function close(){
  dismissed=true
  detach()
  player.pause()
 }
 function show(row,provider,src){
  if(linked?.src===src)return
  player.pause()
  dismissed=true
  linked={id:row.id,provider,src,link:row.link}
  const iframe=document.createElement('iframe')
  iframe.title=provider+' player'
  iframe.allow='autoplay; encrypted-media; fullscreen; picture-in-picture'
  iframe.referrerPolicy='strict-origin-when-cross-origin'
  iframe.src=src
  frame.replaceChildren(iframe)
  draw()
 }
 function sync(rows){
  if(linked&&!rows.some(r=>r.id===linked.id&&r.link===linked.link)){detach();draw()}
 }
 $('#returnMusic').onclick=openMusic
 $('#compactNext').onclick=()=>player.skip(1)
 toggle.onclick=player.toggle
 $('#unload').onclick=close
 player.subscribe(draw)
 draw()
 return {show,draw,close,sync,
  stopSound:()=>{if(linked)close();else player.pause()},
  get linked(){return linked},
  subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
 }
}
