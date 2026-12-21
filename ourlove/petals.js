// A small, double-sided botanical renderer shared by the animation, drag controls
// and the depth-buffered software fallback for devices without WebGL.
const {sin,cos,abs,max,min,PI,sqrt}=Math
const clamp=x=>max(0,min(1,x)),ease=x=>clamp(x)**2*(3-2*clamp(x))
const lerp=(a,b,t)=>a+(b-a)*t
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
    light*=.76+.27*ease((Math.hypot(data[i],data[i+1]*.84,data[i+2])-.84)/1.04)
   }
   for(let j=12;j<15;j++)data[i+j]*=light
  }
 }
 model.screen=new Float32Array(data.length/16*6)
 return model
}
// Each stalk has its own clock. Its bloom inherits the same tip position
// throughout growth. The base stays fixed while the young stalks branch out.
const starts=[0,.18,.51,.4,.21,.65,.32,.62,.87,.74,.08,.93]
export function project(model,w,h,size,cx,cy,seconds=duration,yaw=0,pitch=.163){
 const {data,groups,screen}=model
 const intro=seconds<duration
 const settle=ease((seconds-3.54)/1.245)
 const swing=(1-settle)*sin(seconds*1.47-.54)
 const turn=yaw+.142*swing
 const tilt=pitch-.104*(1-settle)
 const st=sin(tilt),ct=cos(tilt),ss=sin(turn),cc=cos(turn)
 const m0=cc,m2=ss,m3=ss*st,m4=ct,m5=-cc*st,m6=-ss*ct,m7=st,m8=cc*ct
 // Pull the camera back slightly on side views, especially when tilted.
 const angle=1-cos(yaw),tilted=abs(pitch-.163)
 const distance=1+.063*min(1,angle*2)+.134*tilted
 const unit=lerp(min(w*.193,h*.177),size*.218/distance,settle)
 const midX=lerp(.5*w,cx,settle),midY=lerp(.582*h,cy,settle)
 const root=-1.09
 const fan=sin(ease((seconds-.36)/3.78)*PI)
 const wrapGrowth=ease((seconds-3.39)/.915)
 model.ink=ease((seconds-1.8)/1.49)
 for(let k=0;k<groups.length;k++){
  const group=groups[k],{type,first,last,center,slot,seed}=group
  const [x0,y0,z0]=center
  const flower=slot!==undefined,head=type==='head',bow=type==='bow',wrap=type==='base'||bow
  const start=flower?starts[slot]:type==='spray'?.73+seed*1.53:.27+seed*1.36
  const growth=intro?ease((seconds-start+.246)/(flower?2.06:1.69)):1
  const bud=head?ease((growth-.19)/.755):1
  const bloom=head?clamp((seconds-1.84-start*.94)/(slot<2?1.75:1.31)):1
  const scale=wrap?(bow?ease((seconds-3.85)/.836):wrapGrowth):head?bud:growth
  group.visible=scale>.00035
  if(!group.visible)continue
  // Let the tips spread once they have emerged. Tendrils lag gently behind.
  const spread=growth*(.68+.32*growth)*(1+.103*fan)
  const sway=intro&&!wrap?.062*growth*sin(2.36*seconds+(flower?slot:k)*2.16)*fan:0
  const lift=flower?(.24+.18*cos(slot*2.47))*fan*growth:.03*growth*fan
  const hx=x0*spread+sway,hy=root+(y0-root)*growth+lift,hz=z0*spread
  const knotX=bow?-.087:0,knotZ=bow?.55:0
  const fresh=head?.53*(1-ease(bloom*1.85)):0
  for(let i=first*16,o=first*6;i<last*16;i+=16,o+=6){
   let x=data[i],y=data[i+1],z=data[i+2],nx=data[i+6],ny=data[i+7],nz=data[i+8]
   const material=data[i+15]|0
   if(bloom<1){
    const delay=(data[i+15]-material)*10
    const b=ease((bloom-delay)/(1-delay))
    x=lerp(data[i+3],x,b);y=lerp(data[i+4],y,b);z=lerp(data[i+5],z,b)
    nx=lerp(data[i+9],nx,b);ny=lerp(data[i+10],ny,b);nz=lerp(data[i+11],nz,b)
    const inv=1/(sqrt(nx*nx+ny*ny+nz*nz)||1)
    nx*=inv;ny*=inv;nz*=inv
   }
   if(intro){
    if(head){
     x=hx+(x-x0)*scale;y=hy+(y-y0)*scale;z=hz+(z-z0)*scale
    }else if(wrap){
     x=knotX+(x-knotX)*scale;y=root+(y-root)*scale;z=knotZ+(z-knotZ)*scale
    }else{
     const u=clamp((y-root)/(y0-root))
     const base=.18+.82*(1-(1-wrapGrowth)*(1-ease(u*2.87)))
     x=x*spread*base+sway*u
     y=root+(y-root)*growth+lift*u
     z*=spread*base
    }
   }
   screen[o]=midX+unit*(m0*x+m2*z)
   screen[o+1]=midY-unit*(m3*x+m4*y+m5*z)
   screen[o+2]=m6*x+m7*y+m8*z
   let ax=m0*nx+m2*nz,ay=m3*nx+m4*ny+m5*nz,az=m6*nx+m7*ny+m8*nz
   if(az<0){ax=-ax;ay=-ay;az=-az}
   const sun=-.445*ax+.725*ay+.525*az
   const lit=.822+.207*max(-.55,sun)+.045*az
   const half=max(0,-.257*ax+.415*ay+.873*az)
   const h2=half*half,h4=h2*h2,h8=h4*h4
   const shine=material===2?85*h8*h8+16*h4:material===1?14*h8+6*(1-az):6*h4
   // A soft shoulder keeps highlights on the ivory petals from washing out.
   const red=lerp(data[i+12],151,fresh)*(lit+.03)+shine,green=lerp(data[i+13],173,fresh)*lit+shine,blue=lerp(data[i+14],78,fresh)*(lit-.016+.032*az)+shine*.94
   screen[o+3]=red-.73*max(0,red-243)
   screen[o+4]=green-.71*max(0,green-238)
   screen[o+5]=blue-.72*max(0,blue-230)
  }
 }
}

