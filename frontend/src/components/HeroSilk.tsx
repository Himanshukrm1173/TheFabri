import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { animateWhileVisible } from '../utils/visibleAnimation'
import { useStudioMotion } from '../utils/motion'
import { weave } from '../utils/weave'
import { Silk } from './Silk'

const vertexShader = `
  varying vec2 tex;
  varying vec3 n, pos;
  void main() {
    tex = uv;
    pos = position;
    n = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`
const fragmentShader = `
  varying vec2 tex;
  varying vec3 n, pos;
  uniform float time;
  void main() {
    vec3 normal = normalize(n);
    if(normal.z<0.) normal=-normal;
    vec3 view = normalize(vec3(0.,0.,6.)-pos);
    vec3 light = normalize(vec3(sin(time*.55)*3.-pos.x,1.8,1.2));
    vec3 tangent = normalize(cross(normal, vec3(0.,1.,.04)));
    vec3 halfVector = normalize(view+light);
    float silk = pow(max(0.,1.-pow(abs(dot(halfVector,tangent)),2.)),18.);
    float fresnel = pow(1.-abs(dot(normal,view)),3.);
    float edge = smoothstep(.462,.5,abs(tex.y-.5));
    float strands = .5+.5*cos(6.28318*tex.y*24.);
    float weft = .5+.5*sin(tex.x*1350.+tex.y*11.);
    float lightness = max(.0,dot(normal,light));
    float sheen = silk*(.12+.88*lightness);
    vec3 ink = mix(vec3(.22,.006,.054),vec3(.94,.06,.16),lightness);
    ink *= (.65+.3*strands+.05*weft);
    ink += vec3(.93,.43,.25)*(sheen*.63+fresnel*.25+edge*.6);
    float alpha = smoothstep(.0,.1,min(tex.x,1.-tex.x));
    gl_FragColor = vec4(ink,alpha*(.43+.32*strands+.25*edge));
  }
`

export function HeroSilk() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [fallback,setFallback] = useState(false)
  const reduced = useStudioMotion()
  useEffect(() => {
    const node = canvas.current
    const hero = node?.closest('section')
    if (!node || !hero || reduced || fallback) return
    const context = node.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
    if (!context) { setFallback(true); return }
    const renderer = new THREE.WebGLRenderer({canvas:node, context,alpha:true})
    const mobile = innerWidth < 760
    const columns = mobile ? 52 : 100, rows = mobile ? 6 : 10
    const cloth = weave(columns,rows)
    const geometry = new THREE.PlaneGeometry(10,1,columns,rows)
    const attr = new THREE.BufferAttribute(cloth.points,3).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute('position',attr)
    const uniforms = { time:{value:0} }
    const material = new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms,
      side:THREE.DoubleSide,transparent:true,forceSinglePass:true})
    const mesh = new THREE.Mesh(geometry,material)
    mesh.frustumCulled = false
    const scene = new THREE.Scene()
    scene.add(mesh)
    const camera = new THREE.OrthographicCamera(-5,5,.86,-.86,.1,12)
    camera.position.z = 6
    let last = 0, accumulator = 0, prevY = scrollY, speed = 0, px = .5, lift = 0
    let slow = 0, scale = Math.min(devicePixelRatio,1.5)
    const resize = () => renderer.setSize(Math.max(1,node.clientWidth*scale),Math.max(1,node.clientHeight*scale),false)
    const observer = new ResizeObserver(resize)
    observer.observe(node)
    const move = (event: PointerEvent) => {
      const box = node.getBoundingClientRect()
      if (!box.height || !box.width) return
      px = (event.clientX-box.left)/box.width
      lift = Math.max(-.3,Math.min(.3,(.5-(event.clientY-box.top)/box.height)*.48))
    }
    const reset = () => { lift = 0 }
    const lost = () => setFallback(true)
    node.addEventListener('webglcontextlost',lost)
    hero.addEventListener('pointermove',move,{passive:true})
    hero.addEventListener('pointerleave',reset)
    hero.addEventListener('pointercancel',reset)
    hero.addEventListener('pointerup',reset)
    for(let i=0;i<15;i++) cloth.step(.5,0,0,0)
    const stop = animateWhileVisible(node, now => {
      const delta = now-last
      if (delta < (slow > 20 ? 31 : 15)) return
      last = now
      if (delta>36 && delta<200) slow++
      else slow = Math.max(0,slow-1)
      if (slow>20 && scale>.85) { scale=.85; resize() }
      accumulator += Math.min(delta,50)
      speed += (Math.max(-1,Math.min(1,(scrollY-prevY)/50))-speed)*.17
      prevY = scrollY
      while (accumulator >= 1000/60) {
        cloth.step(px,lift,speed,scrollY*.003)
        accumulator -= 1000/60
      }
      attr.needsUpdate = true
      geometry.computeVertexNormals()
      uniforms.time.value += Math.min(delta,50)*.001
      renderer.render(scene,camera)
    })
    return () => {
      stop()
      observer.disconnect()
      hero.removeEventListener('pointermove',move)
      hero.removeEventListener('pointerleave',reset)
      hero.removeEventListener('pointercancel',reset)
      hero.removeEventListener('pointerup',reset)
      node.removeEventListener('webglcontextlost',lost)
      material.dispose()
      geometry.dispose()
      renderer.dispose()
    }
  },[fallback,reduced])
  return reduced || fallback ? <Silk hero /> :
    <canvas ref={canvas} aria-hidden="true" className="silk silk-hero woven-cloth" />
}
