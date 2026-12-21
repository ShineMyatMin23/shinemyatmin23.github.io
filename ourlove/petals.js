// A small, double-sided botanical renderer shared by the animation, drag controls
// and the depth-buffered software fallback for devices without WebGL.
const {sin,cos,abs,max,min,PI,sqrt}=Math
const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const lerp=(a,b,t)=>a+(b-a)*t
const initial=[
 // Horizontal and vertical positions in the opening flower garden.
 [0,-.17],[-.235,-.012],[.035,.17],[.235,.04],[-.35,-.22],[.36,-.20],
 [-.42,.19],[.435,.18],[-.16,.29],[.185,.29],[.19,-.32],[-.145,-.32]
]
const portrait=[
 [.13,-.19],[-.21,.035],[.235,.11],[-.22,-.302],[-.33,-.128],[.255,.322],
 [-.35,.302],[.385,-.034],[-.10,.223],[.305,-.365],[-.015,-.38],[.03,-.04]
]
export const duration=5.35

// A soft light attenuation between neighboring flower heads and the foliage below.
export function shadeModel(model){
 const {data,groups,centers}=model
 for(const g of groups){
  if(g.type==='base'||g.type==='bow')continue
  for(let i=g.first*16;i<g.last*16;i+=16){
   let light=1
   for(const [x,y,z,r,n] of centers){
    if(x===g.center[0]&&y===g.center[1])continue
    const dx=data[i]-x-.16*r*n[0],dy=data[i+1]-y-.16*r*n[1],dz=data[i+2]-z-.16*r*n[2]
    const d=(dx*dx+dy*dy+dz*dz)/(r*r)
    if(d<1.75)light*=.72+.28*ease(d/1.75)
   }
   if(g.type==='leaves'||g.type==='stalk'){
    light*=.69+.32*ease((Math.hypot(data[i],data[i+1]*.84,data[i+2])-.84)/1.04)
   }
   for(let j=12;j<15;j++)data[i+j]*=light
  }
 }
 model.screen=new Float32Array(data.length/16*6)
 return model
}
export function project(model,w,h,size,cx,cy,seconds=duration,yaw=0,pitch=.163){
 const {data,groups,screen}=model
 const tall=w<h*.87, intro=seconds<duration,span=min(w,h)
 const finalUnit=size*.218
 const collect=ease((seconds-2.08)/2.34)
 const settle=ease((seconds-3.06)/2.29)
 const turn=yaw-.68*(1-settle)+.061*sin(settle*PI)
 const tilt=pitch+.15*(1-settle)
 const st=sin(tilt),ct=cos(tilt)
 const gardenUnit=min(span*.274,w*(tall?.178:.161),h*.266)
 const sceneScale=1+.22*(1-settle)
 for(let k=0;k<groups.length;k++){
  const group=groups[k],{type,first,last,center,slot,angle,seed}=group
  const [x0,y0,z0]=center
  const flower=slot!==undefined,wrap=type==='base'||type==='bow'
  let gather=collect,scale=1,bloom=1,local=0,roll=0,ox=0,oy=0,openUnit=finalUnit
   
  if(intro&&flower){
   const [gx,gy]=(tall?portrait:initial)[slot]
   const delay=slot===0?0:slot<4?.14+slot*.16:.48+((slot*7)%13)*.061
   const open=clamp((seconds-delay)/1.45)
   bloom=open
   gather=ease((seconds-2.08-.039*slot)/2.02)
   const lift=ease((seconds+.49-delay*.47)/1.6)
   const arc=sin(gather*PI)
   openUnit=gardenUnit*(slot<2?1.16:slot<4?1.08:.83)*(.99+.01*lift)
   local=-(angle+turn+.246*cos(slot*8))*(1-gather)
   roll=(.38*sin(slot*81+.8)+.08*sin(1.5*seconds+slot))*(1-gather)
   ox=w*(.5+gx)+span*(.024*sin(seconds*1.4+slot)+gy*.33*arc)
   oy=h*(.47+gy)+span*(.65*(1-lift)-.02*cos(seconds*1.8+slot)-.18*arc)
   scale=.4+.6*lift
  }else if(intro&&!wrap){
   const a=k*2.39996
   const r=.23+.24*seed
   ox=w*(.5+r*cos(a));oy=h*(.46+r*sin(a)*.87)
   openUnit=gardenUnit*1.13
   const appear=ease((seconds-.28-seed*.86)/1.41)
   scale=appear
   oy+=span*(.47*(1-appear)-.15*sin(collect*PI))
   gather=ease((seconds-1.93-seed*.63)/2.01)
   local=-(angle+turn)*(1-gather);roll=.25*cos(a)*(1-gather)
   if(type==='leaves'){
    scale=ease((seconds-2.71-.59*seed)/1.21)
    gather=1
   }
  }else if(intro&&wrap){
   scale=type==='bow'?ease((seconds-3.78)/.98):ease((seconds-3.0)/1.04)
   gather=1
  }
  group.visible=scale>.002
  if(!group.visible)continue
  const baseCenter=wrap?[0,-1.03,type==='bow'?.38:0]:center
  const [bx,by,bz]=baseCenter
  const a=turn+local,ss=sin(a),cc=cos(a),sr=sin(roll),cr=cos(roll)
  const co=cos(turn),so=sin(turn),cz=bz*co-bx*so
  const cax=bx*co+bz*so,cay=ct*by-st*cz,caz=st*by+ct*cz
  const unit=finalUnit*sceneScale
  const offsetX=lerp(ox,cx+cax*unit,gather),offsetY=lerp(oy,cy-cay*unit,gather)
  const sz=lerp(openUnit,unit,gather)*scale
  const centerZ=lerp((flower?1.9-slot*.177:-1.32)+seed*.027,caz,gather)
  const m0=cc*cr-ss*st*sr,m1=-sr*ct,m2=ss*cr+cc*st*sr
  const m3=cc*sr+ss*st*cr,m4=cr*ct,m5=ss*sr-cc*st*cr
  const m6=-ss*ct,m7=st,m8=cc*ct
  for(let i=first*16,o=first*6;i<last*16;i+=16,o+=6){
   let x=data[i],y=data[i+1],z=data[i+2],nx=data[i+6],ny=data[i+7],nz=data[i+8]
   const material=data[i+15]|0
   if(bloom<1&&type==='head'){
    const delay=(data[i+15]-material)*10
    const b=ease((bloom-delay)/(1-delay))
    x=lerp(data[i+3],x,b);y=lerp(data[i+4],y,b);z=lerp(data[i+5],z,b)
    nx=lerp(data[i+9],nx,b);ny=lerp(data[i+10],ny,b);nz=lerp(data[i+11],nz,b)
    const inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
    nx*=inv;ny*=inv;nz*=inv
   }
   x-=bx;y-=by;z-=bz
   const vx=m0*x+m1*y+m2*z,vy=m3*x+m4*y+m5*z,vz=m6*x+m7*y+m8*z
   const depth=centerZ+vz*scale
   screen[o]=offsetX+sz*vx
   screen[o+1]=offsetY-sz*vy
   if(intro&&gather<1&&(type==='stalk'||type==='spray')){
    const stem=max(0,-y-.26)*(1-gather)
    screen[o]+=sz*(.108*sin(k)*stem*stem+.253*sin(k*3)*sin(stem*2))
    screen[o+1]+=sz*stem*(tall?.22:.84)
    // First draw the cut ends into a sheaf, then settle the heads into place.
    const tie=ease((seconds-2.16)/1.36)*ease((-y-.16)/(y0+.8))
    screen[o]=lerp(screen[o],cx+(co*data[i]+so*data[i+2])*unit,tie)
    screen[o+1]=lerp(screen[o+1],cy-(ct*data[i+1]-st*(co*data[i+2]-so*data[i]))*unit,tie)
   }
   screen[o+2]=depth
   let ax=m0*nx+m1*ny+m2*nz,ay=m3*nx+m4*ny+m5*nz,az=m6*nx+m7*ny+m8*nz
   if(az<0){ax=-ax;ay=-ay;az=-az}
   const sun=-.445*ax+.725*ay+.525*az
   const lit=.822+.207*max(-.55,sun)+.045*az
   const half=max(0,-.257*ax+.415*ay+.873*az)
   const h2=half*half,h4=h2*h2,h8=h4*h4
   const shine=material===2?85*h8*h8+16*h4:material===1?14*h8+6*(1-az):6*h4
   // A soft shoulder keeps highlights on the ivory petals from washing out.
   const red=data[i+12]*(lit+.03)+shine,green=data[i+13]*lit+shine,blue=data[i+14]*(lit-.016+.032*az)+shine*.94
   screen[o+3]=red-.73*max(0,red-243)
   screen[o+4]=green-.71*max(0,green-238)
   screen[o+5]=blue-.72*max(0,blue-230)
  }
 }
}

