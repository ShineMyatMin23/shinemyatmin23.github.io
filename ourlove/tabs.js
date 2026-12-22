import {apps,icon} from './icons.js?v=13'

// Keep the original forms and listeners for each folder. Only one panel is
// mounted at a time, so each editor's labels and IDs refer to its own fields.
export function createTabs({spawn,notify,changed,allowed=()=>true}){
 const $=s=>document.querySelector(s),login=$('#win'),template=login.cloneNode(true)
 const nav=$('#openTabs'),rail=$('#folderTabs'),desktop=$('#desktopTab'),desk=$('#desk')
 const menu=$('#folderPicker'),plus=$('#launcher'),surface=$('#surface')
 const tabs=new Map()
 let current=null,returnFocus=null
 const minimize=document.createElement('button')
 minimize.className='minimize'
 minimize.title='Minimize to desktop'
 minimize.setAttribute('aria-label',minimize.title)
 minimize.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 14h12"/></svg>'
 template.querySelector('#close').before(minimize)
 template.querySelector('.bar strong').id='folderHeading'
 template.setAttribute('aria-labelledby','folderHeading')
 template.tabIndex=-1
 function launcher(show){
  plus.setAttribute('aria-expanded',String(show))
  menu.hidden=!show
  if(show){
   menu.innerHTML=Object.keys(apps).filter(allowed).map(k=>'<button data-launch="'+k+'">'+icon(k)+'<span>'+apps[k]+'</span></button>').join('')
   for(const b of menu.querySelectorAll('button')){
    b.classList.toggle('opened',tabs.has(b.dataset.launch))
    b.onclick=()=>open(b.dataset.launch)
   }
  }else menu.replaceChildren()
 }
 plus.onclick=()=>launcher(menu.hidden)
 document.addEventListener('pointerdown',e=>{
  if(!menu.hidden&&!plus.contains(e.target)&&!menu.contains(e.target))launcher(false)
 })
 function locked(){
  if(current?.win.querySelector('#close').disabled||current?.win.querySelector('#pane').inert){
   notify('Finishing your save. Please wait a moment.')
   return true
  }
  return false
 }
 function paint(){
  const body=document.body
  nav.hidden=!tabs.size
  body.classList.toggle('has-tabs',!!tabs.size)
  body.classList.toggle('folder-open',!!current)
  surface.hidden=!current
  desk.inert=!!current
  desktop.setAttribute('aria-pressed',String(!current))
  for(const tab of tabs.values()){
   const selected=tab===current
   tab.button.setAttribute('aria-selected',String(selected))
   if(selected)tab.button.setAttribute('aria-controls','surface')
   else tab.button.removeAttribute('aria-controls')
   tab.button.tabIndex=selected||!current?0:-1
  }
  if(current)current.button.scrollIntoView?.({inline:'nearest',block:'nearest'})
  changed()
 }
 function park(){
  if(!current)return
  const {win}=current
  current.panel.suspend?.()
  const record=win.querySelector('#record.capturing')
  if(record&&!record.disabled)record.click()
  for(const audio of win.querySelectorAll('audio'))audio.pause()
  current.scroll=[win,...win.querySelectorAll('*')].filter(el=>el.scrollTop||el.scrollLeft)
   .map(el=>[el,el.scrollTop,el.scrollLeft])
  win.remove()
  current=null
 }
 function showDesk(force=false){
  launcher(false)
  if(!current||(force!==true&&locked()))return
  park()
  document.body.append(login)
  paint()
  returnFocus?.focus({preventScroll:true})
 }
 function discard(tab){
  tab.win.onclose=null
  tab.panel.dispose()
  tab.button.remove()
  tab.win.remove()
  tabs.delete(tab.key)
 }
 function close(tab,force=false){
  if(!tabs.has(tab.key)||tab!==current||(!force&&locked()))return
  if(!force&&hasDraft(tab)&&!confirm('Close this tab and discard the unsaved draft?'))return
  showDesk(force)
  discard(tab)
  paint()
 }
 function create(key){
  const win=template.cloneNode(true),button=document.createElement('button')
  const tab={key,win,button,scroll:[],stale:false}
  button.type='button'
  button.id='tab-'+key
  button.dataset.tab=key
  button.setAttribute('role','tab')
  button.setAttribute('aria-label',apps[key])
  button.title=apps[key]
  button.innerHTML=icon(key)+'<span>'+({calendar:'Calendar',search:'Search',cinema:'Cinema'}[key]||apps[key])+'</span>'
  button.onclick=()=>open(key)
  win.querySelector('.minimize').onclick=showDesk
  win.querySelector('#close').onclick=()=>close(tab)
  win.onclose=()=>close(tab,true)
  win.oninput=e=>{if(e.target.form)tab.dirty=e.target.form}
  win.onchange=win.oninput
  win.addEventListener('click',e=>{
   const button=e.target.closest('[data-prompt],[data-idea],[data-paper],#record,#usePin,#clearPin')
   if(button?.form)tab.dirty=button.form
  })
  win.open=true
  tab.panel=spawn(key,win,open,(kind)=>{
   for(const other of tabs.values()){
    if(other===tab)continue
    if(other.key==='cinema'&&['photo','music'].includes(kind))other.stale=true
    if(other.key==='search'||other.key==='calendar'||other.key==='timeline'||!kind||other.key===kind||kind==='photo'&&other.key==='map')other.stale=true
   }
  })
  rail.append(button)
  tabs.set(key,tab)
  return tab
 }
 async function open(key,options={}){
  if(!Object.hasOwn(apps,key)||!allowed(key)||desk.hidden||locked())return
  launcher(false)
  if(current?.key===key){
   if(key==='search'&&options.focus)return current.panel.resume(options,false)
   current.win.focus({preventScroll:true});return
  }
  returnFocus=key==='chat'?$('#messages'):key==='search'?$('#quickFind'):desk.querySelector('[data-k="'+key+'"]')
  const existing=tabs.get(key)
  park()
  login.remove()
  const tab=existing||create(key)
  current=tab
  surface.replaceChildren(tab.win)
  paint()
  for(const [element,y,x] of tab.scroll){
   if(tab.win.contains(element)){element.scrollTop=y;element.scrollLeft=x}
  }
  tab.win.focus({preventScroll:true})
  const stale=tab.stale
  tab.stale=false
  try{
   if(!existing)await tab.panel.start(options)
   else await tab.panel.resume(options,stale)
  }catch(e){if(current===tab)notify(e)}
 }
 desktop.onclick=showDesk
 surface.onclick=e=>{if(e.target===surface)showDesk()}
 rail.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight','Home','End','Delete'].includes(e.key))return
  e.preventDefault()
  const buttons=[...rail.children],i=buttons.indexOf(e.target)
  if(e.key==='Delete'){if(current?.button===e.target)close(current);return}
  const target=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length
  const b=buttons[target]
  open(b.dataset.tab)
  b.focus({preventScroll:true})
 }
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||nav.hidden||login.open)return
  if(!menu.hidden){launcher(false);plus.focus()}
  else if(current)showDesk()
 })
 function hasDraft(t){return t.panel.hasDraft?.()||!!(t.dirty&&t.win.contains(t.dirty))}
 function canLeave(){
  if(locked())return false
  const drafts=[...tabs.values()].some(hasDraft)
  return !drafts||confirm('Leave Our Love and discard unsaved drafts in your open tabs?')
 }
 function clear(){
  launcher(false)
  park()
  for(const tab of tabs.values())discard(tab)
  if(!login.isConnected)document.body.append(login)
  returnFocus=null
  paint()
 }
 return {open,clear,canLeave}
}
