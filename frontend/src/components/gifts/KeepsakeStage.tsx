import { useEffect, useRef } from 'react'
import type { StageProps } from './GiftPreview'
import * as T from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { createPresent } from './GiftBox'
import { disposeKeepsake } from './giftSurfaces'
import { keepsake, productAngles } from './occasionModels'
import { type Occasion } from './catalogue'

const clamp = (x:number) => Math.min(1,Math.max(0,x))
const smooth = (x:number) => { const t=clamp(x); return t*t*(3-2*t) }


// Fit the actual mesh vertices once per selection. A sphere keeps the same
// scale through a full turn, even for a wide bracelet or a tall bouquet.
function frameGift(model:T.Group){
  model.updateMatrixWorld(true)
  const center=new T.Box3().setFromObject(model,true).getCenter(new T.Vector3())
  const point=new T.Vector3()
  let radiusSq=0
  model.traverse(part=>{
    if(!(part instanceof T.Mesh))return
    const positions=part.geometry.getAttribute('position')
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(part.matrixWorld)
      radiusSq=Math.max(radiusSq,point.distanceToSquared(center))
    }
  })
  model.position.sub(center)
  return 1.71/Math.sqrt(radiusSq)
}

// Yield between independent setup steps so the page can paint and respond
// to touch while the GPU prepares the environment and the product.
const afterPaint = () => new Promise<void>(resolve => requestAnimationFrame(() => setTimeout(resolve, 0)))

