import {freshRoom,result,stepRoom} from './play-rules.js?v=1'

// Question numbers are shared between devices. Keep each five-card set in
// order and append future sets so the two phones see the same choices.
const decks=[
 ['A day for two',
  ['We have a free morning. What comes first?','Breakfast in bed','A walk for coffee'],
  ['It starts raining on our date. What do we do?','Share an umbrella','Find a little café'],
  ['Which photo would you keep in your wallet?','A silly candid','A sunset portrait'],
  ['We can only order one dessert. Pick one.','Mango sticky rice','Chocolate cake'],
  ['How should we end the day?','One last song','A long hug']],
 ['Miles apart',
  ['Which notification would make you smile most?','A sleepy voice note','A photo of my day'],
  ['We have an hour on video. What’s the plan?','Play a game','Eat together'],
  ['What should we mail each other?','A handwritten letter','A tiny surprise box'],
  ['Which one would you rather wake up to?','A good morning call','A song picked for me'],
  ['We’re finally in the same city. Where first?','Our favorite spot','Somewhere new']],
 ['Little things',
  ['What makes an ordinary day special?','A surprise snack','A thoughtful message'],
  ['Which sound would you save forever?','Our laughter','Our favorite song'],
  ['Which little tradition sounds sweeter?','Sunday pancakes','Friday movie night'],
  ['What would you rather find in a book?','A pressed flower','A tiny love note'],
  ['We have one empty frame. What goes in it?','Our very first photo','Our latest adventure']],
 ['Our next adventure',
  ['What do you see outside our window?','Misty mountains','A quiet beach'],
  ['How are we getting there?','A long train ride','A road trip'],
  ['Who makes the itinerary?','We plan together','We follow our feet'],
  ['Which souvenir comes home?','A postcard','A matching keyring'],
  ['What’s worth getting up early for?','A sunrise together','A local breakfast']],
 ['Home someday',
  ['What goes by our front door?','A row of plants','A wall of photos'],
  ['We have a spare corner. What belongs there?','A cozy reading nook','A music corner'],
  ['What’s cooking for dinner?','A family recipe','A new experiment'],
  ['Which neighbor would we hope for?','A friendly cat','A playful puppy'],
  ['Where are we at midnight?','Watching the stars','Asleep on the sofa']],
 ['Just for fun',
  ['We enter a talent show. What’s our act?','Sing a duet','Dance together'],
  ['What superpower would help us most?','Teleport anywhere','Pause a moment'],
  ['Which challenge should we try?','Draw each other','Bake without a recipe'],
  ['We have one arcade token left. What do we play?','A racing game','The claw machine'],
  ['Pick a way to remember tonight.','Start a scrapbook','Make a short film']]
]
const modes={three:'Hearts & stars',four:'Four in bloom',quiz:'Couple quiz',scores:'Scores'}
const names=['Draw','Heart','Star']
const signs=['','♥','★']
const paths={
 three:'M4 8h16M4 16h16M8 4v16M16 4v16',
 four:'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 quiz:'M4 3h16v14H9l-5 4zM9 8a3 3 0 1 1 4 2.8q-1 .4-1 1M12 14v.1',
 scores:'M6 3h12v4c0 10-12 10-12 0ZM6 5H2q0 7 6 7M18 5h4q0 7-6 7M12 15v5M7 21h10',
 screen:'M2 4h20v13H2zM12 17v4M8 21h8',
 phones:'M3 4h7v16H3zM14 4h7v16h-7zM6 17h1m10 0h1',
 again:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 tip:'M7 12l3 3 7-7'
}
const glyph=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const piece=p=>`<i class="token token-${p}" aria-hidden="true">${signs[p]}</i>`
const tally=([ties,hearts,stars])=>`<div class="match-tally">
 <span>${piece(1)}Heart<b>${hearts}</b></span>
 <span>Draws<b>${ties}</b></span>
 <span>${piece(2)}Star<b>${stars}</b></span></div>`
const questionAt=n=>decks[Math.floor(n/5)%decks.length]

