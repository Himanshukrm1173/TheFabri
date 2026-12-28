import { roseBundle } from './roseBundle'
import { festivalDiya } from './festivalDiya'
import { proposalRing, ringViews } from './proposalRing'
import { atelier, sheet } from './atelier'
import { anniversaryRose } from './anniversaryRose'
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { surfaceMaps } from './giftSurfaces'
import type { Occasion } from './catalogue'

// Studio camera azimuth and elevation in radians, shared by both interactive views.
export const productAngles: Record<Occasion['id'], [number, number]> = {
  proposal: [-ringViews.Front[1], ringViews.Front[0]], anniversary: [0, 0], birthday: [.025, .256],
  festival: [0, .277], farewell: [-.407, .321], 'just-because': [0, 0],
  'new-year': [.01, .045], friendship: [.01, .08],
}

type Point = [number, number, number]
const tau = Math.PI * 2

// Build each keepsake around its own centre, then batch the fixed details by finish.
export function keepsake(id: Occasion['id'], _repaint: () => void, detail=false, editable=false) {
  if(id==='just-because')return roseBundle(editable)
  if(id==='festival')return festivalDiya(_repaint,editable).root
  if(id==='anniversary')return anniversaryRose(_repaint,editable).root
  if(id==='proposal')return proposalRing(editable)
  const root = new T.Group()
  const {satin,ribbon,bow}=atelier(root,detail)
  let seed=147
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const finish = (color: string, metalness = 0, roughness = .42) =>
    new T.MeshPhysicalMaterial({color, metalness, roughness, side:T.DoubleSide})
  const gold = finish('#f6bd6b', 1, .218)
  const metal=surfaceMaps(detail?1024:256,true)
  const grain=surfaceMaps(detail?1024:256,false)
  Object.assign(gold,metal)
  gold.normalScale.setScalar(.045)
  gold.anisotropy=.22
  const ruby = finish('#a40c23', .04, .23)
  const cream = finish('#ffe2ae')
  cream.name=id==='birthday'?'Ivory cream':'Ivory paper'
  const wax=finish('#c28d42',.49,.34)
  wax.name='Wax with gold leaf'
  const crumbGold=finish('#ffcb60',.91,.37)
  crumbGold.name='Gold leaf'
  const wine = finish('#790b21', .04, .68)
  const black = finish('#19151d', .12, .48)
  const diamond = finish('#f4f7ff', .78, .08)
  const flame = finish('#ffb331')
  flame.emissive.set('#ffad32')
  flame.emissiveIntensity=2.8
  const petals=finish('#730819',0,.62)
  for(const material of [petals,wine,black,cream]){
    Object.assign(material,grain)
    material.normalScale.setScalar(material===cream?.16:.29)
    material.sheen=.48
    material.sheenColor.copy(material.color)
    material.sheenRoughness=.74
  }
  const segments=detail?144:88
  const green = finish('#344e19',0,.53)
  Object.assign(green,grain)
  green.normalScale.setScalar(.22)
  Object.assign(satin,grain)
  satin.normalScale.setScalar(.075)
  const mesh = (geo:T.BufferGeometry, mat:T.Material, x=0,y=0,z=0, parent=root) => {
    const object = new T.Mesh(geo,mat)
    object.position.set(x,y,z)
    parent.add(object)
    return object
  }
  function oval(mat:T.Material,x:number,y:number,z:number,w:number,h=w,d=w, parent=root) {
    const m=mesh(new T.SphereGeometry(1,detail && w>.1?32:20,detail && w>.1?20:14),mat,x,y,z,parent)
    m.scale.set(w,h,d)
    return m
  }
  function tube(mat:T.Material, radius:number, points:Point[]) {
    return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(16,points.length*2),radius,detail?14:10),mat)
  }
  const disc=(mat:T.Material,r:number,h:number,y:number,bottom=r) =>
    mesh(new T.LatheGeometry(bevelProfile(r,bottom,h),segments),mat,0,y)
  function bevelProfile(r:number,b:number,h:number){
    const edge=Math.min(.011,h*.2,r*.09,b*.09)
    const profile=[new T.Vector2(0,-h/2)]
    for(const side of [-1,1]){
      const radius=side===1?r:b
      for(let j=0;j<=4;j++){
        const angle=(j/4+(side-1)/2)*Math.PI/2
        profile.push(new T.Vector2(radius-edge+edge*Math.cos(angle),side*(h/2-edge)+edge*Math.sin(angle)))
      }
    }
    profile.push(new T.Vector2(0,h/2))
    return profile
  }
  const hoop=(mat:T.Material,r:number,w:number,y=0) => mesh(new T.TorusGeometry(r,w,detail?32:20,segments),mat,0,y)
  const rim=(r:number,w:number,y:number,mat:T.Material=gold) => {
    hoop(mat,r,w,y).rotation.x=Math.PI/2
  }
  function around(n:number,r:number,fn:(x:number,z:number,a:number,i:number)=>void) {
    for(let i=0;i<n;i++){
      const a=tau*i/n
      fn(r*Math.sin(a),r*Math.cos(a),a,i)
    }
  }
  function fire(x:number,y:number,z:number,size:number) {
    const w=id==='birthday'?.237:.305
    const contour=Array.from({length:35},(_,i)=>[w*Math.sin(Math.PI*i/34)**.61*(1.3-.68*i/34),i/17-1])
    mesh(new T.LatheGeometry(contour.map(([r,h])=>new T.Vector2(r*size,h*size)),40),flame,x,y,z)

  }
  if(id==='birthday'){
    const sponge=finish('#48010d',0,.94)
    Object.assign(sponge,grain)
    sponge.normalScale.setScalar(1.18)
    const layers=disc(sponge,1,.94,-.28)
    const shell=sheet(detail?640:160,detail?100:28,(u,v)=>{
      const angle=u*tau
      const r=1.002+.021*random()**3+.002*Math.cos(angle*42+v*40)
      return [r*Math.sin(angle),v*.91-.735,r*Math.cos(angle)]
    })
    mesh(shell,sponge).name='Exposed crumb surface'
    // Match the grain density on the cylindrical wall to the cake circumference.
    const geometry=layers.geometry
    const uv=geometry.getAttribute('uv')
    const positions=geometry.getAttribute('position')
    for(let i=0;i<uv.count;i++){
      const y=positions.getY(i)
      uv.setXY(i,uv.getX(i)*6,y+.47)
    }
    const crumb=new T.DodecahedronGeometry(.009)
    const crumbs=finish('#530914',0,.91)
    crumbs.name='Red velvet crumbs'
    if(detail)for(let i=0;i<1350;i++){
      const a=random()*tau
      const chip=mesh(crumb,i%5?crumbs:sponge,Math.sin(a),-.63+random()*.8,Math.cos(a))
      chip.scale.set(.58+random(),.38+random(),.48+random())
      chip.rotation.set(a,random()*6,random()*6)
    }
    if(detail)for(let i=0;i<650;i++){
      const a=random()*tau,r=.32+.59*random()
      mesh(crumb,i%13?crumbs:crumbGold,r*Math.sin(a),.261+random()*.025,r*Math.cos(a)).scale.set(2.83,2.21,2.95)
    }
    disc(sponge,1.012,.1,.2)
    disc(gold,1.07,.026,-.792)
    // Fluted pastry nozzle swept around individual shell-shaped rosettes.
    const shellCount=25
    function pipe(a:number,y:number,r:number,width:number){
      const geo=sheet(detail?48:24,detail?28:14,(u,v)=>{
        const angle=tau*u+1.38*v
        const t=a+(v-.48)*width*3.56
        const wave=1+.158*Math.cos(9*tau*u)
        const section=width*wave*Math.sin(.008+v*3.125)**.38*(1.28-.59*v)
        const radius=r+Math.cos(angle)*section+.046*Math.sin(v*3)
        return [radius*Math.sin(t),y+Math.sin(angle)*section+.025*Math.cos(4*v),radius*Math.cos(t)]
      })
      mesh(geo,cream).name='Piped cream shell'
    }
    for(const y of [-.686,.238])around(shellCount,1,(_,__,a)=>pipe(a,y,.953,.127))
    around(8,1,(_,__,a)=>{
      const start=a+.162
      for(let j=0;j<4;j++){
        const garland=sheet(detail?32:16,detail?56:26,(u,v)=>{
          const b=start+v*tau/8
          const section=.038*(1+.13*Math.cos(6*tau*u))
          const radial=1.027+section*Math.cos(u*tau)+.021*Math.sin(Math.PI*v)
          return [radial*Math.sin(b),.075-(.17+j*.052)*Math.sin(Math.PI*v)**.72+section*Math.sin(u*tau),radial*Math.cos(b)]
        })
        mesh(garland,cream).name='Scalloped swag'
      }
      pipe(start,.066,1.004,.078)
      for(let n=0;n<3;n++){
        const s=.033+.005*n
        oval(cream,1.017*Math.sin(start),-.132-.092*n,1.017*Math.cos(start),s)
      }
    })
    const cherry=finish('#5b000b',.015,.21)
    cherry.name='Black cherry skin'
    const stems=finish('#623013',.02,.52)
    stems.name='Cherry stems'
    around(5,.646,(x,z,a,i)=>{
      const fruit=oval(cherry,x,.353,z,.178,.164,.178)
      const p=fruit.geometry.getAttribute('position')
      for(let k=0;k<p.count;k++){
        const sx=p.getX(k),sy=p.getY(k),sz=p.getZ(k)
        p.setY(k,sy-(sy>0?.29:.033)*Math.exp(-10*(sx*sx+sz*sz)))
      }
      fruit.geometry.computeVertexNormals()
      if(i===0)return
      const s=Math.sign(x)
      const end=x+s*(i===1||i===4?.304:.211)
      const h=.799+.085*Math.sin(4*i)
      tube(stems,.008,[[x,.455,z],[x+s*.066,.629,z],[end-s*.086,h-.032,z+.04],[end,h,z+.04]])
      oval(stems,end,h,z+.04,.024,.031,.023)
    })
    around(3,.292,(x,z)=>{
      z=-z
      mesh(new T.CylinderGeometry(.044,.044,.74,48),gold,x,.619,z)
      mesh(new T.CylinderGeometry(.008,.009,.13),black,x,1.026,z)
      fire(x,1.224,z,.203)
    })
  } else if(id==='new-year'){
    const enamel=finish('#0b080b',.15,.24)
    enamel.name='Black enamel'
    enamel.roughness=.48
    enamel.specularIntensity=.18
    const face=disc(enamel,.831,.19,0)
    face.rotation.x=Math.PI/2
    const caseBack=disc(gold,.95,.112,0)
    caseBack.position.z=-.118
    caseBack.rotation.x=Math.PI/2
    for(const r of [.735,.764,.93,.987]){
      hoop(gold,r,r===.93?.06:.018).position.z=.104
      hoop(gold,r,.018).position.z=-.17
    }
    hoop(gold,.955,.076)
    const bowRing=hoop(gold,.215,.038,1.283)
    bowRing.scale.x=1.48
    disc(gold,.119,.216,1.092)
    rim(.126,.017,1.061)
    rim(.134,.014,1.134)
    oval(gold,0,1.214,0,.139,.08,.139)
    around(90,.232,(x,y)=>oval(gold,x*1.41,1.283+y,.026,.011))
    around(28,.108,(x,z)=>mesh(new T.CylinderGeometry(.006,.006,.12,8),gold,x,1.13,z))
    const dialGold=gold.clone()
    dialGold.name='Engraved numerals'
    dialGold.roughness=.37
    dialGold.metalness=.8
    const romans=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
    around(60,.693,(x,y,a,i)=>{
      mesh(new RoundedBoxGeometry(.009,.035,.012,1,.003),gold,x,y,.11).rotation.z=-a
      if(i%5)return
      const text=romans[i/5]
      const group=new T.Group()
      group.position.set(.564*Math.sin(a),.564*Math.cos(a),.114)
      group.rotation.z=-a
      group.name='Applied '+text
      root.add(group)
      for(let j=0;j<text.length;j++){
        const letter=text[j],pos=(j-(text.length-1)/2)*.085
        for(const side of letter==='I'?[0]:[-1,1]){
          const px=letter==='V'?side*.018:0
          const angle=letter==='I'?0:side*(letter==='V'?-.21:.43)
          mesh(new T.BoxGeometry(.015,.166,.016),dialGold,pos+px,0,0,group).rotation.z=angle
          for(const t of [-1,1])mesh(new T.BoxGeometry(.035,.008,.016),dialGold,pos+px-t*.08*Math.sin(angle),t*.08*Math.cos(angle),0,group)
        }
      }
    })
    for(const len of [.57,.405]){
      const hand=mesh(new T.CylinderGeometry(.004,.021,len,16),gold,0,len*.5,.136+(len-.36)*.2)
      hand.name='Midnight hand'
    }
    oval(gold,0,0,.17,.064)
    hoop(gold,.037,.009,.396).position.z=.195
    for(const a of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
      const detail=mesh(new T.OctahedronGeometry(.11,2),gold,.846*Math.sin(a),.846*Math.cos(a),.192)
      detail.scale.set(.35,1.04,.23)
      detail.rotation.z=-a
      const set=mesh(new T.OctahedronGeometry(.081,1),diamond,.846*Math.sin(a),.846*Math.cos(a),.213)
      set.scale.set(.29,1,.15)
      set.rotation.z=-a
    }
    around(24,1,(_,__,a)=>{
      for(const z of [-.166,.166]){
        const path:Point[]=[]
        for(let n=0;n<=24;n++){
          const b=a+n/24*tau/24
          const r=.842+.071*Math.cos(2*Math.PI*n/24)
          path.push([Math.sin(b)*r,Math.cos(b)*r,z])
        }
        tube(gold,.008,path)
      }
    })
    around(100,.971,(x,y)=>oval(gold,x,y,.128,.021))
    for(const face of [1,-1])around(16,.859,(_,__,a)=>{
      for(const side of [-1,1]){
        const scroll=tube(gold,.0085,Array.from({length:38},(_,i)=>{
          const t=i/37,b=t*8.8,r=.092*(1-.8*t)
          const angle=a+side*(.082+r*Math.sin(b))
          const rad=.842+r*Math.cos(b)
          return [rad*Math.sin(angle),rad*Math.cos(angle),face*.172]
        }))
        scroll.name='Filigree scroll'
      }
      oval(gold,.85*Math.sin(a),.85*Math.cos(a),face*.174,.032,.032,.024)
    })
    oval(satin,.231,1.155,.015,.094,.106,.104)
    ribbon(satin,[[.12,1.16,-.025],[.44,1.27,-.09],[.75,1.32,-.11],[.83,1.12,-.14],[.49,1.09,-.18],[.27,1.12,-.08]],.257,[0,1,.44],.65)
    ribbon(satin,[[.21,1.16,-.04],[.67,.94,-.04],[.94,.59,-.08],[1.099,.23,.054],[1.021,-.13,-.09],[1.226,-.43,-.103],[1.174,-.601,.034],[1.34,-.92,.014]],.207,[1,0,.58],1.15)
  } else if(id==='friendship'){
    const silk=finish('#940518',.04,.5)
    silk.name='Crimson thread'
    silk.sheen=.6
    silk.sheenColor.set('#9e091c')
    Object.assign(silk,grain)
    silk.normalScale.setScalar(.36)
    for(const side of [-1,1]){
      const centre=side*.329
      // Three strands cross successively over and under the adjacent strands.
      for(let j=0;j<3;j++){
        function path(t:number,phase:number,fibre:number):Point{
          const a=tau*t,b=a*18+j*tau/3
          const r=.738+.039*Math.sin(b)+fibre*Math.sin(phase+154*a)
          return [centre+r*Math.sin(a)-side*.144*Math.cos(a),
            r*Math.cos(a)+.076*side*Math.sin(a),
            .031*Math.sin(2*b)+side*.142*Math.sin(a)**2+fibre*Math.cos(phase+154*a)]
        }
        const line=Array.from({length:350},(_,i)=>path(i/349,0,0))
        tube(j===1?wine:silk,.024,line).name='Braided strand'
        if(detail)for(let k=0;k<4;k++){
          const pts=Array.from({length:780},(_,i)=>new T.Vector3(...path(i/779,k*1.57,.024)))
          mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),1250,.0023,5),k%2?wine:silk).name='Twisted filament'
        }
      }
      const cx=side*.473
      for(let j=-3;j<=3;j++){
        const loop=mesh(new T.TorusGeometry(.064,.017,10,30),silk,cx+j*.03,.741,0)
        loop.rotation.y=Math.PI/2
      }
      for(const f of [-1,1]){
        tube(wine,.022,[[cx,.74,0],[cx+f*.2,.817,.06],[cx+f*.382,.796,.09],[cx+f*.52,.586,.105]])
        oval(gold,cx+f*.52,.586,.105,.062)
        oval(gold,side*.26+f*.067,-.739,.016,.054)
      }
      const heart=new T.Shape()
      heart.moveTo(0,.089)
      heart.bezierCurveTo(side*.16,.286,side*.39,.052,0,-.182)
      heart.bezierCurveTo(.098,-.063,-.106,-.044,0,.089)
      heart.closePath()
      const pendant=mesh(new T.ExtrudeGeometry(heart,{depth:.039,bevelSize:.012,bevelThickness:.018,bevelSegments:5,curveSegments:30}),gold,side*.019,-.883,.078)
      const face=pendant.geometry.getAttribute('position')
      for(let i=0;i<face.count;i++){
        const x=face.getX(i),y=face.getY(i)
        face.setZ(i,face.getZ(i)+.043-.346*(x*x+y*y))
      }
      pendant.geometry.computeVertexNormals()
      pendant.name='Matching half heart'
      const bail=hoop(gold,.043,.011)
      bail.position.set(side*.147,-.725,.052)
      bail.rotation.y=.98
      for(let k=-2;k<=2;k++)mesh(new T.TorusGeometry(.05,.012,10,22),wine,side*(.392+.023*k),-.734,.014).rotation.y=1.62
    }
  } else if(id==='farewell'){
    black.color.set('#0c080e')
    black.metalness=0
    black.roughness=.96
    black.specularIntensity=.13
    black.sheen=.2
    black.name='Black velvet'
    const crown=disc(black,.63,.48,.115,.58)
    const velvet=crown.geometry.getAttribute('position')
    for(let k=0;k<velvet.count;k++){
      const a=Math.atan2(velvet.getX(k),velvet.getZ(k))
      const r=1+.013*Math.sin(12*a)+.006*Math.sin(19*a)
      velvet.setXYZ(k,velvet.getX(k)*r,velvet.getY(k)-.051*Math.cos(2*a),velvet.getZ(k)*r)
    }
    crown.geometry.computeVertexNormals()
    mesh(new RoundedBoxGeometry(1.61,.07,1.61,3,.012),black,0,.41).rotation.y=.52
    oval(black,0,.46,0,.077,.038,.077)
    const thread=finish('#e7aa45',.57,.33)
    thread.name='Twisted tassel silk'
    const tasselPath=new T.CatmullRomCurve3([new T.Vector3(0,.471,0),new T.Vector3(.496,.47,.18),new T.Vector3(.807,.46,.29),new T.Vector3(.90,.316,.42),new T.Vector3(.92,.074,.527)])
    around(3,1,(_,__,phase)=>{
      tube(thread,.012,Array.from({length:128},(_,i)=>{
        const p=tasselPath.getPoint(i/127)
        const a=phase+i*1.35
        return [p.x+.008*Math.sin(a),p.y+.011*Math.cos(a),p.z+.011*Math.sin(a)]
      }))
    })
    oval(gold,.92,.012,.53,.072,.104,.072)
    for(const y of [-.097,-.073,.108]){
      const band=hoop(gold,y>0?.034:.068,.011,y)
      band.position.set(.92,y,.53)
      band.rotation.x=Math.PI/2
    }
    around(detail?96:36,.052,(x,z,a)=>{
      const f=2.95+random()*.85
      tube(thread,.0065,[[.92+x*.6,-.079,.53+z*.6],[.92+x*1.29,-.255,.53+z*1.28],[.92+x*1.71,-.583,.53+z*1.7],[.92+x*f,-.774+.012*Math.sin(a*5),.53+z*f]])
    })
    const scroll=sheet(detail?260:112,12,(u,v)=>{
      const r=.123+.081*u,a=u*tau*4.3
      return [1.849*(v-.5),r*Math.sin(a),r*Math.cos(a)]
    })
    const diploma=mesh(scroll,cream,-.103,-.39,.383)
    diploma.name='Rolled parchment'
    diploma.rotation.set(0,.24,.135)
    mesh(new T.CylinderGeometry(.208,.208,.245,64),satin,-.103,-.39,.383).rotation.set(0,.24,Math.PI/2+.135)
    bow(satin,-.103,-.365,.61,.77)
  }

  root.name=id
  const names = new Map<T.Material,string>([
    [gold,'Champagne gold'],[ruby,'Crimson gloss'],[cream,'Ivory'],[wine,'Burgundy'],
    [black,'Graphite'],[diamond,'Brilliant accents'],[flame,'Flame'],[petals,'Rose petals'],[green,'Leaves']
  ])
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    obj.material.name ||= names.get(obj.material) || 'Velvet crumb'
    obj.name ||= obj.geometry.type.replace('Geometry','')+' · '+obj.material.name
  })
  // Preserve separately selectable, indexed meshes for DCC interchange.
  if(editable)return root
  root.updateMatrixWorld()
  const batches=new Map<T.Material,T.BufferGeometry[]>()
  root.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    // Retain shared vertices when batching. Expanding every triangle here
    // duplicates normals, UVs and vertex shader work on every turn.
    const g=obj.geometry.clone()
    if(!g.index){
      const count=g.getAttribute('position').count
      const indices=count>65535?new Uint32Array(count):new Uint16Array(count)
      for(let i=0;i<count;i++)indices[i]=i
      g.setIndex(new T.BufferAttribute(indices,1))
    }
    if(!g.hasAttribute('uv'))g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.getAttribute('position').count*2),2))
    g.applyMatrix4(obj.matrixWorld)
    if(!batches.has(obj.material))batches.set(obj.material,[])
    batches.get(obj.material)!.push(g)
  })
  const result=new T.Group()
  for(const [mat,parts] of batches){
    const part=mesh(mergeGeometries(parts),mat,0,0,0,result)
    part.castShadow=part.receiveShadow=true
  }
  const bounds=new T.Box3().setFromObject(result)
  const size=bounds.getSize(new T.Vector3())
  const center=bounds.getCenter(new T.Vector3())
  result.children.forEach(child=>child.position.sub(center))
  result.scale.setScalar(2.27/Math.max(size.x,size.y,size.z))
  return result
}
