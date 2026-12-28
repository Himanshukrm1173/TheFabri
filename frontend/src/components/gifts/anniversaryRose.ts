import * as T from 'three'
import { studio, stone } from './proposalRing'

const {sin,cos,PI}=Math
// Control points in the original 420 × 422 texture's pixel coordinates.
const outlines = [
  [[147,246],[106,190],[99,154],[111,144],[114,116],[129,83],[153,68],[182,49],[211,64],[226,91]],
  [[141,207],[147,150],[163,124],[177,91],[197,71],[230,51],[258,48],[286,62],[326,106]],
  [[214,104],[243,81],[278,70],[306,63],[334,91],[350,130],[371,176],[372,216]],
  [[309,101],[347,120],[372,138],[398,172],[395,213],[387,239],[370,263],[345,269],[308,285],[251,281],[199,267],[152,243]],
  [[149,190],[165,123],[192,99],[225,82],[258,82],[296,99],[327,147]],
  [[327,199],[354,172],[350,138],[336,108],[331,92],[354,99],[371,110],[377,136],[377,157],[360,192]],
  [[152,158],[173,193],[189,224],[227,251],[259,268],[308,263],[344,234],[364,194]],
  [[208,215],[229,207],[253,210],[280,211],[307,215],[333,218],[362,207],[378,184],[395,173]],
  [[231,248],[214,220],[190,191],[170,159],[167,128],[172,106],[192,85],[218,79],[236,85]],
  [[231,249],[205,229],[184,211],[163,181],[147,156],[156,132],[166,123]],
  [[221,139],[209,112],[226,88],[253,75],[279,76],[302,88],[323,109],[338,142],[336,175],[323,197]],
  [[268,174],[300,168],[323,146],[337,126],[348,144],[344,166],[328,193]],
  [[238,143],[230,119],[242,99],[258,92],[275,95],[297,110],[311,135],[308,153],[296,164]],
  [[246,142],[251,116],[270,106],[294,106],[312,119],[314,139],[305,157],[292,165]],
  [[242,141],[255,124],[276,121],[294,133],[301,149],[291,162],[267,165]],
  [[261,148],[254,134],[270,129],[285,135],[291,149],[282,155],[264,152]],
  [[233,119],[239,144],[254,159],[274,169],[299,167],[315,158]],
  [[322,201],[295,192],[269,176],[243,165],[219,151],[201,130],[194,109],[200,89],[222,81]],
]
const heights=[-12,-20,-13,4,15,13,44,55,49,56,33,41,37,44,47,51,56,60]
const point=(x:number,y:number,z:number)=>new T.Vector3(x-210,211-y,z)

async function applyArtwork(petal:T.MeshPhysicalMaterial,leaf:T.MeshStandardMaterial){
  const image=new Image()
  image.src='/assets/gifts/anniversary-source.webp'
  let disposed=false
  const cancel=()=>{disposed=true}
  petal.addEventListener('dispose',cancel)
  try {
    await image.decode()
    if(disposed)return
    for(const material of [petal,leaf]){
      const canvas=document.createElement('canvas')
      canvas.width=420
      canvas.height=422
      const ctx=canvas.getContext('2d')!
      ctx.drawImage(image,0,0)
      const pixels=ctx.getImageData(0,0,420,422)
      const data=pixels.data
      const red=material===petal
      for(let i=0;i<data.length;i+=4){
        const r=data[i],g=data[i+1],alpha=data[i+3]
        if(red ? r<g*2||g>67||alpha<150 : g<r*.96||alpha<160||g>155){
          data[i]=red?58:29
          data[i+1]=red?0:37
          data[i+2]=red?5:10
        }
        data[i+3]=255
      }
      ctx.putImageData(pixels,0,0)
      material.map=new T.CanvasTexture(canvas)
      material.map.colorSpace=T.SRGBColorSpace
      material.color.set(0xffffff)
      material.needsUpdate=true
    }
  }finally{
    petal.removeEventListener('dispose',cancel)
  }
}

