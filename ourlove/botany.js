// Botanical surfaces in bouquet coordinates. Y is up, +Z points toward the viewer.
// All flower head vertices have both a bud position and a fully open position.
const {sin,cos,PI,pow,sqrt,hypot,abs,max,min}=Math, TAU=PI*2
const vec=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]]
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const mul=(p,k)=>[p[0]*k,p[1]*k,p[2]*k]
const norm=p=>mul(p,1/(hypot(...p)||1))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
const radial=(a,r,h)=>[sin(a)*r,h,cos(a)*r]
const clamp=x=>max(0,min(x,1))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
function basis(n){
 const x=norm(cross(abs(n[1])>.999?[0,0,-1]:[0,1,0],n)),y=cross(n,x)
 return [x,y,n]
}
function space(c,[u,v,w],scale=1){
 return (x,y,z)=>[c[0]+(u[0]*x+v[0]*y+w[0]*z)*scale,c[1]+(u[1]*x+v[1]*y+w[1]*z)*scale,c[2]+(u[2]*x+v[2]*y+w[2]*z)*scale]
}
function curve(a,b,c,d,t){
 const s=1-t
 return [0,1,2].map(i=>s*s*s*a[i]+3*s*s*t*b[i]+3*s*t*t*c[i]+t*t*t*d[i])
}
const up=[0,1,0], green=[102,128,52],olive=[106,122,66],ivory=[255,249,223]
export function createModel(){
 let seed=752,
  random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},
  between=(a,b)=>a+random()*(b-a)
 const data=[],faces=[],groups=[]
 let group
 function part(type,center=[0,0,0],angle=0,scale=1){
  group={type,center,angle,scale,seed:random(),first:data.length/16,last:0,begin:faces.length,end:0}
  groups.push(group)
  return group
 }
 // A parametric grid with smooth normals on both sides and optional curled-bud normals.
 function grid(n,m,sample,shine=0){
  const base=data.length/16,k=m+1
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const [p,color,closed=p,delay=0]=sample(i/n,j/m)
   data.push(p[0],p[1],p[2],closed[0],closed[1],closed[2],0,0,0,0,0,0,color[0],color[1],color[2],shine+delay*.1)
   if(i&&j){
    const v=base+i*k+j
    faces.push(v-k-1,v-1,v-k,v-1,v,v-k)
   }
  }
  const moving=group.type==='head'
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const off=(base+i*k+j)*16
   for(let q=off;q<=off+(moving?3:0);q+=3){
    const a=i===0?q:q-k*16,b=i===n?q:q+k*16,c=j===0?q:q-16,d=j===m?q:q+16
    const ux=data[b]-data[a],uy=data[b+1]-data[a+1],uz=data[b+2]-data[a+2]
    const vx=data[d]-data[c],vy=data[d+1]-data[c+1],vz=data[d+2]-data[c+2]
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=1/(sqrt(x*x+y*y+z*z)||1)
    data[q+6]=x*l;data[q+7]=y*l;data[q+8]=z*l
   }
  }
  group.last=data.length/16;group.end=faces.length
 }
 function ellipsoid(c,rx,ry,rz,col,segments=6,levels=4,frame=null,bud=null){
  const at=frame?space(c,frame):(x,y,z)=>[c[0]+x,c[1]+y,c[2]+z]
  grid(levels,segments,(t,s)=>{
   const h=(t-.5)*3.12,u=cos(h),a=s*TAU
   const p=at(rx*cos(a)*u,ry*sin(h),rz*sin(a)*u)
   return [p,col,bud?mix(bud,p,.08):p]
  })
 }
 function tube(a,b,c,d,r1,r2,col,n=6,m=5,closeAt=null){
  let at
  grid(n,m,(t,s)=>{
   if(!s)at=space(curve(a,b,c,d,t),basis(norm(sub(curve(a,b,c,d,t+.001),curve(a,b,c,d,t-.001)))))
   const r=r1+(r2-r1)*t,p=at(r*cos(s*TAU),r*sin(s*TAU),0)
   return [p,mul(col,.78+.22*t),closeAt?mix(closeAt,p,.12):p]
  })
 }
 function leaf(a,b,width,shade,tilt=0,fold=.32){
  const mid=mix(a,b,.5),dir=norm(sub(b,a))
  const ax=norm(cross(dir,[sin(tilt),.52,cos(tilt)])),other=cross(ax,dir)
  const tint=between(.86,1.12)
  grid(8,4,(t,s)=>{
   const w=s*2-1, bell=pow(max(0,sin(t*PI)),.78),p=mix(a,b,t)
   const ridge=width*bell*(.56+abs(w)*fold+.32*w*sin(4*t+tilt))
   const q=vec(vec(p,mul(ax,w*width*bell)),mul(other,ridge))
   let color=mul(shade,tint*(.65+.34*t+.1*w))
   if(s===.5)color=mix(color,[209,206,121],.34)
   return [q,color]
  },1)
 }
 // Recurved lily tepals, their nectar guides, freckles and six pollen-bearing filaments.
 function lily(center,axis,size,rotation){
  const frame=basis(axis),at=space(center,frame,size)
  for(let j=0;j<6;j++){
   const a=rotation+j*PI/3+between(-.07,.07),inner=j%2
   const len=between(.94,1.05),width=inner?.37:.31,bias=between(-.08,.08)
   function petal(t,w,lift=0){
    const r=(.035+1.08*t**1.14-.12*t**6)*len
    const h=(inner?.54:.44)*sin(PI*t*.99)+.18*t-.31*t**7 + bias*t
    const span=pow(max(.0001,sin(PI*t**1.27)),.83)
    const edge=abs(w)**2*span
    const u=width*w*span,v=h+.083*edge+.024*edge*sin(t*21+j)+.09*t*u+.05*t*sin(5*t+j)*w+lift
    const angle=a+bias*t+.045*sin(5*t+j)
    const p=at(r*cos(angle)-u*sin(angle),r*sin(angle)+u*cos(angle),v)
    const k=.05+.225*sin(PI*t)**.75-.044*edge
    const closed=at(k*cos(a)-u*.48*sin(a),k*sin(a)+u*.48*cos(a),1.09*t)
    return [p,closed]
   }
   grid(18,10,(t,s)=>{
    const w=s*2-1,[p,b]=petal(t,w)
    let col=mix([138,146,48],[255,228,173],smooth(t*3.2))
    col=mix(col,[255,253,242],smooth((t-.2)*1.9+.32*abs(w)))
    if(abs(w)<.01)col=mix(col,[226,204,136],.34*(1-t))
    col=mul(col,.96+.05*abs(w)+.02*sin(s*36+j))
    return [p,col,b,.04+.15*inner]
   },1)
   for(let k=0;k<18;k++){
    const t=between(.23,.64),w=between(-.68,.68),[p,b]=petal(t,w,.006),r=size*between(.005,.012)
    const dx=mul(frame[0],r),dy=mul(frame[1],r*1.35)
    grid(1,1,(i,l)=>[vec(p,vec(mul(dx,i*2-1),mul(dy,l*2-1))),[165,81,28],b])
   }
   const angle=a+.29, x=cos(angle),y=sin(angle)
   const anther=at(.255*x,.255*y+.035,between(.56,.72))
   tube(center,at(.035*x,.035*y,.37),at(.2*x,.2*y,.49),anther,.013*size,.009*size,[240,183,68],6,4,center)
   const long=norm(vec(mul(frame[0],-y),mul(frame[1],x)))
   ellipsoid(anther,.027*size,.022*size,.096*size,[156,68,11],7,6,basis(norm(vec(long,mul(axis,.5)))),center)
  }
  const stigma=at(.035,.09,.78)
  tube(center,at(0,0,.2),at(0,.04,.55),stigma,size*.035,size*.018,[185,176,60],7,6,center)
  ellipsoid(stigma,.043*size,.035*size,.026*size,[157,113,38],8,4,null,center)
 }
 // Overlapping cupped petals spiral inward. The outer guard petals roll back first.
 function rose(center,axis,size,rotation){
  const at=space(center,basis(axis),size)
  ellipsoid(center,size*.38,size*.36,size*.41,[194,130,37],9,6,null,center)
  for(let j=0;j<27;j++){
   const layer=j/26,a=rotation+j*2.39996,sz=1-.86*layer
   const arc=between(1.18,1.56)+.3*layer
   const top=.41+.46*sqrt(layer)+between(-.07,.07)
   const light=between(.94,1.045)
   grid(8,10,(t,s)=>{
    const w=2*s-1,edge=w*w,tip=pow(t,5)
    const angle=a+w*arc+.48*t+.14*sin(t*3+j)
    const rad=sz*(.15+.76*sin(t*2.14)+.24*tip*(1-layer))*(1-.2*edge)+.04
    const h=-.29+(top+.29)*t-.30*edge*t-.07*tip*(1-layer)+.08*sin(5*w+j)*t*t
    const r=rad+.063*sin(7*s+j)*t*t+.086*w*t
    const p=at(cos(angle)*r,sin(angle)*r,h)
    const b=sz*(.04+.31*sin(PI*t*.98))
    const bud=at(cos(angle)*b,sin(angle)*b,t*.91-.23)
    let col=mix([171,87,20],[255,195,73],smooth(t*1.35))
    col=mix(col,[255,244,192],pow(t,2.7)*(.96-.64*layer)+.25*(1-layer))
    col=mul(col,light*(.92-.16*edge+.163*t+.065*tip))
    return [p,col,bud,layer*.42]
   },1)
  }
 }

 function floret(p,d,r,blue){
  const at=space(p,basis(d),r)
  const n=blue?5:12
  for(let j=0;j<n;j++){
   const a=j*TAU/n,sz=between(.88,1.08)
   grid(blue?4:5,blue?4:2,(t,s)=>{
    const w=2*s-1,h=(blue?.28:.16)*t+.17*t*w*w+.1*sin(a*7)*t
    const span=pow(max(.0001,sin(PI*t**1.38)),.54)
    const u=(blue?.51:.185)*w*span,v=(.1+.91*t)*sz
    return [at(v*cos(a)-u*sin(a),v*sin(a)+u*cos(a),h),blue?
     mix([67,97,166],[160,187,248],.12+t*.88):mix([223,202,126],[255,255,243],smooth(t*2.5))]
   })
  }
  ellipsoid(at(0,0,.15),r*.29,r*.29,r*.21,[244,166,24],8,4,basis(d))
 }
 const centers=[]
 // Main blooms are arranged around a dome. There is a separate display on the reverse.
 function flower(kind,x,y,z,angle,lift,size,turn,slot){
  const center=[x,y,z],axis=radial(angle,cos(lift),sin(lift))
  const link=part('stalk',center,angle,size)
  link.slot=slot
  const base=radial(angle,.12,-1.09),knee=vec(center,mul(axis,-.35))
  tube(base,[x*.2,-.1,z*.3],knee,center,.027,.023,green,10,6)
  for(let i=0;i<5;i++){
   const a=i*TAU/5,tip=space(center,basis(axis),size)(cos(a)*.56,sin(a)*.56,.03)
   leaf(mix(center,knee,.28),tip,.08,green,angle+i)
  }
  const oldSeed=seed
  for(let i=0;i<3;i++){
   const t=.42+i*.138, side=i===1?1:-1
   const p=curve(base,[x*.2,-.1,z*.3],knee,center,t)
   const tip=vec(p,radial(angle+side*1.19,.293+i*.051,.388-.064*i))
   leaf(p,tip,.093,[121,145,68],angle+side*.63)
  }
  seed=oldSeed
  const head=part('head',center,angle,size)
  head.slot=slot;head.kind=kind
  centers.push([...center,size,axis])
  if(kind==='lily')lily(center,axis,size,turn)
  else rose(center,axis,size,turn)
 }
 flower('lily', .23,1.34,.59,.16,.53,.75,.26,0)
 flower('lily',-.73,.96,.99,-.34,.42,.766,.53,1)
 flower('rose', .05,.529,1.38,.02,.47,.434,.6,2)
 flower('rose', .89,.839,1.025,.5,.47,.423,1.8,3)
 flower('rose',-.77,1.44,-.16,-1.73,.71,.49,1.9,4)
 flower('lily',1.06,1.05,-.38,1.98,.42,.68,.85,5)
 flower('lily',-.39,1.15,-1,-2.64,.51,.76,.28,6)
 flower('rose',.59,.79,-1.12,2.85,.37,.48,1.6,7)
 flower('rose',-.38,.59,-1.32,-2.9,.26,.42,.2,8)
 flower('rose',-1.14,.68,-.45,-1.95,.48,.48,1.4,9)
 flower('rose',.23,1.66,-.48,2.42,1.10,.48,1.82,10)
 flower('rose',1.22,.75,.24,1.42,.43,.43,.97,11)
 // Loose alpine flower sprays, chamomile and golden mimosa.
 function spray(kind,a,r,h,width,count){
  const c=radial(a,r,h),base=radial(a,.16,-1)
  const g=part('spray',c,a)
  g.kind=kind
  const axis=radial(a,.88,.48),at=space(c,basis(axis)),blue=kind==='blue',gold=kind==='gold'
  const split=mix(base,c,.79)
  tube(base,mix(base,c,.52),mix(base,c,.56),split,.015,.009,green,4,4)
  for(let i=0;i<count;i++){
   const u=i*2.39996,v=sqrt(i/count)*width
   const p=at(v*cos(u),v*sin(u)*(gold?1.38:1.1),between(-.06,.06)-.18*v)
   const d=norm(vec(axis,[between(-.47,.47),between(-.38,.59),between(-.4,.4)]))
   tube(split,mix(split,p,.56),sub(p,mul(d,.08)),p,.007,.005,[127,145,51],3,3)
   if(gold){
    const b=between(.03,.062)
    ellipsoid(p,b,b,b,[255,between(172,213),39],6,4)
   }else floret(p,d,blue?between(.06,.102):between(.087,.147),blue)
  }
 }
 for(let i=0;i<11;i++){
  const a=TAU*(i+.5)/11
  spray(i%2?'blue':'daisy',a,between(1.4,1.53),between(.38,.54),.28,i%2?10:5)
 }
 for(const [a,r,y] of [[-.31,1.3,1.02],[.78,.92,1.24],[-1.24,.99,1.33],[2.35,1.15,1.16],[-2.07,1.19,1.1],[.98,1.25,.72],[3.06,.62,1.43]]){
  spray('blue',a,r,y,.27,11)
 }
 for(const [a,r,y] of [[-.09,1.47,.927],[1.23,1.48,1.07],[-.96,1.49,.7],[2.87,1.35,1.02],[-2.23,1.37,.9],[.87,.78,1.65]]){
  spray('daisy',a,r,y,.24,4)
 }
 for(let i=0;i<10;i++){
  const a=(i+.2)*TAU/10
  const side=abs(sin(a)), r=between(1.45,1.78),h=between(.58,1.21)
  spray('gold',a,r,side<.75?.35+side*.09:h,.208,16)
 }
 spray('gold',-.74,.75,1.8,.23,19)
 // Woody olive branches form a lace-like silhouette. Each blade has a folded midrib.
 for(let i=0;i<28;i++){
  const a=(i+random()*.64)*TAU/28,r=between(1.49,1.97)
  const height=between(.44,1.59), h=height*(.12+.88*smooth((abs(sin(a))-.58)*3)),c=radial(a,r,h),root=radial(a,.1,-1.12)
  const p1=radial(a+.1,r*.28,-.01),p2=radial(a-.1,r*.76,h*.93)
  part('leaves',c,a)
  tube(root,p1,p2,c,.022,.008,olive,8,4)
  const shade=mix([65,101,49],[155,162,80],random())
  for(let j=0;j<7;j++){
   const t=.5+.076*j,s=j%2?1:-1
   const p=curve(root,p1,p2,c,t)
   const dest=vec(p,radial(a+s*between(.45,1.25),between(.2,.4),between(.06,.31)))
   leaf(p,dest,between(.053,.093),shade,a+between(-.8,.8))
  }
 }
 for(let i=0;i<30;i++){
  const a=TAU*i/30
  part('leaves',radial(a,1.45,.73),a)
  const x=radial(a,.57,-.45)
  leaf(x,radial(a+.17,between(1.48,1.83),between(.22,.53)),.19,[100,131,61],a)
  leaf(x,radial(a-.26,1.07,between(.87,1.23)),.22,[88,115,49],a)
 }
 for(const [x,y,z,a] of [[-1.01,1.65,.33,-.77],[.86,1.61,.10,.78],[-.31,1.57,-.87,-2.65]]){
  const p=[x,y,z],dir=norm(radial(a,.48,.88)),at=space(p,basis(dir))
  part('leaves',p,a)
  tube([0,-1,0],[x*.49,.4,z*.49],sub(p,mul(dir,.29)),p,.024,.017,green)
  grid(11,12,(t,s)=>{
   const b=TAU*s,r=.116*sin(PI*t)**.71*(1+.086*cos(b*3))
   return [at(cos(b)*r,sin(b)*r,t*.55),mul(mix([129,151,61],ivory,t),.91+.09*cos(3*b+t))]
  },1)
 }
 for(const [a,r,y] of [[-.407,1.605,.434],[.423,1.54,.686],[1.13,1.56,.64],[-1.14,1.427,1.29],[-2.818,1.498,.734],[2.47,1.525,.529]]){
  spray('blue',a,r,y,.224,10)
 }
 for(const [a,y,r] of [[-.84,1.943,.755],[1.07,1.812,.914],[-1.31,1.682,1.286],[1.46,1.657,1.259],[2.668,1.835,.938],[-2.23,1.8,1.21]]){
  const c=radial(a,r,y),p=radial(a,.36,.251),tip=radial(a+.068,r+.109,y+.11)
  part('leaves',c,a)
  tube([0,-1,0],p,c,tip,.018,.008,olive)
  for(let j=0;j<6;j++){
   const t=.58+j*.068,s=j%2?1:-1
   const stem=curve([0,-1,0],p,c,tip,t)
   leaf(stem,vec(stem,radial(a+s*1.469,.149+.115*random(),between(.102,.22))),.055,[145,152,95],a)
  }
 }
 // Tuck the leafy ends, stems and sprays inside the narrowing paper collar.
 for(let k=0;k<data.length;k+=16){
  const y=data[k+1],r=hypot(data[k],data[k+2])
  const limit=.213+.865*max(0,y+1)**1.19+1.83*smooth((y-.045)/.39)
  if(y<.49&&r>limit){
   const s=limit/r
   data[k]*=s;data[k+2]*=s;data[k+3]*=s;data[k+5]*=s
  }
 }
 // The cut ends and folded kraft wrap remain continuous around the back.
 part('base')
 for(let j=0;j<27;j++){
  const a=TAU*j/27,p=radial(a,.18,-.97),tip=radial(a+.33,between(.23,.48),between(-2.22,-1.97))
  const c=mix(green,[185,166,79],random())
  tube(p,mix(p,tip,.55),mix(p,tip,.82),tip,.035,.029,c,3,6)
  ellipsoid(tip,.029,.007,.029,[220,197,119],6,2)
 }
 const fold=a=>.63*cos(10*a)+.23*cos(19*a+1)+.18*sin(36*a)
 grid(9,128,(t,s)=>{
  const a=TAU*s,r=.265+.28*t**1.38+(.026+.095*t)*fold(a)
  return [radial(a,r,-1-.87*t+.06*t*sin(7*a)),mul([232,191,135],(.59+.44*t)*(.9+.13*fold(a)))]
 })
 for(let i=0;i<2;i++){
  const tint=i?[234,194,143]:[251,224,179]
  for(let j=0;j<10;j++){
   const a=TAU*(j+.5+.21*(1-i))/10
   grid(12,16,(t,s)=>{
    const w=2*s-1,ang=a+.395*w+(.23-.43*i)*(1-t)
    const h=.33+.09*cos(2*ang+PI)-i*.14-.25*abs(w)+.07*sin(3*ang+1)
    const pleat=.06*fold(ang)+.04*cos(6*w)+.075*w
    const r=.265+(.028+pleat*.24)+t**1.16*(1.19+i*.10+pleat)+.047*t**10
    const pos=radial(ang,r,-1+t*(h+1)+.025*sin(10*ang)*t)
    const light=.81+.14*t+.164*sin(PI*t)+.63*pleat+.12*t**10-.16*abs(w)
    return [pos,mul(tint,light)]
   })
  }
 }
 // Double-face satin ribbon, with two loops, a wrapped knot and free, twisting tails.
 part('bow',[0,-1.01,.34])
 const silk=[153,166,101]
 grid(7,56,(t,s)=>[radial(s*TAU,.345+.025*sin(t*PI)+.012*cos(3*TAU*t),-1.16+.26*t),mul(silk,.95+.07*sin(t*PI))],2)
 for(const side of [-1,1]){
  grid(36,10,(t,s)=>{
   const w=2*s-1,angle=TAU*t
   const b=sin(t*PI),width=.058+.115*b
   const x=.04+.69*b**1.26-.076*w*b
   const y=-1.027+.15*b+.114*sin(angle)+w*width
   const z=.405+.22*b+.174*sin(angle)+.035*cos(4*w+2*t)-.05*w*w
   return [[side*x,y,z],mul(silk,.74+.22*b+.16*sin(angle)+.09*w*w)]
  },2)
  grid(38,8,(t,s)=>{
   const w=s*2-1,angle=6.76*t+side*.27,x=t*1.57
   const width=.14+.032*sin(4*t),tip=t**12
   const p=[side*(.035+x+width*w*cos(angle)*.29+tip*.09*abs(w)),
    -1.04-.84*t-.145*sin(6.3*t)+.142*sin(t*t*11)*t+width*w*cos(angle),
    .42+.29*sin(t*6)+width*w*sin(angle)+.032*cos(w*3)]
   return [p,mul(silk,.78+.2*smooth(t*4)+.07*w*w+.06*sin(angle))]
  },2)
 }
 grid(12,24,(t,s)=>{
  const a=TAU*s,r=.113+.022*sin(PI*t)+.009*cos(17*t+sin(a)*2)
  return [[(t-.5)*.3,-1.01+r*cos(a),.494+r*sin(a)],mul(silk,.87+.09*cos(17*t+a))]
 },2)
 return {groups,data:new Float32Array(data),indices:new Uint32Array(faces),centers}
}
