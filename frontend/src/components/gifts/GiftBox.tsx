import { useEffect, useId, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { dustField, sampleGift } from './parcelDust';

type Props = { open: boolean; reducedMotion: boolean; snapKey?: string | number };
type Point = [number, number, number];

// Keep the illustration in the same space while WebGL starts, or if it is unavailable.
function GiftIllustration({ open, reducedMotion }: Props) {
  const transition = reducedMotion ? 'none' : 'transform .82s cubic-bezier(.27,.01,.19,1)';
  const fade = { opacity: Number(open), transition: reducedMotion ? 'none' : 'opacity .5s ease' };
  const id = useId().replace(/:/g, '');
  const paint = (key: string) => `url(#${id}-${key})`;
  return (
    <svg viewBox="0 0 500 460" width="100%" height="100%" aria-hidden>
      <defs>
        <linearGradient id={id + '-red'} x2=".8" y2="1">
          <stop stopColor="#ff6681"/><stop offset=".3" stopColor="#ef1647"/><stop offset="1" stopColor="#940023"/>
        </linearGradient>
        <linearGradient id={id + '-side'} x2="1" y2="1">
          <stop stopColor="#c50032"/><stop offset="1" stopColor="#5c0825"/>
        </linearGradient>
        <linearGradient id={id + '-silk'} x2="1" y2=".15">
          <stop stopColor="#be652a"/><stop offset=".23" stopColor="#ffcb7b"/><stop offset=".6" stopColor="#fff5d4"/><stop offset="1" stopColor="#e78a32"/>
        </linearGradient>
        <radialGradient id={id + '-light'}>
          <stop stopColor="#fffce5"/><stop offset=".3" stopColor="#ffb553"/><stop offset="1" stopColor="#ff6f22" stopOpacity="0"/>
        </radialGradient>
        <path id={id + '-star'} d="M0 -15 Q2 -2 11 0 Q2 2 0 15 Q-2 2 -11 0 Q-2 -2 0 -15" fill="#ffe8aa"/>
      </defs>
      <g style={{ transition, transform: open ? 'none' : 'translateY(-40px)' }}>
        <path d="M96 254L287 221L404 256L212 297Z" fill="#ff9c54"/>
        <ellipse style={fade} cx="249" cy="244" rx="186" ry="94" fill={paint('light')}/>
        <path d="M96 254L212 297V432L96 381Z" fill={paint('side')}/>
        <path d="M212 297L404 256V384L212 432Z" fill={paint('red')}/>
        <path d="M141 270L165 279V412L141 401ZM291 280L329 272V403L291 413Z" fill={paint('silk')}/>
        <g style={{ transition, transformOrigin: '250px 245px', transform: open ? 'translate(-12px, -99px) rotate(-8deg)' : 'none' }}>
          <path d="M84 212L282 178L414 213L209 257Z" fill={paint('red')}/>
          <path d="M84 212L209 257V303L84 255Z" fill={paint('side')}/>
          <path d="M209 257L414 213V258L209 303Z" fill={paint('red')}/>
          <g fill={paint('silk')}>
            <path d="M131 229L157 238L362 199L333 192ZM169 197L291 239V286L331 276V231L209 190ZM131 229L157 238V283L131 273Z"/>
            {[1,-1].map(s => <path key={s} transform={`translate(247 208) scale(${s} 1)`} fillRule="evenodd" d="M0 3C-83 23 -137 -55 -97 -77C-65 -96 -18 -50 0 3M-11 -8C-76 1 -112 -44 -88 -56C-65 -65 -33 -37 -11 -8"/>)}
            <path d="M238 206C168 186 109 191 109 281L124 267L144 281C121 211 180 217 238 221Z"/>
            <rect x="225" y="189" width="43" height="34" rx="12"/>
          </g>
        </g>
        <path style={fade} d="M250 258C238 241 204 228 217 209Q233 195 250 214Q268 196 282 209C296 228 264 242 250 258" fill={paint('red')}/>
      </g>
      <use href={'#' + id + '-star'} x="63" y="189"/>
      <use href={'#' + id + '-star'} x="440" y="83"/>
      <use href={'#' + id + '-star'} x="420" y="312"/>
      <use href={'#' + id + '-star'} x="147" y="47"/>
    </svg>
  );
}

// Hand-lit lacquer and satin. View-space studio strips give the ribbon moving
// reflections without loading an environment map or generating a PMREM on phones.
function finish(satin: boolean, scatter: THREE.IUniform<number>, interior = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { satin: { value: satin }, interior: { value: interior }, scatter },
    vertexShader: `
      varying vec3 N;
      varying vec3 P;
      varying vec3 model;
      void main() {
        N = normalMatrix * normal;
        vec4 view = modelViewMatrix * vec4(position, 1.);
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
      void main() {
        float edge = scatter > 0. ? dustEdge(P) : -1.;
        if (edge > 0.) discard;
        vec3 n = normalize(N) * (gl_FrontFacing ? 1. : -1.);
        vec3 r = reflect(vec3(0.,0.,-1.), n);
        float key = dot(n, normalize(vec3(-.5,.72,.8)));
        float rim = pow(1.-max(0.,n.z),3.);
        float line = r.x + P.x*.19 - P.y*.08;
        float shine = strip(line+.56, 14.) + strip(line-.79, 100.) * .8;
        vec3 col;
        if (satin) {
          float band = .5 + .5*sin(7.0*r.y + 2.1*P.y + 2.*P.x);
          float glow = .49 + key*.18 + r.y*.12 + .14*sin(6.*line+2.*r.y)
            + .19*band + .29*shine + rim*.23 + .16*sin(P.y*4. + P.x*1.3);
          glow -= .25 * smoothstep(.08,.25,abs(model.x * n.x + model.z * n.z)) * (1.-n.z);
          col = mix(vec3(.46,.15,.035), vec3(1.,.69,.30),smoothstep(.05,.7,glow));
          col = mix(col, vec3(1.,.98,.85), smoothstep(.65,1.19,glow));
        } else {
          float light = .2 + key*.67 + .36*model.y - .13*P.x
            + .27*strip(P.x+1.4-P.y*.28,2.) + .09*strip(P.x-.3+P.y*.6,12.);
          col = mix(vec3(.34,.006,.105),vec3(1.,.055,.225),clamp(light,.0,1.));
          col += vec3(.3,.11,.09)*shine*.64 + vec3(.4,.13,.11)*rim;
          col += vec3(.62,.47,.37)*pow(max(0.,dot(r,normalize(vec3(-.7,.9,.25)))),14.);
          col += vec3(.22,.12,.12)*strip(r.y-.94,95.);
          col += vec3(.24,.1,.065)*strip(P.x+1.45-.26*P.y,13.)*max(key,0.);
        }
        if (interior) col = vec3(1.,.714,.43);
        col = mix(col,vec3(1.,.8,.44),smoothstep(-.046,0.,edge)*.93);
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
        gl_FragColor = vec4(col + (grain - .5)*.027,1.);
      }`,
  });
}

