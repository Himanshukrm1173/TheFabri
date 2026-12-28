import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const {cos,sin,PI}=Math
const V=T.Vector3
const around=<T,>(count:number,build:(angle:number,index:number)=>T)=>
  Array.from({length:count},(_,i)=>build(i*2*PI/count,i))

// The supplied equirectangular studio belongs to the gold alone on the gift stage.
export function studio(){
  const pixels=new Float32Array(1024*512*4)
  const lights=[
    [.13,.53,.043,.32,3],[.33,.66,.092,.25,1.8],[.48,.5,.012,.39,6],
    [.63,.48,.06,.26,2],[.79,.65,.022,.27,5],[.93,.4,.02,.18,3],
    [.5,.89,.47,.043,3],[.5,.21,.49,.055,1.1]
  ]
  for(let i=0;i<pixels.length/4;i++){
    const x=i%1024/1024,y=Math.floor(i/1024)/512
    let value=.016+.26*y+.1*cos(18*x)
    for(const [u,v,w,h,power] of lights)value+=power*Math.exp(-(((x-u)/w)**8+((y-v)/h)**8))
    pixels.set([value,value*.985,value*.96,1],i*4)
  }
  const map=new T.DataTexture(pixels,1024,512,T.RGBAFormat,T.FloatType)
  map.mapping=T.EquirectangularReflectionMapping
  map.needsUpdate=true
  return map
}

