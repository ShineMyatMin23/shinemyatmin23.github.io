import {apart,changeMonth,dayLabel} from './dates.js?v=1'

// Keep the calendar's annual dates, including its Feb 29 policy. During
// the first year the desk also celebrates each completed month.
export function deskCard(upcoming,today){
 const dates=upcoming.filter(e=>e.kind==='anniversary')
 const ours=dates.find(e=>e.row.kind==='timeline')
 const due=dates.find(e=>e.when===today)
 if(due)return due
 if(ours?.years===1){
  for(let n=1;n<=11;n++){
   const when=changeMonth(ours.row.date,n)
   if(when===today)return {...ours,when,months:n,years:0}
   if(when>today)break
  }
 }
 return ours||dates[0]||null
}

const label=d=>dayLabel(d,{day:'numeric',month:'long',year:'numeric'})
const wishes=[
 'If we could go back to that first day, I’d still find my way to you.',
 'My favorite part of every day is the moment I get to tell you about it.',
 'Here’s to the places we haven’t seen yet and the little routines I hope we never lose.',
 'I want more sleepy good mornings, long walks and laughing until we forget why we started.'
]
const spark=(x,y,size,delay)=>`<g transform="translate(${x} ${y}) scale(${size})">
 <path class="jub-star" style="--wait:${delay}s" d="M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9" fill="#fffad8"/></g>`

// The two curved stems grow from the waterline. Leaves turn out on their
// own stems before the little forget-me-nots and daisies open.
function sprig(mirror){
 const nodes=[[42,227,0],[64,210,1],[41,189,0],[66,169,1],[54,148,1],[90,216,0],[112,235,1]]
 const florets=nodes.map(([x,y,blue],i)=>{
  const petals=blue?5:10
  const petalsSVG=Array.from({length:petals},(_,n)=>
   `<ellipse cy="-5.3" rx="${blue?3.9:2.2}" ry="5.4" transform="rotate(${n*360/petals})"/>`).join('')
  return `<g transform="translate(${x} ${y}) rotate(${i*27}) scale(${blue ? .76 : 1.14})">
   <g class="jub-flower" style="--wait:${1.03+i*.13}s">
    <g fill="${blue?'#abcfe2':'#fffdf0'}" stroke="${blue?'#6892ae':'#e9cc8e'}" stroke-width=".6">${petalsSVG}</g>
    <circle r="3.7" fill="#d48a2d"/><circle r="2.8" cy="-.6" fill="#ffdb71"/>
   </g></g>`
 }).join('')
 const leaves=[[62,233,-28],[53,219,-60],[53,212,36],[49,194,52],[48,184,-34],[51,165,37],[56,151,-15],[70,237,25],[83,241,65],[99,245,30],[114,248,68]]
 return `<g transform="${mirror?'translate(440 0) scale(-1 1)':'translate(0 0)'}">
  <path class="jub-stalk" pathLength="1" stroke="#718450" stroke-width="2" d="M138 254Q28 241 54 148M65 233L42 227M52 220L64 210M49 200L41 189M49 182L66 169M100 245L90 216M115 249L112 235"/>
  ${leaves.map(([x,y,a],i)=>`<g transform="translate(${x} ${y}) rotate(${a})">
   <path class="jub-leaf" style="--wait:${.53+i*.064}s" fill="${i%2?'#94a675':'#70834e'}" d="M0 0Q-10 -14 0 -25Q10 -11 0 0"/></g>`).join('')}
  ${florets}
 </g>`
}
function lake(){
 const stars=[[101,145,1],[256,65,.75],[301,119,.8],[225,103,.58],[143,102,.72],[369,161,1],[283,188,.62],[193,184,.75],[118,66,.55],[63,122,.7],[332,82,.76],[221,49,.68]]
 return `<div class="jub-lake" aria-hidden="true">
  <img src="swanlake.webp" alt="">
  <svg viewBox="0 0 440 268" class="jub-sky">
   <g stroke="#fff0b4" stroke-width="2.15" class="jub-trace">
    <path pathLength="1" d="M220 93C207 82 181 69 191 51Q202 35 220 55"/>
    <path pathLength="1" d="M220 93C233 82 259 69 249 51Q238 35 220 55"/>
   </g>
   <g transform="translate(220 183)" stroke="#ffefbe" stroke-width="1.5">
    <ellipse class="jub-wave" rx="58" ry="4.5"/><ellipse class="jub-wave" rx="58" ry="4.5" style="--wait:1.1s"/>
   </g>
   ${stars.map(([x,y,s],i)=>spark(x,y,s,.27+i*.17)).join('')}
   ${sprig(false)}${sprig(true)}
  </svg></div>`
}
const petals=()=>Array.from({length:21},(_,i)=>
 `<i style="left:${(i*37)%99}%;--wait:${.08+i*.11}s;--sway:${i%2?-1:1};--color:${['#fff9d9','#efbf5e','#a4c5d9'][i%3]};--fall:${2.6+i%4*.43}s"></i>`).join('')