// CPU z-buffer for browsers with hardware graphics disabled. Uses the same
// meshes, bloom poses and lighting, with a smaller drawing buffer while moving.
export function rasterize(model,w,h,buffer,depth){
 const {screen:v,indices:f,groups}=model
 buffer.fill(0);depth.fill(-100)
 for(const group of groups){
  if(!group.visible)continue
  for(let q=group.begin;q<group.end;q+=3){
   const i=f[q]*6,j=f[q+1]*6,k=f[q+2]*6
   const x=v[i],y=v[i+1],x1=v[j],y1=v[j+1],x2=v[k],y2=v[k+1]
   const left=max(0,Math.ceil(min(x,x1,x2))),right=min(w-1,max(x,x1,x2)|0)
   const top=max(0,Math.ceil(min(y,y1,y2))),bottom=min(h-1,max(y,y1,y2)|0)
   if(left>right||top>bottom)continue
   const dx=x1-x,dy=y1-y,ex=x2-x,ey=y2-y,det=dx*ey-ex*dy
   if(abs(det)<.0001)continue
   const ux=ey/det,uy=-ex/det,vx=-dy/det,vy=dx/det
   for(let row=top;row<=bottom;row++){
    let a=(left-x)*ux+(row-y)*uy,b=(left-x)*vx+(row-y)*vy
    for(let col=left,p=row*w+left;col<=right;col++,p++,a+=ux,b+=vx){
     const c=1-a-b
     if(a<0||b<0||c<0)continue
     const z=c*v[i+2]+a*v[j+2]+b*v[k+2]
     if(z<depth[p])continue
     depth[p]=z
     const px=p<<2
     buffer[px]=c*v[i+3]+a*v[j+3]+b*v[k+3]
     buffer[px+1]=c*v[i+4]+a*v[j+4]+b*v[k+4]
     buffer[px+2]=c*v[i+5]+a*v[j+5]+b*v[k+5]
     buffer[px+3]=255
    }
   }
  }
 }
}


