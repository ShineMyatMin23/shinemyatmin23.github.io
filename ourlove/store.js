import {url,key} from './config.js'
export const cloud=!!(url&&key)
let db
const check=({data,error})=>{if(error)throw error;return data}
async function connect(){
 if(db)return
 await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='./supabase.js'
  script.onload=resolve
  script.onerror=()=>reject(Error('Could not load the account library.'))
  document.head.append(script)
 })
 db=window.supabase.createClient(url,key,{auth:{persistSession:false,detectSessionInUrl:false}})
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
 await connect()
 if(op==='status')return {count:2,slot:check(await db.rpc('love_slot'))||0}
 if(op==='login'){
  check(await db.auth.signInWithPassword(p))
  const status=await api('status')
  if(!status.slot){await api('logout');throw Error('This account has no editing access.')}
  return status
 }
 if(op==='logout'){
  if((await db.auth.getSession()).data.session)check(await db.auth.signOut({scope:'local'}))
  return true
 }
 if(op==='game'){
  if(p.index===undefined)return check(await db.from('love_game').select('version,board,turn').single())
  return check(await db.rpc('love_move',{pos:p.index,rev:p.version}))
 }
 if(op==='list'){
  const rows=[]
  for(let offset=0;;offset+=250){
   const page=check(await db.from('love_entries').select('id,info,shared,updated,love_places(coords)').order('id').range(offset,offset+249))
   rows.push(...page.map(r=>({...r.info,id:r.id,updated:r.updated,shared:r.shared,gps:r.love_places?.coords||null})))
   if(page.length<250)return rows
  }
 }
 if(op==='media'){
  const {body}=check(await db.from('love_files').select('body').eq('id',p.id).single())
  return body
 }
 if(op==='save'){
  const {id,updated,shared,gps,...info}=p.item
  return check(await db.rpc('love_save',{entry:id,details:info,visible:shared,coordinates:gps,file_body:p.media||null,stamp:updated||null}))
 }
 if(op==='delete')return check(await db.from('love_entries').delete().eq('id',p.id).select('id').single())
 throw Error('Unavailable action.')
}
