import * as T from 'three'
type P=[number,number,number]

// Sculpt a two-sided sheet with a rolled edge. The UVs follow the fold.
export function sheet(uCount:number,vCount:number,shape:(u:number,v:number)=>P){
  const p:number[]=[],uv:number[]=[],ix:number[]=[]
  for(let j=0;j<=vCount;j++)for(let i=0;i<=uCount;i++){
    const u=i/uCount,v=j/vCount,k=j*(uCount+1)+i
    p.push(...shape(u,v))
    uv.push(u,v)
    if(i&&j)ix.push(k-uCount-2,k-uCount-1,k,k-uCount-2,k,k-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return geo
}

export function atelier(root:T.Group,detail:boolean){
  const satin=new T.MeshPhysicalMaterial({name:'Crimson satin',color:'#860218',roughness:.31,
    metalness:.19,sheen:.7,sheenColor:'#4d040e',anisotropy:.58,side:T.DoubleSide})
  function ribbon(mat:T.Material,path:P[],width:number,axis:P=[1,0,0],turn=.34){
    const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
    const notched=path[path.length-1][1]<-.5 && path[0][1]===0
    const geo=sheet(16,detail?88:38,(u,v)=>{
      if(notched)v-=.127*(1-Math.abs(2*u-1))*v**9
      const tangent=curve.getTangentAt(v)
      const span=new T.Vector3(...axis)
      span.addScaledVector(tangent,-span.dot(tangent)).normalize()
      span.applyAxisAngle(tangent,turn*Math.sin(v*6.3+.3))
      const normal=tangent.clone().cross(span)
      const k=u*2-1
      return curve.getPointAt(v).addScaledVector(span,k*width*(.35+.15*Math.sin(Math.PI*v)))
        .addScaledVector(normal,width*(.078*(1-k*k)+.026*Math.cos(k*7+v*4)-.052*k**8)).toArray()
    })
    const part=new T.Mesh(geo,mat)
    part.name='Satin fold'
    root.add(part)
    return part
  }
  function bow(mat:T.Material,x:number,y:number,z:number,s:number){
    const tie=new T.Group()
    root.add(tie)
    tie.position.set(x,y,z)
    tie.scale.setScalar(s)
    for(const d of [-1,1]){
      tie.add(ribbon(mat,[[0,0,0],[.19*d,.115,-.04],[.413*d,.166,-.045],[.506*d,.115,.043],[.468*d,.052,.129],[.18*d,.035,.092],[0,0,0]],.224,[0,1,.41],.33))
      tie.add(ribbon(mat,[[0,0,0],[.115*d,-.171,.028],[.25*d,-.37,.023],[.391*d,-.56,.073],[.553*d,-.708,.047]],.242,[1,0,.09],.39))
    }
    const knot=new T.Mesh(sheet(38,18,(u,v)=>{
      const r=.093+.011*Math.cos(4*Math.PI*v)
      return [(v-.5)*.176,r*Math.cos(u*Math.PI*2),.061+r*Math.sin(u*Math.PI*2)]
    }),mat)
    knot.name='Folded centre knot'
    tie.add(knot)
    return tie
  }
  function leaf(x:number,y:number,z:number,length:number,az:number,tilt:number,mat:T.Material){
    const geo=sheet(12,32,(u,v)=>{
      const k=u*2-1
      const w=Math.sin(.018+v*3.104)**.74*(.216+.009*Math.sin(v*65))
      return [k*w,v,.38*v*v-.105*Math.abs(k)*w+.024*Math.cos(15*v)*k]
    })
    const part=new T.Mesh(geo,mat)
    part.name='Serrated leaf'
    part.position.set(x,y,z)
    part.rotation.set(tilt,az,-1.2,'YXZ')
    part.scale.setScalar(length)
    root.add(part)
    const vein=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([0,.25,.5,.75,.99].map(t=>new T.Vector3(0,t,.38*t*t))),20,.005,6),mat)
    part.add(vein)
    if(detail)for(const side of [-1,1])for(let j=1;j<=8;j++){
      const curve=new T.CatmullRomCurve3(Array.from({length:10},(_,i)=>{
        const k=side*i/11,v=.092*j+.183*i/10
        const w=Math.sin(.018+v*3.104)**.74*(.216+.009*Math.sin(v*65))
        return new T.Vector3(k*w,v,.38*v*v-.105*Math.abs(k)*w+.024*Math.cos(15*v)*k+.002)
      }))
      part.add(new T.Mesh(new T.TubeGeometry(curve,12,.0023,6),mat))
    }
    return part
  }
  return {satin,ribbon,bow,leaf}
}
