// Work with local civil dates. UTC arithmetic keeps the day count independent of DST.
export const labels={photo:'Photo',note:'Note',voice:'Voice memo',music:'Song',letter:'Letter',
 timeline:'Milestone',plans:'Date plan',anniversary:'Anniversary',birthday:'Birthday'}
export const validDay=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>='0001-01-01'&&
 Number.isFinite(Date.parse(d))&&new Date(d).toISOString().startsWith(d)
export const pad=n=>String(n).padStart(2,'0')
export const ymd=(y,m,d)=>String(y).padStart(4,'0')+'-'+pad(m)+'-'+pad(d)
export const apart=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000
export function countdown(day,now){
 const left=apart(day,now)
 return left===0?'Today':left===1?'Tomorrow':left>1?'In '+left.toLocaleString('en-US')+' days':left===-1?'Yesterday':-left+' days ago'
}
export function shift(day,amount){
 const d=new Date(day)
 d.setUTCDate(d.getUTCDate()+amount)
 const s=d.toISOString().slice(0,10)
 return validDay(s)?s:day
}
export function changeMonth(day,amount){
 const d=new Date(day)
 d.setUTCMonth(d.getUTCMonth()+amount+1,0)
 const last=d.getUTCDate()
 d.setUTCDate(Math.min(last,Number(day.slice(8))))
 const s=d.toISOString().slice(0,10)
 return validDay(s)?s:day
}
export const monthNames='January February March April May June July August September October November December'.split(' ')
export const dayLabel=(day,opts)=>new Date(day).toLocaleDateString('en-GB',{timeZone:'UTC',...opts})
function repeat(row,year){
 if(year<1||year>9999)return null
 const birth=row.kind==='birthday',years=year-Number(row.date.slice(0,4))
 if(!birth&&years<1)return null
 let when=String(year).padStart(4,'0')+row.date.slice(4)
 if(!validDay(when))when=when.slice(0,8)+'28'
 const title=birth?row.title+'’s birthday':row.title
 return {row,when,title,kind:birth?'birthday':'anniversary',years:birth?null:years}
}
const single=row=>({row,title:row.title,when:row.date,kind:row.kind})
export function buildCalendar(rows,occasions,firstDay,today,partner){
 const allowed=rows.filter(r=>Object.hasOwn(labels,r.kind)&&!['birthday','anniversary'].includes(r.kind)&&
  validDay(r.date)&&!r.waiting&&(!r.deliver||Date.parse(r.deliver)<=Date.now())&&
  (partner||r.shared===true&&r.id!==firstDay)&&
  (r.kind!=='plans'||r.stage==='planned'||r.stage==='done'))
 const origin=allowed.find(r=>r.id===firstDay&&r.kind==='timeline')
 const dates=partner?occasions.filter(r=>['birthday','anniversary'].includes(r.kind)&&validDay(r.date)):[]
 const annual=origin?[{...origin,title:'Our anniversary'},...dates]:dates
 const year=Number(today.slice(0,4))
 const upcoming=[]
 for(const r of annual){
  const start=r.kind==='birthday'?year:Math.max(year,Number(r.date.slice(0,4))+1)
  let event=repeat(r,start)
  if(event&&event.when<today)event=repeat(r,start+1)
  if(event)upcoming.push(event)
 }
 const byDay=new Map(),byStamp=new Map()
 const add=(map,key,item)=>{
  if(!map.has(key))map.set(key,[])
  map.get(key).push(item)
 }
 for(const row of allowed){
  const item=single(row)
  add(byDay,row.date,item)
  if(row.id!==firstDay&&!(row.kind==='plans'&&row.stage==='planned'))add(byStamp,row.date.slice(5),item)
  if(row.date>=today&&((row.kind==='plans'&&row.stage==='planned')||row.kind==='timeline'&&row.id!==firstDay))upcoming.push(item)
 }
 for(const row of dates)if(row.kind==='anniversary')add(byDay,row.date,single(row))
 upcoming.sort((a,b)=>a.when.localeCompare(b.when))
 const byYear=new Map()
 function events(day){
  const y=Number(day.slice(0,4))
  if(!byYear.has(y)){
   const index=new Map()
   for(const r of annual){
    const event=repeat(r,y)
    if(event)add(index,event.when,event)
   }
   byYear.set(y,index)
  }
  return [...(byYear.get(y).get(day)||[]),...(byDay.get(day)||[])]
 }
 const echoes=day=>(byStamp.get(day.slice(5))||[]).filter(i=>i.when<day&&i.when<today)
  .sort((a,b)=>b.when.localeCompare(a.when))
 const latest=allowed.filter(r=>r.date<=today).sort((a,b)=>b.date.localeCompare(a.date))[0]
 return {origin,upcoming,events,echoes,latest}
}

// An explicit download creates one all-day occurrence and a one-day reminder.
// Keep free text out of property names, and never include notes or coordinates.
export function eventFile(item,now=new Date()){
 const code=d=>d.replaceAll('-','')
 const text=String(item.title).replaceAll('\\','\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,m=>'\\'+m)
 const fold=value=>{
  const encoder=new TextEncoder()
  let line='',size=0
  for(const ch of value){
   const len=encoder.encode(ch).length
   if(size+len>75){line+='\r\n ';size=1}
   line+=ch;size+=len
  }
  return line
 }
 const start=code(item.when)
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Our Love//Memory Calendar//EN','BEGIN:VEVENT',
  'UID:'+String(item.row.id).replace(/[^a-z0-9-]/gi,'')+'-'+start+'@ourlove',
  'DTSTAMP:'+now.toISOString().replace(/[-:]|\.\d{3}/g,''),'DTSTART;VALUE=DATE:'+start,
  'SUMMARY:'+text,'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Our Love reminder',
  'END:VALARM','END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
