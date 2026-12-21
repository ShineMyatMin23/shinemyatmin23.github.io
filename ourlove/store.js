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
 if(op==='game'){
  if(p.index===undefined)return check(await db.from('love_game').select('version,board,turn').single())
  return check(await db.rpc('love_move',{pos:p.index,rev:p.version}))
 }
 if(op==='milestone'){
  const row=check(await db.from('love_entries').select('info').eq('id',p.id).maybeSingle())
  return row?.info?.kind==='timeline'?{date:row.info.date}:null
 }
 if(op==='list'){
  const {session}=check(await db.auth.getSession())
  const columns='id,info,shared,updated,media_path'+(session?',love_places(coords),love_photo_details(album,place,favorite)':'')
  const rows=[]
  for(let offset=0;;offset+=250){
   const page=check(await db.from('love_entries').select(columns).order('id').range(offset,offset+249))
   rows.push(...page.map(r=>({...r.info,id:r.id,updated:r.updated,shared:r.shared,mediaPath:r.media_path,
    hasMedia:!!r.media_path,...(session?{gps:r.love_places?.coords||null,...r.love_photo_details}:{})})))
   if(page.length<250)return rows
  }
 }
 const files=db.storage.from('memories')
 if(op==='media'){
  if(!p.path)throw Error('No attachment is available.')
  return dataURL(check(await files.download(p.path)))
 }
 if(op==='save'){
  const {id,updated,shared,gps,album,place,favorite,mediaPath,...info}=p.item
  let path=null
  if(p.media){
   const file=await (await fetch(p.media)).blob()
   path=id+'/'+crypto.randomUUID()
   check(await files.upload(path,file,{contentType:file.type,cacheControl:'0',upsert:false}))
  }
  try{
   const args={entry:id,details:info,visible:shared,coordinates:gps??null,new_file:path,stamp:updated||null}
   if(info.kind==='photo'){
    check(await db.rpc('love_save_photo',{...args,album_name:album||'',place_name:place||'',is_favorite:!!favorite}))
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
