const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const icons={
pointer:'<path d="m9 9 5 13 2.2-5.8L22 14 9 9ZM4 4l2 2M2 10h3m5-8v3m5-1-2 2M6 13l-2 2"/>',
archive:'<path d="M4 2h11l5 5v15H4ZM10 2v3h2v3h-2v3h2v3h-2v4h3v-4h-1"/>',
left:'<path d="M19 12H5m7-7-7 7 7 7"/>',right:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
again:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',expand:'<path d="M9 3H3v6m12-6h6v6M9 21H3v-6m12 6h6v-6"/>',
learn:'<path d="M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14M5 9q2-.5 4 .5M15 9.5q2-1 4-.5M5 13q2-.5 4 .5"/>',
hall:'<path d="M12 2v3M2 11q6-1 10-6 4 5 10 6H2Zm2 8h16M2 22h20M6 11v8m4 0v-8m4 0v8m4-8v8"/>',
relief:'<path d="M12 13 6.5 7.8C3 4 9 0 12 4.8 15 0 21 4 17.5 7.8L12 13ZM2 16q2.5-2 5 0t5 0 5 0 5 0M2 20q2.5-2 5 0t5 0 5 0 5 0"/>',

open:'<path d="M14 3h7v7M21 3 10 14M10 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-5"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
download:'<path d="M12 2v13m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4"/>',
menu:'<path d="M2 7h20M2 16h20"/>',close:'<path d="m5 5 14 14M5 19 19 5"/>',
file:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M9 13h6M9 17h5"/>',
copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
github:'<path fill="currentColor" stroke="none" d="M12 .7a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2.14c-3.2.7-3.87-1.35-3.87-1.35-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.29 1.18-3.09-.12-.29-.51-1.46.12-3.05 0 0 .96-.31 3.16 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.24 2.76.12 3.05.74.8 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.42.36.78 1.06.78 2.14v3.14c0 .31.21.67.79.56A11.5 11.5 0 0 0 12 .7"/>',
linkedin:'<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M3 1h18q2 0 2 2v18q0 2-2 2H3q-2 0-2-2V3q0-2 2-2M4 9h3.3v11H4zm1.65-5.4a1.92 1.92 0 1 0 .01 3.84 1.92 1.92 0 0 0-.01-3.84M10 9v11h3.3v-5.5c0-3.1 3.9-3.4 3.9 0V20h3.3v-6.7c0-5.6-5.2-5.2-7.3-2.9V9z"/>'}
Object.assign(icons,Object.fromEntries(Object.entries({
campus:'M2 9l10-6 10 6H2ZM3 19h18M1 22h22M5 12v4m5-4v4m4-4v4m5-4v4M12 6v.3',
cap:'M2 9l10-5 10 5-10 5L2 9ZM6 12v5q6 5 12 0v-5M22 9v8',
database:'M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
code:'m7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
cube:'m12 2 9 5v10l-9 5-9-5V7ZM3 7l9 5 9-5M12 12v10M7.5 4.5l9 5',
branch:'M6 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6v8m0 6a3 3 0 1 0 0-6 3 3 0 1 0 0 6m12-11a3 3 0 1 0 0-6 3 3 0 1 0 0 6q0 7-9 7',
flow:'M3 3h6v6H3zM15 15h6v6h-6zM9 6h6q3 0 3 3v2m-3-3 3 3 3-3M15 18H9q-3 0-3-3v-2m-3 3 3-3 3 3',
game:'M8 6h8q4 0 5 5l1 6q0 4-4 1l-3-3H9l-3 3q-4 3-4-1l1-6q1-5 5-5ZM6 11h4M8 9v4m8-1h.1m1.9-2h.1',
award:'M12 16a7 7 0 1 0 0-14 7 7 0 1 0 0 14ZM8 15l-1 7 5-3 5 3-1-7M9 9l2 2 4-4',
research:'M13 3H4v18h14v-4M7 8h3M7 12h3M7 16h5M17 13a4 4 0 1 0 0-8 4 4 0 1 0 0 8m3-1 3 3',
peak:'M2 20 11 5l5 8 2-3 5 10H2ZM7 12l3 1 2-2 3 1M11 5V2h5'
}).map(([key,path])=>[key,'<path d="'+path+'"/>'])))