async function setup(canvas:HTMLCanvasElement, id:Occasion['id'], reduced:boolean, abort:AbortSignal, reveal:StageProps['reveal']) {
  await afterPaint()
  if(abort.aborted)return
  const compact = innerWidth < 900 || navigator.hardwareConcurrency < 6
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:!compact})
  if(!gl)return
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:!compact})
  renderer.shadowMap.enabled=!compact
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.setPixelRatio(Math.min(devicePixelRatio,compact ? 1 : 1.5))
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.79
  const scene=new T.Scene()
  await afterPaint()
  if(abort.aborted){renderer.dispose();return}
  const room=new RoomEnvironment()
  const generator=new T.PMREMGenerator(renderer)
  const studio=generator.fromScene(room,.025)
  generator.dispose()
  room.dispose()
  scene.environment=studio.texture
  scene.environmentIntensity=.45
  const camera=new T.OrthographicCamera(-3,3,2.6,-2.6,.1,50)
  camera.position.z=10
  const key=new T.DirectionalLight('#fff2de',1.42)
  key.position.set(-3,5,4)
  key.castShadow=true
  key.shadow.mapSize.set(512,512)
  Object.assign(key.shadow.camera,{left:-2.8,right:2.8,top:2.8,bottom:-2.8,near:.1,far:14})
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias=.006
  key.shadow.bias=-.00025
  key.shadow.radius=3
  const rim=new T.DirectionalLight('#ffce99',2.1)
  rim.position.set(3,4,-3)
  const light=new T.PointLight('#ffb954',0,4)
  light.position.set(0,-.4,.45)
  scene.add(key,rim,light)
  await afterPaint()
  if(abort.aborted){studio.dispose();renderer.dispose();return}
  const box=createPresent(scene,true,compact)
  box.parcel.traverse(part=>{
    if(part instanceof T.Mesh)part.castShadow=true
  })
  let visible=true, frame=0, last=performance.now()
  let compiling=true, disposed=false
  const face=new T.TextureLoader().load('/assets/gifts/base.webp',wake)
  face.colorSpace=T.SRGBColorSpace
  face.offset.set(.022,.038)
  face.repeat.set(.956,.49)
  const panel=new T.Mesh(new T.PlaneGeometry(2.67,1.575),new T.MeshPhysicalMaterial({map:face,roughness:.76,sheen:.32,sheenColor:0x5d1820}))
  panel.receiveShadow=true
  panel.position.set(0,-1.246,1.201)
  box.parcel.add(panel)
  box.accents.slice(0,3).forEach(a=>a.visible=false)
  const pivot=new T.Group()
  scene.add(pivot)
  await afterPaint()
  if(abort.aborted){face.dispose();box.dispose();studio.dispose();renderer.dispose();return}
  let model=keepsake(id,wake)
  let giftScale=frameGift(model)
  pivot.add(model)
  let target=reduced?1:reveal.get()
  let velocity=0
  let next=id, progress=target, closing=false, changing=false
  let yaw=0,pitch=0,angle=0,tilt=0,turn=0
  async function warmScene() {
    compiling=true
    pivot.visible=true
    await afterPaint()
    if(disposed)return
    try {
      await renderer.compileAsync(scene,camera)
    } catch {
      // Some drivers only support synchronous compilation on first draw.
    }
    if(disposed)return
    if(!canvas.dataset.ready && !closing)progress=target
    compiling=false
    last=performance.now()
    wake()
  }
  function wake(){
    if(visible && !compiling && !disposed && !frame && !gl!.isContextLost())frame=requestAnimationFrame(draw)
  }
  let slowFrames=0
  function draw(now:number){
    if (!visible) { frame=0; last=0; return }
    frame=0
    if(compact && last && now-last>24 && renderer.getPixelRatio()>.8){
      if(++slowFrames===6)renderer.setPixelRatio(.8)
    }
    // Only discard idle time. Slow frames during motion still advance the
    // spring, using the small integration steps below for stability.
    const dt=last ? Math.max(0,Math.min(.1,(now-last)/1000)) : 1/60
    last=now
    // Brake into the target and carry velocity through direction changes.
    // Small steps keep the same damping on slower screens and quick flicks.
    const goal=closing?0:target
    const speed=closing?1.35:changing?1/1.65:1.05
    const steps=Math.max(1,Math.ceil(dt*120))
    const h=dt/steps
    for(let i=0;i<steps;i++){
      const desired=Math.max(-speed,Math.min(speed,(goal-progress)*10))
      velocity+=(desired-velocity)*(1-Math.exp(-36*h))
      progress=clamp(progress+velocity*h)
    }
    if(reduced || (Math.abs(goal-progress)<.0005 && Math.abs(velocity)<.01)){
      velocity=0
      progress=goal
      if(closing){
        closing=false
        turn=yaw=pitch=angle=tilt=0
        if(next!==id){
          pivot.remove(model)
          disposeKeepsake(model)
          id=next
          model=keepsake(id,wake)
          giftScale=frameGift(model)
          pivot.add(model)
          void warmScene()
          return
        }
      }else changing=false
    }
    if(reduced)progress=1
    const follow=reduced?1:1-Math.exp(-dt*10)
    angle+=(turn+yaw-angle)*follow
    tilt+=(pitch-tilt)*follow
    const lift=smooth(progress/.43)
    const swing=smooth((progress-.14)/.48)
    // Let the lid clear the rim before the gift rises. The same path
    // in reverse seats the gift before the lid swings shut.
    const rise=clamp((progress-.32)/.68)
    const t=smooth(rise)
    const settle=smooth((rise-.06)/.94)
    box.pose(lift,0,0,0,0,0,0,0,canvas.height)
    box.parcel.rotation.set(.24+tilt*.1,-.22+yaw*.14,0)
    box.parcel.scale.setScalar(.91-.07*lift-.39*settle)
    box.parcel.position.y=.36-.64*lift-1.06*settle
    box.parcel.position.x=-.32*swing+.16*settle
    box.lid.position.set(1.87*swing,-.19+1.69*lift-2.43*swing,-.7*swing)
    box.lid.scale.setScalar(1-.18*swing)
    box.lid.rotation.set(.08*lift,.21*swing,-1.23*swing)
    box.burst.position.set(-.16,.72,-1.65)
    box.burst.scale.setScalar(lift*(1+.19*settle))
    box.burst.rotation.z=progress*.42
    box.glow.position.set(0,-.3,-1.5)
    light.intensity=lift*(.34+3*Math.sin(Math.PI*t))
    pivot.visible=rise>0
    pivot.position.x=-.32*swing+.16*settle
    pivot.position.y=-1.15+2.18*t-.36*settle
    const [az,el]=productAngles[id]
    pivot.rotation.set(el+tilt,angle-.92*(1-t)-az,0,(id==='proposal'||id==='anniversary'||id==='just-because')?'YXZ':'XYZ')
    pivot.scale.setScalar(.30*smooth(rise/.24)+(giftScale-.30)*t)
    renderer.render(scene,camera)
    if(!canvas.dataset.ready && !gl!.isContextLost()){
      canvas.dataset.ready='true'
    }
    if(closing || progress!==target || Math.abs(angle-turn-yaw)+Math.abs(tilt-pitch)>.001)wake()
    else last=0
  }
  function open(value:Occasion['id']){
    target=1
    changing=true
    next=value
    closing=true
    if(reduced)progress=0
    wake()
  }
  const size=new ResizeObserver(()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    renderer.setSize(w,h,false)
    camera.right=2.6*w/h
    camera.left=-camera.right
    camera.updateProjectionMatrix()
    wake()
  })
  size.observe(canvas)
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()})
  observer.observe(canvas)
  const events=new AbortController()
  const signal=events.signal
  let drag:{x:number; start:number; pointer:number}|undefined
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary || e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={x:e.clientX,start:turn+yaw,pointer:e.pointerId}
  },{signal})
  canvas.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return
    const rect=canvas.getBoundingClientRect()
    if(drag){
      yaw=0
      turn=drag.start+(e.clientX-drag.x)*Math.PI*2/rect.width
    }else if(e.pointerType==='mouse'&&!reduced){
      yaw=((e.clientX-rect.left)/rect.width-.5)*2.45
    }else return
    pitch=((e.clientY-rect.top)/rect.height-.5)*1.05
    wake()
  },{signal})
  canvas.addEventListener('lostpointercapture',e=>{
    if(drag?.pointer===e.pointerId)drag=undefined
    pitch=0
    wake()
  },{signal})
  canvas.addEventListener('pointerleave',()=>{
    if(!drag){yaw=pitch=0;wake()}
  },{signal})
  canvas.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'){
      e.preventDefault()
      turn=e.key==='Home'?0:turn+(e.key==='ArrowLeft'?-1:1)*Math.PI/6
      yaw=pitch=0
      wake()
    }
  },{signal})
  canvas.addEventListener('webglcontextlost',()=>{delete canvas.dataset.ready},{signal})
  canvas.addEventListener('webglcontextrestored',wake,{signal})
  const unsubscribe=reveal.on('change',value=>{
    if(reduced)return
    target=value
    changing=false
    wake()
  })
  void warmScene()
  return {open, dispose(){
    disposed=true
    visible=false
    delete canvas.dataset.ready
    unsubscribe()
    events.abort()
    size.disconnect()
    observer.disconnect()
    cancelAnimationFrame(frame)
    pivot.remove(model)
    disposeKeepsake(model)
    face.dispose()
    box.dispose()
    key.shadow.dispose()
    studio.dispose()
    renderer.dispose()
  }}
}

