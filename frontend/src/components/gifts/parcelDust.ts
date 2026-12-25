import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

// Use the same irregular, diagonal front on the solid material and on the grains.
// View coordinates keep it continuous across the independently animated lid and bow.
export const dustField = `
  uniform float scatter;
  float dustEdge(vec3 p) {
    vec3 cell = floor(p * 49.);
    float jitter = fract(52.982 * fract(dot(cell, vec3(.06711, .00584, .1763))));
    float curl = .031 * sin(p.y*9. + p.x*2.) + .023 * sin(p.x*13. + p.z*3.);
    return scatter - clamp(.41 + dot(p.xy, vec2(.12, .074)) + curl + .132*(jitter-.5), .035, .82);
  }
`;

export function sampleGift(root: THREE.Group, ruby: THREE.Material,
    scatter: THREE.IUniform<number>, small: boolean) {
  const time = { value: 0 };
  const scale = { value: 1 };
  const material = new THREE.ShaderMaterial({
    uniforms: { scatter, time, scale },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      ${dustField}
      attribute vec3 seed;
      attribute float gold;
      uniform float time;
      uniform float scale;
      varying vec4 tint;
      void main() {
        vec3 p = (modelViewMatrix * vec4(position,1.)).xyz;
        float edge = dustEdge(p);
        if (edge < -.04) {
          gl_Position = vec4(2.,2.,2.,1.);
          gl_PointSize = 1.;
          return;
        }
        float f = smoothstep(-.035, .72, edge);
        float angle = seed.x*6.283 + sin(p.y*2.4 + time*2.)*.72 + f*1.7;
        vec2 wind = vec2(.82, .67) + .52*vec2(sin(3.*p.y+f*4.), cos(3.*p.x+f*2.));
        // A loose vortex carries grains off their surface and toward the viewer.
        p.xy += f * (wind + (seed.y+.24)*1.52*vec2(cos(angle),sin(angle)));
        p.z += f * (.23 + seed.z * 1.75);
        gl_Position = projectionMatrix * vec4(p,1.);
        float twinkle = pow(max(0., sin(seed.y*55.+time*11.)), 7.);
        float size = .86 + 2.6*seed.z*seed.z + 1.55*twinkle;
        gl_PointSize = max(1., size*scale*(1.-.44*f));
        vec3 foil = mix(vec3(.65,.47,.21),vec3(.98,.92,.77),seed.y);
        vec3 red = mix(vec3(.38,.04,.11),vec3(.84,.16,.26),seed.z);
        float flash = smoothstep(.90,1.,seed.x) + twinkle*.58;
        vec3 colour = mix(mix(red,foil,gold),vec3(.99,.94,.80),min(1.,flash));
        float alpha = smoothstep(-.04,.01,edge) * (1.-.55*f);
        alpha *= 1.-smoothstep(.77,.99,max(abs(gl_Position.x),abs(gl_Position.y)));
        tint = vec4(colour,alpha);
      }`,
    fragmentShader: `
      varying vec4 tint;
      void main() {
        float d = length(gl_PointCoord - .5);
        gl_FragColor = vec4(tint.rgb,tint.a*(1.-smoothstep(.22,.5,d)));
      }`,
  });
  const grains: THREE.Points[] = [];
  const point = new THREE.Vector3();
  // Sample once, then let the GPU move the dust. Parenting the clouds to the
  // corresponding meshes keeps the grains registered during parallax and replay.
  root.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const sampler = new MeshSurfaceSampler(mesh).build();
    const gold = mesh.material !== ruby;
    const count = Math.round((gold ? 710 : 5800) * (small ? .6 : 1));
    const coords = new Float32Array(count*3);
    const seeds = new Float32Array(count*3);
    for (let i = 0; i < count; i++) {
      sampler.sample(point);
      point.toArray(coords, i*3);
      seeds[i*3] = Math.random();
      seeds[i*3+1] = Math.random();
      seeds[i*3+2] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(coords,3));
    geo.setAttribute('seed', new THREE.BufferAttribute(seeds,3));
    geo.setAttribute('gold', new THREE.BufferAttribute(new Float32Array(count).fill(Number(gold)),1));
    const cloud = new THREE.Points(geo,material);
    cloud.frustumCulled = false;
    mesh.add(cloud);
    grains.push(cloud);
  });
  return (seconds: number, height: number) => {
    time.value = seconds;
    scale.value = THREE.MathUtils.clamp(height / (small ? 345 : 470), .82, 3);
    for (const cloud of grains) cloud.visible = scatter.value > 0;
  };
}