// CPU z-buffer for browsers with hardware graphics disabled. Uses the same
// meshes, bloom poses and lighting, with a smaller drawing buffer while moving.
export function rasterize(model,w,h,buffer,depth){
 const {screen:v,indices:f,groups,uv}=model
 // The original watercolor is a shared texture atlas. The texture coordinates
 // are attached to each curved petal, including its closed and opening poses.
 const pigments=model.paint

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
   const tinted=pigments&&uv[i/2+2]!==0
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
     if(tinted){
      const u=c*uv[i/2]+a*uv[j/2]+b*uv[k/2],v1=c*uv[i/2+1]+a*uv[j/2+1]+b*uv[k/2+1]
      const idx=((u*pigments.width|0)+(v1*pigments.height|0)*pigments.width)*4,ink=pigments.data
      const satin=uv[i/2+2]<0
      const wt=model.ink*abs(uv[i/2+2]),light=.68+.32*buffer[px+1]/(satin?166:239)
      if(ink[idx+3]>140&&(satin?ink[idx+1]>ink[idx]-8&&ink[idx+2]<ink[idx+1]-14:ink[idx]>=ink[idx+1]-10&&ink[idx]>144)){
       for(let ch=0;ch<3;ch++)buffer[px+ch]=lerp(buffer[px+ch],ink[idx+ch]*light,wt)
      }
     }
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
  layout(location=2) in vec3 uv;
  out vec3 paper;
  uniform vec2 resolution;
  out vec3 shade;
  void main() {
   gl_Position=vec4(2.0*point.x/resolution.x-1.0, 1.0-2.0*point.y/resolution.y, -point.z*.12, 1.0);
   shade=tint/255.0;
   paper=uv;
  }`)
 compile(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  in vec3 shade;
  in vec3 paper;
  uniform sampler2D paint;
  uniform float opacity;
  out vec4 color;
  void main() {
   float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   vec3 pigment=shade;
   if(paper.z!=0.0){
    vec4 ink=texture(paint,paper.xy);
    bool satin=paper.z<0.0;
    bool matches=satin ? ink.g>ink.r-.032 && ink.b<ink.g-.055 : ink.r>=ink.g-.04 && ink.r>.565;
    if(ink.a>.55 && matches){
     float base=satin ? .65 : .937;
     pigment=mix(shade,ink.rgb*(.68+.32*shade.g/base),abs(paper.z)*opacity);
    }
   }
   color=vec4(pigment+(grain-.5)*.047,1.0);
  }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Flower shader unavailable')
 gl.useProgram(program)
 const resolution=gl.getUniformLocation(program,'resolution')
 const opacity=gl.getUniformLocation(program,'opacity')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,model.uv,gl.STATIC_DRAW)
 gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,3,gl.FLOAT,false,12,0)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
 let loaded=false
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,model.screen.byteLength,gl.DYNAMIC_DRAW)
 gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0)
 gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,model.indices,gl.STATIC_DRAW)
 gl.enable(gl.DEPTH_TEST)
 return {hardware:true,paint(w,h){
  if(!loaded&&model.paint){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,model.paint)
   gl.generateMipmap(gl.TEXTURE_2D)
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
   loaded=true
  }
  gl.viewport(0,0,w,h)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  gl.uniform2f(resolution,w,h)
  gl.uniform1f(opacity,model.ink)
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
