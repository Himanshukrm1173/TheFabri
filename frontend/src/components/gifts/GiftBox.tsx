import { useEffect, useId, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { dustField, sampleGift } from './parcelDust';

type Props = { open: boolean; reducedMotion: boolean; snapKey?: string | number };
type Point = [number, number, number];

// Editorial luxury fallback illustration matching The Fabri obsidian, burgundy, and champagne-gold finish.
function GiftIllustration({ open, reducedMotion }: Props) {
  const transition = reducedMotion ? 'none' : 'transform .85s cubic-bezier(.16,1,.3,1)';
  const fade = { opacity: Number(open), transition: reducedMotion ? 'none' : 'opacity .55s ease' };
  const id = useId().replace(/:/g, '');
  const paint = (key: string) => `url(#${id}-${key})`;
  return (
    <svg viewBox="0 0 500 460" width="100%" height="100%" aria-hidden>
      <defs>
        <radialGradient id={id + '-shadow'}>
          <stop offset="0" stopColor="#040203" stopOpacity=".72"/>
          <stop offset=".6" stopColor="#080306" stopOpacity=".32"/>
          <stop offset="1" stopColor="#080306" stopOpacity="0"/>
        </radialGradient>
        <linearGradient id={id + '-box-front'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#85152C"/><stop offset=".45" stopColor="#5B0C1D"/><stop offset="1" stopColor="#26050D"/>
        </linearGradient>
        <linearGradient id={id + '-box-side'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#420915"/><stop offset="1" stopColor="#160308"/>
        </linearGradient>
        <linearGradient id={id + '-box-top'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#9A1B35"/><stop offset=".55" stopColor="#650E21"/><stop offset="1" stopColor="#350712"/>
        </linearGradient>
        <linearGradient id={id + '-silk'} x1="0" y1="0" x2="1" y2=".2">
          <stop stopColor="#6E5123"/><stop offset=".24" stopColor="#C9A25B"/><stop offset=".55" stopColor="#FAF0D7"/><stop offset=".8" stopColor="#B88E45"/><stop offset="1" stopColor="#5F431B"/>
        </linearGradient>
        <linearGradient id={id + '-silk-dark'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#8D6A32"/><stop offset=".5" stopColor="#D6B26B"/><stop offset="1" stopColor="#523917"/>
        </linearGradient>
        <radialGradient id={id + '-light'}>
          <stop stopColor="#FFF8E6" stopOpacity=".92"/><stop offset=".34" stopColor="#D4AF6A" stopOpacity=".58"/><stop offset=".7" stopColor="#7B1427" stopOpacity=".24"/><stop offset="1" stopColor="#09090B" stopOpacity="0"/>
        </radialGradient>
        <path id={id + '-star'} d="M0 -13 Q1.2 -1.2 9 0 Q1.2 1.2 0 13 Q-1.2 1.2 -9 0 Q-1.2 -1.2 0 -13" fill="#F2DBA8"/>
      </defs>
      <ellipse cx="250" cy="408" rx="164" ry="42" fill={paint('shadow')}/>
      <g style={{ transition, transform: open ? 'none' : 'translateY(-32px)' }}>
        <path d="M96 254L287 221L404 256L212 297Z" fill="#1C060C"/>
        <path d="M112 256L284 226L388 256L214 291Z" fill="#350914" stroke="#A67E36" strokeWidth="1" opacity=".82"/>
        <path d="M126 259L283 232L374 258L216 287Z" fill="#120307"/>
        <ellipse style={fade} cx="249" cy="240" rx="158" ry="74" fill={paint('light')} opacity=".55"/>
        <path d="M96 254L212 297V428L96 377Z" fill={paint('box-side')}/>
        <path d="M212 297L404 256V382L212 428Z" fill={paint('box-front')}/>
        <path d="M212 297L404 256" stroke="#B63952" strokeWidth="1" opacity=".45"/>
        <path d="M141 270L165 279V408L141 397Z" fill={paint('silk-dark')}/>
        <path d="M291 280L329 272V400L291 410Z" fill={paint('silk')}/>
        <g style={{ transition, transformOrigin: '250px 245px', transform: open ? 'translate(-12px, -96px) rotate(-7deg)' : 'none' }}>
          <path d="M84 212L282 178L414 213L209 257Z" fill={paint('box-top')}/>
          <path d="M84 212L209 257V301L84 253Z" fill={paint('box-side')}/>
          <path d="M209 257L414 213V256L209 301Z" fill={paint('box-front')}/>
          <path d="M84 212L209 257L414 213" fill="none" stroke="#D9687E" strokeWidth="1" opacity=".35"/>
          <g fill={paint('silk')}>
            <path d="M131 229L157 238L362 199L333 192ZM169 197L291 239V284L331 274V231L209 190ZM131 229L157 238V281L131 271Z"/>
            {[1, -1].map(s => (
              <path key={s} transform={`translate(247 208) scale(${s} 1)`} fillRule="evenodd" d="M0 3C-80 22 -130 -52 -92 -74C-62 -92 -18 -48 0 3M-12 -8C-73 1 -106 -42 -84 -54C-62 -63 -32 -35 -12 -8"/>
            ))}
            <path d="M238 206C168 186 112 192 114 274L129 262L147 274C126 211 180 217 238 221Z"/>
            <rect x="225" y="189" width="43" height="33" rx="11"/>
          </g>
        </g>
        <g style={fade}>
          <use href={'#' + id + '-star'} x="250" y="216" transform="scale(1.1)"/>
        </g>
      </g>
      <use href={'#' + id + '-star'} x="68" y="186"/>
      <use href={'#' + id + '-star'} x="434" y="88"/>
      <use href={'#' + id + '-star'} x="418" y="308"/>
      <use href={'#' + id + '-star'} x="148" y="52" transform="scale(.75)"/>
    </svg>
  );
}

// Studio-lit brushed champagne silk, velvet-lacquer box paper, and faceted crystal shaders.
function finish(satin: boolean, scatter: THREE.IUniform<number>, interior = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { satin: { value: satin }, interior: { value: interior }, scatter },
    vertexShader: `
      varying vec3 N;
      varying vec3 P;
      varying vec3 model;
      void main() {
        vec4 localPosition = vec4(position, 1.);
        vec3 localNormal = normal;
        #ifdef USE_INSTANCING
          localPosition = instanceMatrix * localPosition;
          localNormal = mat3(instanceMatrix) * normal;
        #endif
        N = normalMatrix * localNormal;
        vec4 view = modelViewMatrix * localPosition;
        model = position;
        P = view.xyz;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec3 N;
      varying vec3 P;
      varying vec3 model;
      uniform bool satin;
      uniform bool interior;
      ${dustField}
      float strip(float a, float spread) { return exp(-a*a*spread); }
      float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      void main() {
        float edge = scatter > 0. ? dustEdge(P) : -1.;
        if (edge > 0.) discard;
        vec3 n = normalize(N) * (gl_FrontFacing ? 1. : -1.);
        vec3 V = normalize(-P);
        // Subtle tactile micro-grain normal perturbation for suede/velvet vs silk weave
        float micro = hash(floor(model * (satin ? 180. : 95.))) - .5;
        n = normalize(n + vec3(micro * (satin ? .025 : .045), micro * .03, 0.));

        vec3 L1 = normalize(vec3(-.56, .78, .64)); // Warm overhead softbox key
        vec3 L2 = normalize(vec3(.78, .22, .52));  // Crisp obsidian studio fill
        vec3 L3 = normalize(vec3(.12, .85, -.52)); // Back champagne rim highlight

        float key = max(0., dot(n, L1));
        float wrapKey = clamp((dot(n, L1) + .42) / 1.42, 0., 1.);
        float fill = max(0., dot(n, L2));
        float backRim = pow(max(.0001, 1. - max(0., dot(n, V))), 3.2) * (.45 + .55 * max(0., dot(n, L3)));

        vec3 H1 = normalize(L1 + V);
        vec3 H2 = normalize(L2 + V);
        vec3 r = reflect(-V, n);
        float line = r.x + P.x * .16 - P.y * .07;
        float softbox = strip(line + .48, 12.) + strip(line - .72, 65.) * .75;

        vec3 col;
        if (satin) {
          // Brushed champagne-gold anisotropic silk weave
          float weave = .5 + .5 * sin(85. * model.x + 85. * model.z + 18. * model.y);
          float sheen = .34 + wrapKey * .36 + fill * .16 + softbox * .32 + backRim * .35;
          float aniso = pow(max(.0001, dot(n, H1)), 28.) * .75 + pow(max(.0001, dot(n, H2)), 18.) * .25;
          float fold = .16 * sin(7.2 * r.y + 2.3 * P.y + 1.8 * P.x);
          float shade = clamp(sheen + fold + (weave - .5) * .04, 0., 1.15);
          shade -= .22 * smoothstep(.08, .25, abs(model.x * n.x + model.z * n.z)) * (1. - max(0., n.z));
          vec3 darkBronze = vec3(.22, .15, .06);
          vec3 midGold    = vec3(.68, .51, .24);
          vec3 champGold  = vec3(.93, .81, .56);
          vec3 specular   = vec3(1., .97, .89);
          col = mix(darkBronze, midGold, smoothstep(.06, .48, shade));
          col = mix(col, champGold, smoothstep(.42, .88, shade));
          col += specular * (aniso * .85 + softbox * .22);
        } else {
          // Tactile dark obsidian-burgundy luxury suede paper
          float spec = pow(max(.0001, dot(n, H1)), 16.) * .16 + pow(max(.0001, dot(n, H2)), 10.) * .08;
          float studioGrad = clamp(.14 + wrapKey * .62 + fill * .18 + .18 * clamp(model.y, -1., 1.), 0., 1.);
          vec3 deepObsidian = vec3(.08, .015, .03);
          vec3 richBurgundy = vec3(.44, .055, .135);
          vec3 crimsonSilk  = vec3(.68, .11, .22);
          col = mix(deepObsidian, richBurgundy, smoothstep(.08, .65, studioGrad));
          col = mix(col, crimsonSilk, smoothstep(.58, 1., studioGrad));
          col += vec3(.86, .71, .45) * (backRim * .28 + spec * .65);
          col += vec3(.92, .25, .36) * (pow(max(.0001, 1. - max(0., dot(n, V))), 4.) * .18);
          col += vec3(.95, .82, .56) * softbox * .09 * max(key, 0.);
        }

        if (interior) {
          // Deep recessed dark burgundy-obsidian velvet lining with subtle inner wall AO & silk fold sheen
          float wallShadow = smoothstep(1.32, .35, abs(model.x)) * smoothstep(1.12, .30, abs(model.z));
          float velvetSheen = smoothstep(.85, .0, length(model.xz)) * (.45 + .55 * clamp(wrapKey, 0., 1.));
          vec3 deepVelvet = vec3(.06, .01, .022);
          vec3 innerPlush = vec3(.28, .038, .095);
          col = mix(deepVelvet, innerPlush, wallShadow * .85);
          col += vec3(.58, .42, .20) * velvetSheen * .16;
          col += vec3(.75, .20, .30) * backRim * .12 * wallShadow;
        }

        col = mix(col, vec3(.90, .74, .44), smoothstep(-.046, 0., edge) * .36);
        float dither = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
        gl_FragColor = vec4(col + (dither - .5) * .018, 1.);
      }`,
  });
}

// Sweep a curved strip of fabric along a spline with graceful silk crown & fold twist.
function fabric(path: Point[], width: number, axis: Point, twist = 0) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
  const positions: number[] = [];
  const indices: number[] = [];
  const rows = 60, cols = 12;
  for (let i = 0; i <= rows; i++) {
    const t = i / rows;
    const centre = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    const across = new THREE.Vector3(...axis);
    across.addScaledVector(tangent, -across.dot(tangent)).normalize();
    across.applyAxisAngle(tangent, twist * Math.sin(2 * Math.PI * t - .65));
    const up = new THREE.Vector3().crossVectors(tangent, across);
    for (let j = 0; j <= cols; j++) {
      const u = j / cols * 2 - 1;
      const height = (1 - u * u) * .076 + .016 * Math.cos(u * 6 + t * 7) - .026 * u ** 10;
      const v = centre.clone().addScaledVector(across, u * width * (.38 + .12 * Math.sin(t * Math.PI)))
        .addScaledVector(up, width * height);
      positions.push(v.x, v.y, v.z);
      const k = i * (cols + 1) + j;
      if (i && j) indices.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Refined 4-point Atelier Studio Glint (slender beveled architectural prism instead of cartoon heart/star).
function atelierSpark(slender = false) {
  const shape = new THREE.Shape();
  const r = slender ? .88 : .76;
  const waist = slender ? .14 : .19;
  shape.moveTo(0, r);
  shape.quadraticCurveTo(waist * .6, waist * .6, r * .92, 0);
  shape.quadraticCurveTo(waist * .6, -waist * .6, 0, -r);
  shape.quadraticCurveTo(-waist * .6, -waist * .6, -r * .92, 0);
  shape.quadraticCurveTo(-waist * .6, waist * .6, 0, r);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape, {
    depth: .05,
    bevelSize: .045,
    bevelThickness: .06,
    bevelSegments: 3,
    curveSegments: 10,
  });
}

export function createPresent(scene: THREE.Scene, reduced: boolean, small: boolean) {
  const scatter = { value: 0 };
  const velvet = finish(false, scatter);
  const silk = finish(true, scatter);
  const crystal = new THREE.MeshBasicMaterial({ color: '#F5DFAD', transparent: true, opacity: .88 });
  const group = (parent: THREE.Object3D) => {
    const g = new THREE.Group();
    parent.add(g);
    return g;
  };
  const add = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, ...xyz: Point) => {
    const obj = new THREE.Mesh(geo, mat);
    parent.add(obj);
    obj.position.set(...xyz);
    return obj;
  };
  const box = (parent: THREE.Object3D, mat: THREE.Material, size: Point, pos: Point, radius = .05) =>
    add(parent, new RoundedBoxGeometry(...size, 4, radius), mat, ...pos);

  // Soft studio contact shadow underneath the parcel so it feels physically grounded
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
  sGrad.addColorStop(0, 'rgba(5, 2, 4, 0.72)');
  sGrad.addColorStop(.52, 'rgba(18, 4, 10, 0.34)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 3.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .78 }),
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.set(0, -2.14, 0);
  scene.add(groundShadow);

  const parcel = group(scene);
  const lid = group(parcel);

  // Lower solid base + hollow upper box walls forming a genuine recessed cavity
  box(parcel, velvet, [2.72, 1.34, 2.36], [0, -1.39, 0], .065);
  box(parcel, velvet, [2.72, .30, .14], [0, -.58, 1.11], .032);
  box(parcel, velvet, [2.72, .30, .14], [0, -.58, -1.11], .032);
  box(parcel, velvet, [.14, .30, 2.10], [1.29, -.58, 0], .032);
  box(parcel, velvet, [.14, .30, 2.10], [-1.29, -.58, 0], .032);

  // Delicate champagne-gold inner lip lining & recessed plush velvet cushion floor
  box(parcel, finish(false, scatter, true), [2.44, .06, 2.08], [0, -.69, 0], .02);
  box(parcel, silk, [2.48, .025, .03], [0, -.44, 1.03], .008);
  box(parcel, silk, [2.48, .025, .03], [0, -.44, -1.03], .008);
  box(parcel, silk, [.03, .025, 2.04], [1.22, -.44, 0], .008);
  box(parcel, silk, [.03, .025, 2.04], [-1.22, -.44, 0], .008);

  // Exterior vertical silk ribbon strips along all 4 outer sides + top wall lip wraps
  box(parcel, silk, [.46, 1.624, .035], [0, -1.25, 1.178], .014);
  box(parcel, silk, [.46, 1.624, .035], [0, -1.25, -1.178], .014);
  box(parcel, silk, [.035, 1.624, .46], [1.358, -1.25, 0], .014);
  box(parcel, silk, [.035, 1.624, .46], [-1.358, -1.25, 0], .014);
  box(parcel, silk, [.46, .032, .148], [0, -.436, 1.11], .01);
  box(parcel, silk, [.46, .032, .148], [0, -.436, -1.11], .01);
  box(parcel, silk, [.148, .032, .46], [1.29, -.436, 0], .01);
  box(parcel, silk, [.148, .032, .46], [-1.29, -.436, 0], .01);

  box(lid, velvet, [2.86, .48, 2.50], [0, 0, 0], .05);
  box(lid, silk, [.47, .512, 2.532], [0, 0, 0], .026);
  box(lid, silk, [2.894, .51, .47], [0, 0, 0], .026);

  const bow = group(lid);
  bow.rotation.y = .34;
  for (const s of [-1, 1]) {
    const loop: Point[] = [
      [0, .41, 0], [s * .38, .75, -.09], [s * .98, 1.04, -.06],
      [s * 1.16, .84, .05], [s * 1.05, .55, .18], [s * .68, .38, .16], [0, .40, 0],
    ];
    add(bow, fabric(loop, .51, [0, .06, 1], s * .72), silk, 0, 0, 0);
    const tail: Point[] = [
      [0, .42, .02], [s * .45, .36, .33], [s * .72, .32, .7], [s * .82, .34, 1.19],
      [s * 1.04, .28, 1.47], [s * 1.22, .04, 1.53], [s * 1.32, -.19, 1.53], [s * 1.51, -.28, 1.4],
    ];
    add(bow, fabric(tail, .4, [s, 0, -.3], .39), silk, 0, 0, 0);
  }
  box(bow, silk, [.48, .40, .55], [0, .485, .02], .14).rotation.z = -.12;

  const dust = reduced ? null : sampleGift(parcel, velvet, scatter, small);

  // Refined champagne-gold prism facets and architectural studio sparks rising from the open lid
  const burst = group(scene);
  const sparkA = atelierSpark(true);
  const prismGeo = new THREE.OctahedronGeometry(.22, 0);
  const accents = [
    add(burst, sparkA, silk, -.18, .12, .78),
    add(burst, prismGeo, silk, .72, .22, .85),
    add(burst, sparkA, velvet, -.92, .08, .55),
    add(burst, prismGeo, crystal, 1.78, .52, -.15),
    add(burst, sparkA, silk, -1.74, .46, -.22),
    add(burst, prismGeo, velvet, -1.58, -.68, -.1),
    add(burst, sparkA, silk, 1.66, -.88, -.18),
  ];

  // Delicate metallic gold-leaf flecks catching studio light
  const fleckGeo = new THREE.PlaneGeometry(.032, .086);
  // Same two materials and 24 rigid transforms, submitted in two draws.
  const gold = new THREE.InstancedMesh(fleckGeo, silk, 18);
  const red = new THREE.InstancedMesh(fleckGeo, velvet, 6);
  const fleck = new THREE.Object3D();
  let goldIndex = 0, redIndex = 0;
  for (let i = 0; i < 24; i++) {
    const angle = 2.4 * i;
    const radius = 1.68 + .38 * Math.sin(angle * 3.7);
    fleck.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * .72, .12);
    fleck.rotation.set(i * .68, i * .34, angle);
    fleck.updateMatrix();
    if (i % 4) gold.setMatrixAt(goldIndex++, fleck.matrix);
    else red.setMatrixAt(redIndex++, fleck.matrix);
  }
  burst.add(gold, red);

  const dotCanvas = document.createElement('canvas');
  dotCanvas.width = dotCanvas.height = 32;
  const dCtx = dotCanvas.getContext('2d')!;
  const dGrad = dCtx.createRadialGradient(16, 16, 0, 16, 16, 16);
  dGrad.addColorStop(0, 'rgba(255, 248, 224, 1)');
  dGrad.addColorStop(.45, 'rgba(245, 223, 173, .65)');
  dGrad.addColorStop(1, 'rgba(245, 223, 173, 0)');
  dCtx.fillStyle = dGrad;
  dCtx.fillRect(0, 0, 32, 32);
  const dotTex = new THREE.CanvasTexture(dotCanvas);

  const motes = new THREE.BufferGeometry();
  const dots = Array.from({ length: 120 }, (_, i) => {
    const a = 2.4 * i, r = .28 + 1.85 * (i / 120);
    return [Math.cos(a) * r, Math.sin(a) * r * .72 + .08, .32];
  });
  motes.setAttribute('position', new THREE.Float32BufferAttribute(dots.flat(), 3));
  const specks = new THREE.PointsMaterial({
    color: '#DFB662',
    map: dotTex,
    size: 7.5,
    sizeAttenuation: false,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  burst.add(new THREE.Points(motes, specks));

  // Soft ethereal champagne aura hovering cleanly above the hollow box without clipping geometry
  const pixels = document.createElement('canvas');
  pixels.width = pixels.height = 128;
  const ctx = pixels.getContext('2d')!;
  const halo = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  halo.addColorStop(0, 'rgba(242, 219, 168, .42)');
  halo.addColorStop(.38, 'rgba(180, 128, 62, .22)');
  halo.addColorStop(.72, 'rgba(123, 20, 39, .10)');
  halo.addColorStop(1, 'rgba(9, 9, 11, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(pixels);
  texture.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: texture,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    }),
  );
  scene.add(glow);
  glow.position.set(0, -.12, .12);
  glow.scale.set(4.1, 2.5, 1);

  return {
    parcel, lid, burst, glow, accents,
    pose(t: number, drift: number, idle: number, hoverLift: number, yawTurn: number, pitchTurn: number, snap: number, seconds: number, height: number) {
      scatter.value = snap;
      dust?.(seconds, height);
      parcel.rotation.set(.26 + pitchTurn, -.46 + yawTurn, -.035, 'ZXY');
      parcel.position.y = .36 * (1 - t) + drift * .032 + Math.sin(idle * 1.15) * .025;
      groundShadow.scale.setScalar(1 - .07 * (1 - t) - drift * .012 - Math.sin(idle * 1.15) * .015);
      (groundShadow.material as THREE.MeshBasicMaterial).opacity = (.76 - .14 * (1 - t)) * (1 - snap * .6);
      lid.position.set(
        -.12 * t + Math.sin(idle * .7) * .018 * t,
        -.19 + (1.32 + .045 * drift + .065 * hoverLift + .032 * Math.sin(idle * 1.35)) * t,
        -.035 * t,
      );
      lid.rotation.set(
        (-.052 + .02 * Math.cos(idle * .9)) * t,
        (-.075 + .035 * Math.sin(idle * .6)) * t,
        (.165 + .018 * Math.sin(idle * 1.1)) * t,
      );
      burst.visible = glow.visible = t > .01;
      glow.material.opacity = t * (1 - snap) * (.85 + .15 * Math.sin(idle * 1.8));
      glow.scale.set(4.1 + .25 * Math.sin(idle * 1.4), 2.5 + .18 * Math.cos(idle * 1.2), 1);
      specks.opacity = (1 - snap) * .88;
      crystal.opacity = (1 - snap) * .85;
      burst.scale.setScalar(t);
      burst.rotation.z = .028 * drift + .022 * Math.sin(idle * .85);
      burst.rotation.y = yawTurn * .28 + Math.sin(idle * .5) * .08;
      accents.forEach((accent, i) => {
        const baseScale = [.22, .38, .17, .32, .20, .30, .18][i];
        accent.scale.setScalar(baseScale * (.94 + .1 * Math.sin(idle * 1.9 + i)));
        accent.rotation.set(
          .15 * Math.cos(i + drift * .4 + idle * .65),
          .48 * Math.sin(i + drift * .5 + idle * .85),
          Math.sin(i * 3 - 1) * .3 + drift * .09 + idle * .25 * (i % 2 ? 1 : -1),
        );
      });
    },
    dispose() {
      gold.dispose();
      red.dispose();
      const geometries = new Set<THREE.BufferGeometry>();
      const materials = new Set<THREE.Material>();
      scene.traverse(obj => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite || obj instanceof THREE.Points) {
          if (!(obj instanceof THREE.Sprite)) geometries.add(obj.geometry);
          materials.add(obj.material);
        }
      });
      geometries.forEach(g => g.dispose());
      materials.forEach(m => m.dispose());
      texture.dispose();
      dotTex.dispose();
      shadowTex.dispose();
    },
  };
}

export default function GiftBox({ open, reducedMotion, snapKey }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const animate = useRef<((value: boolean) => void) | null>(null);
  const snap = useRef<(() => void) | null>(null);
  const opened = useRef(open);
  useEffect(() => { snap.current?.(); }, [snapKey]);
  useEffect(() => {
    opened.current = open;
    animate.current?.(open);
  }, [open]);

  useEffect(() => {
    const host = stage.current!;
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
    const fallback = host.firstElementChild as SVGSVGElement;
    if (!gl) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
    } catch { return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(27, 1, .1, 32);
    camera.position.set(0, .38, 11.6);
    camera.lookAt(0, -.06, 0);
    const present = createPresent(scene, reducedMotion, host.clientWidth < 425);
    canvas.style.cssText = 'width:100%;height:100%;position:absolute;inset:0;pointer-events:none';
    host.appendChild(canvas);
    let frame = 0;
    let previous = performance.now(), started = previous;
    let progress = Number(opened.current), target = progress;
    let amount = reducedMotion ? 0 : 1;
    let startAmount = amount, snapStart = previous;
    let yaw = 0, pointerX = 0;
    let pitch = 0, pointerY = 0;
    let hovered = 0, hoverTarget = 0;
    let visible = true;
    const wake = () => {
      if (!frame && visible && !gl.isContextLost()) frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      const dt = Math.min((now - previous) / 1000, .06);
      previous = now;
      progress = reducedMotion ? target : THREE.MathUtils.clamp(progress + Math.sign(target - progress) * dt * 1.15, 0, 1);
      const t = progress * progress * (3 - 2 * progress);
      const age = (now - started) / 1000;
      const sway = reducedMotion ? 0 : Math.sin(age * 2.4) * Math.max(0, 1 - age / 5.5);
      const follow = 1 - Math.exp(-dt * 7.5);
      yaw += (pointerX - yaw) * follow;
      pitch += (pointerY - pitch) * follow;
      hovered += (hoverTarget - hovered) * follow;
      const elapsed = Math.max(0, (now - snapStart) / 1000);
      const disperse = 1.85, regroup = 1.65;
      const out = (1 - startAmount) * disperse;
      if (!reducedMotion) {
        amount = elapsed < out
          ? startAmount + elapsed / disperse
          : Math.max(0, 1 - (elapsed - out) / regroup);
      }
      present.pose(t, sway, reducedMotion ? 0 : now / 1000, hovered, yaw, pitch, amount, now / 1000, canvas.height);
      renderer.render(scene, camera);
      fallback.style.visibility = 'hidden';
      if (!reducedMotion && visible) wake();
    }
    snap.current = () => {
      if (reducedMotion) return;
      startAmount = amount;
      snapStart = performance.now();
      wake();
    };
    animate.current = value => { target = Number(value); started = performance.now(); wake(); };
    const resize = new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      const aspect = w / h;
      camera.aspect = aspect;
      // Preserve clean margins regardless of landscape vs portrait container ratio
      camera.position.z = aspect < 1 ? 11.6 / Math.max(aspect, .68) : 11.6 * Math.max(1, 1.08 / aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      wake();
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
      else { cancelAnimationFrame(frame); frame = 0; }
    });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const rect = host.getBoundingClientRect();
      hoverTarget = 1;
      pointerX = ((e.clientX - rect.left) / rect.width - .5) * .46;
      pointerY = ((e.clientY - rect.top) / rect.height - .5) * .22;
      wake();
    };
    const leave = () => { hoverTarget = 0; pointerX = 0; pointerY = 0; wake(); };
    const lost = () => { cancelAnimationFrame(frame); frame = 0; fallback.style.visibility = ''; };
    const restored = () => wake();
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);
    resize.observe(host);
    visibility.observe(host);
    if (!reducedMotion) {
      host.addEventListener('pointermove', move);
      host.addEventListener('pointerleave', leave);
    }
    return () => {
      animate.current = null;
      snap.current = null;
      resize.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener('pointermove', move);
      host.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      canvas.remove();
      fallback.style.visibility = '';
      present.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  return (
    <div ref={stage} aria-hidden style={{ position: 'absolute', inset: 0 }}>
      <GiftIllustration open={open} reducedMotion={reducedMotion} />
    </div>
  );
}