export function anniversaryRose(repaint:()=>void,editable=false){
  const root=new T.Group()
  root.name='anniversary'
  const model=new T.Group()
  model.scale.setScalar(1/180)
  root.add(model)
  const gold=new T.MeshStandardMaterial({name:'Gold',color:16037210,metalness:1,roughness:.145})
  const petal=new T.MeshPhysicalMaterial({name:'Crimson velvet',color:0x830817,side:T.DoubleSide,roughness:.92,specularIntensity:.035,vertexColors:true})
  const leaf=new T.MeshStandardMaterial({name:'Leaves',color:0x32401b,side:T.DoubleSide,roughness:.63,vertexColors:true})
  const sepal=new T.MeshStandardMaterial({name:'Sepals',side:T.DoubleSide,color:2438153,roughness:.65,vertexColors:true})
  const base=new T.MeshStandardMaterial({name:'Calyx',color:1648902,roughness:.8})
  if(!editable){
    const environment=studio()
    for(const material of [gold,petal,leaf,sepal,base]){
      material.envMap=environment
      material.envMapIntensity=.45
      material.toneMapped=false
    }
  }
  function surface(name:string,material:T.Material,w:number,h:number,shape:(u:number,v:number)=>number[]){
    const geo=new T.PlaneGeometry(1,1,w,h)
    const {position,uv}=geo.attributes
    const colors=[]
    for(let i=0;i<position.count;i++){
      const [x,y,z,value]=shape(i%(w+1)/w,Math.floor(i/(w+1))/h)
      position.setXYZ(i,x-210,211-y,z)
      uv.setXY(i,x/420,1-y/422)
      colors.push(value,value,value)
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.computeVertexNormals()
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    model.add(mesh)
    return geo.attributes
  }
  const bloom=surface('Inner bloom',petal,160,72,(u,v)=>{
    const a=u*2*PI,b=v*PI,r=sin(b)*(1+.044*sin(7*a+4*b)+.012*cos(17*a))
    return [250+137*cos(a)*r,172+110*sin(a)*r,-33+75*cos(b)+4*sin(8*a)*r,.91]
  })
  for(let i=0;i<bloom.uv.count;i++){
    const v=Math.floor(i/161)/72
    if(v<=.5)continue
    const t=(v-.5)*2,a=i%161/160*2*PI+.6*t,r=.98-.28*t+.026*sin(9*a),shade=.91-.82*t
    bloom.uv.setXY(i,(250+134*cos(a)*r)/420,1-(170+101*sin(a)*r)/422)
    bloom.color.setXYZ(i,shade,shade,shade)
  }
  const sphere=new T.SphereGeometry(1,18,12)
  const calyx=new T.Mesh(sphere,base)
  calyx.position.copy(point(244,195,-109))
  calyx.scale.set(28,25,12)
  model.add(calyx)
  for(let i=0;i<7;i++){
    surface('Sepal',sepal,28,22,(u,v)=>{
      const w=(v-.5)*42*sin(PI*u)**.6,a=i*2*PI/7+.17*sin(PI*u)
      return [244+119*u*cos(a)-w*sin(a),195+99*u*sin(a)+w*cos(a)-17*u,-114+49*u*u-8*sin(v*PI),.5+v*.5]
    })
  }
  outlines.forEach((points,i)=>{
    const edge=new T.CatmullRomCurve3(points.map(([x,y])=>new T.Vector3(x,y,0)))
    surface('Petal '+(i+1),petal,106,36,(u,v)=>{
      const {x,y}=edge.getPointAt(u)
      const arch=sin(PI*u),height=heights[i]+(i<10?29:10)*arch
      const r=1-.94*(v*.67+.33*v*v)+.027*sin(v*PI*3)*arch
      const curl=(i<10?19:5)*v*(1-v)
      return [251+(x-251)*r+curl*sin(i),168+(y-168)*r+curl*cos(i),
        height-(height+111)*v+12*arch*sin(2*PI*v)+1.2*sin(21*u+i),.68+.32*(1-v)**2]
    })
  })
  for(const [x,y,cx,cy,endX,endY] of [[17,165,83,175,184,272],[17,324,69,241,190,273],[400,343,370,268,295,261]]){
    surface('Leaf',leaf,84,36,(u,v)=>{
      const w=(v*2-1)*sin(u*PI)**.85*(1+.019*cos(u*155))
      return [(1-u)**2*x+2*(1-u)*u*cx+u*u*endX+.24*(endY-y)*w,
        (1-u)**2*y+2*(1-u)*u*cy+u*u*endY-33*w*(x>300?-1:1),
        -74+39*sin(u*PI)-14*Math.abs(w)+2*sin(u*22+w*3),1]
    })
  }
  const diamond=stone(false,editable)
  function band(x:number,y:number,z:number,pitch:number,roll:number,r:number,h:number,pave:boolean){
    const group=new T.Group()
    group.name=pave?'Diamond wedding band':'Polished wedding band'
    const profile=pave?
      [[r-10,-h+1],[r-9,-h],[r-2,-h],[r,-h+1],[r,h-1],[r-2,h],[r-9,h],[r-10,h-1],[r-10,-h+1]]:
      [[r-13,-h+3],[r-12,-h+1],[r-9,-h],[r-5,-h+1],[r-2,-h+4],[r,-3],[r,2],[r-2,h-4],[r-6,h-1],[r-10,h],[r-13,h-2],[r-13,-h+3]]
    group.add(new T.Mesh(new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),192),gold))
    const rim=new T.TorusGeometry(r-1.2,1.25,12,160)
    for(const sign of [-1,1]){
      const rail=new T.Mesh(rim,gold)
      rail.position.y=sign*(h-1)
      rail.rotation.x=PI/2
      group.add(rail)
    }
    if(pave)for(let i=0;i<26;i++){
      const a=i*2*PI/26,b=a+PI/26
      const gem=diamond(new T.Vector3((r-.6)*cos(a),0,(r-.6)*sin(a)),8.8)
      gem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(cos(a),0,sin(a)))
      gem.rotateY(i*1.7)
      group.add(gem)
      for(const sign of [-1,1]){
        const bead=new T.Mesh(sphere,gold)
        bead.position.set(r*cos(b),6*sign,r*sin(b))
        bead.scale.setScalar(1.64)
        group.add(bead)
      }
    }
    group.rotation.set(pitch,0,roll,'ZXY')
    group.position.copy(point(x,y,z))
    model.add(group)
  }
  band(171,331,79,.377,.122,93,19,false)
  band(271,310,119,.319,-.624,85,11,true)
  const ready=applyArtwork(petal,leaf)
  if(!editable)ready.then(repaint).catch(error=>console.warn('Anniversary artwork unavailable',error))
  return {root,ready}
}
