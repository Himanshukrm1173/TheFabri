import * as THREE from 'three'

// A small transparent optical pass over the Glass scene. The main frame
// remains a native video, so a missing WebGL context never hides the artwork.
const fragmentShader = /* glsl */ `
  varying vec2 vUv;
  uniform sampler2D plate;
  uniform vec2 center, span, velocity;
  uniform float energy;
  void main() {
    vec2 p = vUv * 2. - 1.;
    float r = length(p);
    if (r >= 1.) discard;
    float z = sqrt(max(0., 1. - r*r));
    vec3 n = vec3(p,z);
    vec3 ray = refract(vec3(0.,0.,-1.), n, .72);
    float fresnel = .035 + .965 * pow(1.-z, 3.);
    float falloff = 1.-smoothstep(.64,1.,r);
    vec2 uv = center + (p + ray.xy*.5*falloff) * span;
    vec2 dispersion = p * span * .011 * r;
    vec3 col = texture2D(plate,uv).rgb;
    col.r = texture2D(plate,uv-dispersion).r;
    col.b = texture2D(plate,uv+dispersion).b;
    vec2 blur = velocity * span * .07;
    col = mix(col, (texture2D(plate,uv+blur).rgb + texture2D(plate,uv-blur).rgb)*.5, .28);
    vec3 reflection = reflect(vec3(0.,0.,-1.), n);
    float strip = pow(max(0.,dot(reflection, normalize(vec3(-.7,.8,.2)))),22.);
    float rim = smoothstep(.82,.985,r);
    float caustic = exp(-90.*abs(r-.81+.08*p.x))*max(0.,p.x-p.y);
    col += vec3(1.,.86,.78)*(.19*strip + .22*caustic + .46*fresnel);
    col *= 1.-.09*rim;
    float dither = fract(52.982*fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
    gl_FragColor = vec4(col+(dither-.5)/255.,energy*(1.-smoothstep(.955,1.,r)));
  }
`

export function createGlassLens(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', { alpha: true, antialias: false, powerPreference: 'low-power' })
  if (!context) return
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true })
  renderer.setSize(280, 280, false)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1,1,1,-1,0,2)
  camera.position.z = 1
  const texture = new THREE.CanvasTexture(document.createElement('canvas'))
  texture.generateMipmaps = false
  texture.minFilter = THREE.LinearFilter
  const uniforms = {
    plate: { value: texture }, center: { value: new THREE.Vector2() },
    span: { value: new THREE.Vector2() }, velocity: { value: new THREE.Vector2() },
    energy: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    uniforms, fragmentShader, transparent: true,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  })
  const geometry = new THREE.PlaneGeometry(2,2)
  scene.add(new THREE.Mesh(geometry,material))
  // Only upload a small patch around the pointer, even on large displays.
  const patch = texture.image as HTMLCanvasElement
  patch.width = patch.height = 320
  const brush = patch.getContext('2d')!
  uniforms.span.value.set(.5,.5)
  uniforms.center.value.set(.5,.5)
  return {
    draw(source: HTMLVideoElement, x: number, y: number, dx: number, dy: number, amount: number) {
      const diameter = 164
      const left = x - diameter/2, top = y - diameter/2
      // Match object-fit: cover with bottom-right registration.
      const scale = Math.min(source.videoWidth / source.clientWidth, source.videoHeight / source.clientHeight)
      const sx = source.videoWidth - (source.clientWidth - left) * scale
      const sy = source.videoHeight - (source.clientHeight - top) * scale
      brush.clearRect(0,0,320,320)
      brush.drawImage(source,sx,sy,diameter*scale,diameter*scale,0,0,320,320)
      texture.needsUpdate = true
      uniforms.velocity.value.set(dx, -dy).clampLength(0,1)
      uniforms.energy.value = amount
      canvas.style.transform = `translate3d(${left}px,${top}px,0)`
      renderer.render(scene,camera)
    },
    dispose() {
      texture.dispose()
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      canvas.style.opacity = '0'
    },
  }
}