// The same vertex stream goes to the graphics card, or to the rasterizer above.
export function painter(canvas,model){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'})
 if(!gl?.createProgram)return software(canvas,model)
 const program=gl.createProgram()
 function compile(type,src){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,src)
  gl.compileShader(shader)
  gl.attachShader(program,shader)
  gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`#version 300 es
  layout(location=0) in vec3 point;
  layout(location=1) in vec3 tint;
  uniform vec2 resolution;
  out vec3 shade;
  void main() {
   gl_Position=vec4(2.0*point.x/resolution.x-1.0, 1.0-2.0*point.y/resolution.y, -point.z*.12, 1.0);
   shade=tint/255.0;
  }`)
 compile(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  in vec3 shade;
  out vec4 color;
  void main() {
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   color=vec4(shade+(grain-.5)*.026,1.0);
  }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Flower shader unavailable')
 gl.useProgram(program)
 const resolution=gl.getUniformLocation(program,'resolution')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,model.screen.byteLength,gl.DYNAMIC_DRAW)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW)
 gl.enable(gl.DEPTH_TEST)
 return {hardware:true,paint(w,h){
  gl.viewport(0,0,w,h)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(resolution,w,h)
  gl.bufferSubData(gl.ARRAY_BUFFER,0,model.screen)
  let first=-1,end=0
  for(const group of model.groups){
   if(group.visible){
    if(first<0)first=group.begin
    end=group.end
   }else if(first>=0){
    gl.drawElements(gl.TRIANGLES,end-first,gl.UNSIGNED_INT,first*4)
    first=-1
   }
  }
  if(first>=0)gl.drawElements(gl.TRIANGLES,end-first,gl.UNSIGNED_INT,first*4)
 }}
}
export function software(canvas,model){
 const ctx=canvas.getContext('2d')
 if(!ctx?.createImageData)throw Error('No drawing surface')
 let frame,depth
 return {hardware:false,paint(w,h){
  if(!frame||frame.width!==w||frame.height!==h){
   frame=ctx.createImageData(w,h);depth=new Float32Array(w*h)
  }
  rasterize(model,w,h,frame.data,depth)
  ctx.putImageData(frame,0,0)
 }}
}
