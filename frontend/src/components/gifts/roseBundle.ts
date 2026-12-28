import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { studio } from './proposalRing'

const {sin,cos,PI}=Math
const V=T.Vector3
const tau=2*PI
function around(count:number,fn:(angle:number)=>void){
  for(let i=0;i<count;i++)fn(tau*i/count)
}

// Preserve the embed's sample order: each vertex consumes part of the seed.
export function roseBundle(editable=false){
  const root=new T.Group(),model=new T.Group()
  root.name='just-because'
  model.scale.setScalar(1/180)
  root.add(model)
  let seed=198
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const environment=editable?null:studio()
  function finish(name:string,color:number,roughness=.7,metalness=0,specularIntensity=.2){
    return new T.MeshPhysicalMaterial({name,color,roughness,metalness,specularIntensity,
      side:T.DoubleSide,vertexColors:true,envMap:environment,envMapIntensity:.43,toneMapped:false})
  }
  const velvet=finish('Crimson velvet',14747917,.78,0,.018)
  const stems=finish('Stems',3885076),leaves=finish('Leaves',4940825,.56)
  const flowers=finish('Gypsophila',16772560),pollen=finish('Pollen',16760131)
  const paper=finish('Ivory paper',16503970,.64)
  const satin=finish('Satin',15967551,.32,.66),hem=finish('Hem',16761185,.29,.75)
  const parts=new Map<T.Material,T.BufferGeometry[]>()
  function collect(mat:T.Material,geo:T.BufferGeometry,colors?:Float32Array){
    geo.setAttribute('color',new T.BufferAttribute(colors??new Float32Array(geo.attributes.position.count*3).fill(1),3))
    if(!parts.has(mat))parts.set(mat,[])
    parts.get(mat)!.push(geo)
  }
  function sheet(mat:T.Material,w:number,h:number,sample:(u:number,v:number)=>[T.Vector3,number?]){
    const geo=new T.PlaneGeometry(1,1,w,h)
    const pos=geo.attributes.position
    const colors=new Float32Array(pos.count*3)
    for(let i=0;i<pos.count;i++){
      const [p,value=1]=sample(i%(w+1)/w,Math.floor(i/(w+1))/h)
      pos.setXYZ(i,p.x,p.y,p.z)
      colors.fill(editable ? T.MathUtils.clamp(value,0,1) : value,i*3,i*3+3)
    }
    geo.computeVertexNormals()
    collect(mat,geo,colors)
  }
  function tube(mat:T.Material,r:number,points:T.Vector3[],segments=16){
    collect(mat,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,6))
  }
  const sphere=new T.SphereGeometry(1,10,8)
  function oval(mat:T.Material,p:T.Vector3,x:number,y=x,z=x){
    collect(mat,sphere.clone().scale(x,y,z).translate(p.x,p.y,p.z))
  }
  const tie=new V(0,-70,0)
  function leaf(base:T.Vector3,tip:T.Vector3,width:number,angle:number){
    const axis=tip.clone().sub(base)
    const across=new V(cos(angle),.23,sin(angle)).cross(axis).normalize()
    const up=axis.clone().cross(across).normalize()
    const point=(k:number,t:number)=>base.clone().addScaledVector(axis,t)
      .addScaledVector(across,k*width*sin(PI*t)**.8*(1+.035*sin(90*t)))
      .addScaledVector(up,width*sin(t*PI)*(.64-.43*Math.abs(k)))
    sheet(leaves,12,32,(u,v)=>[point(2*u-1,v),(.4+.5*v+.13*sin(42*v-3*Math.abs(u-.5)))*(.65+.35*sin(PI*u))])
    tube(stems,.55,[point(0,0),point(0,.35),point(0,.65),point(0,.98)])
  }
  function rose(x:number,y:number,z:number,size:number,yaw:number,pitch:number,phase:number){
    const center=new V(x,y,z),axis=new V(yaw,pitch*1.24,1).normalize()
    const right=new V(0,1,0).cross(axis).normalize(),up=axis.clone().cross(right)
    const point=(a:number,b:number,c:number)=>center.clone().addScaledVector(right,a*size)
      .addScaledVector(up,b*size).addScaledVector(axis,c*size)
    const base=point(0,0,-.81)
    tube(stems,2.2,[new V(x*.16,-155,z*.1),new V(x*.1,-70,z*.09),base.clone().lerp(tie,.38),base,base.clone().lerp(center,.38)])
    around(6,a=>leaf(base,point(.56*cos(a),.56*sin(a),-.52),7,a))
    oval(leaves,base,7)
    for(let i=0;i<31;i++){
      const t=(i+.32)/31,angle=phase+i*2.399+.14*random()
      const ripple=.055*random(),height=.48+.18*sin(t*3.5)-.53*t**3+.08*random()
      sheet(velvet,26,16,(u,v)=>{
        const k=2*u-1,a=angle+k*(1.54-.76*t),arch=1-k*k
        const r=.002+(.055+t*.86)*sin(v*1.82)**.81+.11*t*sin(v*PI)+(.02+.16*t)*v**6*arch+.063*k*v+.025*sin(k*6+i)*v**4
        const h=-.8+(height+.14*arch-.22*k*k+ripple*sin(k*7+i)+.065*k+.013*sin(17*k+i))*v-.09*arch*v**9
        const value=(.076+1.23*v**3.5)*(.59+.48*arch+.055*sin(33*u+i)+.055*random())*(.91+.29*t)
        return [point(r*cos(a),r*sin(a),h),value]
      })
    }
  }
  rose(-29,128,-14,46,-.24,1.02,.3)
  rose(68,109,-4,43,.58,.93,1.1)
  rose(-80,65,21,46,-.7,.55,2)
  rose(81,40,32,40,.77,.54,1)
  rose(13,78,66,49,.14,.54,2.9)
  around(24,a=>{
    const x=114*sin(a),z=52*cos(a),base=new V(.75*x,30-27*cos(a),.71*z)
    tube(stems,1.3,[tie,base.clone().lerp(tie,.36),base])
    leaf(base,new V(x+12*sin(5*a),80-59*cos(a)+20*random(),z),10+7*random(),a+1.1)
  })
  for(const [x,y,z] of [[-15,185,-55],[10,194,-43],[-115,140,-22],[141,95,4],[-107,38,45],[122,57,55],[-27,22,68],[34,21,64],[119,93,-34]]){
    const tip=new V(x,y,z),base=tip.clone().multiplyScalar(.72)
    tube(stems,1,[tie,base.clone().lerp(tie,.4),base])
    leaf(base,tip,10,1.67)
  }
  for(const [x,y,z,r] of [[-103,87,29,32],[63,144,24,32],[114,65,27,28],[-18,29,86,38],[-89,118,-55,19]]){
    const base=new V(x*.64,y-54,z*.76)
    tube(stems,1.1,[tie,base.clone().lerp(tie,.44),base])
    around(8,a=>{
      const branch=new V(x+r*.55*sin(a),y-18+r*.46*cos(a),z+8*sin(a*3))
      tube(stems,.62,[base,base.clone().lerp(branch,.57),branch])
      around(4,b=>{
        const tip=branch.clone().add(new V(14*cos(b)+5*random(),13+10*sin(b)+5*random(),11*random()))
        tube(stems,.39,[branch,branch.clone().lerp(tip,.45),tip],7)
        const size=1.4+random()
        around(5,c=>oval(flowers,tip.clone().add(new V(size*cos(c),size*sin(c),random())),size,size*.89,size*.79))
        oval(pollen,tip.clone().add(new V(0,0,1.6)),size*.55)
      })
    })
  }
  function wrap(a:number,v:number,width:number,lift:number){
    const h=127-83*cos(a)+lift
    const r=26+v*(121+width+3*sin(9*a)+4*cos(5*a))+(2+v*2)*sin(13*a+v*2)
    return new V(r*sin(a),-70+v*h,r*cos(a)*(1.04-.15*v))
  }
  sheet(paper,192,34,(u,v)=>[wrap(tau*u,v,-3,-3),.52+.27*v])
  around(12,a=>{
    const lift=9+12*random()
    sheet(paper,38,30,(u,v)=>{
      const b=a+.68*(u-.5)+.18*(1-v)
      const p=wrap(b,v,10+9*(u-.5),lift+21*(u-.5)-6*cos(5*u))
      p.addScaledVector(new V(sin(b),0,cos(b)),(2+8*v)*sin(tau*u+.5*v)+3*v**7)
      return [p,(.43+.6*v)*(.62+.38*sin(u*PI))]
    })
  })
  sheet(paper,144,32,(u,v)=>{
    const a=tau*u,r=24+29*v+(3+4*v)*sin(10*a+.8*v)
    return [new V(r*sin(a),-69-103*v+v*3*cos(5*a),r*cos(a)),.55+.38*v]
  })
  sheet(satin,120,14,(u,v)=>{
    const a=tau*u,r=33+2*sin(v*PI)
    return [new V(r*sin(a),-81+23*v,r*cos(a)),.72+.23*sin(v*PI)]
  })
  for(const sign of [-1,1]){
    function loop(u:number,v:number){
      const a=tau*u,t=sin(a/2),k=2*v-1
      return new V(sign*(6+74*t**.74+4*k*t),-70-6*t+k*(5+18*t)+4*sin(a),42+25*sin(a)+8*sin(7*v+t*3)+4*k*t)
    }
    function tail(u:number,v:number){
      const k=2*v-1
      return new V(sign*(5+64*u+k*(9+16*u)),-72-u*(102-12*k-12*(1-Math.abs(k))),44+22*u+7*sin(6*u)+6*sin(v*4+u*2))
    }
    for(const path of [loop,tail]){
      sheet(satin,64,24,(u,v)=>[path(u,v),.67+.29*sin(PI*v)])
      for(const edge of [0,1])tube(hem,.52,Array.from({length:41},(_,i)=>path(i/40,edge)),50)
    }
  }
  sheet(satin,56,20,(u,v)=>{
    const a=tau*u,r=11+1.3*sin(20*v)
    return [new V(20*v-10,-70+r*sin(a),45+17*cos(a))]
  })

  // Batch by finish for the live view. Keep rose petals and folds selectable in GLB.
  for(const [material,geometries] of parts){
    const separate=editable && [velvet,paper,satin].some(m=>m===material)
    const meshes=separate?geometries:[mergeGeometries(geometries)]
    meshes.forEach((geo,i)=>{
      const mesh=new T.Mesh(geo,material)
      mesh.name=separate?material.name+' '+(i+1):material.name
      mesh.castShadow=mesh.receiveShadow=true
      model.add(mesh)
    })
  }
  return root
}