export function openPlay({win,pane,api,slot,notify,esc}){
 const $=selector=>pane.querySelector(selector)
 const all=selector=>[...pane.querySelectorAll(selector)]
 let online=!!slot,local=freshRoom(),shared=null,tab='three'
 let alive=true,sending=false,reading=false,error=false,passing=false,interval,prior
 const state=()=>online?shared:local
 const canRead=()=>alive&&online&&win.isConnected&&!document.hidden
 const myTurn=game=>!online||game.turn===slot
 win.classList.add('photo-book','play-room')
 pane.innerHTML=`<div class="play-tools">
   <div class="play-nav" role="group" aria-label="Games">
    ${Object.entries(modes).map(([k,label])=>`<button data-play="${k}">${glyph(k)}${label}</button>`).join('')}
   </div>
   <div class="play-link"></div>
  </div>
  <div id="playArea"></div>
  <div class="play-foot"><small id="playStatus" role="status"></small>
    ${slot?'<button id="mode" class="plain"></button>':''}
  </div>`
 function on(s,fn){const b=$(s);if(b)b.onclick=fn}
 for(const b of all('[data-play]'))b.onclick=()=>{
  if(b.dataset.play!==tab){tab=b.dataset.play;paint();win.scrollTop=0}
 }
 on('#mode',()=>{
  if(sending)return
  online=!online
  paint();win.scrollTop=0
  if(online)refresh()
 })
 function status(){
  const label=!online?'One screen':sending?'Saving…':error?'Reconnecting…':!shared?'Connecting…':'Two devices'
  $('.play-link').innerHTML=glyph(online?'phones':'screen')+label
  $('#playStatus').textContent=!online?'One screen · Scores last until you close this tab.':
   error?'Connection lost. Trying again automatically.':
   'You’re '+names[slot]+' '+signs[slot]+' · Both partners open the same game.'
  if(slot){
   $('#mode').textContent=online?'Play on one screen':'Play across devices'
   $('#mode').disabled=sending
  }
 }
 function accept(next){
  if(!alive||!next)return
  const changed=!shared||next.stamp>shared.stamp
  if(changed)shared=next
  const recover=error
  error=false
  if(online&&(changed||recover))paint()
 }
 async function refresh(){
  if(!canRead()||reading||sending)return
  reading=true
  try{accept(await api('play',{activity:'view'}))}
  catch{
   if(alive&&online&&!error){error=true;paint()}
  }finally{reading=false}
 }
 async function send(activity,pick,rev,actor){
  if(!alive||sending)return
  if(!online){
   try{
    local=stepRoom(local,actor,activity,pick,rev)
    if(activity==='answer')passing=local.quiz.picks.includes(null)
    if(activity==='next')local=stepRoom(local,2,'next',0,rev)
    paint()
   }catch(err){notify(err)}
   return
  }
  if(!shared||error)return
  sending=true;status()
  $('#playArea').setAttribute('aria-busy','true')
  try{accept(await api('play',{activity,pick,rev}))}
  catch(err){
   if(!alive)return
   notify(err)
   sending=false
   await refresh()
  }finally{
   sending=false
   if(alive){$('#playArea').removeAttribute('aria-busy');status()}
  }
 }
 function paint(){
  if(!alive)return
  const s=state()
  status()
  for(const b of all('[data-play]')){
   const k=b.dataset.play
   b.setAttribute('aria-pressed',String(tab===k))
   const pending=online&&s&&k!==tab&&(k==='quiz'?s.quiz.answered[2-slot]&&!s.quiz.ready[slot-1]:
    k!=='scores'&&myTurn(s[k])&&s[k].board!=='.'.repeat(s[k].board.length)&&!result(s[k].board))
   b.classList.toggle('your-go',!!pending)
   b.setAttribute('aria-label',modes[k]+(pending?', your turn':''))
  }
  const area=$('#playArea')
  if(!s){
   area.innerHTML=`<section class="book-blank">${error?'Couldn’t reach your shared games. You can play on one screen while we retry.':'Opening your shared games…'}</section>`
   return
  }
  const focus=pane.ownerDocument.activeElement
  const wasInside=area.contains(focus)
  const previous=wasInside?focus.getAttribute('aria-label'):null
  if(tab==='scores'||tab==='quiz')prior=null
  if(tab==='scores')scores(s)
  else if(tab==='quiz')quiz(s.quiz)
  else board(s,tab)
  if(error)for(const b of all('#playArea button'))b.disabled=true
  if(wasInside){
   const next=previous&&all('#playArea button:enabled').find(b=>b.getAttribute('aria-label')===previous)
   const target=next||$('#playArea button:enabled')
   target?.focus({preventScroll:true})
  }
 }
 function board(s,k){
  const game=s[k],{board,turn,version}=game
  const end=result(board),three=k==='three',active=!end&&myTurn(game)
  const fresh=prior?.online===online&&prior.key===k&&prior.game.version+1===version
  const latest=fresh?[...board].findIndex((v,i)=>v!=='.'&&prior.game.board[i]==='.'): -1
  prior={online,key:k,game}
  const edited=board.includes('1')||board.includes('2')
  const nextStarter=board.replaceAll('.','').length%2?turn:3-turn
  const msg=end?(end.winner?names[end.winner]+' wins!':'It’s a draw!'):online?(active?'Your turn':'Partner’s turn'):names[turn]+'’s turn'
  const cells=[...board].map((value,i)=>{
   const chip=Number(value)||0
   const winClass=(end?.line.includes(i)?' win-cell':'')+(latest===i?' newest':'')
   if(three)return `<button aria-label="Square ${i+1}, ${chip?names[chip]:'empty'}" data-n="${i}" class="play-square${winClass}" data-v="${value}" ${active&&!chip?'':'disabled'}>${chip?piece(chip):''}</button>`
   return `<span class="flower-slot${winClass}" style="--fall:${-130*Math.floor(i/7)-75}%">${chip?piece(chip):''}</span>`
  })
  const columns=three?[]:Array.from({length:7},(_,i)=>{
   const occupied=Array.from({length:6},(_,y)=>board[i+y*7]).filter(v=>v!=='.')
   const desc=occupied.length?occupied.reverse().map(n=>names[n]).join(', '):'empty'
   return `<button data-n="${i}" aria-label="Column ${i+1}, ${desc}" ${active&&board[i]==='.'?'':'disabled'}>${cells.filter((_,j)=>j%7===i).join('')}</button>`
  })
  $('#playArea').innerHTML=`<div class="play-match">
   <div class="match-visual">
    <div class="play-board ${three?'three-board':'four-board'}" data-turn="${turn}" role="group" aria-label="${modes[k]} board">
     ${three?cells.join(''):columns.join('')}
    </div>
   </div>
   <section class="match-panel">
    <small class="game-title">${modes[k]}</small>
    <h2 id="turn" role="status">${piece(end?end.winner:turn)}${msg}</h2>
    <p>${end?(end.winner?'A point for '+names[end.winner]+'. ':'')+names[nextStarter]+' starts the next round.':
      three?'Choose an empty square. Line up three across, down or diagonally.':'Tap a column to drop a piece. Line up four across, down or diagonally.'}</p>
    ${tally(s.scores[k])}
    <button id="again" class="leaf ${end?'solid':''}" ${edited?'':'disabled'}>${glyph('again')}${end?'New round':'Restart round'}</button>
   </section>
  </div>`
  for(const b of all('[data-n]'))b.onclick=()=>send(k,Number(b.dataset.n),version,turn)
  on('#again',()=>{
   if(end||confirm('Restart this round for both players? The scores stay the same.'))send(k,-1,version,turn)
  })
 }


 function quiz(q){
  const n=q.question,card=n%5,deck=questionAt(n),[question,...choices]=deck[card+1]
  const answered=online?q.answered:q.picks.map(v=>v!==null)
  const reveal=answered.every(Boolean),match=reveal&&q.picks[0]===q.picks[1]
  const actor=online?slot:answered[0]?2:1
  const waiting=online&&answered[actor-1]&&!reveal
  const pass=!online&&passing
  const last=card===4,nextName=last?'Next quiz':'Next question'
  const caption=pass?'Answer tucked away':reveal?(match?'You matched!':'Different picks'):waiting?'Answer locked':online?'Choose your answer':names[actor]+' chooses first'
  let body=''
  if(pass){
   body=`<h2>Pass the phone to Star</h2><p>Heart’s choice is hidden until you answer.</p>
     <button class="leaf solid" id="takePhone">${piece(2)} I’m ready</button>`
  }else{
   const responses=choices.map((text,i)=>{
    const visible=reveal||waiting?q.picks:[]
    const marks=visible.map((value,j)=>value===i?piece(j+1):'').join('')
    const who=visible.map((value,j)=>value===i?names[j+1]:'').filter(Boolean).join(' and ')
    return `<button class="quiz-choice ${marks?'is-picked':''}" aria-label="${esc(text+(who?', '+who:''))}" data-choice="${i}" ${waiting||reveal?'disabled':''}>
      <span>${esc(text)}</span>${marks?`<span class="choice-tokens">${marks}</span>`:''}</button>`
   }).join('')
   body=`<h2>${esc(question)}</h2><div class="quiz-choices">${responses}</div>`
   if(reveal){
    const ready=online&&q.ready[slot-1]
    body+=`<div class="quiz-summary">${last?`<strong>${q.hits} of 5 matches</strong>`:''}
     <button class="leaf solid" id="nextCard" ${ready?'disabled':''}>${ready?'Waiting for partner…':nextName+' →'}</button></div>`
   }else{
    const hint=waiting?'Waiting for your partner to answer…':
     online?'Both choices appear after you both answer.':
     actor===1?'Pick one, then pass the phone.':'Pick one to reveal both answers.'
    body+=`<small>${hint}</small>`
   }
  }
  $('#playArea').innerHTML=`<div class="quiz-page">
   <div class="quiz-progress">
    <span>${esc(deck[0])}</span>
    <span class="quiz-track" aria-label="Question ${card+1} of 5">${Array.from({length:5},(_,i)=>`<i class="${i===card?'now':i<card?'past':''}"></i>`).join('')}</span>
    <span>${card+1} / 5</span>
   </div>
   <section class="quiz-paper">
    <small class="game-title" role="status">${pass?piece(2):reveal?'':piece(actor)}${!online&&actor===2&&!reveal&&!pass?'Star’s turn':caption}</small>
    ${body}
   </section>
   <div class="quiz-count">${q.hits} ${q.hits===1?'match':'matches'} this quiz${last&&reveal?' · Up next, '+esc(questionAt(n+1)[0]):''}</div>
  </div>`
  for(const b of all('[data-choice]'))b.onclick=()=>send('answer',Number(b.dataset.choice),n,actor)
  on('#takePhone',()=>{passing=false;paint()})
  on('#nextCard',()=>send('next',0,n,online?slot:1))
 }
 function scores(s){
  const q=s.quiz,answers=online?q.answered:q.picks.map(v=>v!==null)
  const count=q.question+Number(answers.every(Boolean))
  const total=s.scores.three.map((v,i)=>v+s.scores.four[i])
  const row=(label,[draws,h,st])=>`<tr><th scope="row">${label}</th><td>${h}</td><td>${st}</td><td>${draws}</td></tr>`
  $('#playArea').innerHTML=`<section class="score-page">
   <div class="score-title"><small class="game-title">${online?'Two devices':'One screen'}</small>
    <h2>${online?'Our shared scores':'Local scores'}</h2></div>
   <table aria-label="Match results">
    <thead><tr><th scope="col">Game</th><th scope="col">${piece(1)}Heart</th><th scope="col">${piece(2)}Star</th><th scope="col">Draws</th></tr></thead>
    <tbody>${row(modes.three,s.scores.three)}${row(modes.four,s.scores.four)}</tbody>
    <tfoot>${row('Total',total)}</tfoot>
   </table>
   <div class="score-quiz">${glyph('quiz')}<span>Couple quiz</span><strong>${count?`${q.totalHits} / ${count} matched`:'No answers yet'}</strong></div>
   <small>${online?'Finished rounds count here for both partners.':'These rounds stay separate from shared games.'} Quiz matches count for you together.</small>
  </section>`
 }
 function start(){
  paint()
  if(!slot)return
  interval=setInterval(refresh,2400)
  document.addEventListener('visibilitychange',refresh)
  return refresh()
 }
 function dispose(){
  alive=false;clearInterval(interval)
  document.removeEventListener('visibilitychange',refresh)
  win.classList.remove('play-room')
 }
 return {start,dispose,resume:refresh}
}