const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>'
all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon))
function techMark(name){
 const id=techKeys[name]
 if(!id)return icon('code')
 if(id.startsWith('!'))return icon(id.slice(1))
 return '<svg aria-hidden="true" class="brand-symbol"><use href="#tech-'+id+'"/></svg>'
}
function techBadges(tech){return tech.split(' · ').map(t=>'<span>'+techMark(t)+t+'</span>').join('')}
all('.skills li').forEach(el=>el.insertAdjacentHTML('afterbegin',techMark(el.textContent)))
const repo='https://github.com/ShineMyatMin23/'
const folder=repo+'software-projects/tree/main/'
const projects=[
['Hospital Management System','Web','Spring Boot · Spring Modulith · React · TypeScript','University capstone','A hospital needs a patient record that can follow someone from one department to another. The challenge is keeping information consistent while limiting access to the people involved in each step.','My project partner and I mapped the workflows and designed the data model. The backend separates responsibilities into modules. The React interface uses the same patient identity across those workflows, and the backend enforces access rules.','The private demo uses synthetic data. Automated checks cover the engineering foundation as development continues.',repo+'hospital-management-system'],
['Library Management System','Web','Java · Spring Boot · Thymeleaf · MySQL','Application development · Coursework','A library needs to know both who has a book now and who borrowed it in the past. The catalog also has to reflect when that book is ready for another reader.','I separated books, members and loans into related records. The borrowing flow limits each member to three active loans. On return, the service records a date and updates the book’s status.','Members can see earlier loans while staff manage titles, authors, categories and availability. The repository includes the Java services and web templates.',folder+'library-management'],
['Dragon Shoe Management','Web','Java · Spring Boot · Thymeleaf · MySQL','Business application · Coursework','A customer orders a particular shoe size. A store in Mandalay needs to know whether that size is available, even when it has plenty of other sizes for the same design.','I modeled a product separately from its size and stock records. An order links the customer to individual items and quantities. Staff views bring together stock updates, order handling and reporting.','Staff can check which variants are available and review sales by month. The repository contains the application code and templates without customer records.',folder+'dragon-shoe'],
['Voting DApp','Blockchain','JavaScript · Ethers.js · MetaMask · Sepolia','Blockchain · Test network','A voter needs to know when a poll is open and which candidates are eligible before confirming a transaction.','I connected a browser interface to a Solidity voting contract through Ethers.js. It checks the selected network, reads the current voting stage and loads the candidate list. MetaMask handles confirmations.','The results view reads each candidate’s vote count. The uploaded client includes the contract interface and requires a compatible Sepolia deployment.',folder+'voting-dapp'],
['Email Workflow Automation','Automation','Python · EZGmail · ZIP','Robotic process automation · Coursework','Downloading attachments one at a time made it easy to lose track of which files arrived, especially when two messages used the same filename.','I filtered messages by sender and date, removed unsupported characters from filenames and assigned a distinct path to each repeated name. The script records failed downloads alongside successful ones.','Each run produces a text summary and bundles downloaded files in a ZIP. The GitHub edition saves results locally and leaves out automated email and notification delivery.',folder+'email-automation'],
['Shine Survivor: Run Run','Games','Unity · C# · ScriptableObjects','Game development · Coursework','In this 2D survival game, the player moves through changing terrain, avoids enemies and collects experience to upgrade weapons.','I adapted a Terresquall tutorial project and worked on terrain generation, player stats, collectibles and upgrades. I used Unity ScriptableObjects to keep weapon settings separate from the code that controls attacks.','The game connects level-ups, pause and game-over screens. The repository contains selected C# scripts for review. Art, scene files and editor assets are excluded.',folder+'shine-survivor'],
['BlockID Campus','Blockchain','React · TypeScript · Ethers.js · Solidity · Hardhat','Full-stack blockchain project','A campus portal that uses a connected wallet to identify administrators, teachers and students. Each role opens a different dashboard for everyday tasks such as running a class or checking a certificate.','The React frontend connects to MetaMask and reads the user’s role through Ethers.js. Solidity smart contracts handle registration, class enrollment, attendance, certificate verification and library loans. Hardhat supports contract development and testing.','Follow a teacher creating an attendance session, then see how the student portal reads attendance records. The frontend services and backend contracts are in separate folders in the same repository.',repo+'blockid-campu'],
['TaskFlow · Task Manager','Web','Next.js · React · Prisma · PostgreSQL','CSC350 · Full-stack web application','I built TaskFlow to keep assignment deadlines and study notes in one place. The dashboard shows unfinished tasks and the next four deadlines.','Tasks move from Pending to In Progress to Done. The calendar shows start dates and deadlines, and students can search their notes by title or content and filter them by subject.','Try the planner as a guest to save tasks and notes in your browser. Signing in opens a separate workspace that syncs across devices. The live version uses the original React screens with a Cloudflare Worker and D1. The GitHub project uses Next.js, NextAuth, Prisma and PostgreSQL.',repo+'task-manager']
]
const campusMark='<span class="cover campus-cover" aria-hidden="true"><img src="media/campus-admin.jpg" alt="" width="1280" loading="lazy" decoding="async"></span>'
const taskMark=`<span class="cover task-cover" aria-hidden="true">
  <span class="planner">
    <span class="planner-name"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.6"><path d="M5 12l5 5L20 6"/></svg>TaskFlow</span>
    <span class="planner-row">Outline proposal<em>Done</em></span>
    <span class="planner-row">Build dashboard<em>In Progress</em></span>
    <span class="planner-row">Review notes<em>Pending</em></span>
  </span>
</span>`
const projectOrder=[0,6,7,5,1,2,3,4]
const hospitalMark='<span class="hospital-mark"><svg viewBox="0 0 320 92" aria-hidden="true"><path d="M0 46h70l7-12 9 25 9-44 9 59 8-28h14m68 0h14l7-15 10 28 9-45 9 59 8-27h69"/><path class="medical-cross" d="M150 17h20v19h19v20h-19v19h-20V56h-19V36h19Z"/></svg><span>Ongoing project</span></span>'
const survivorMark='<span class="cover survivor-cover" aria-hidden="true"><img src="media/survivor-wave.webp" alt="" width="1192" height="668" loading="lazy" decoding="async"></span>'
const cover=i=>i===0?'<span class="cover hospital-cover">'+hospitalMark+'</span>':i===5?survivorMark:i===7?taskMark:i===6?campusMark:'<span aria-hidden="true" class="cover" style="--pos:'+(i%2*100)+'% '+Math.floor(i/2)*50+'%"></span>'
const sourceLink=(url,label,symbol='github')=>'<a class="source" rel="noopener noreferrer" target="_blank" href="'+url+'">'+icon(symbol)+label+'</a>'
function projectLinks(i,inside=false){
  const [title,,,,,,,url]=projects[i]
  if(i===6)return sourceLink(url,'GitHub')+(inside?sourceLink(url+'/tree/main/frontend','Frontend','code')+sourceLink(url+'/tree/main/blockchain','Backend','cube'):'')
  if(i===7)return sourceLink('https://taskflow-shine.avidmeringue256.chatgpt.site/','Live app','open')+sourceLink(url,'GitHub')+(inside?sourceLink(url+'/tree/master/app','App code','code')+sourceLink(url+'/blob/master/prisma/schema.prisma','Database','database'):'')
  const ask='mailto:shinemmsan@gmail.com?subject='+encodeURIComponent('Code review request — '+title)
  return sourceLink(url,'GitHub · Private')+(inside?'<a class="source" href="'+ask+'">'+icon('mail')+'Request access</a>':'')
}
function filter(cat){
 all('.filters button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===cat))
 $('.cards').replaceChildren()
 for(const i of projectOrder){
  const [title,type,tech]=projects[i]
  if(cat!=='All'&&cat!==type)continue
  const box=document.createElement('article')
  box.className='project'
  const b=document.createElement('a')
  b.className='card';b.dataset.project=i;b.href='#projects/'+studies[i].slug;b.setAttribute('aria-haspopup','dialog')
  b.innerHTML=cover(i)+'<strong>'+title+'</strong><span class="project-tech">'+techBadges(tech)+'</span><span class="read-study">View walkthrough '+icon('right')+'</span>'
  b.onclick=e=>{if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();openStudy(i)}
  const sources=document.createElement('div')
  sources.className='sources'
  sources.innerHTML=projectLinks(i)
  sources.querySelectorAll('a').forEach(link=>link.setAttribute('aria-label',link.textContent+' — '+title))
  box.append(b,sources);$('.cards').append(box)
 }
}
for(const cat of new Set(['All',...projects.map(p=>p[1])])){
 const b=document.createElement('button');b.textContent=cat;b.onclick=()=>filter(cat);$('.filters').append(b)
}
filter('All')
const menu=$('#menu'),head=$('header')
function toggle(open){head.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.firstChild.innerHTML=icon(open?'close':'menu')}
menu.onclick=()=>toggle(!head.classList.contains('open'))
document.addEventListener('click',e=>{if(!e.composedPath().includes(menu)&&head.classList.contains('open'))toggle(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&head.classList.contains('open')){toggle(false);menu.focus()}})
const sections=all('main section').filter(s=>document.querySelector('nav a[href="#'+s.id+'"]')),nav=all('nav a'),land=$('.landscape'),motion=matchMedia('(prefers-reduced-motion: reduce)')
let current=-1
function scrollUpdate(){
head.classList.toggle('fixed',scrollY>65)
let j=sections.findLastIndex(s=>s.getBoundingClientRect().top<=innerHeight*.38)
if(scrollY+innerHeight>=document.documentElement.scrollHeight-3)j=sections.length-1
if(j!==current){nav.forEach((a,i)=>i===j?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));current=j}
land.style.transform=motion.matches||innerWidth<=600?'none':'translateY('+Math.min(innerHeight,scrollY)*.22+'px)'
}
addEventListener('scroll',scrollUpdate,{passive:true});addEventListener('resize',scrollUpdate);scrollUpdate()
const email=$('.email').textContent
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText(email);$('small[role=status]').textContent='Email copied'}catch{$('small[role=status]').textContent='Select the address to copy it.'}}
$('form').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target)
$('form p').textContent='Send the draft in your email app. If it doesn’t open, use the address shown here.'
location.href='mailto:'+email+'?subject='+encodeURIComponent('Portfolio inquiry from '+data.get('sender'))+'&body='+encodeURIComponent(data.get('message')+'\n\n'+data.get('sender')+'\n'+data.get('email'))}
let ctx,master,on=false
$('#sound').onclick=async()=>{
if(!ctx){
ctx=new AudioContext();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
;[110,164.81,220.2,246.94,329.63,440.4].forEach((f,i)=>{
const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),a=ctx.createGain()
o.frequency.value=f;g.gain.value=.048/(1+i*.45);a.gain.value=g.gain.value*.9;l.frequency.value=.038+i*.021
l.connect(a).connect(g.gain);o.connect(g).connect(master);o.start();l.start()})}
await ctx.resume();on=!on;master.gain.setTargetAtTime(on ? .7 : 0,ctx.currentTime,.2)
$('#sound').setAttribute('aria-pressed',on);$('#sound span:last-child').textContent=on?'Sound on':'Sound off'
}
document.addEventListener('visibilitychange',()=>{if(ctx){if(document.hidden)ctx.suspend();else if(on)ctx.resume()}})