function band(){
  const vertices:number[]=[],indices:number[]=[]
  around(192,(a,i)=>around(32,(b,j)=>{
    const radius=9.3+.84*Math.sign(cos(b))*Math.abs(cos(b))**.72
    vertices.push(radius*sin(a),radius*cos(a),1.29*Math.sign(sin(b))*Math.abs(sin(b))**.72)
    const k=i*32+j,next=i*32+(j+1)%32
    indices.push(k,next,(k+32)%6144,next,(next+32)%6144,(k+32)%6144)
  }))
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function stone(ruby:boolean,editable:boolean){
  const count=ruby?16:12,vertices:number[]=[],planes:T.Vector4[]=[]
  function facet(a:T.Vector3,b:T.Vector3,c:T.Vector3){
    const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
    if(normal.dot(a)<0){normal.negate();[b,c]=[c,b]}
    vertices.push(...a,...b,...c)
    if(!planes.some(p=>p.x*normal.x+p.y*normal.y+p.z*normal.z>.99999)){
      planes.push(new T.Vector4(normal.x,normal.y,normal.z,normal.dot(a)))
    }
  }
  const tiers=[[.002,-.87,0],[.72,-.31,.5],[1,-.022,0],[1,.022,0],[.83,.205,.5],[.55,.325,0]]
    .map(([r,y,shift])=>around(count,a=>new V(r*cos(a+2*PI*shift/count),y,r*sin(a+2*PI*shift/count))))
  for(let i=0;i<count;i++){
    const j=(i+1)%count
    facet(tiers[5][i],tiers[5][j],new V(0,.325,0))
    facet(tiers[0][i],tiers[0][j],new V(0,-.87,0))
    for(let k=0;k<5;k++){
      const a=tiers[k],b=tiers[k+1]
      if(k===0||k===3){facet(a[i],a[j],b[i]);facet(b[i],b[j],a[j])}
      else{facet(a[i],a[j],b[j]);facet(b[i],b[j],a[i])}
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.computeVertexNormals()
  // GLB cannot store a custom GLSL shader. Keep the same facets and optical indices.
  const material=editable ? new T.MeshPhysicalMaterial({
    color:ruby?0xad001b:0xfffafa,ior:ruby?1.77:2.417,roughness:.05,transmission:ruby?.68:.46
  }) : new T.ShaderMaterial({
    uniforms:{planes:{value:planes}},
    vertexShader:`
varying vec3 pt,N; varying mat3 M;
void main(){pt=position;N=normal;M=mat3(modelViewMatrix);gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);}`,fragmentShader:`
varying vec3 pt,N; varying mat3 M;
uniform vec4 planes[${planes.length}];
float studio(vec3 v){
float a=atan(v.x,v.z),b=v.y;
return .017+pow(abs(sin(a*5.+b*4.)*cos(b*6.)),4.)*3.+pow(max(0.,cos(a*11.+b*2.)),18.)*2.+smoothstep(.78,.9,b)*1.8;
}
void main(){
mat3 I=inverse(M);vec3 n=normalize(transpose(I)*N),eye=vec3(0.,0.,-1.);
float eta=${ruby?"1.77":"2.417"};
vec3 ray=refract(eye,n,1./eta),q=pt;
float power=.022,weight=1.;
for(int j=0;j<7;j++){
vec3 dir=I*ray,hit=vec3(0.);float dist=1000.;
for(int i=0;i<${planes.length};i++){
vec4 f=planes[i];float den=dot(f.xyz,dir);
if(den>.00001){float t=(f.w-dot(q,f.xyz))/den;if(t>.00001&&t<dist){dist=t;hit=f.xyz;}}}
if(dist>999.)break;
q+=dir*dist;vec3 nn=-normalize(transpose(I)*hit);
vec3 outRay=refract(ray,nn,eta);
if(dot(outRay,outRay)>.1){power+=studio(outRay)*weight;weight*=.14;}
ray=reflect(ray,nn);weight*=.94;
}
float glint=studio(reflect(eye,n));
vec3 col=${ruby?"vec3(.38,.00035,.002)*power+vec3(.032,.002,.003)*glint+vec3(.012)*pow(max(0.,glint-2.),2.)":"vec3(.96,.98,1.)*(power*.59+.11*glint+.047)"};
gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`
  })
  material.name=ruby?'Oval ruby':'Pavé diamonds'
  return (position:T.Vector3,size:number,depth=size,roll=0,yaw=0)=>{
    const mesh=new T.Mesh(geometry,material)
    mesh.name=material.name
    mesh.position.copy(position)
    mesh.scale.set(size,size,depth)
    mesh.rotation.set(0,yaw,roll,'ZXY')
    return mesh
  }
}

export const ringViews={Front:[1.01,.055],Side:[.22,1.38],Back:[.1,3.14]} as const

export function proposalRing(editable=false){
  const root=new T.Group(),setting=new T.Group()
  root.name='proposal'
  root.add(setting)
  // Convert the supplied millimetres to the gift viewer's centimetres.
  root.scale.setScalar(.1)
  setting.position.y=-2.3
  const gold=new T.MeshStandardMaterial({name:'Polished gold',color:0xffbc62,metalness:1,roughness:.145})
  if(!editable){gold.envMap=studio();gold.envMapIntensity=.54;gold.toneMapped=false}
  const sphere=new T.SphereGeometry(1,18,12)
  const parts:T.BufferGeometry[]=[]
  function metal(geometry:T.BufferGeometry,position=new V(),scale=1){
    if(editable){
      const mesh=new T.Mesh(geometry,gold)
      mesh.name=geometry.type
      mesh.position.copy(position)
      mesh.scale.setScalar(scale)
      setting.add(mesh)
    }else{
      // Keep shared vertices for the repeated gold beads and wires.
      const part=geometry.clone()
      part.deleteAttribute('uv')
      part.scale(scale,scale,scale).translate(position.x,position.y,position.z)
      parts.push(part)
    }
  }
  const bead=(position:T.Vector3,r:number)=>metal(sphere,position,r)
  const wire=(points:T.Vector3[],r:number,closed=false)=>
    metal(new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),closed?144:36,r,12,closed))
  const rail=(x:number,z:number,y:number,r:number)=>wire(around(72,a=>new V(x*cos(a),y,z*sin(a))),r,true)
  metal(band())
  const diamond=stone(false,editable),ruby=stone(true,editable)
  setting.add(ruby(new V(0,13.1,0),4.15,5.65))
  for(const y of [11.85,12.45])for(const [x,z] of [[4.22,5.72],[5.78,7.28]])rail(x,z,y,.19)
  rail(3.4,4.55,10,.32)
  around(26,(a,i)=>{
    const angle=a-.066*sin(2*a),gap=a+PI/26-.066*sin(2*(a+PI/26))
    setting.add(diamond(new V(5*cos(angle),12.59,6.5*sin(angle)),.674,.674,0,a*3))
    for(const side of [-1,1]){
      const x=(5+side*.48)*cos(gap),z=(6.5+side*.48)*sin(gap)
      bead(new V(x,12.69,z),.159)
      wire([new V(x,11.87,z),new V(x,12.68,z)],.105)
    }
    if(i%2===0)wire([new V(3.4*cos(angle),10,4.55*sin(angle)),new V(4.8*cos(angle),10.84,6.1*sin(angle)),new V(5.72*cos(angle),11.88,7.22*sin(angle))],.174)
  })
  for(const side of [-1,1])for(const end of [-1,1]){
    const tip=new V(side*2.71,13.67,end*3.89)
    wire([new V(side*2.3,9.9,end*3.24),new V(side*3.04,12,end*4.23),new V(side*3,13.21,end*4.17),tip],.265)
    bead(tip,.27)
  }
  for(const side of [-1,1])for(const row of [-1,0,1]){
    const curve=new T.CatmullRomCurve3([[9.41,1.7,.74],[9.18,4.17,1.03],[8.14,7.41,1.88],[6.35,10.56,2.82],[row?4.53:5.35,11.97,3.29]].map(([x,y,z])=>new V(side*x,y,row*z)))
    metal(new T.TubeGeometry(curve,72,.585,20))
    for(let i=0;i<10;i++){
      const t=.16+i*.085,p=curve.getPointAt(t),tangent=curve.getTangentAt(t)
      const roll=Math.atan2(-tangent.y*side,tangent.x*side)
      p.add(new V(-sin(roll),cos(roll),0).multiplyScalar(.53))
      setting.add(diamond(p,.445,.445,roll,i*1.37))
      for(const d of [-1,1])bead(p.clone().addScaledVector(tangent,.435).add(new V(0,0,d*.31)),.115)
    }
  }
  if(!editable)setting.add(new T.Mesh(mergeGeometries(parts),gold))
  return root
}