// Sweep a curved strip of fabric along a spline. Vary the twist and crown across
// the strip so the loops have real folds and a rounded selvage in silhouette.
function fabric(path: Point[], width: number, axis: Point, twist = 0) {
  const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
  const positions: number[] = [];
  const indices: number[] = [];
  const rows = 56, cols = 12;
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
      const height = (1 - u * u) * .074 + .016 * Math.cos(u * 6 + t * 7) - .026 * u ** 10;
      const v = centre.clone().addScaledVector(across, u * width * (.38 + .12 * Math.sin(t * Math.PI)))
        .addScaledVector(up, width * height);
      positions.push(v.x, v.y, v.z);
      const k = i * (cols + 1) + j;
      if (i && j) indices.push(k-cols-2, k-1, k, k-cols-2, k, k-cols-1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function ornament(heart: boolean) {
  const shape = new THREE.Shape();
  if (heart) {
    shape.moveTo(0, -.82);
    shape.bezierCurveTo(-.37,-.5, -1,.02, -.89,.46);
    shape.bezierCurveTo(-.8,.9, -.25,.96, 0,.48);
    shape.bezierCurveTo(.25,.96, .8,.9, .89,.46);
    shape.bezierCurveTo(1,.02, .37,-.5, 0,-.82);
  } else {
    for (let i = 0; i < 10; i++) {
      const a = Math.PI * (.5 + i / 5), r = i % 2 ? .42 : .9;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a)*r, Math.sin(a)*r);
    }
    shape.closePath();
  }
  return new THREE.ExtrudeGeometry(shape, { depth: .08, bevelSize: .1, bevelThickness: .18, bevelSegments: 4, curveSegments: 8 });
}