const viewer = $('#award-viewer')
const scans=all('.award-scan'), pages=all('[data-page]')
const scanImage=$('#scan-image'), viewport=$('#scan-viewport'), zoom=$('#scan-zoom')
function magnify(on){
  viewport.classList.toggle('enlarged',on)
  zoom.textContent=on?'Fit page':'Zoom in'
  zoom.setAttribute('aria-pressed',on)
  viewport.scrollTop=viewport.scrollLeft=0
}
function displayPage(index){
  const link=scans[index]
  $('#scan-title').textContent=link.dataset.heading
  $('#scan-original').href=link.href
  scanImage.alt=link.dataset.description
  scanImage.src=link.href
  pages.forEach((page,i)=>page.setAttribute('aria-pressed',i===index))
  magnify(false)
}
scans.forEach((link,index)=>{
  if(!viewer.showModal)return
  link.setAttribute('aria-haspopup','dialog')
  link.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return
    event.preventDefault()
    displayPage(index)
    viewer.showModal()
  })
})
pages.forEach(page=>page.onclick=()=>displayPage(Number(page.dataset.page)))
viewer.onkeydown=event=>{
  if(viewport.classList.contains('enlarged'))return
  if(event.key==='ArrowLeft')displayPage(0)
  if(event.key==='ArrowRight')displayPage(1)
}
zoom.onclick=()=>{
  magnify(!viewport.classList.contains('enlarged'))
  viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)/2
  viewport.scrollTop=(viewport.scrollHeight-viewport.clientHeight)/2
}
scanImage.onclick=event=>{
  const rect=scanImage.getBoundingClientRect()
  const imageHeight=Math.min(rect.height,rect.width*scanImage.naturalHeight/scanImage.naturalWidth)
  const u=(event.clientX-rect.left)/rect.width
  const v=(event.clientY-rect.top-(rect.height-imageHeight)/2)/imageHeight
  magnify(!viewport.classList.contains('enlarged'))
  if(viewport.classList.contains('enlarged')){
    viewport.scrollLeft=u*scanImage.clientWidth-viewport.clientWidth/2
    viewport.scrollTop=v*scanImage.clientHeight-viewport.clientHeight/2
  }
}
$('#scan-close').onclick=()=>viewer.close()
viewer.onclick=event=>{if(event.target===viewer)viewer.close()}
