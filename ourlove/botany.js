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
 const data=[],faces=[],groups=[],uv=[]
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
   const [p,color,closed=p,delay=0,paint]=sample(i/n,j/m)
   if(paint)uv.push(paint[0]/1254,paint[1]/1254,paint[2])
   else uv.push(0,0,0)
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
 // Cubic outlines of the two ivory lilies in the 1254px watercolor.
 // Each surface has its own rise, recurve and twist perpendicular to the painting.
 const inch=1254*.218,eye=.163
 const fromArt=(x,y,z)=>{
  const v=(627-y)/inch
  return [(x-627)/inch,v*cos(eye)+z*sin(eye),z*cos(eye)-v*sin(eye)]
 }
 function ivoryLily(center,slot){
  const [x,y,depth]=slot?[438,481,1.42]:[672,307,1.11]
  // Left/right Bezier handles, tip and depth profile (in painting pixels).
  const petals=slot?[
   [523,585,547,524,536,513,493,403,432,358,112,-21],
   [316,375,279,167,446,183,412,214,503,345,99,-55],
   [359,313,173,244,159,450,205,360,281,486,119,-23],
   [327,390,118,517,256,606,205,534,392,491,140,11],
   [301,410,402,604,489,635,469,537,565,375,180,72],
   [446,257,689,223,642,398,619,304,516,445,137,0]
  ]:[
   [569,124,437,228,480,311,502,197,610,326,112,-32],
   [602,88,456,113,478,205,430,37,711,38,101,-50],
   [599,122,676,24,701,49,863,80,809,254,111,-8],
   [812,117,1009,177,947,315,902,212,763,306,135,-32],
   [732,225,923,287,809,448,808,360,761,318,160,54],
   [545,240,535,370,601,439,598,400,716,350,151,76]
  ]
  const stem=norm([slot?-.32:.24,.946,.32]),bud=space(center,basis(stem))
  for(let j=0;j<6;j++){
   const [ax,ay,bx,by,tx,ty,cx,cy,dx,dy,rise,tip]=petals[j]
   const angle=Math.atan2(y-ty,tx-x)
   grid(27,16,(t,s)=>{
    const u=1-t,w=s*2-1,v=sin(PI*t)
    const X=u*u*u*x+3*t*u*u*(ax*(1-s)+dx*s)+3*t*t*u*(bx*(1-s)+cx*s)+t*t*t*tx
    const Y=u*u*u*y+3*t*u*u*(ay*(1-s)+dy*s)+3*t*t*u*(by*(1-s)+cy*s)+t*t*t*ty
    const Z=rise*sin(PI*t*.92)+tip*t*t+(19*w*w+10*w*sin(t*5+j)+5*sin(t*15+j))*v
    const p=fromArt(X,Y,depth+Z/inch)
    const a=angle+.91*w+.13*t,r=.018+.15*v**.71
    const b=bud(cos(a)*r,sin(a)*r,t*.83)
    let col=mix([164,164,61],[255,244,207],smooth(t*2.7))
    col=mix(col,[255,251,242],smooth(t*1.65))
    return [p,col,b,.18*(j%2),[X,Y,.92]]
   },1)
  }
  const pollen=slot?[[331,356,-.7],[376,328,.23],[408,330,1.13],[417,364,.81],[395,385,.1],[341,405,-.18]] :
    [[720,157,-.64],[734,188,-.5],[796,194,.65],[777,216,.32],[787,210,.69],[728,196,-.21]]
  for(const [u,v,a] of pollen){
   const p=fromArt(u,v,depth+.78+.05*sin(u))
   const joint=fromArt(x*.57+u*.43,y*.67+v*.33,depth+.49)
   tube(center,mix(center,joint,.45),joint,p,.013,.008,[215,189,74],8,5,center)
   const l=norm([sin(a),cos(a),.23])
   ellipsoid(p,.022,.018,.081,[161,74,20],8,6,basis(l),center)
  }
  const point=slot?fromArt(352,354,depth+.85):fromArt(769,153,depth+.82)
  tube(center,mix(center,point,.29),mix(center,point,.67),point,.019,.012,[164,166,64],9,5,center)
  ellipsoid(point,.035,.032,.032,[144,130,42],8,5,null,center)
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
    const closed=space(center,basis(norm(vec(axis,[0,1.4,0]))),size)(k*cos(a)-u*.48*sin(a),k*sin(a)+u*.48*cos(a),1.09*t)
    return [p,closed]
   }
   grid(18,10,(t,s)=>{
    const w=s*2-1,[p,b]=petal(t,w)
    let col=mix([138,146,48],[255,228,173],smooth(t*3.2))
    col=mix(col,[255,253,242],smooth((t-.2)*1.9+.32*abs(w)))
    if(abs(w)<.01)col=mix(col,[226,204,136],.34*(1-t))
    col=mul(col,.96+.05*abs(w)+.02*sin(s*36+j))
    return [p,col,b,.04+.15*inner,[434-47*t+53*w*sin(t*PI),461-256*t,.63]]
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
  const budAt=space(center,basis(norm(vec(axis,[0,1.47,0]))),size)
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
    const bud=budAt(cos(angle)*b,sin(angle)*b,t*1.24-.09)
    let col=mix([171,87,20],[255,195,73],smooth(t*1.35))
    col=mix(col,[255,244,192],pow(t,2.7)*(.96-.64*layer)+.25*(1-layer))
    col=mul(col,light*(.92-.16*edge+.163*t+.065*tip))
    const u=r*cos(angle),v=r*sin(angle),k=.88/max(1,hypot(u,v))
    const colX=(p[0]-center[0])/size,colY=((p[1]-center[1])*cos(eye)-(p[2]-center[2])*sin(eye))/size
    const paint=group.slot===3?[853+94*colX,519-83*colY,.84]:
      group.slot===2?[633+112*colX,656-88*colY,.9]:[634+125*u*k,643-95*v*k,.46]
    return [p,col,bud,layer*.42,paint]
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
  const center=slot===0?fromArt(672,307,1.11):slot===1?fromArt(438,481,1.42):[x,y,z],axis=radial(angle,cos(lift),sin(lift))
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
  if(slot<2)ivoryLily(center,slot)
  else if(kind==='lily')lily(center,axis,size,turn)
  else rose(center,axis,size,turn)
 }
 flower('lily', .23,1.34,.59,.16,.53,.75,.26,0)
 flower('lily',-.73,.96,.99,-.34,.42,.766,.53,1)
 flower('rose', .024,.286,1.57,.06,.675,.483,.6,2)
 flower('rose', .77,.677,1.25,.51,.61,.411,1.8,3)
 flower('rose',-.77,1.31,-.16,-1.73,.71,.49,1.9,4)
 flower('lily',1.06,1.05,-.38,1.98,.42,.68,.85,5)
 flower('lily',-.39,1.15,-1,-2.64,.51,.76,.28,6)
 flower('rose',.59,.79,-1.12,2.85,.37,.48,1.6,7)
 flower('rose',-.38,.59,-1.32,-2.9,.26,.42,.2,8)
 flower('rose',-1.14,.68,-.45,-1.95,.48,.48,1.4,9)
 flower('rose',.23,1.48,-.48,2.42,1.10,.48,1.82,10)
 flower('rose',1.22,.75,.24,1.42,.43,.43,.97,11)
 // Loose alpine flower sprays, chamomile and golden mimosa.
 function spray(kind,a,r,h,width,count){
  const c=radial(a,r,h),base=radial(a,.16,-1)
  const g=part('spray',c,a)
  g.kind=kind
  const axis=radial(a,.87,.49),at=space(c,basis(axis)),blue=kind==='blue',gold=kind==='gold'
  const split=mix(base,c,.79)
  tube(base,mix(base,c,.52),mix(base,c,.56),split,.015,.009,green,4,4)
  for(let i=0;i<count;i++){
   const u=i*2.39996,v=sqrt(i/count)*width
   const p=at(v*cos(u),v*sin(u)*(gold?1.38:1.1),between(-.06,.06)-.18*v)
   const d=norm(vec(axis,[between(-.47,.47),between(-.38,.59),between(-.4,.4)]))
   tube(split,mix(split,p,.56),sub(p,mul(d,.08)),p,.007,.005,[127,145,51],3,3)
   if(gold){
    const b=between(.026,.053)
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
 // Arching olive sprays around the crown.
 for(const [a,y,r] of [[-.96,1.846,1.82],[.914,1.917,1.795],[-1.294,1.192,2.016],[1.32,.861,1.989],[-1.22,.82,2.009]]){
  const c=radial(a,r,y),root=radial(a,.132,-1.05),p1=radial(a,.35,.816),p2=radial(a-.19,r*.78,y*.941)
  part('leaves',c,a)
  tube(root,p1,p2,c,.015,.009,olive,9,4)
  for(let j=0;j<10;j++){
   const stem=curve(root,p1,p2,c,.54+j*.049)
   const end=vec(stem,radial(a+(j%2?.85:-1.1),between(.25,.41),between(.096,.33)))
   leaf(stem,end,between(.044,.093),[137,144,86],a+j*.38)
  }
 }
 // Posies nestled between the two roses and under the lilies.
 for(const [a,r,h] of [[-.43,1.73,.255],[-.569,1.65,.409],[.21,1.6,1.006],[.83,1.52,1.02],[-.82,1.17,1.379]]){
  spray('blue',a,r,h,.22,11)
 }
 for(const [a,r,h] of [[-.096,1.661,.831],[.548,1.54,.207],[.734,1.432,.307],[-1.23,1.67,1.105]]){
  spray('daisy',a,r,h,.22,5)
 }
 for(const [a,r,h] of [[-.88,1.871,.329],[.981,1.84,1.041],[.997,1.88,1.24],[-.673,1.111,1.91]]){
  spray('gold',a,r,h,.223,24)
 }
 // Tuck the leafy ends, stems and sprays inside the narrowing paper collar.
 for(let k=0;k<data.length;k+=16){
  const y=data[k+1],r=hypot(data[k],data[k+2])
  const limit=.239+.878*max(0,y+1)**1.19+1.83*smooth((y+.336)/.446)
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
  const a=TAU*s,r=.265+.34*t**1.35+(.026+.109*t)*fold(a)
  return [radial(a,r,-1-(.894-.098*cos(3*a+.55))*t+.056*t*sin(7*a)),mul([249,210,158],(.65+.34*t)*(.931+.25*fold(a)))]
 })
 for(let i=0;i<2;i++){
  const tint=i?[234,194,143]:[251,224,179]
  for(let j=0;j<10;j++){
   const a=TAU*(j+.5+.21*(1-i))/10
   grid(12,16,(t,s)=>{
    const w=2*s-1,ang=a+.395*w+(.23-.43*i)*(1-t)
    const h=.054+.244*cos(2*ang+PI)-i*.154-.19*abs(w)+.06*sin(3*ang+1)
    const pleat=.06*fold(ang)+.04*cos(6*w)+.075*w
    const r=.265+(.028+pleat*.24)+t**1.16*(1.39+i*.082+pleat)+.047*t**10
    const pos=radial(ang,r,-1+t*(h+1)+.025*sin(10*ang)*t)
    const light=.89+.15*t+.153*sin(PI*t)+.69*pleat+.12*t**10-.16*abs(w)
    return [pos,mul(tint,light),pos,0,[322+150*s,754+54*(1-t),.32]]
   })
  }
 }
 // Double-face satin ribbon, with two loops, a wrapped knot and free, twisting tails.
 part('bow',[0,-1.01,.34])
 const silk=[166,178,122]
 grid(7,56,(t,s)=>[radial(s*TAU,.345+.025*sin(t*PI)+.012*cos(3*TAU*t),-1.16+.26*t),mul(silk,.95+.07*sin(t*PI))],2)
 for(const side of [-1,1]){
  grid(36,10,(t,s)=>{
   const w=2*s-1,angle=TAU*t
   const b=sin(t*PI),width=.058+.115*b
   const x=.04+.778*b**1.16-.052*w*b
   const y=-.951+.071*b+.093*sin(angle)+w*width
   const z=.505+.22*b+.134*sin(angle)+.035*cos(4*w+2*t)-.05*w*w
   return [[side*x-.087,y,z],mul(silk,.74+.22*b+.16*sin(angle)+.09*w*w),undefined,0,
    [600+side*(34+175*b),902-(18+21*b)*w-16*sin(angle),-.70]]
  },2)
  // The ribbon turns over itself twice before resting beside the cut stems.
  const ribbon=side===1?
    [[618,912,700,997,709,1152,847,1112],[847,1112,1045,1003,971,1259,1159,1219]]:
    [[573,911,458,963,457,1116,317,1082],[317,1082,172,1029,246,1251,103,1190]]
  grid(56,10,(t,s)=>{
   const w=2*s-1,d=min(1,t*2|0),q=t*2-d
   const [a,b,c,e,f,g,h,j]=ribbon[d]
   const point=v=>curve([a,b,0],[c,e,0],[f,g,0],[h,j,0],v)
   const [x,y]=point(q),normal=norm(sub(point(q+.001),point(q-.001)))
   const twist=sin((t-.08)*PI*2.02)*1.25
   const width=15+31*sin(t*PI)**.54-14*t**8
   const px=x-normal[1]*width*w*cos(twist)*side
   const py=y+normal[0]*width*w*cos(twist)*side
   const z=.614+.196*sin(PI*t*2.18)+width*w*sin(twist)/inch+.019*cos(w*3)
   const p=fromArt(px,py,z)
   return [p,mul(silk,.88+.09*w*w+.086*sin(t*18)),p,0,[px,py,-.44]]
  },2)
 }
 grid(12,24,(t,s)=>{
  const a=TAU*s,r=.113+.022*sin(PI*t)+.009*cos(17*t+sin(a)*2)
  return [[(t-.5)*.225-.087,-.956+r*cos(a),.64+r*sin(a)],mul(silk,.87+.09*cos(17*t+a))]
 },2)
 return {groups,uv:new Float32Array(uv),data:new Float32Array(data),indices:new Uint32Array(faces),centers}
}
