// Twelve independent JPEGs per request. Decode only the upcoming frames
// so a fast scroll never has to decompress a whole sheet to draw one frame.
export function splitFrames(bytes:ArrayBuffer) {
  const view = new DataView(bytes)
  const images:Blob[] = []
  for (let i=0; i<bytes.byteLength;) {
    const size=view.getUint32(i,true)
    i+=4
    if (images.length>=12 || size<4 || size>bytes.byteLength-i || view.getUint16(i)!==0xffd8)
      throw Error('Invalid train frame')
    images.push(new Blob([new Uint8Array(bytes,i,size)],{type:'image/jpeg'}))
    i+=size
  }
  if(images.length!==12)throw Error('Incomplete train sequence')
  return images
}

export function trainFrames(canvas: HTMLCanvasElement, fallback: () => void, onReady?: () => void) {
  const ctx=canvas.getContext('2d',{alpha:false})
  if (!ctx) { fallback(); return }
  const controller=new AbortController()
  const downloads=new Map<number,Promise<Blob[]>>()
  const cache=new Map<number,ImageBitmap>()
  const pending=new Set<number>()
  let current=-1, drawn=-1, direction=-1, disposed=false
  const needed=(n:number)=>!disposed && current>=0 && (n-current)*direction>=-3 && (n-current)*direction<=12
  function load(n:number) {
    let request=downloads.get(n)
    if (!request) {
      request=fetch('/studio/rail/f'+n+'.bin',{signal:controller.signal})
        .then(r=>{if(!r.ok)throw Error('Train frames unavailable');return r.arrayBuffer()}).then(splitFrames)
      downloads.set(n,request)
    }
    return request
  }
  async function prepare(n:number) {
    if(n<0 || n>93 || cache.has(n) || pending.has(n))return
    pending.add(n)
    try {
      const blob=(await load(Math.floor(n/12)))[n%12]
      if(!needed(n))return
      const bitmap=await createImageBitmap(blob)
      if(!needed(n))bitmap.close()
      else cache.set(n,bitmap)
    }catch{
      if(needed(n)){dispose();fallback()}
    }finally{pending.delete(n)}
  }
  function draw(progress:number) {
    if(disposed)return
    const frame=Math.max(0,Math.min(93,Math.floor(progress*120)))
    if(current!==frame) {
      const last=current
      if(last>=0)direction=frame>last?1:-1
      current=frame
      for(const [n,image] of cache){
        if(!needed(n)){image.close();cache.delete(n)}
      }
      for(let i=0;i<=12;i++)void prepare(frame+i*direction)
      for(let i=1;i<=3;i++)void prepare(frame-i*direction)
      const group=Math.floor(frame/12)
      if(last<0 || Math.floor(last/12)!==group){
        for(const i of [1,2,3,4,5,6,7,-1,-2,-3,-4,-5,-6,-7]){
          const next=group+i*direction
          if(next>=0 && next<8)void load(next).catch(()=>{})
        }
      }
    }
    if(drawn===frame)return
    // If decode finishes a frame late, use it rather than holding an old
    // frame indefinitely. Never walk backwards or overshoot the target.
    let next=frame
    while(!cache.has(next) && Math.abs(next-frame)<3)next-=direction
    if(next!==frame && (drawn<0 || (next-drawn)*direction<=0))return
    const image=cache.get(next)
    if(!image)return
    ctx!.drawImage(image,0,0)
    if(drawn<0){
      canvas.style.visibility='visible'
      onReady?.()
    }
    drawn=next
  }
  function release(){
    current=-1
    cache.forEach(image=>image.close())
    cache.clear()
  }
  function dispose(){
    disposed=true
    controller.abort()
    release()
    downloads.clear()
    canvas.style.visibility='hidden'
  }
  draw(.78)
  return {draw,dispose,release}
}