function createPresent(scene: THREE.Scene, reduced: boolean, small: boolean) {
  const scatter = {value: 0};
  const ruby = finish(false,scatter), silk = finish(true,scatter);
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
    add(parent, new RoundedBoxGeometry(...size, 3, radius), mat, ...pos);

  const parcel = group(scene);
  const lid = group(parcel);
  box(parcel, ruby, [2.72,1.62,2.36], [0,-1.25,0], .076);
  box(parcel, silk, [.47,1.62,2.39], [0,-1.25,0], .027);
  box(parcel, silk, [2.75,1.62,.47], [0,-1.25,0], .027);
  box(parcel, finish(true,scatter,true), [2.55,.039,2.19], [0,-.423,0]);
  box(lid, ruby, [2.86,.48,2.5], [0,0,0], .055);
  box(lid, silk, [.48,.512,2.532], [0,0,0], .03);
  box(lid, silk, [2.894,.51,.48], [0,0,0], .03);

  const bow = group(lid);
  bow.rotation.y = .34;
  for (const s of [-1, 1]) {
    const loop: Point[] = [[0,.41,0],[s*.38,.75,-.09],[s*.98,1.04,-.06],
      [s*1.16,.84,.05],[s*1.05,.55,.18],[s*.68,.38,.16],[0,.40,0]];
    add(bow, fabric(loop,.51,[0,.06,1],s*.72),silk,0,0,0);
    const tail: Point[] = [[0,.42,.02],[s*.45,.36,.33],[s*.72,.32,.7],[s*.82,.34,1.19],
      [s*1.04,.28,1.47],[s*1.22,.04,1.53],[s*1.32,-.19,1.53],[s*1.51,-.28,1.4]];
    add(bow, fabric(tail,.4,[s,0,-.3],.39),silk,0,0,0);
  }
  box(bow,silk,[.5,.42,.57],[0,.485,.02],.14).rotation.z = -.12;

  const dust = reduced ? null : sampleGift(parcel,ruby,scatter,small);
  const burst = group(scene);
  const heart = ornament(true), star = ornament(false);
  const icons = [
    add(burst,heart,ruby,-.19,.04,.9),
    add(burst,star,silk,.62,.16,.96),
    add(burst,star,silk,-.95,.02,.6),
    add(burst,heart,ruby,2.12,.55,-.1),
    add(burst,star,silk,-2.09,.48,-.2),
    add(burst,heart,ruby,-1.94,-.73,-.1),
    add(burst,star,silk,2.01,-1.11,-.15),
  ];
  const confetti = new THREE.PlaneGeometry(.065,.145);
  for (let i = 0; i < 26; i++) {
    const angle = 2.4 * i;
    const radius = 2.08 + .32 * Math.sin(angle * 4.3);
    const shard = add(burst,confetti,i%4 ? silk : ruby,Math.cos(angle)*radius,Math.sin(angle)*radius,0);
    shard.rotation.set(i*.7,i*.3,angle);
  }

  const motes = new THREE.BufferGeometry();
  const dots = Array.from({length: 120}, (_,i) => {
    const a = 2.4*i, r = .24 + 2.07*(i/120);
    return [Math.cos(a)*r,Math.sin(a)*r*.77, .37];
  });
  motes.setAttribute('position',new THREE.Float32BufferAttribute(dots.flat(),3));
  const specks = new THREE.PointsMaterial({color:'#fff8c6',size:2,sizeAttenuation:false,transparent:true});
  burst.add(new THREE.Points(motes,specks));

  const pixels = document.createElement('canvas');
  pixels.width = pixels.height = 128;
  const ctx = pixels.getContext('2d')!;
  const halo = ctx.createRadialGradient(64,64,0,64,64,64);
  halo.addColorStop(0,'#fff7cd'); halo.addColorStop(.32,'#ffbe69a8'); halo.addColorStop(1,'#ff470000');
  ctx.fillStyle = halo;
  ctx.fillRect(0,0,128,128);
  const texture = new THREE.CanvasTexture(pixels);
  texture.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:texture, blending:THREE.AdditiveBlending, depthWrite:false}));
  scene.add(glow);
  glow.position.set(0,-.38,.22);
  glow.scale.set(4.45,2.75,1);

  return {
    pose(t: number, drift: number, turn: number, snap: number, seconds: number, height: number) {
      scatter.value = snap;
      dust?.(seconds,height);
      parcel.rotation.set(.265, -.46 + turn, -.038,'ZXY');
      parcel.position.y = .39 * (1 - t) + drift * .035;
      lid.position.set(-.13 * t,-.19 + (1.34 + .05*drift)*t,-.04 * t);
      lid.rotation.set(-.055*t,-.08*t,.18*t);
      burst.visible = glow.visible = t > .01;
      glow.material.opacity = t * (1 - snap);
      specks.opacity = 1 - snap;
      burst.scale.setScalar(t);
      burst.rotation.z = .03 * drift;
      icons.forEach((icon, i) => {
        icon.scale.setScalar([.33,.18,.13,.2,.14,.14,.15][i]);
        icon.rotation.set(.12*Math.cos(i), .42*Math.sin(i+drift), Math.sin(i*4-1)*.33 + drift*.08);
      });
    },
    dispose() {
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
    const gl = canvas.getContext('webgl2', {alpha:true, antialias:true, powerPreference:'low-power'});
    const fallback = host.firstElementChild as SVGSVGElement;
    if (!gl) {
      // The SVG also retains its independent opening and closing transition.
      if (reducedMotion || !fallback.animate) return;
      let fade = fallback.animate([{opacity:0, filter:'blur(9px)'},{opacity:1, filter:'blur(0)'}], 760);
      snap.current = () => {
        fade.cancel();
        fade = fallback.animate([{opacity:1},{opacity:.25, filter:'blur(6px)'},{opacity:1}], 1150);
      };
      return () => { fade.cancel(); snap.current = null; };
    }
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, context:gl, alpha:true, antialias:true });
    } catch {
      return; // Some devices expose a WebGL2 context but cannot initialise Three.
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-3,3,3,-3,.1,24);
    camera.position.z = 10;
    const present = createPresent(scene,reducedMotion,host.clientWidth < 425);
    canvas.style.cssText = 'width:100%;height:100%;position:absolute;inset:0;pointer-events:none';
    host.appendChild(canvas);
    let frame = 0;
    let previous = performance.now(), started = previous;
    let progress = Number(opened.current), target = progress;
    let amount = reducedMotion ? 0 : 1;
    let startAmount = amount, snapStart = previous;
    let yaw = 0, pointer = 0;
    let visible = true;
    const wake = () => {
      if (!frame && visible && !gl.isContextLost()) frame = requestAnimationFrame(draw);
    };
    function draw(now: number) {
      frame = 0;
      const dt = Math.min((now-previous)/1000, .06);
      previous = now;
      progress = reducedMotion ? target : THREE.MathUtils.clamp(progress + Math.sign(target-progress)*dt*1.15,0,1);
      const t = progress * progress * (3 - 2*progress);
      const age = (now - started)/1000;
      const sway = reducedMotion ? 0 : Math.sin(age*2.6) * Math.max(0, 1-age/5);
      yaw += (pointer-yaw)*(1-Math.exp(-dt*7));
      // Keep one playhead. A repeat click reverses the current assembly in place.
      const elapsed = Math.max(0, (now-snapStart)/1000);
      const out = (1 - startAmount) * .73;
      if (!reducedMotion) {
        amount = elapsed < out
          ? startAmount + elapsed/.73
          : Math.max(0,1 - (elapsed - out)/.91);
      }
      present.pose(t,sway,yaw,amount,now/1000,canvas.height);
      renderer.render(scene,camera);
      fallback.style.visibility = 'hidden';
      if (!reducedMotion && (progress !== target || amount > 0 || age < 5 || Math.abs(yaw-pointer) > .001)) wake();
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
      const half = Math.max(2.65, 2.55*h/w);
      camera.top = half;
      camera.bottom = -half;
      camera.right = half*w/h;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
      renderer.setSize(w,h,false);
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
      pointer = ((e.clientX-rect.left)/rect.width - .5)*.4;
      wake();
    };
    const leave = () => { pointer = 0; wake(); };
    const lost = () => { cancelAnimationFrame(frame); frame = 0; fallback.style.visibility = ''; };
    const restored = () => wake();
    canvas.addEventListener('webglcontextlost',lost);
    canvas.addEventListener('webglcontextrestored',restored);
    resize.observe(host);
    visibility.observe(host);
    if (!reducedMotion) {
      host.addEventListener('pointermove',move);
      host.addEventListener('pointerleave',leave);
    }
    return () => {
      animate.current = null;
      snap.current = null;
      resize.disconnect();
      visibility.disconnect();
      cancelAnimationFrame(frame);
      host.removeEventListener('pointermove',move);
      host.removeEventListener('pointerleave',leave);
      canvas.removeEventListener('webglcontextlost',lost);
      canvas.removeEventListener('webglcontextrestored',restored);
      canvas.remove();
      fallback.style.visibility = '';
      present.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  return (
    <div ref={stage} aria-hidden style={{position:'absolute', inset:0}}>
      <GiftIllustration open={open} reducedMotion={reducedMotion}/>
    </div>
  );
}