export function closeCard(){
 const card=document.querySelector('#anniversaryCard')
 if(card?.open)card.close()
 card?.remove()
}

export function showCard(item,today,open){
 closeCard()
 const card=document.createElement('dialog')
 card.id='anniversaryCard'
 card.setAttribute('aria-labelledby','jubTitle')
 const preview=!item||item.when>today
 const custom=item?.row.kind==='anniversary'
 const month=item?.months
 const count=month||item?.years
 const amount=count===1?'One':String(count)
 const unit=(month?'month':'year')+(count===1?'':'s')
 const days=item?apart(item.when,item.row.date):0
 const title=!item?'Happy anniversary':amount+' '+unit+(custom?' since then':' together')
 const eyebrow=preview?'Anniversary preview':item.when<today?'Anniversary keepsake':month?'Happy '+month+'-month anniversary':'Happy anniversary'
 const tag=item?label(item.when):'A little world for two'
 const message=wishes[(count||1)%wishes.length]
 card.innerHTML=`<div class="jub-sheet">
  ${lake()}
  <div class="jub-shower" aria-hidden="true">${petals()}</div>
  <div class="jub-copy">
   <div class="jub-label">${eyebrow}</div>
   <h2 id="jubTitle">${title}</h2>
   ${custom?'<div class="jub-name" dir="auto"></div>':''}
   <div class="jub-date">${tag}</div>
   <div class="jub-rule" aria-hidden="true">♥</div>
   <p>${message}</p>
   ${item?`<div class="jub-days">${days.toLocaleString('en-US')} days since ${label(item.row.date)}</div>`:''}
  </div>
  <div class="jub-actions">
   <button id="jubReplay"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10a8 8 0 1 1 2 7m-2-13v6h6"/></svg>Replay</button>
   <button id="jubAction">${item?'Write a letter':'Set our date'}</button>
  </div>
 </div>
 <button id="jubClose" aria-label="Close anniversary card" autofocus><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg></button>`
 const $=s=>card.querySelector(s)
 if(custom)$('.jub-name').textContent=item.title
 card.onkeydown=e=>e.stopPropagation()
 card.onclose=()=>card.remove()
 $('#jubClose').onclick=()=>card.close()
 $('#jubReplay').onclick=()=>{
  // Recreate only the moving artwork. Keep keyboard focus and music intact.
  for(const s of ['.jub-lake','.jub-shower']){
   const el=$(s)
   el.replaceWith(el.cloneNode(true))
  }
  card.scrollTop=0
 }
 $('#jubAction').onclick=()=>{
  card.close()
  if(!item)return open('timeline',{setup:true})
  return open('letter',{wish:{title:month?'For our '+month+'-month anniversary':'Open on our anniversary',day:item.when}})
 }
 document.body.append(card)
 card.showModal()
}
