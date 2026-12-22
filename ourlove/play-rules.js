// The same moves run locally on a shared phone and on the loopback PC server.
// Cloud games are independently checked by the database before scores change.
function freshRoom(three={board:'.........',version:0,turn:1}){
 return {stamp:0,three,four:{board:'.'.repeat(42),version:0,turn:1},
  scores:{three:[0,0,0],four:[0,0,0]},
  quiz:{question:0,picks:[null,null],ready:[false,false],hits:0,totalHits:0}}
}

function result(board){
 const cols=board.length===9?3:7,rows=board.length/cols,goal=cols===3?3:4
 for(let i=0;i<board.length;i++){
  if(board[i]==='.')continue
  for(const [x,y] of [[1,0],[0,1],[1,1],[-1,1]]){
   const lastX=i%cols+x*(goal-1),lastY=Math.floor(i/cols)+y*(goal-1)
   if(lastX<0||lastX>=cols||lastY>=rows)continue
   const line=Array.from({length:goal},(_,n)=>i+n*(y*cols+x))
   if(line.every(j=>board[j]===board[i]))return {winner:Number(board[i]),line}
  }
 }
 return board.includes('.')?null:{winner:0,line:[]}
}
class MoveError extends Error {status=400}
function stepRoom(room,actor,activity,pick,rev){
 if(actor!==1&&actor!==2)throw new MoveError('Partner account required.')
 if(!Number.isInteger(pick)||!Number.isInteger(rev))throw new MoveError('Invalid move.')
 const next=structuredClone(room)
 if(activity==='three'||activity==='four'){
  const game=next[activity],{board,turn,version}=game
  if(version!==rev)throw new MoveError('Board changed. Try again.')
  const finished=result(board)
  if(pick===-1){
   const first=(board.replaceAll('.','').length%2)?3-turn:turn
   game.turn=finished?3-first:first
   game.board='.'.repeat(board.length)
  }else{
   if(finished)throw new MoveError('Round finished.')
   if(turn!==actor||pick<0||pick>=(activity==='three'?9:7))throw new MoveError('Invalid turn.')
   let i=pick
   if(activity==='four'){
    if(board[i]!=='.')throw new MoveError('That column is full.')
    while(i+7<42&&board[i+7]==='.')i+=7
   }
   if(board[i]!=='.')throw new MoveError('That square is taken.')
   game.board=board.slice(0,i)+actor+board.slice(i+1)
   game.turn=3-turn
   const outcome=result(game.board)
   if(outcome)next.scores[activity][outcome.winner]++
  }
  game.version++
 }else{
  const q=next.quiz,p=actor-1
  if(q.question!==rev)throw new MoveError('The question changed.')
  if(activity==='answer'){
   if((pick!==0&&pick!==1)||q.picks[p]!==null)throw new MoveError('Choose one answer per question.')
   q.picks[p]=pick
   if(q.picks[0]===q.picks[1]){q.hits++;q.totalHits++}
  }else if(activity==='next'){
   if(pick!==0||q.picks.includes(null)||q.ready[p])throw new MoveError('Wait for your partner.')
   q.ready[p]=true
   if(q.ready.every(Boolean)){
    q.question++
    q.picks=[null,null]
    q.ready=[false,false]
    if(q.question%5===0)q.hits=0
   }
  }else throw new MoveError('Unknown game.')
 }
 next.stamp++
 return next
}
function roomView(room,actor){
 const q=room.quiz,answered=q.picks.map(v=>v!==null)
 const picks=q.picks.map((v,i)=>answered.every(Boolean)||i===actor-1?v:null)
 return {...room,quiz:{...q,picks,answered}}
}

export {freshRoom,result,stepRoom,roomView}
