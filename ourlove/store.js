import {url,key} from './config.js?v=4'
import {dataURL} from './media.js'
export const cloud=!!(url&&key)&&location.hostname==='shinemyatmin23.github.io'
let db,connecting
const check=({data,error})=>{if(error)throw error;return data}
async function connect(){
 if(db)return
 if(connecting)return connecting
 connecting=new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='./supabase.js'
  script.onload=resolve
  script.onerror=()=>reject(Error('Could not load the account library.'))
  document.head.append(script)
 })
 .then(()=>{db=window.supabase.createClient(url,key,{auth:{persistSession:false,detectSessionInUrl:false}})})
 .finally(()=>{connecting=null})
 return connecting
}
export async function api(op,p={}){
 if(!cloud){
  if(op==='reminders')return (await api('list')).filter(r=>r.kind==='plans'&&r.stage==='planned'&&r.date>=p.day)
  if(op==='songs')return (await api('list')).filter(row=>row.kind==='music')
  if(op==='audio')return api('media',p)
  if((op==='save'||op==='chat')&&p.media instanceof Blob)p={...p,media:await dataURL(p.media)}
  if(!['127.0.0.1','localhost'].includes(location.hostname)){
   if(op==='logout')return true
   if(op==='list')return []
   throw Error('Partner sign-in needs the PC server or a connected database.')
  }
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,...p})})
  if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Start the PC server first.')
  const data=await r.json()
  if(!r.ok)throw Error(data.error)
  return data
 }
 if(op==='logout'&&!db)return true
 await connect()
 if(op==='status'){
  const {session}=check(await db.auth.getSession())
  return {count:2,slot:session?check(await db.rpc('love_slot'))||0:0}
 }
 if(op==='activate'){
  const {error,data}=await db.functions.invoke('activate-partner',{body:p})
  if(error||!data?.ok){
   const status=error?.context?.status
   if(status===403||status===400)throw Error('Check your email and setup code. Each code works once for seven days.')
   if(status===422)throw Error('Could not create the account. Try signing in if you already set a password.')
   throw Error('Could not reach account setup. Please try again.')
  }
  return api('login',{email:p.email,password:p.password})
 }
 if(op==='login'){
  check(await db.auth.signInWithPassword(p))
  const status=await api('status')
  if(!status.slot){await api('logout');throw Error('This account has no editing access.')}
  return status
 }
 if(op==='logout'){
  if(check(await db.auth.getSession()).session)check(await db.auth.signOut({scope:'local'}))
  return true
 }
 if(op==='watch')return check(await db.rpc('love_watch',{command:p.command}))
 if(op==='chatAudio'){
  if(!/^chat\/[12]\/[0-9a-f-]{36}$/.test(p.id))throw Error('Invalid voice clip.')
  return dataURL(check(await db.storage.from('memories').download(p.id)))
 }
 if(op==='chat'){
  const {command,slot,media}=p
  if(command.action==='send'&&command.kind==='voice'){
   if(!media?.type?.startsWith('audio/')||!media.size||media.size>16000000)throw Error('Check your audio file.')
   const path='chat/'+slot+'/'+command.nonce
   const {error}=await db.storage.from('memories').upload(path,media,{contentType:media.type,cacheControl:'0',upsert:false})
   // A retry may already have uploaded this exact clip. Never overwrite it.
   if(error&&String(error.statusCode)!=='409'&&!/already exists|duplicate/i.test(error.message||''))throw error
  }
  return check(await db.rpc('love_chat',{command}))
 }
 if(op==='play')return check(await db.rpc('love_play',{activity:p.activity,pick:p.pick??null,rev:p.rev??null}))
 if(op==='favorite'){
  if(p.kind==='birthday'||p.kind==='anniversary'){
   const saved=check(await db.from('love_occasions').update({favorite:p.wanted}).eq('id',p.id).eq('kind',p.kind).select('id').maybeSingle())
   if(!saved)throw Error('Date unavailable. Refresh your search.')
  }else check(await db.rpc('love_favorite',{entry:p.id,wanted:p.wanted}))
  return true
 }
 if(op==='spotlight'){
  const table=db.from('love_spotlight')
  if(!p.id)return check(await table.select('entry,token').eq('id',1).maybeSingle())
  return check(await table.upsert({id:1,entry:p.id,token:crypto.randomUUID()}).select('entry,token').single())
 }
 if(op==='game'){
  if(p.index===undefined)return check(await db.from('love_game').select('version,board,turn').single())
  return check(await db.rpc('love_move',{pos:p.index,rev:p.version}))
 }
 if(op==='occasions'||op==='saveOccasion'||op==='removeOccasion'){
  const table=db.from('love_occasions')
  if(op==='occasions'){
   const rows=[]
   for(let offset=0;;offset+=250){
    const page=check(await db.from('love_occasions').select('*').order('id').range(offset,offset+249))
    rows.push(...page)
    if(page.length<250)return rows
   }
  }
  const {id,kind,title,date,revision}=p.item
  if(op==='saveOccasion'&&!revision)return check(await table.insert({id,kind,title,date}))
  const action=op==='removeOccasion'?table.delete():table.update({title,date,revision:revision+1})
  const row=check(await action.eq('id',id).eq('revision',revision).select('id').maybeSingle())
  if(!row)throw Error('This date changed. Reopen the calendar to continue.')
  return true
 }
 if(op==='reminders'){
  const records=check(await db.from('love_entries').select('id,title:info->>title,date:info->>date')
   .eq('info->>stage','planned').gte('info->>date',p.day).order('info->>date'))
  return records.map(r=>({...r,kind:'plans',stage:'planned'}))
 }
 if(op==='milestone'){
  const row=check(await db.from('love_entries').select('info').eq('id',p.id).maybeSingle())
  return row?.info?.kind==='timeline'?{date:row.info.date}:null
 }
 if(op==='list'||op==='mail'||op==='songs'){
  const {session}=check(await db.auth.getSession())
  const mail=op==='mail',songs=op==='songs'
  if(mail&&!['letter','voice'].includes(p.kind))throw Error('Invalid mailbox.')
  const columns='id,info,shared,updated,media_path'+(mail?',stationery':session&&!songs?',delivery_at,love_places(coords),love_photo_details(album,place,favorite)':'')
  const rows=[]
  for(let offset=0;;offset+=250){
   let query
   if(mail&&session)query=db.rpc('love_mailbox',{category:p.kind})
   else{
    query=db.from('love_entries').select(columns)
    if(mail)query=query.eq('info->>kind',p.kind)
    if(songs)query=query.eq('info->>kind','music')
   }
   const page=check(await query.order('id').range(offset,offset+249))
   for(const r of page){
    // The database hides pending letters from recipients. Leave the writer's
    // own pending letters out of other folders, including Timeline.
    if(!mail&&r.delivery_at&&Date.parse(r.delivery_at)>Date.now())continue
    const item={...r.info,id:r.id,updated:r.updated,shared:r.shared,mediaPath:r.media_path,hasMedia:!!r.media_path}
    if(mail)Object.assign(item,{design:r.stationery,sender:r.sender_slot,deliver:r.delivery_at,waiting:!!r.waiting})
    else if(session&&!songs)Object.assign(item,{gps:r.love_places?.coords||null,...r.love_photo_details})
    rows.push(item)
   }
   if(page.length<250)return rows
  }
 }
 const files=db.storage.from('memories')
 if(op==='media'||op==='audio'){
  if(!p.path)throw Error('No attachment is available.')
  const file=check(await files.download(p.path))
  return op==='audio'?file:dataURL(file)
 }
 if(op==='save'){
  const {id,updated,shared,gps,album,place,favorite,mediaPath,design,deliver,sender,waiting,...info}=p.item
  let path=null
  if(p.media){
   const file=p.media instanceof Blob?p.media:await (await fetch(p.media)).blob()
   path=id+'/'+crypto.randomUUID()
   check(await files.upload(path,file,{contentType:file.type,cacheControl:'0',upsert:false}))
  }
  try{
   const args={entry:id,details:info,visible:shared,coordinates:gps??null,new_file:path,stamp:updated||null}
   if(info.kind==='photo'){
    check(await db.rpc('love_save_photo',{...args,album_name:album||'',place_name:place||'',is_favorite:!!favorite}))
   }else if(p.mail||deliver){
    check(await db.rpc('love_save_mail',{entry:id,details:info,visible:shared,new_file:path,
     stamp:updated||null,deliver:deliver||null,design:design||'garden'}))
   }else check(await db.rpc('love_save',args))
  }catch(error){
   // A file already attached by the server is protected against deletion.
   if(path)await files.remove([path]).catch(()=>{})
   throw error
  }
  if(path&&p.oldPath)await files.remove([p.oldPath]).catch(()=>{})
  return true
 }
 if(op==='delete'){
  const row=check(await db.from('love_entries').delete().eq('id',p.id).eq('updated',p.updated).select('media_path').single())
  if(row.media_path)check(await files.remove([row.media_path]))
  return true
 }
 throw Error('Unavailable action.')
}