export default function KeepsakeStage({occasion,revision,reduced,reveal,onFailure}:StageProps){
  const canvas=useRef<HTMLCanvasElement>(null)
  const stage=useRef<Awaited<ReturnType<typeof setup>>>(undefined)
  const current=useRef(occasion.id)
  const previous=useRef(revision)
  useEffect(()=>{
    const node=canvas.current!
    const controller=new AbortController()
    const initial=current.current
    void setup(node,initial,reduced,controller.signal,reveal).then(instance=>{
      if(controller.signal.aborted){instance?.dispose();return}
      if(!instance){onFailure();return}
      stage.current=instance
      if(current.current!==initial)instance.open(current.current)
    }).catch(()=>{
      if(!controller.signal.aborted)onFailure()
    })
    return ()=>{
      controller.abort()
      stage.current?.dispose()
      stage.current=undefined
    }
  },[reduced,reveal,onFailure])
  useEffect(()=>{
    if(previous.current!==revision){
      current.current=occasion.id
      previous.current=revision
      stage.current?.open(occasion.id)
    }
  },[occasion.id,revision])
  return <canvas ref={canvas} tabIndex={0} aria-label={occasion.name+' in 3D. Scroll to unwrap. Drag or use left and right arrows to rotate. Home resets the view.'}/>
}
