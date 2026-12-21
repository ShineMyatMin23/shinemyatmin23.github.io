// Find the TIFF header inside JPEG APP1 or HEIF Exif data. Ignore incomplete fields.
export function metadata(buffer){
 const view=new DataView(buffer), bytes=new Uint8Array(buffer)
 const out={}
 for(let start=0;start<bytes.length-8;start++){
  const le=bytes[start]===73
  if(!(le||bytes[start]===77)||bytes[start+1]!==bytes[start]||view.getUint16(start+2,le)!==42)continue
  try{
   const u16=n=>view.getUint16(start+n,le),u32=n=>view.getUint32(start+n,le)
   function directory(n){
    const obj={},count=u16(n)
    if(count>512)throw Error()
    for(let i=0;i<count;i++){const p=n+2+12*i;obj[u16(p)]=p+8}
    return obj
   }
   const first=directory(u32(4))
   if(first[34665]){
    const exif=directory(u32(first[34665]))
    if(exif[36867]){
     const pos=start+u32(exif[36867])
     const date=String.fromCharCode(...bytes.slice(pos,pos+10))
     if(/^\d{4}:\d\d:\d\d$/.test(date))out.date=date.replaceAll(':','-')
    }
   }
   if(first[34853]){
    const gps=directory(u32(first[34853]))
    const coordinate=k=>{
     if(!gps[k]||!gps[k-1])return NaN
     const off=u32(gps[k]),rat=n=>u32(off+n)/u32(off+n+4)
     return (rat(0)+rat(8)/60+rat(16)/3600)*('SW'.includes(String.fromCharCode(bytes[start+gps[k-1]]))?-1:1)
    }
    const lat=coordinate(2),lon=coordinate(4)
    if(Math.abs(lat)<=90&&Math.abs(lon)<=180)out.gps=[lat,lon]
   }
   if(out.gps)break
  }catch{}
 }
 return out
}
export function dataURL(file){
 return new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result)
  reader.onerror=()=>reject(Error('Unable to read the file.'))
  reader.readAsDataURL(file)
 })
}
export async function photo(file){
 if(file.size>40000000)throw Error('Choose a photo under 40 MB.')
 const meta=metadata(await file.arrayBuffer())
 const img=new Image(),src=URL.createObjectURL(file)
 try{
  img.src=src
  await img.decode()
  const ratio=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight))
  const canvas=document.createElement('canvas')
  canvas.width=img.naturalWidth*ratio;canvas.height=img.naturalHeight*ratio
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
  return {...meta,media:canvas.toDataURL('image/jpeg',.88)}
 }catch{throw Error('This browser cannot read that photo. Try a JPEG, or open the original on your iPhone in Safari.')}
 finally{URL.revokeObjectURL(src)}
}
export function musicLink(s){
 try{const a=new URL(s);return a.protocol==='https:'&&!a.username&&!a.password?a:null}catch{return null}
}
export function embed(link){
 const u=musicLink(link)
 if(!u)return ''
 const host=u.hostname.replace(/^www\./,'')
 const youtube=['youtube.com','music.youtube.com','m.youtube.com','youtube-nocookie.com'].includes(host)
 const id=host==='youtu.be'?u.pathname.split('/')[1]:youtube?
  (u.searchParams.get('v')||u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]{11})\/?$/)?.[1]):''
 if(/^[\w-]{11}$/.test(id||''))return 'https://www.youtube-nocookie.com/embed/'+id
 if(youtube&&u.pathname==='/playlist'&&/^[\w-]{10,100}$/.test(u.searchParams.get('list')||''))
  return 'https://www.youtube-nocookie.com/embed/videoseries?list='+u.searchParams.get('list')
 const track=u.pathname.match(/^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|playlist|album)\/([a-zA-Z0-9]+)\/?$/)
 if(host==='open.spotify.com'&&track)return 'https://open.spotify.com/embed/'+track[1]+'/'+track[2]
 return ''
}
