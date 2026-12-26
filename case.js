// Project navigation uses shareable hash URLs so GitHub Pages can serve every case study.
const homeTitle=document.title
const studyDialog=$('#case-study'), viewerDialog=$('#project-image')
const previousIcon=icon('left'), nextIcon=icon('right')
const casePath=i=>'#projects/'+studies[i].slug
const padded=n=>String(n).padStart(2,'0')
let activeStudy=-1, photoIndex=0
function openStudy(i){
 const state={portfolioCase:true}
 if(studyDialog.open)history.replaceState(history.state,'',casePath(i))
 else history.pushState(state,'',casePath(i))
 drawCase(i)
}
function exitStudy(){
 if(history.state?.portfolioCase)history.back()
 else{
  history.replaceState(null,'','#projects')
  closeStudy()
  $('#projects').scrollIntoView({behavior:'instant'})
 }
}
function closeStudy(){
 if(viewerDialog.open)viewerDialog.close()
 if(studyDialog.open)studyDialog.close()
 activeStudy=-1
 document.title=homeTitle
}
function followHash(){
 const i=studies.findIndex((_,n)=>casePath(n)===location.hash)
 if(i<0)closeStudy()
 else if(activeStudy!==i)drawCase(i)
}
function photoUrl(index){return 'media/'+studies[activeStudy].pictures[index][0]}
function showPhoto(index){
 const {pictures}=studies[activeStudy]
 photoIndex=(index+pictures.length)%pictures.length
 const [,label,caption]=pictures[photoIndex]
 const count=padded(photoIndex+1)+' / '+padded(pictures.length)
 for(const p of [$('#scene-photo'),$('#full-photo')]){
  p.src=photoUrl(photoIndex)
  p.alt=label+'. '+caption
 }
 $('#scene-name').textContent=label
 $('#scene-caption').textContent=caption
 $('#scene-count').textContent=count
 $('#image-label').textContent=label+'  ·  '+count
 $('#scene-expand').setAttribute('aria-label','Enlarge '+label)
 all('.filmstrip button').forEach((b,n)=>b.setAttribute('aria-pressed',n===photoIndex))
 const strip=$('.filmstrip'), thumb=strip.children[photoIndex]
 if(strip.scrollWidth>strip.clientWidth){
  const x=thumb.getBoundingClientRect().left-strip.getBoundingClientRect().left
  if(x<4||x+thumb.offsetWidth>strip.clientWidth-4)strip.scrollLeft+=x+(thumb.offsetWidth-strip.clientWidth)/2
 }
 $('#full-photo').classList.remove('enlarged')
 $('#full-photo').parentElement.scrollTop=0
 $('#full-photo').parentElement.scrollLeft=0
 $('#image-zoom').setAttribute('aria-pressed','false')
}
function drawCase(i){
 activeStudy=i
 const [title,,tech,status,,implementation]=projects[i]
 const data=studies[i]
 const hasGallery=data.pictures.length>0
 document.title=data.label+' · Shine Myat Min'
 let order=all('.project .card').map(b=>Number(b.dataset.project))
 if(order.length<2||!order.includes(i))order=projectOrder
 const next=order[(order.indexOf(i)+1)%order.length]
 $('#detail').innerHTML=
 '<div class="case-hero'+(!hasGallery&&i!==0?' text-only':'')+'"><div class="case-intro"><div class="kicker">'+status+'</div>'+
 '<h2 id="project-title" tabindex="-1">'+(data.slug==='taskflow'?data.label:title)+'</h2><p>'+data.intro+'</p>'+
 '<div class="case-stack">'+techBadges(tech)+'</div><div class="sources">'+projectLinks(i,true)+'</div></div>'+
 (hasGallery?'<div class="gallery '+data.slug+'" aria-label="Project gallery" role="group">'+
 '<button id="scene-expand"><img id="scene-photo" alt=""><span>'+icon('expand')+'</span></button>'+
 '<div class="under-photo"><div class="filmstrip'+(data.pictures.length>3?' scrollable':'')+'">'+data.pictures.map(([file,label],n)=>'<button title="'+label+'" aria-label="Show '+label+'" data-slide="'+n+'"><img src="media/'+file+'" alt=""></button>').join('')+'</div>'+
 '<span id="scene-count"></span><button class="circle prev-photo" aria-label="Previous picture">'+previousIcon+'</button><button class="circle next-photo" aria-label="Next picture">'+nextIcon+'</button></div>'+
 '<div aria-live="polite" class="scene-copy"><b id="scene-name"></b><span id="scene-caption"></span></div><div class="media-type">'+data.media+'</div></div>':i===0?hospitalMark:'')+'</div>'+
 '<section class="flow-section"><div class="flow-heading"><h3>Explore the workflow</h3>'+
 '<div class="path-tabs" role="group" aria-label="Choose a workflow">'+data.flows.map(([name])=>'<button>'+name+'</button>').join('')+'</div></div>'+
 '<div class="journey"><div class="flow-steps" role="group" aria-label="Workflow steps"></div>'+
 '<div class="step-detail"><div class="step-copy" aria-live="polite" aria-atomic="true"><div id="step-counter"></div><h4 id="step-title"></h4><p id="step-body"></p><button id="step-screen" hidden></button></div>'+
 '<div class="step-controls"><button class="circle" id="prev-step" aria-label="Previous step">'+previousIcon+'</button><button class="button primary" id="next-step"></button></div></div></div></section>'+
 '<section class="engineering"><div><h3>How I built it</h3><p>'+implementation+(data.slug==='taskflow'?' The original project uses Next.js, Prisma and PostgreSQL. The live demo pairs the same React screens with a Cloudflare Worker and D1.':'')+'</p></div><div><h3>Design decision</h3><p>'+data.takeaway+'</p></div></section>'+
 '<div class="next-study"><button class="back-list">'+previousIcon+' Back</button><button id="case-next"><span>Next project</span>'+studies[next].label+nextIcon+'</button></div>'
 $('#case-next').onclick=()=>openStudy(next)
 $('.back-list').onclick=exitStudy
 const enlarge=()=>{viewerDialog.showModal();$('#image-close').focus({preventScroll:true})}
 if(hasGallery){
  $('.gallery .prev-photo').onclick=()=>showPhoto(photoIndex-1)
  $('.gallery .next-photo').onclick=()=>showPhoto(photoIndex+1)
  all('.filmstrip button').forEach((b,n)=>b.onclick=()=>showPhoto(n))
  $('#scene-expand').onclick=enlarge
  showPhoto(0)
 }
 let steps,step
 const selectStep=n=>{
  step=n
  const [name,text,screen]=steps[n]
  const slide=screen?data.pictures.findIndex(([file])=>file===screen):-1
  const link=$('#step-screen')
  link.hidden=slide<0
  if(slide>=0){
   link.innerHTML=icon('expand')+'View '+data.pictures[slide][1].toLowerCase()
   link.onclick=()=>{showPhoto(slide);enlarge()}
  }
  all('.flow-steps button').forEach((b,k)=>{
   if(k===n)b.setAttribute('aria-current','step')
   else b.removeAttribute('aria-current')
   b.classList.toggle('passed',k<n)
  })
  $('#step-counter').textContent='Step '+(n+1)+' of '+steps.length
  $('#step-title').textContent=name
  $('#step-body').textContent=text
  $('#prev-step').disabled=n===0
  $('#next-step').innerHTML=(n===steps.length-1?'Start again'+icon('again'):'Next step'+nextIcon)
 }
 function selectFlow(n){
  steps=data.flows[n][1]
  all('.path-tabs button').forEach((b,k)=>b.setAttribute('aria-pressed',n===k))
  $('.flow-steps').innerHTML=steps.map(([name],k)=>'<button><span>'+padded(k+1)+'</span>'+name+'</button>').join('')
  all('.flow-steps button').forEach((b,k)=>b.onclick=()=>selectStep(k))
  selectStep(0)
 }
 $('#prev-step').onclick=()=>selectStep(Math.max(0,step-1))
 $('#next-step').onclick=()=>selectStep((step+1)%steps.length)
 all('.path-tabs button').forEach((b,n)=>b.onclick=()=>selectFlow(n))
 selectFlow(0)
 if(!studyDialog.open)studyDialog.showModal()
 studyDialog.scrollTop=0
 $('#project-title').focus({preventScroll:true})
}
$('#case-close').onclick=exitStudy
studyDialog.oncancel=e=>{e.preventDefault();exitStudy()}
studyDialog.onclick=e=>{if(e.target===studyDialog)exitStudy()}
studyDialog.onkeydown=e=>{
 if(!e.target.closest('.gallery'))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();showPhoto(photoIndex+(e.key==='ArrowRight'?1:-1))}
}
$('#image-close').onclick=()=>viewerDialog.close()
$('#image-zoom').onclick=()=>{
 const pic=$('#full-photo')
 const zoomed=pic.classList.toggle('enlarged')
 $('#image-zoom').setAttribute('aria-pressed',zoomed)
 pic.parentElement.scrollLeft=zoomed?(pic.clientWidth-pic.parentElement.clientWidth)/2:0
 pic.parentElement.scrollTop=0
}
$('#full-photo').onclick=()=>$('#image-zoom').click()
viewerDialog.onclose=()=>{
 $('#full-photo').classList.remove('enlarged')
 $('#image-zoom').setAttribute('aria-pressed','false')
}
viewerDialog.onkeydown=e=>{
 if($('#full-photo').classList.contains('enlarged'))return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();showPhoto(photoIndex+(e.key==='ArrowRight'?1:-1))}
}
$('#project-image .prev-photo').onclick=()=>showPhoto(photoIndex-1)
$('#project-image .next-photo').onclick=()=>showPhoto(photoIndex+1)
all('[data-open]').forEach(b=>b.onclick=()=>openStudy(Number(b.dataset.open)))
addEventListener('hashchange',followHash)
addEventListener('popstate',followHash)
followHash()
