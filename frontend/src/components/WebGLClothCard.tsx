import React, { useEffect, useRef, useState } from 'react';
import { WebsitePreview } from './WebsitePreview';
import type { Project } from '../data/projects';

interface WebGLClothCardProps {
  project: Project;
  index: number;
  reduced: boolean;
  aspect?: number;
  framed?: boolean;
  className?: string;
  onDraggingChange?: (dragging: boolean) => void;
  onTapWithoutDrag?: () => void;
}

const COLS = 46;
const ROWS = 42;
const SIZE = 0.90;
const ASPECT = 1.48;
const CH = SIZE;
const SPREAD = 0.98;
const PIN_ROLL_DEG = 0;
const FLUTTER = 0.35;
const DAMPING = 0.30;
const STIFFNESS = 0.60;
const CRUMPLE = 0.55;
const GRAB_RADIUS = 0.12;
const CARRY_RADIUS = 0.20;
const HOVER_WAVE_RADIUS = 0.42;
const GRAVITY = 2.6;
const TILT_DEG = 0;
const TURN_DEG = 0;
const PERSPECTIVE = 0.45;
const MAX_SPEED = 12;
const STEPS = 8;

// Subtle per-card accent tint so each cloth carries its own Lusion metallic glint within The Fabri's system
const ACCENT_SHADER_RGB: Record<string, [number, number, number]> = {
  yeahchutti: [0.95, 0.56, 0.34],
  'shri-krishna-high-school': [0.42, 0.66, 0.98],
  peblo: [0.85, 0.32, 0.46],
  fragrance: [0.86, 0.54, 0.32],
  eyewear: [0.96, 0.42, 0.14],
  pizza: [0.92, 0.30, 0.24],
  running: [0.22, 0.46, 0.98],
  coffee: [0.12, 0.78, 0.88],
  whale: [0.36, 0.66, 0.92],
};

const CLOTH_VERT = `
attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec2 aUv;
uniform vec3 uR0, uR1, uR2;
uniform float uCam, uZoom, uAspect;
uniform vec2 uCenter;
varying vec3 vPos;
varying vec3 vNorm;
varying vec2 vUv;
void main() {
  vec3 q = vec3(dot(uR0, aPos), dot(uR1, aPos), dot(uR2, aPos));
  vec3 n = vec3(dot(uR0, aNorm), dot(uR1, aNorm), dot(uR2, aNorm));
  float s = uCam / max(uCam - q.z, 0.001);
  vec2 scr = q.xy * s * uZoom;
  float x = 2.0 * (uCenter.x + scr.x / uAspect) - 1.0;
  float y = 1.0 - 2.0 * (uCenter.y - scr.y);
  gl_Position = vec4(x, y, -q.z * 0.5, 1.0);
  vPos = q;
  vNorm = n;
  vUv = aUv;
}
`;

// The Fabri obsidian/crimson/gold holographic silk shader (preserves client website readability + liquid metallic sheen)
const CLOTH_FRAG = `
precision highp float;
varying vec3 vPos;
varying vec3 vNorm;
varying vec2 vUv;
uniform sampler2D uTex;
uniform float uCam;
uniform float uHasTex;
uniform vec3 uTint;

float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

float studioBox(vec3 dir, vec3 center, vec2 halfSize, float soft) {
  vec3 up = abs(center.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  vec3 right = normalize(cross(up, center));
  vec3 ortho = cross(center, right);
  float dFwd = dot(dir, center);
  if (dFwd <= 0.0) return 0.0;
  vec2 p = vec2(dot(dir, right), dot(dir, ortho)) / dFwd;
  vec2 b = smoothstep(-soft, soft, halfSize - abs(p));
  return b.x * b.y * smoothstep(0.0, 0.25, dFwd);
}

vec3 fabriFoil(float p, vec3 accent) {
  // Deep crimson, rose-gold & obsidian violet shimmer spectrum tuned to The Fabri theme
  vec3 base = vec3(0.78, 0.48, 0.56);
  vec3 amp = vec3(0.22, 0.24, 0.22);
  vec3 spectrum = clamp(base + amp * cos(6.28318 * (p + vec3(0.0, 0.14, 0.34))), 0.0, 1.0);
  return mix(spectrum, clamp(accent * 1.15, 0.0, 1.0), 0.22);
}

void main() {
  vec3 n = normalize(vNorm);
  bool back = n.z < 0.0;
  if (back) n = -n;

  vec3 V = normalize(vec3(0.0, 0.0, uCam) - vPos);
  vec3 Rf = reflect(-V, n);
  vec3 KEY = normalize(vec3(-0.42, 0.48, 0.78));
  float nv = clamp(dot(n, V), 0.0, 1.0);
  float nl = max(dot(n, KEY), 0.0);

  vec3 texSample = uHasTex > 0.5 ? texture2D(uTex, vUv).rgb : vec3(0.08, 0.04, 0.07);
  vec3 print = pow(max(texSample, vec3(0.0)), vec3(2.2));

  float shade = 0.56 + 0.62 * nl + 0.08 * n.y;
  float key = pow(max(dot(Rf, KEY), 0.0), 28.0);
  float strip = studioBox(Rf, normalize(vec3(0.08, 0.93, 0.36)), vec2(1.1, 0.07), 0.22);
  float side = studioBox(Rf, normalize(vec3(0.86, 0.12, 0.50)), vec2(0.06, 0.85), 0.20);
  float fill = studioBox(Rf, KEY, vec2(0.42, 0.30), 0.35);

  float phase = 2.6 * (0.85 * dot(n.xy, vec2(0.6, 0.8)) + 0.75 * (1.0 - nv) + 0.3 * dot(Rf.xy, vec2(-0.8, 0.6)))
              + 0.35 * sin(5.0 * vUv.x + 7.0 * vUv.y);
  vec3 holo = mix(vec3(1.0), pow(fabriFoil(phase, uTint), vec3(2.2)), 0.75);

  float l = lum(print);
  float gloss = mix(1.0, 0.38, smoothstep(0.55, 0.90, l));
  vec3 spec = holo * gloss * mix(vec3(1.0), print * 2.1 + 0.08, 0.58)
            * (0.28 * key + 0.10 * strip + 0.07 * side + 0.02 * fill);

  vec3 colour = print * shade + spec + holo * print * 0.42 * pow(1.0 - nv, 3.0);

  if (back) {
    vec3 foil = (vec3(0.28, 0.07, 0.12) + uTint * 0.16) * (0.35 + 0.9 * nl) + spec * 1.25;
    colour = mix(foil, print * shade, 0.35);
  }

  // Smooth highlight roll-off above 0.8
  vec3 over = max(colour - vec3(0.8), vec3(0.0));
  colour = min(colour, vec3(0.8)) + 0.2 * (1.0 - exp(-over / 0.2));

  gl_FragColor = vec4(pow(max(colour, vec3(0.0)), vec3(1.0 / 2.2)), 1.0);
}
`;

