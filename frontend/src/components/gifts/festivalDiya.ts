import * as T from 'three'
import { studio } from './proposalRing'

const {sin,cos,PI,exp}=Math
const V=T.Vector3
const around=<T,>(count:number,fn:(a:number,i:number)=>T)=>
  Array.from({length:count},(_,i)=>fn(2*PI*i/count,i))

// Coordinates match the 420px artwork and the supplied turned profile.
function bowl(a:number,t:number,offset=0){
  const lip=exp(-15*(1-sin(a+.11)))*t**6
  const r=49+81*Math.sqrt(1-(1-t)**1.68)+offset
  return new V(r*sin(a)+47*lip,-80+142*t+9*lip,r*cos(a))
}

type Sample=[T.Vector3,number?,number?,[number,number,number]?]
export function festivalDiya(repaint:()=>void,editable=false){
  const root=new T.Group(),model=new T.Group()
  root.name='festival'
  model.scale.setScalar(1/180)
  root.add(model)
  const env=editable?null:studio()
  function finish(name:string,options:T.MeshStandardMaterialParameters){
    return new T.MeshStandardMaterial({name,envMap:env,envMapIntensity:.45,toneMapped:false,...options})
  }
  const gold=finish('Polished gold',{color:16037210,metalness:1,roughness:.145,side:T.DoubleSide})
  const brass=finish('Brass',{color:14512918,metalness:.91,roughness:.26,side:T.DoubleSide})
  const garnet=finish('Garnet',{color:7733258,roughness:.19,metalness:.47})
  const relief=finish('Chased gold',{color:16037210,metalness:.76,roughness:.41,side:T.DoubleSide})
  function add(geo:T.BufferGeometry,material:T.Material,position=new V()){
    const part=new T.Mesh(geo,material)
    part.name=material.name
    part.position.copy(position)
    model.add(part)
    return part
  }
  function surface(name:string,mat:T.Material,w:number,h:number,sample:(u:number,v:number)=>Sample){
    const geo=new T.PlaneGeometry(1,1,w,h)
    const {position,uv}=geo.attributes
    const colors:number[]=[]
    for(let i=0;i<position.count;i++){
      const [p,x,y,color]=sample(i%(w+1)/w,Math.floor(i/(w+1))/h)
      position.setXYZ(i,p.x,p.y,p.z)
      if(x!==undefined && y!==undefined)uv.setXY(i,x/420,1-y/420)
      if(color)colors.push(...(editable ? color.map(c=>T.MathUtils.clamp(c,0,1)) : color))
    }
    if(colors.length)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    add(geo,mat).name=name
    return geo
  }
  const sphere=new T.SphereGeometry(1,18,12)
  function bead(p:T.Vector3,r:number,material=gold){
    const part=add(sphere,material,p)
    part.scale.setScalar(r)
    return part
  }
  function tube(points:T.Vector3[],radius:number,material=gold,closed=true){
    const path=new T.CatmullRomCurve3(points,closed)
    add(new T.TubeGeometry(path,Math.max(20,points.length),radius,8,closed),material)
  }

  // Keep a complete bowl visible during decoding. Displace its outer wall
  // along the radius once the original image is available.
  const panels=around(6,(angle,index)=>surface('Chased floral panel '+index,relief,132,114,(u,v)=>{
    const a=(u-.5)*PI/3,t=.056+.904*v,p=bowl(a,t)
    return [bowl(a+angle+.046,t),216+p.x,210-p.y*.962+p.z*.274]
  }))
  const image=new Image()
  image.src='/assets/gifts/festival-source.webp'
  let disposed=false
  relief.addEventListener('dispose',()=>{disposed=true})
  const ready=image.decode().then(()=>{
    if(disposed)return
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=420
    const ctx=canvas.getContext('2d')!
    ctx.drawImage(image,0,0)
    const pixels=ctx.getImageData(0,0,420,420).data
    panels.forEach((geo,index)=>{
      const {position,uv}=geo.attributes
      for(let i=0;i<position.count;i++){
        const x=Math.round(uv.getX(i)*420),y=Math.round((1-uv.getY(i))*420)
        const k=4*(y*420+x)
        const depth=3.8*(pixels[k]*.38+pixels[k+1]*.62)/255
        const a=(i%133/132-.5+index)*PI/3+.046
        position.setXYZ(i,position.getX(i)+depth*sin(a),position.getY(i),position.getZ(i)+depth*cos(a))
      }
      position.needsUpdate=true
      geo.computeVertexNormals()
      geo.computeBoundingSphere()
    })
    const texture=new T.CanvasTexture(canvas)
    texture.colorSpace=T.SRGBColorSpace
    relief.map=relief.emissiveMap=texture
    relief.color.set(0xffffff)
    relief.emissive.set(0xffffff)
    relief.emissiveIntensity=.44
    relief.needsUpdate=true
    repaint()
  })
  if(!editable)ready.catch(error=>console.warn('Diya artwork unavailable',error))
  surface('Inner brass',brass,180,42,(u,v)=>[bowl(2*PI*u,v,-10)])
  surface('Rolled lip',gold,180,8,(u,v)=>[bowl(2*PI*u,1,-11+14*v)])
  for(const [t,offset,r] of [[1,1,4],[.991,-10,2.8],[.951,2,2.6],[.07,1,3],[.033,1,3]]){
    tube(around(220,a=>bowl(a,t,offset)),r)
  }
  around(96,a=>bead(bowl(a,.995,2),4.39))
  around(116,a=>bead(bowl(a,1,-6),1.81))
  around(6,angle=>{
    const a=angle+.046
    for(const [t,r] of [[.58,8.3],[.789,6.1]]){
      bead(bowl(a,t,3),r,garnet)
      tube(around(40,b=>bowl(a+.0087*(r+2)*cos(b),t+(r+2)*sin(b)/156,4)),1.67)
    }
    around(8,b=>{
      tube(around(36,c=>{
        const x=21+10*cos(c),y=6*sin(c)*(1+.32*cos(c))
        return bowl(a+(x*cos(b)-y*sin(b))/114,.58+(x*sin(b)+y*cos(b))/157,3.8)
      }),1.25)
    })
    for(const sign of [-1,1]){
      tube(Array.from({length:45},(_,i)=>{
        const t=i/44
        return bowl(a+sign*(.12+.407*sin(t*1.76)),.9-.65*t,3.4)
      }),1.6,gold,false)
    }
  })
  const profile=[[0,-92],[48,-92],[55,-90],[59,-85],[78,-72],[68,-62],[0,-62]]
  add(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96),brass).name='Foot'
  around(52,a=>bead(new V(57*sin(a),-85,57*cos(a)),3.4))
  const oil=finish('Oil reservoir',{color:9320452,metalness:.8,roughness:.24,emissive:3213824})
  add(new T.CylinderGeometry(117,100,32,144),oil,new V(0,11,0))
  tube(around(150,a=>new V(116*sin(a),27,116*cos(a))),1.8,oil)
  const amber=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})
  surface('Amber oil',amber,160,70,(u,v)=>{
    const a=2*PI*u,r=v*115,x=r*sin(a),z=r*cos(a),glow=exp(-x*x/46)*exp(-r/55)
    const light=.15+.34*v**5+.324*exp(-(((x+79)/12)**2))+.28*exp(-(((x-88)/9)**2))+.19*exp(-(((r-22)/4)**2))
    return [new V(x,27.4+.1*sin(r*.3),z),undefined,undefined,[light+glow,.21*light+.43*glow,.009*light+.05*glow]]
  })
  const wick=finish('Cotton wick',{color:1509632,roughness:.9})
  tube([new V(0,26,0),new V(0,48,0),new V(-1,65,0),new V(1,73,0),new V(-2,79,0)],4.3,wick,false)
  bead(new V(0,29,0),11,brass).scale.set(14,6,13)
  const flame=editable ? new T.MeshBasicMaterial({name:'Luminous flame',vertexColors:true,side:T.DoubleSide,transparent:true,opacity:.91})
    : new T.ShaderMaterial({
      transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`varying vec3 n; varying float height;
        void main(){
          height=position.y;
          n=normalMatrix*normal;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`varying float height; varying vec3 n;
        void main(){
          float d=abs(normalize(n).z);
          float v=(height-48.)/144.;
          float f=smoothstep(.10,.75,d)*smoothstep(.14,.58,v)*(1.-smoothstep(.87,1.,v));
          gl_FragColor=vec4(mix(vec3(1.,.34+.38*d,.01),vec3(1.,1.,.94),f),smoothstep(.01,.31,v));
        }`
    })
  surface('Flame',flame,56,90,(u,v)=>{
    const r=22*sin(PI*v)**.63*(1.08-.64*v),a=u*2*PI,t=T.MathUtils.clamp((v-.18)*2.7,0,1)
    return [new V(r*sin(a)+4*v*v,48+144*v,r*cos(a)),undefined,undefined,[1,.12+.88*t,.006+.86*t**3]]
  })
  if(!editable){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=256
    const ctx=canvas.getContext('2d')!
    const glow=ctx.createRadialGradient(128,128,0,128,128,128)
    for(const [stop,alpha] of [[0,.75],[.28,.41],[.46,.13],[.74,.026],[1,0]]){
      glow.addColorStop(stop,'rgba(255,115,5,'+alpha+')')
    }
    ctx.fillStyle=glow
    ctx.fillRect(0,0,256,256)
    const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
    halo.scale.set(128,257,1)
    halo.position.set(0,122,0)
    model.add(halo)
    flame.addEventListener('dispose',()=>{halo.material.map?.dispose();halo.material.dispose()})
    const light=new T.PointLight(16749861,7100/180**2,230/180,2)
    light.position.y=85
    model.add(light)
  }
  const velvet=new T.MeshPhysicalMaterial({name:'Crimson velvet',envMap:env,envMapIntensity:.45,toneMapped:false,vertexColors:true,side:T.DoubleSide,roughness:.85,specularIntensity:.105})
  for(const layer of [0,1])around(layer?8:12,a=>{
    const angle=a+.13+layer*.44,length=190+6*sin(a*7)-layer*20
    surface('Velvet petal',velvet,42,40,(u,v)=>{
      const k=2*u-1,w=k*(layer?54:51)*sin(PI*v)**.46
      const r=41+(length-41)*v+4*sin(k*6+a)*v*sin(PI*v)
      const y=-103+layer*12+19*k*k*sin(v*PI)+12*sin(v*3+a*4)+10*sin(k*4+a)*v*sin(v*PI)+7*v**5+5*sin(3*a)+5*sin(1.35*PI*v)
      const c=(.029+.69*v**2.25)*(.65+.32*cos(k*3+a)+.055*sin(k*66+a)+.04*cos(k*112+v*9))
      return [new V(r*sin(angle)+w*cos(angle),y,r*cos(angle)-w*sin(angle)),undefined,undefined,[c,.0015*c,.034*c]]
    })
  })
  return {root,ready}
}
