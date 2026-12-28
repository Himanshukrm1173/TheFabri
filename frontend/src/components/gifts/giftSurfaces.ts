import * as T from 'three'

// A periodic height field keeps the derivative continuous across the UV wrap.
// Pack slope into a tangent-space normal and use the same grain for roughness.
export function surfaceMaps(size:number, brushed:boolean) {
  const n=size*size
  const height=new Float32Array(n)
  let seed=brushed?4321:7491
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  for(let i=0;i<n;i++) height[i]=(random()+random()+random()-1.5)*.38
  if(brushed){
    for(let i=0;i<size*2;i++){
      const x=Math.floor(random()*size), y=Math.floor(random()*size)
      const length=Math.floor((.015+random()*.19)*size)
      const depth=random()*.38
      for(let j=0;j<length;j++)height[y*size+(x+j)%size]-=depth*Math.sin(Math.PI*j/length)
    }
  }
  const normal=new Uint8Array(n*4),roughness=new Uint8Array(n*4)
  for(let i=0;i<n;i++){
    const x=i%size
    const dx=height[x===size-1?i-size+1:i+1]-height[x===0?i+size-1:i-1]
    const dy=height[(i+size)%n]-height[(i+n-size)%n]
    const f=127/Math.hypot(dx,dy,1)
    normal[i*4]=128-dx*f
    normal[i*4+1]=128-dy*f
    normal[i*4+2]=128+f
    normal[i*4+3]=255
    roughness[i*4+1]=Math.min(255,206-height[i]*94)
    roughness[i*4+2]=255
    roughness[i*4+3]=255
  }
  function texture(data:Uint8Array){
    const map=new T.DataTexture(data,size,size)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.magFilter=T.LinearFilter
    map.minFilter=T.LinearMipmapLinearFilter
    map.generateMipmaps=true
    map.anisotropy=4
    map.needsUpdate=true
    return map
  }
  const packed=texture(roughness)
  return {normalMap:texture(normal),roughnessMap:packed,metalnessMap:packed}
}

export function disposeKeepsake(model:T.Group){
  const maps=new Set<T.Texture>()
  model.traverse(node=>{
    if(!(node instanceof T.Mesh))return
    node.geometry.dispose()
    for(const value of Object.values(node.material))if(value instanceof T.Texture)maps.add(value)
    node.material.dispose()
  })
  maps.forEach(map=>map.dispose())
}
