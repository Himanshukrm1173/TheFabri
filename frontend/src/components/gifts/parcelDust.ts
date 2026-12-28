import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

// Use the same irregular, diagonal front on the solid material and on the particles.
// View coordinates keep it continuous across the independently animated lid and bow.
export const dustField = `
  uniform float scatter;
  float dustEdge(vec3 p) {
    vec3 cell = floor(p * 86.);
    float jitter = fract(52.982 * fract(dot(cell, vec3(.06711, .00584, .1763))));
    float curl = .031 * sin(p.y*9. + p.x*2.) + .023 * sin(p.x*13. + p.z*3.);
    return scatter - clamp(.41 + dot(p.xy, vec2(.12, .074)) + curl + .105*(jitter-.5), .035, .82);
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
        if (edge < -.04 || edge > .61) {
          gl_Position = vec4(2.,2.,2.,1.);
          gl_PointSize = 1.;
          return;
        }
        float f = smoothstep(-.035, .61, edge);
        float flow = sin(p.y*3. + p.x*1.2 + time*.8) + .48*cos(p.x*5.-time*1.4);
        vec2 wind = vec2(.52 + .22*flow, .59 + .16*cos(p.x*3.+f*2.));
        p.xy += f * (wind + (.22+.48*f)*(seed.xy-.5) + .14*flow*vec2(1.,1.3));
        p.z += f * (.12 + seed.z * .42);
        gl_Position = projectionMatrix * vec4(p,1.);
        float size = 1.12 + 1.58*seed.z*seed.z;
        gl_PointSize = max(1., size*scale*(1.-.56*f));
        vec3 foil = mix(vec3(.65,.47,.21),vec3(.98,.92,.77),seed.y);
        vec3 red = mix(vec3(.38,.04,.11),vec3(.84,.16,.26),seed.z);
        vec3 colour = mix(mix(red,foil,gold),vec3(.99,.94,.80),.12+.17*seed.x);
        float alpha = .94*smoothstep(-.04,.02,edge)*(1.-smoothstep(.28,1.,f));
        alpha *= 1.-smoothstep(.77,.99,max(abs(gl_Position.x),abs(gl_Position.y)));
        tint = vec4(colour,alpha);
      }`,
    fragmentShader: `
      varying vec4 tint;
      void main() {
        float d = length(gl_PointCoord-.5);
        gl_FragColor = vec4(tint.rgb,tint.a*(1.-smoothstep(.12,.5,d)));
      }`,
  });
  const particles: THREE.Points[] = [];
  const point = new THREE.Vector3();
  // Sample once, then let the GPU move the particles. Parenting the clouds to the
  // corresponding meshes keeps the particles registered during parallax and replay.
  root.traverse(mesh => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const sampler = new MeshSurfaceSampler(mesh).build();
    const gold = mesh.material !== ruby;
    const count = Math.round((gold ? 1800 : 15300) * (small ? .6 : 1));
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
    particles.push(cloud);
  });
  return (seconds: number, height: number) => {
    time.value = seconds;
    scale.value = THREE.MathUtils.clamp(height / (small ? 345 : 470), .82, 3);
    for (const cloud of particles) cloud.visible = scatter.value > 0;
  };
}
