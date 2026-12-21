// Simplified coastlines in longitude / latitude. No map tile requests are sent.
const land=[
'-168 66 -154 71 -142 69 -122 70 -106 66 -91 70 -83 63 -95 59 -84 51 -78 53 -77 62 -67 58 -55 50 -65 46 -72 42 -75 39 -81 32 -80 25 -85 30 -94 29 -97 24 -95 19 -90 19 -87 22 -86 16 -83 15 -82 9 -77 8 -79 6 -88 13 -96 16 -104 19 -111 28 -115 32 -110 22 -117 32 -124 40 -124 48 -130 55 -141 60 -153 58 -165 54 -159 60 -166 64',
'-81 8 -73 12 -62 10 -50 3 -48 -1 -35 -6 -39 -17 -42 -23 -49 -26 -54 -34 -59 -38 -65 -41 -66 -49 -61 -55 -72 -54 -75 -46 -73 -35 -70 -20 -78 -10 -81 -4',
'-52 60 -61 68 -73 77 -54 83 -20 81 -17 73 -31 68 -42 60','-93 73 -107 75 -105 80 -75 82 -68 77 -60 67 -70 64 -81 72',
'-17 15 -16 27 -6 36 11 37 13 33 20 31 31 32 35 23 43 12 51 12 49 4 42 -3 40 -12 35 -19 33 -27 27 -34 19 -35 12 -18 13 -8 9 1 9 5 3 6 -5 5 -12 7',
'-9 37 -9 43 -2 44 -5 49 4 52 8 55 12 54 14 56 20 55 24 60 17 59 12 55 5 60 11 65 25 71 40 67 45 68 53 69 63 68 72 72 82 71 100 77 116 73 127 73 141 70 150 72 170 69 180 66 172 61 162 60 158 51 156 59 141 58 137 51 141 46 135 43 129 40 129 35 126 34 124 40 118 39 122 31 119 25 110 21 106 21 109 13 105 9 103 11 100 14 100 7 104 1 101 3 98 10 97 16 94 17 90 22 87 21 81 16 80 9 77 8 73 17 70 21 67 24 58 25 55 27 50 30 56 23 59 23 53 16 44 13 39 22 35 31 36 36 29 36 27 41 20 40 23 36 18 40 14 45 16 39 12 42 9 44 3 42 -1 38',
'130 31 132 34 139 36 142 42 145 44 143 40 141 35 135 33','120 25 122 25 121 21','120 19 124 15 126 7 123 7 119 12',
'95 6 101 2 106 -6 115 -8 114 -9 104 -7 98 0','109 1 116 7 119 4 117 -4 111 -3','131 -2 140 -2 151 -8 146 -10 140 -6',
'113 -22 121 -18 130 -12 136 -15 141 -18 143 -10 147 -18 153 -26 150 -36 143 -39 133 -32 125 -33 116 -35','145 -41 149 -41 147 -44','166 -46 174 -39 174 -35 178 -39 172 -44',
'49 -12 51 -16 46 -26 43 -24 44 -17','-8 50 -5 58 -2 57 2 51','-11 52 -7 55 -6 51','-24 64 -18 67 -13 64','79 9 82 7 81 5'
].map(line=>line.split(' ').map(Number))
export function drawMap(canvas,items,open){
 const c=canvas.getContext('2d')
 let scale=1,dx=0,dy=0,start,markers=[]
 canvas.style='width:100%;height:clamp(220px,43svh,360px);touch-action:none;border-radius:9px;cursor:grab'
 const paint=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  canvas.width=w*2;canvas.height=h*2;c.scale(2,2)
  const k=Math.min(w/360,h/175)*scale
  const px=lon=>w/2+dx+lon*k,py=lat=>h/2+dy-(lat-10)*k
  c.fillStyle='#bfe3ed';c.fillRect(0,0,w,h)
  c.strokeStyle='#ffffff60';c.beginPath()
  for(let i=-180;i<=180;i+=30){c.moveTo(px(i),0);c.lineTo(px(i),h);c.moveTo(0,py(i));c.lineTo(w,py(i))}
  c.stroke()
  c.fillStyle='#fff3cd';c.strokeStyle='#908e67'
  for(const l of land){c.beginPath();for(let i=0;i<l.length;i+=2)c.lineTo(px(l[i]),py(l[i+1]));c.closePath();c.fill();c.stroke()}
  markers=items.map(r=>{
   const [lat,lon]=r.gps,x=px(lon),y=py(lat)
   c.fillStyle='#b34e23';c.font='bold 26px Georgia';c.textAlign='center'
   c.strokeStyle='#fff';c.lineWidth=4;c.strokeText('♥',x,y);c.fillText('♥',x,y)
   return {x,y,r}
  })
 }
 canvas.onpointerdown=e=>{start=[e.clientX,e.clientY,dx,dy];canvas.setPointerCapture(e.pointerId)}
 canvas.onpointermove=e=>{if(start){dx=start[2]+e.clientX-start[0];dy=start[3]+e.clientY-start[1];paint()}}
 canvas.onpointercancel=()=>start=null
 canvas.onpointerup=e=>{
  if(!start)return
  if(Math.hypot(e.clientX-start[0],e.clientY-start[1])<6){
   const distance=m=>Math.hypot(m.x-e.offsetX,m.y-8-e.offsetY)
   const match=markers.filter(m=>distance(m)<18).sort((a,b)=>distance(a)-distance(b))[0]
   if(match)open(match.r)
  }
  start=null
 }
 if(items.length){
  const lats=items.map(r=>r.gps[0]),lons=items.map(r=>r.gps[1])
  const west=Math.min(...lons),east=Math.max(...lons),south=Math.min(...lats),north=Math.max(...lats)
  const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(w/360,h/175)
  scale=Math.max(1,Math.min(8,w/(k*(east-west+25)),h/(k*(north-south+25))))
  dx=-k*scale*(west+east)/2
  dy=k*scale*((south+north)/2-10)
 }
 paint()
 return factor=>{
  if(!factor){scale=1;dx=dy=0}
  else{const s=Math.max(1,Math.min(64,scale*factor));dx*=s/scale;dy*=s/scale;scale=s}
  paint()
 }
}