const SHADOW_MASK_VERT = `
attribute vec3 aPos;
uniform vec3 uR0, uR1, uR2;
uniform float uCam, uZoom, uAspect;
uniform vec2 uCenter;
void main() {
  vec3 q = vec3(dot(uR0, aPos), dot(uR1, aPos), dot(uR2, aPos));
  float s = uCam / max(uCam - q.z, 0.001);
  vec2 scr = q.xy * s * uZoom;
  float x = 2.0 * (uCenter.x + scr.x / uAspect) - 1.0;
  float y = 1.0 - 2.0 * (uCenter.y - scr.y);
  gl_Position = vec4(x, y, 0.0, 1.0);
}
`;

const SHADOW_MASK_FRAG = `
precision mediump float;
void main() { gl_FragColor = vec4(1.0); }
`;

const BLUR_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const BLUR_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uMask;
uniform vec2 uStep;
uniform vec2 uShift;
void main() {
  float sum = 0.0;
  float norm = 0.0;
  for (int ix = -3; ix <= 3; ix++) {
    for (int iy = -3; iy <= 3; iy++) {
      float fx = float(ix);
      float fy = float(iy);
      float d2 = fx * fx + fy * fy;
      float w = exp(-d2 / 6.0);
      vec2 uv = clamp(vUv - uShift + vec2(fx, fy) * uStep, 0.0, 1.0);
      sum += texture2D(uMask, uv).a * w;
      norm += w;
    }
  }
  float a = (sum / norm) * 0.38;
  vec3 col = vec3(0.03, 0.01, 0.04) * a;
  gl_FragColor = vec4(col, a);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(gl: WebGLRenderingContext, vSrc: string, fSrc: string) {
  const v = compileShader(gl, gl.VERTEX_SHADER, vSrc);
  const f = compileShader(gl, gl.FRAGMENT_SHADER, fSrc);
  if (!v || !f) return null;
  const p = gl.createProgram();
  if (!p) return null;
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

function ridge(x: number) {
  const s = Math.sin(x);
  return Math.sqrt(s * s + 0.03) - 0.64;
}

export const WebGLClothCard: React.FC<WebGLClothCardProps> = ({
  project,
  index,
  reduced,
  aspect,
  framed = false,
  className,
  onDraggingChange,
  onTapWithoutDrag,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const [hoverState, setHoverState] = useState<'idle' | 'over' | 'held'>('idle');

  const onDraggingRef = useRef(onDraggingChange);
  const onTapRef = useRef(onTapWithoutDrag);
  onDraggingRef.current = onDraggingChange;
  onTapRef.current = onTapWithoutDrag;

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas || (framed && reduced) || fallback) return;

    const cw = CH * (aspect ?? ASPECT);
    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setFallback(true);
      return;
    }

    const progCloth = createProgram(gl, CLOTH_VERT, CLOTH_FRAG);
    const progMask = createProgram(gl, SHADOW_MASK_VERT, SHADOW_MASK_FRAG);
    const progBlur = createProgram(gl, BLUR_VERT, BLUR_FRAG);
    if (!progCloth || !progMask || !progBlur) {
      setFallback(true);
      return;
    }

    // Hang naturally with left pin higher and studio 3D angle
    const rollDeg = PIN_ROLL_DEG;
    const rollRad = (rollDeg * Math.PI) / 180;
    const tiltRad = (TILT_DEG * Math.PI) / 180;
    const turnRad = (TURN_DEG * Math.PI) / 180;

    const R0: [number, number, number] = [Math.cos(turnRad), 0, Math.sin(turnRad)];
    const R1: [number, number, number] = [
      Math.sin(tiltRad) * Math.sin(turnRad),
      Math.cos(tiltRad),
      -Math.sin(tiltRad) * Math.cos(turnRad),
    ];
    const R2: [number, number, number] = [
      -Math.cos(tiltRad) * Math.sin(turnRad),
      Math.sin(tiltRad),
      Math.cos(tiltRad) * Math.cos(turnRad),
    ];
    const CAM = Math.exp(Math.log(18) * (1 - PERSPECTIVE) + Math.log(1.7) * PERSPECTIVE);

    // Cloth grid points (Verlet state)
    const count = COLS * ROWS;
    const pos = new Float32Array(count * 3);
    const prev = new Float32Array(count * 3);
    const norm = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    const restPos = new Float32Array(count * 3);
    const pinned = new Uint8Array(count);

    const topLeftIdx = (ROWS - 1) * COLS;
    const topRightIdx = ROWS * COLS - 1;
    pinned[topLeftIdx] = 1;
    pinned[topRightIdx] = 1;

    const spread = framed ? 1 : SPREAD;
    const half = 0.5 * cw * spread;
    const topY = 0.5 * CH;
    const pinLX = -half * Math.cos(rollRad);
    const pinLY = topY + half * Math.sin(rollRad);
    const pinRX = half * Math.cos(rollRad);
    const pinRY = topY - half * Math.sin(rollRad);

    for (let r = 0; r < ROWS; r++) {
      const v = r / (ROWS - 1);
      for (let c = 0; c < COLS; c++) {
        const u = c / (COLS - 1);
        const i = r * COLS + c;
        const i3 = i * 3;
        const i2 = i * 2;
        const fx = (u - 0.5) * cw;
        const fy = (v - 0.5) * CH;
        const fz = framed ? 0 :
          CRUMPLE *
          0.045 *
          CH *
          (ridge(2.7 * u + 2.9 * v + 0.7) +
            0.8 * ridge(-2.6 * u + 3.3 * v + 2.1) +
            0.5 * Math.sin(4.9 * u - 1.4 * v + 2.2) +
            0.55 * ridge(1.1 * u + 6.4 * v + 1.3) +
            0.4 * ridge(8.3 * u + 3.9 * v + 0.2) +
            0.3 * ridge(-5.7 * u + 9.1 * v + 1.6));

        // Keep the screenshot aligned to its frame while the interior responds to drags.
        if (framed && (r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1)) {
          pinned[i] = 1;
        }
        restPos[i3] = fx;
        restPos[i3 + 1] = fy;
        restPos[i3 + 2] = fz;

        uvs[i2] = u;
        uvs[i2 + 1] = 1 - v;

        // Starting pose scaled & tilted with pin roll around top midpoint (0, topY)
        const scaleX = spread + (1 - spread) * (1 - v) * (1 - v);
        const sx = fx * scaleX;
        const dy = fy - topY;
        const wx = sx * Math.cos(rollRad) - dy * Math.sin(rollRad);
        const wy = topY + sx * Math.sin(rollRad) + dy * Math.cos(rollRad);

        if (i === topLeftIdx) {
          pos[i3] = pinLX;
          pos[i3 + 1] = pinLY;
          pos[i3 + 2] = 0;
        } else if (i === topRightIdx) {
          pos[i3] = pinRX;
          pos[i3 + 1] = pinRY;
          pos[i3 + 2] = 0;
        } else {
          pos[i3] = wx;
          pos[i3 + 1] = wy;
          pos[i3 + 2] = fz;
        }
        prev[i3] = pos[i3];
        prev[i3 + 1] = pos[i3 + 1];
        prev[i3 + 2] = pos[i3 + 2];
      }
    }

    // Tether flat distances from pins
    const tetherL = new Float32Array(count);
    const tetherR = new Float32Array(count);
    const lxFlat = -0.5 * cw;
    const rxFlat = 0.5 * cw;
    const tyFlat = 0.5 * CH;
    for (let i = 0; i < count; i++) {
      const fx = restPos[i * 3];
      const fy = restPos[i * 3 + 1];
      tetherL[i] = Math.hypot(fx - lxFlat, fy - tyFlat) * 1.02;
      tetherR[i] = Math.hypot(fx - rxFlat, fy - tyFlat) * 1.02;
    }

    // Build distance constraints
    const linkA: number[] = [];
    const linkB: number[] = [];
    const linkRest: number[] = [];
    const linkStiff: number[] = [];
    const addLink = (a: number, b: number, stiff: number) => {
      linkA.push(a);
      linkB.push(b);
      const dx = restPos[a * 3] - restPos[b * 3];
      const dy = restPos[a * 3 + 1] - restPos[b * 3 + 1];
      const dz = restPos[a * 3 + 2] - restPos[b * 3 + 2];
      linkRest.push(Math.hypot(dx, dy, dz));
      linkStiff.push(stiff);
    };

    const bend = 0.02 + (STIFFNESS - 0.02) * 0.60;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        if (c + 1 < COLS) addLink(i, i + 1, 1.0);
        if (r + 1 < ROWS) addLink(i, i + COLS, 1.0);
        if (c + 1 < COLS && r + 1 < ROWS) {
          addLink(i, i + COLS + 1, 0.5);
          addLink(i + 1, i + COLS, 0.5);
        }
        if (c + 2 < COLS) addLink(i, i + 2, bend);
        if (r + 2 < ROWS) addLink(i, i + 2 * COLS, bend);
        if (c + 5 < COLS) addLink(i, i + 5, bend * 0.5);
        if (r + 5 < ROWS) addLink(i, i + 5 * COLS, bend * 0.5);
      }
    }
    const lA = new Int32Array(linkA);
    const lB = new Int32Array(linkB);
    const lRest = new Float32Array(linkRest);
    const lStiff = new Float32Array(linkStiff);
    const numLinks = lA.length;

    // Indexed triangle mesh
    const indices = new Uint16Array((COLS - 1) * (ROWS - 1) * 6);
    let ptr = 0;
    for (let r = 0; r < ROWS - 1; r++) {
      for (let c = 0; c < COLS - 1; c++) {
        const a = r * COLS + c;
        const b = a + 1;
        const d = a + COLS;
        const e = d + 1;
        indices[ptr++] = a;
        indices[ptr++] = b;
        indices[ptr++] = d;
        indices[ptr++] = b;
        indices[ptr++] = e;
        indices[ptr++] = d;
      }
    }

    // GL Buffers & Texture
    const posBuf = gl.createBuffer();
    const normBuf = gl.createBuffer();
    const uvBuf = gl.createBuffer();
    const idxBuf = gl.createBuffer();
    const quadBuf = gl.createBuffer();

    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    // Offscreen 1/8 shadow mask target
    const maskFbo = gl.createFramebuffer();
    const maskTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, maskTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    let maskW = 1;
    let maskH = 1;
    let viewW = 1;
    let viewH = 1;
    let heroH = 300;
    let aspectRatio = 1.2;
    let zoom = 1;
    const cx = 0.5;
    const isCompactAspect = aspect !== undefined && aspect < 1.2;
    const cy = framed || isCompactAspect ? 0.50 : 0.49;

    const updateView = () => {
      const rect = wrap.getBoundingClientRect();
      heroH = Math.max(120, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewW = Math.max(1, Math.round(rect.width * dpr));
      viewH = Math.max(1, Math.round(rect.height * dpr));
      canvas.width = viewW;
      canvas.height = viewH;
      aspectRatio = viewW / viewH;
      const fill = isCompactAspect ? 0.95 : 0.97;
      zoom = framed ? Math.max(aspectRatio / cw, 1 / CH) : Math.min(1.6, ((fill + 0.01) * aspectRatio) / cw, fill / CH);

      maskW = Math.max(16, Math.round(viewW / 8));
      maskH = Math.max(16, Math.round(viewH / 8));
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, maskW, maskH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, maskFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, maskTex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    updateView();

    const ro = new ResizeObserver(() => {
      updateView();
      draw();
    });
    ro.observe(wrap);

    // Load client website capture texture
    const clothTex = gl.createTexture();
    let hasTex = 0;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      gl.bindTexture(gl.TEXTURE_2D, clothTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      const isPOT = (n: number) => n > 0 && (n & (n - 1)) === 0;
      if (isPOT(img.naturalWidth) && isPOT(img.naturalHeight)) {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        const ext = gl.getExtension('EXT_texture_filter_anisotropic');
        if (ext) {
          const max = gl.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT);
          gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, max || 8));
        }
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      hasTex = 1;
      draw();
    };
    img.onerror = () => setFallback(true);
    img.src = project.thumbnail;

    // Grab / drag state
    let grabbedIdx = -1;
    let grabViewDepth = 0;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    let pointerScrX = 0;
    let pointerScrY = 0;
    const carryWeights = new Float32Array(count);
    const heldMask = new Uint8Array(count);
    let simTime = index * 2.1;
    let sweepForward = true;
    interface FlagWave {
      wx: number;
      wy: number;
      dx: number;
      dy: number;
      age: number;
      amp: number;
    }
    const flagWaves: FlagWave[] = [];
    let entranceAge = 999;

    const toScreenUnits = (clientX: number, clientY: number): [number, number] => {
      const rect = canvas.getBoundingClientRect();
      const x = (((clientX - rect.left) / rect.width - cx) * aspectRatio) / zoom;
      const y = (cy - (clientY - rect.top) / rect.height) / zoom;
      return [x, y];
    };

    const pickVertex = (sx: number, sy: number) => {
      let best = -1;
      let bestScore = Infinity;
      let bestDepth = 0;
      let bestDX = 0;
      let bestDY = 0;
      const radius = GRAB_RADIUS / zoom;
      for (let i = 0; i < count; i++) {
        if (pinned[i]) continue;
        const px = pos[i * 3];
        const py = pos[i * 3 + 1];
        const pz = pos[i * 3 + 2];
        const qx = R0[0] * px + R0[1] * py + R0[2] * pz;
        const qy = R1[0] * px + R1[1] * py + R1[2] * pz;
        const qz = R2[0] * px + R2[1] * py + R2[2] * pz;
        const s = CAM / Math.max(CAM - qz, 0.001);
        const vx = qx * s;
        const vy = qy * s;
        const dist = Math.hypot(vx - sx, vy - sy);
        if (dist <= radius) {
          const score = dist - 0.08 * qz;
          if (score < bestScore) {
            bestScore = score;
            best = i;
            bestDepth = qz;
            bestDX = vx - sx;
            bestDY = vy - sy;
          }
        }
      }
      return { best, bestDepth, bestDX, bestDY };
    };

    const stepPhysics = (h: number, overrideDamping?: number, skipWind = false) => {
      simTime += h;
      const d = Math.exp(-(0.15 + 5.85 * (overrideDamping ?? DAMPING)) * h);
      const gust = 0.6 + 0.4 * Math.sin(0.37 * simTime) * Math.sin(0.23 * simTime + 1.0);
      const wind = skipWind || framed ? 0 : FLUTTER * 2.4 * gust * (GRAVITY / 2.6);
      const h2 = h * h;
      const maxD = MAX_SPEED * h;

      heldMask.fill(0);
      if (grabbedIdx >= 0 && !reduced) {
        const vx = pointerScrX + grabOffsetX;
        const vy = pointerScrY + grabOffsetY;
        const invS = Math.max(CAM - grabViewDepth, 0.001) / CAM;
        const qx = vx * invS;
        const qy = vy * invS;
        const qz = grabViewDepth;
        // Inverse orthogonal rotation = R^T * q
        let tx = R0[0] * qx + R1[0] * qy + R2[0] * qz;
        let ty = R0[1] * qx + R1[1] * qy + R2[1] * qz;
        let tz = R0[2] * qx + R1[2] * qy + R2[2] * qz;

        // Apply tethers to grabbed target
        for (const [pinX, pinY, lim] of [
          [pinLX, pinLY, tetherL[grabbedIdx]],
          [pinRX, pinRY, tetherR[grabbedIdx]],
        ] as const) {
          const dx = tx - pinX;
          const dy = ty - pinY;
          const dist = Math.hypot(dx, dy, tz);
          if (dist > lim && dist > 1e-6) {
            const scale = lim / dist;
            tx = pinX + dx * scale;
            ty = pinY + dy * scale;
            tz *= scale;
          }
        }

        const g3 = grabbedIdx * 3;
        const dxG = tx - pos[g3];
        const dyG = ty - pos[g3 + 1];
        const dzG = tz - pos[g3 + 2];

        for (let i = 0; i < count; i++) {
          const w = carryWeights[i];
          if (w <= 0 || pinned[i]) continue;
          const i3 = i * 3;
          pos[i3] += dxG * w;
          pos[i3 + 1] += dyG * w;
          pos[i3 + 2] += dzG * w;
          prev[i3] += dxG * w;
          prev[i3 + 1] += dyG * w;
          prev[i3 + 2] += dzG * w;
          if (w >= 0.98) heldMask[i] = 1;
        }
      }

      if (!skipWind && !reduced) {
        if (entranceAge < 0.36) {
          entranceAge += h;
        }
        for (let w = flagWaves.length - 1; w >= 0; w--) {
          flagWaves[w].age += h;
          if (flagWaves[w].age >= 0.48) flagWaves.splice(w, 1);
        }
      }

      const activeEntrance = !framed && !skipWind && !reduced && entranceAge < 0.36;
      const entranceEnv = activeEntrance ? Math.sin((entranceAge / 0.36) * Math.PI) : 0;

      // Verlet integration
      for (let i = 0; i < count; i++) {
        if (pinned[i] || heldMask[i]) continue;
        const i3 = i * 3;
        let vx = (pos[i3] - prev[i3]) * d;
        let vy = (pos[i3 + 1] - prev[i3 + 1]) * d;
        let vz = (pos[i3 + 2] - prev[i3 + 2]) * d;

        const r = Math.floor(i / COLS);
        const c = i % COLS;
        const u = c / (COLS - 1);
        const v = r / (ROWS - 1);

        let ax = 0;
        let ay = framed ? 0 : -GRAVITY;
        let az = 0;
        if (wind > 0) {
          const s1 = Math.sin(9.1 * u - 3.7 * v + 3.1 * simTime);
          const s2 = Math.sin(6.3 * u + 7.9 * v - 2.3 * simTime + 1.3);
          const s3 = Math.sin(2.9 * u + 1.7 * simTime + 0.8 * Math.sin(0.5 * simTime)) * Math.cos(2.3 * v - 0.9 * simTime);
          ax = wind * 0.25 * Math.sin(3.3 * v + 1.1 * simTime + u);
          ay = wind * 0.1 * s2 - GRAVITY;
          az = wind * (0.45 * s1 + 0.35 * s2 + 0.3 * s3);
        }

        if (activeEntrance) {
          const entranceScale = isCompactAspect ? 0.35 : 1.0;
          const hang = 0.2 + 0.8 * (1 - v);
          const wv = Math.sin(u * 4.0 - v * 1.5 - entranceAge * 10.0);
          ax += 1.6 * entranceScale * entranceEnv * (1 - v) * Math.cos(u * 2.5 - entranceAge * 7.0);
          az += 4.8 * entranceScale * entranceEnv * hang * wv;
        }

        if (!skipWind && !reduced && flagWaves.length > 0) {
          const px = pos[i3];
          const py = pos[i3 + 1];
          const radius = HOVER_WAVE_RADIUS * CH;
          const freedom = 0.18 + 0.82 * (1 - v);
          for (let w = 0; w < flagWaves.length; w++) {
            const fw = flagWaves[w];
            const dxW = px - fw.wx;
            const dyW = py - fw.wy;
            const distSq = dxW * dxW + dyW * dyW;
            if (distSq >= radius * radius) continue;
            const dist = Math.sqrt(distSq);
            const ring = Math.exp(-dist * dist * 14.0) * Math.exp(-fw.age * 4.5) * Math.cos(dist * 11.0 - fw.age * 15.0) * freedom;
            ax += fw.dx * 75.0 * ring;
            ay += fw.dy * 55.0 * ring;
            az += fw.amp * ring;
          }
        }

        vx += ax * h2;
        vy += ay * h2;
        vz += az * h2;

        const spd = Math.hypot(vx, vy, vz);
        if (spd > maxD && spd > 1e-7) {
          const sc = maxD / spd;
          vx *= sc;
          vy *= sc;
          vz *= sc;
        }

        prev[i3] = pos[i3];
        prev[i3 + 1] = pos[i3 + 1];
        prev[i3 + 2] = pos[i3 + 2];
        pos[i3] += vx;
        pos[i3 + 1] += vy;
        pos[i3 + 2] += vz;
      }

      // Alternating constraint sweep
      const startL = sweepForward ? 0 : numLinks - 1;
      const endL = sweepForward ? numLinks : -1;
      const incL = sweepForward ? 1 : -1;
      sweepForward = !sweepForward;

      for (let k = startL; k !== endL; k += incL) {
        const a = lA[k];
        const b = lB[k];
        const fixA = pinned[a] || heldMask[a];
        const fixB = pinned[b] || heldMask[b];
        if (fixA && fixB) continue;

        const a3 = a * 3;
        const b3 = b * 3;
        const dx = pos[b3] - pos[a3];
        const dy = pos[b3 + 1] - pos[a3 + 1];
        const dz = pos[b3 + 2] - pos[a3 + 2];
        const len = Math.hypot(dx, dy, dz);
        if (len < 1e-6) continue;
        const corr = ((len - lRest[k]) / len) * lStiff[k];
        if (!fixA && !fixB) {
          const halfC = 0.5 * corr;
          pos[a3] += dx * halfC;
          pos[a3 + 1] += dy * halfC;
          pos[a3 + 2] += dz * halfC;
          pos[b3] -= dx * halfC;
          pos[b3 + 1] -= dy * halfC;
          pos[b3 + 2] -= dz * halfC;
        } else if (fixA) {
          pos[b3] -= dx * corr;
          pos[b3 + 1] -= dy * corr;
          pos[b3 + 2] -= dz * corr;
        } else {
          pos[a3] += dx * corr;
          pos[a3 + 1] += dy * corr;
          pos[a3 + 2] += dz * corr;
        }
      }

      // Dual pin tether clamp
      for (let i = 0; i < count; i++) {
        if (pinned[i]) continue;
        const i3 = i * 3;
        const dxL = pos[i3] - pinLX;
        const dyL = pos[i3 + 1] - pinLY;
        const dzL = pos[i3 + 2];
        const distL = Math.hypot(dxL, dyL, dzL);
        if (distL > tetherL[i] && distL > 1e-6) {
          const s = tetherL[i] / distL;
          pos[i3] = pinLX + dxL * s;
          pos[i3 + 1] = pinLY + dyL * s;
          pos[i3 + 2] = dzL * s;
        }
        const dxR = pos[i3] - pinRX;
        const dyR = pos[i3 + 1] - pinRY;
        const dzR = pos[i3 + 2];
        const distR = Math.hypot(dxR, dyR, dzR);
        if (distR > tetherR[i] && distR > 1e-6) {
          const s = tetherR[i] / distR;
          pos[i3] = pinRX + dxR * s;
          pos[i3 + 1] = pinRY + dyR * s;
          pos[i3 + 2] = dzR * s;
        }
      }
    };

    // Only hanging cloth needs to settle under gravity.
    if (!framed) {
      for (let s = 0; s < 360; s++) stepPhysics(1 / 240, 1, true);
    }
    prev.set(pos);

    const computeNormals = () => {
      for (let r = 0; r < ROWS; r++) {
        const rPrev = Math.max(0, r - 1);
        const rNext = Math.min(ROWS - 1, r + 1);
        for (let c = 0; c < COLS; c++) {
          const cPrev = Math.max(0, c - 1);
          const cNext = Math.min(COLS - 1, c + 1);
          const l3 = (r * COLS + cPrev) * 3;
          const right3 = (r * COLS + cNext) * 3;
          const d3 = (rPrev * COLS + c) * 3;
          const u3 = (rNext * COLS + c) * 3;

          const ux = pos[right3] - pos[l3];
          const uy = pos[right3 + 1] - pos[l3 + 1];
          const uz = pos[right3 + 2] - pos[l3 + 2];

          const vx = pos[u3] - pos[d3];
          const vy = pos[u3 + 1] - pos[d3 + 1];
          const vz = pos[u3 + 2] - pos[d3 + 2];

          let nx = uy * vz - uz * vy;
          let ny = uz * vx - ux * vz;
          let nz = ux * vy - uy * vx;
          const l = Math.hypot(nx, ny, nz) || 1;
          const i3 = (r * COLS + c) * 3;
          norm[i3] = nx / l;
          norm[i3 + 1] = ny / l;
          norm[i3 + 2] = nz / l;
        }
      }
    };

    const accent = ACCENT_SHADER_RGB[project.id] ?? [0.85, 0.25, 0.36];

    const draw = () => {
      computeNormals();

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.bufferData(gl.ARRAY_BUFFER, norm, gl.DYNAMIC_DRAW);

      // 1. Offscreen 1/8th Gaussian shadow mask
      gl.bindFramebuffer(gl.FRAMEBUFFER, maskFbo);
      gl.viewport(0, 0, maskW, maskH);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(progMask);
      const mPosLoc = gl.getAttribLocation(progMask, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(mPosLoc);
      gl.vertexAttribPointer(mPosLoc, 3, gl.FLOAT, false, 0, 0);
      gl.uniform3fv(gl.getUniformLocation(progMask, 'uR0'), R0);
      gl.uniform3fv(gl.getUniformLocation(progMask, 'uR1'), R1);
      gl.uniform3fv(gl.getUniformLocation(progMask, 'uR2'), R2);
      gl.uniform1f(gl.getUniformLocation(progMask, 'uCam'), CAM);
      gl.uniform1f(gl.getUniformLocation(progMask, 'uZoom'), zoom);
      gl.uniform1f(gl.getUniformLocation(progMask, 'uAspect'), aspectRatio);
      gl.uniform2f(gl.getUniformLocation(progMask, 'uCenter'), cx, cy);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);

      // 2. Main viewport
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, viewW, viewH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // Soft blurred drop shadow composite
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(progBlur);
      const bPosLoc = gl.getAttribLocation(progBlur, 'aPos');
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(bPosLoc);
      gl.vertexAttribPointer(bPosLoc, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.uniform1i(gl.getUniformLocation(progBlur, 'uMask'), 0);
      const tapScale = 0.9 + (1.5 * zoom * heroH) / 724;
      gl.uniform2f(gl.getUniformLocation(progBlur, 'uStep'), tapScale / maskW, tapScale / maskH);
      gl.uniform2f(gl.getUniformLocation(progBlur, 'uShift'), (-0.012 * zoom) / aspectRatio, -0.045 * zoom);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // 3. Draw Cloth
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);

      gl.useProgram(progCloth);
      const cPosLoc = gl.getAttribLocation(progCloth, 'aPos');
      const cNormLoc = gl.getAttribLocation(progCloth, 'aNorm');
      const cUvLoc = gl.getAttribLocation(progCloth, 'aUv');

      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.enableVertexAttribArray(cPosLoc);
      gl.vertexAttribPointer(cPosLoc, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
      gl.enableVertexAttribArray(cNormLoc);
      gl.vertexAttribPointer(cNormLoc, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.enableVertexAttribArray(cUvLoc);
      gl.vertexAttribPointer(cUvLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform3fv(gl.getUniformLocation(progCloth, 'uR0'), R0);
      gl.uniform3fv(gl.getUniformLocation(progCloth, 'uR1'), R1);
      gl.uniform3fv(gl.getUniformLocation(progCloth, 'uR2'), R2);
      gl.uniform1f(gl.getUniformLocation(progCloth, 'uCam'), CAM);
      gl.uniform1f(gl.getUniformLocation(progCloth, 'uZoom'), zoom);
      gl.uniform1f(gl.getUniformLocation(progCloth, 'uAspect'), aspectRatio);
      gl.uniform2f(gl.getUniformLocation(progCloth, 'uCenter'), cx, cy);
      gl.uniform1f(gl.getUniformLocation(progCloth, 'uHasTex'), hasTex);
      gl.uniform3fv(gl.getUniformLocation(progCloth, 'uTint'), accent);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, clothTex);
      gl.uniform1i(gl.getUniformLocation(progCloth, 'uTex'), 0);

      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
      gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
    };

    draw();

    // Pointer, hover-wave & touch handling (still at rest, waves like touching a flag on hover)
    let downX = 0;
    let downY = 0;
    let activePointerId: number | null = null;
    let onScreen = false;
    let raf = 0;
    let lastNow = performance.now();
    let activeUntil = 0;
    let hasEnteredOnce = false;
    let wasOverCloth = false;
    let lastHoverSX = 0;
    let lastHoverSY = 0;

    const frame = (now: number) => {
      raf = 0;
      if (!onScreen || document.hidden) return;
      const dt = Math.min((now - lastNow) / 1000, 1 / 30);
      lastNow = now;
      if (!reduced || grabbedIdx >= 0) {
        const h = dt / STEPS;
        for (let s = 0; s < STEPS; s++) stepPhysics(h, undefined, reduced);
        draw();
      }
      const keepSimulating = grabbedIdx >= 0 || (!reduced && onScreen && (!framed || now < activeUntil));

      if (keepSimulating) {
        raf = requestAnimationFrame(frame);
      }
    };

    const isInViewport = () => {
      const r = wrap.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      return r.height > 0 && r.top < vh + 60 && r.bottom > -60;
    };

    const wakePhysics = (durationMs: number) => {
      if (reduced && grabbedIdx < 0) return;
      if (!onScreen) onScreen = isInViewport();
      const target = performance.now() + durationMs;
      if (target > activeUntil) activeUntil = target;
      if (!raf && onScreen && !document.hidden) {
        lastNow = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    const applyFlagBrush = (bestIdx: number, sweepDX: number, sweepDY: number, pulse = 0) => {
      if (reduced || grabbedIdx >= 0 || bestIdx < 0) return;
      const b3 = bestIdx * 3;
      const speed = Math.hypot(sweepDX, sweepDY);
      const amp = Math.min(12.0, 5.0 + speed * 58.0 + pulse * 3.5);
      if (flagWaves.length >= 3) flagWaves.shift();
      flagWaves.push({
        wx: pos[b3],
        wy: pos[b3 + 1],
        dx: sweepDX,
        dy: sweepDY,
        age: 0,
        amp,
      });
      wakePhysics(2400);
    };

    const releaseGrab = () => {
      if (grabbedIdx >= 0) {
        grabbedIdx = -1;
        onDraggingRef.current?.(false);
        setHoverState('over');
        wakePhysics(2000);
      }
      activePointerId = null;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      dragged = false;
      downX = e.clientX;
      downY = e.clientY;
      const [sx, sy] = toScreenUnits(e.clientX, e.clientY);
      const { best, bestDepth, bestDX, bestDY } = pickVertex(sx, sy);
      if (best < 0) return;

      grabbedIdx = best;
      grabViewDepth = bestDepth;
      grabOffsetX = bestDX;
      grabOffsetY = bestDY;
      pointerScrX = sx;
      pointerScrY = sy;
      activePointerId = e.pointerId;

      const gx = restPos[best * 3];
      const gy = restPos[best * 3 + 1];
      const carryR = CARRY_RADIUS * CH;
      for (let i = 0; i < count; i++) {
        if (pinned[i]) {
          carryWeights[i] = 0;
        } else if (i === best) {
          carryWeights[i] = 1;
        } else {
          const d = Math.hypot(restPos[i * 3] - gx, restPos[i * 3 + 1] - gy) / carryR;
          if (d < 1) {
            const k = 1 - d * d;
            carryWeights[i] = k * k;
          } else {
            carryWeights[i] = 0;
          }
        }
      }

      try { canvas.setPointerCapture(e.pointerId); } catch {}
      onDraggingRef.current?.(true);
      setHoverState('held');
      wakePhysics(2200);
    };

    const onPointerMove = (e: PointerEvent) => {
      const [sx, sy] = toScreenUnits(e.clientX, e.clientY);
      if (grabbedIdx >= 0 && (activePointerId === null || e.pointerId === activePointerId)) {
        pointerScrX = sx;
        pointerScrY = sy;
        wakePhysics(2000);
        return;
      }
      if (e.pointerType === 'mouse') {
        const { best } = pickVertex(sx, sy);
        const over = best >= 0;
        setHoverState(over ? 'over' : 'idle');
        if (over) {
          if (!wasOverCloth) {
            wasOverCloth = true;
            lastHoverSX = sx;
            lastHoverSY = sy;
            applyFlagBrush(best, 0.02, -0.01, 1);
          } else {
            const dx = Math.max(-0.18, Math.min(0.18, sx - lastHoverSX));
            const dy = Math.max(-0.18, Math.min(0.18, sy - lastHoverSY));
            lastHoverSX = sx;
            lastHoverSY = sy;
            if (Math.hypot(dx, dy) > 0.004) {
              applyFlagBrush(best, dx, dy, 0.35);
            }
          }
        } else {
          wasOverCloth = false;
        }
      }
    };

    let dragged = false;
    const suppressDragClick = (e: MouseEvent) => {
      if (dragged) e.preventDefault();
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const wasHeld = grabbedIdx >= 0;
      dragged = wasHeld && dist >= 6;
      releaseGrab();
      if (wasHeld && dist < 6) onTapRef.current?.();
    };

    const onTouchStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const [sx, sy] = toScreenUnits(t.clientX, t.clientY);
      const { best } = pickVertex(sx, sy);
      if (best >= 0) e.preventDefault();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (grabbedIdx >= 0) e.preventDefault();
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };

    const onPointerLeave = () => {
      wasOverCloth = false;
      if (grabbedIdx < 0) setHoverState('idle');
    };

    if (framed) canvas.addEventListener('click', suppressDragClick);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointercancel', releaseGrab);
    canvas.addEventListener('lostpointercapture', releaseGrab);
    canvas.addEventListener('pointerleave', onPointerLeave);
    if (!framed) {
      canvas.addEventListener('touchstart', onTouchStart, { passive: false });
      canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    }
    canvas.addEventListener('webglcontextlost', onContextLost);

    const syncVisibility = (intersecting?: boolean) => {
      onScreen = intersecting ?? isInViewport();
      if (onScreen && !document.hidden) {
        hasEnteredOnce = true;
        if (!reduced || grabbedIdx >= 0) {
          wakePhysics(600);
        } else {
          draw();
        }
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        syncVisibility(entries.some((entry) => entry.isIntersecting));
      },
      { threshold: 0.05, rootMargin: '60px 0px' }
    );
    io.observe(wrap);

    const onScrollVis = () => {
      if (isInViewport() && (!hasEnteredOnce || !onScreen)) {
        syncVisibility(true);
      } else if (!isInViewport()) {
        onScreen = false;
      }
    };
    window.addEventListener('scroll', onScrollVis, { passive: true });
    syncVisibility();

    const onVis = () => {
      if (!document.hidden && onScreen) {
        if (grabbedIdx >= 0 || performance.now() < activeUntil) {
          wakePhysics(100);
        } else {
          draw();
        }
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('scroll', onScrollVis);
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('click', suppressDragClick);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', releaseGrab);
      canvas.removeEventListener('lostpointercapture', releaseGrab);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
    };
  }, [project.id, project.thumbnail, index, reduced, aspect, framed, fallback]);

  if (framed && (fallback || reduced)) {
    return <img src={project.thumbnail} alt="" className="block w-full h-full object-cover" />;
  }

  if (fallback) {
    if (project.category !== 'websites') {
      return (
        <div className="w-full py-2 flex items-center justify-center">
          <img
            src={project.thumbnail}
            alt={project.alt || project.name}
            className="rounded-xl shadow-2xl max-h-[70dvh] object-contain"
          />
        </div>
      );
    }
    return (
      <div className="w-full py-2 flex items-center justify-center">
        <WebsitePreview project={project} />
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className={
        className
          ? `lusion-cloth-stage relative flex items-center justify-center ${className}`
          : 'lusion-cloth-stage relative w-full aspect-[1.42] flex items-center justify-center'
      }
    >
      <canvas
        ref={canvasRef}
        tabIndex={-1}
        aria-label={`Interactive holographic cloth preview of ${project.name}. Grab and drag to move it in 3D.`}
        className={`lusion-cloth-canvas w-full h-full block touch-pan-y outline-none ${
          hoverState === 'held' ? 'cursor-grabbing' : hoverState === 'over' ? 'cursor-grab' : 'cursor-default'
        }`}
      />
    </div>
  );
};
