import { visibilityBudget } from '../utils/visibleFrames';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Generates a 64x64 soft spherical matcap texture as a CanvasTexture
 */
function createMatcapTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size * 0.36,
    size * 0.34,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.5
  );
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.35, '#c8c8d2');
  grad.addColorStop(0.7, '#646472');
  grad.addColorStop(1, '#1a1a22');

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Samples `count` particle positions from rendered text in the website's theme font
 * ("Instrument Serif" italic) and transforms them into particleGroup local space
 * so the text appears upright and crisp to the camera.
 */
function createTextTargetTexture(
  text: string,
  fontSizePx: number,
  texSize: number,
  invGroupMatrix: THREE.Matrix4,
  worldWidth: number,
  worldHeight: number,
  offsetX: number,
  offsetY: number,
  letterSpacingPx = 0
): THREE.DataTexture {
  const count = texSize * texSize;
  const data = new Float32Array(count * 4);

  const cw = 1440;
  const ch = 380;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.font = `italic 700 ${fontSizePx}px "Instrument Serif", Georgia, serif`;

  if (letterSpacingPx > 0) {
    ctx.textAlign = 'left';
    const chars = text.split('');
    const widths = chars.map((ch) =>
      ch === ' ' ? ctx.measureText(' ').width + letterSpacingPx * 1.4 : ctx.measureText(ch).width
    );
    const totalW =
      widths.reduce((acc, w) => acc + w, 0) + letterSpacingPx * Math.max(0, chars.length - 1);
    let curX = (cw - totalW) / 2;
    for (let i = 0; i < chars.length; i++) {
      ctx.fillText(chars[i], curX, ch / 2);
      curX += widths[i] + letterSpacingPx;
    }
  } else {
    ctx.textAlign = 'center';
    ctx.fillText(text, cw / 2, ch / 2);
  }

  const img = ctx.getImageData(0, 0, cw, ch).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      if (img[(y * cw + x) * 4 + 3] > 110) {
        pts.push([x / cw - 0.5, 0.5 - y / ch]);
      }
    }
  }

  // Fallback if font canvas produced no pixels
  if (pts.length === 0) {
    pts.push([0, 0]);
  }

  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const [nx, ny] = pts[(i * 7919) % pts.length];
    const wx = nx * worldWidth + offsetX + (Math.random() - 0.5) * 0.012;
    const wy = ny * worldHeight + offsetY + (Math.random() - 0.5) * 0.012;
    const wz = (Math.random() - 0.5) * 0.08;
    v.set(wx, wy, wz).applyMatrix4(invGroupMatrix);
    data[i * 4 + 0] = v.x;
    data[i * 4 + 1] = v.y;
    data[i * 4 + 2] = v.z;
    data[i * 4 + 3] = 1.0;
  }

  const tex = new THREE.DataTexture(data, texSize, texSize, THREE.RGBAFormat, THREE.FloatType);
  tex.needsUpdate = true;
  return tex;
}

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FLUID_SPLAT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTarget;
  uniform float uAspect;
  uniform vec3 uColor;
  uniform vec2 uPoint;
  uniform vec2 uPrevPoint;
  uniform float uRadius;

  float distToSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float denom = dot(ba, ba);
    float h = denom > 0.000001 ? clamp(dot(pa, ba) / denom, 0.0, 1.0) : 0.0;
    return length(pa - ba * h);
  }

  void main() {
    vec2 p = vUv;
    p.x *= uAspect;
    vec2 a = uPrevPoint;
    a.x *= uAspect;
    vec2 b = uPoint;
    b.x *= uAspect;
    float d = distToSegment(p, a, b);
    float splat = exp(-d * d / max(uRadius * uRadius, 0.000001));
    vec3 base = texture2D(uTarget, vUv).xyz;
    gl_FragColor = vec4(base + splat * uColor, 1.0);
  }
`;

const FLUID_CURL_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).y;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).y;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).x;
    float vorticity = R - L - T + B;
    gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
  }
`;

const FLUID_VORTICITY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uCurl;
  uniform vec2 uTexelSize;
  uniform float uCurlStrength;
  uniform float uDt;

  void main() {
    float L = texture2D(uCurl, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uCurl, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uCurl, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uCurl, vUv - vec2(0.0, uTexelSize.y)).x;
    float C = texture2D(uCurl, vUv).x;

    vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
    force /= length(force) + 0.0001;
    force *= uCurlStrength * C;
    force.y *= -1.0;

    vec2 vel = texture2D(uVelocity, vUv).xy;
    gl_FragColor = vec4(vel + force * uDt, 0.0, 1.0);
  }
`;

const FLUID_DIVERGENCE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uVelocity, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uVelocity, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uVelocity, vUv + vec2(0.0, uTexelSize.y)).y;
    float B = texture2D(uVelocity, vUv - vec2(0.0, uTexelSize.y)).y;
    float div = 0.5 * (R - L + T - B);
    gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
  }
`;

const FLUID_CLEAR_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uValue;

  void main() {
    gl_FragColor = uValue * texture2D(uTexture, vUv);
  }
`;

const FLUID_PRESSURE_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPressure;
  uniform sampler2D uDivergence;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    float divergence = texture2D(uDivergence, vUv).x;
    float pressure = (L + R + B + T - divergence) * 0.25;
    gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
  }
`;

const FLUID_GRADIENT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uPressure;
  uniform sampler2D uVelocity;
  uniform vec2 uTexelSize;

  void main() {
    float L = texture2D(uPressure, vUv - vec2(uTexelSize.x, 0.0)).x;
    float R = texture2D(uPressure, vUv + vec2(uTexelSize.x, 0.0)).x;
    float T = texture2D(uPressure, vUv + vec2(0.0, uTexelSize.y)).x;
    float B = texture2D(uPressure, vUv - vec2(0.0, uTexelSize.y)).x;
    vec2 velocity = texture2D(uVelocity, vUv).xy;
    velocity.xy -= vec2(R - L, T - B);
    gl_FragColor = vec4(velocity, 0.0, 1.0);
  }
`;

const FLUID_ADVECT_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uVelocity;
  uniform sampler2D uSource;
  uniform vec2 uTexelSize;
  uniform float uDt;
  uniform float uDissipation;

  void main() {
    vec2 coord = vUv - uDt * texture2D(uVelocity, vUv).xy * uTexelSize;
    gl_FragColor = uDissipation * texture2D(uSource, coord);
  }
`;

const FLUID_DISPLAY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTexture;

  void main() {
    vec3 c = texture2D(uTexture, vUv).rgb;
    float a = max(c.r, max(c.g, c.b));
    gl_FragColor = vec4(c, a);
  }
`;

const morphStart = 2.0;
const morphEnd = 3.4;
const scatterStart = 4.5;
const scatterEnd = 6.5;

const PARTICLE_SIM_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPosTex;
  uniform sampler2D uOriginTex;
  uniform sampler2D uTexF;
  uniform sampler2D uTexFabri;
  uniform sampler2D uFluidVel;
  uniform sampler2D uFluidDensity;
  uniform float uTime;
  uniform float uIntroTime;
  uniform float uMonogramGatherDuration;
  uniform float uHZ;
  uniform mat4 uProjMatrix;
  uniform mat4 uModelMatrix;
  uniform mat4 uCameraWorld;

  vec3 rotateByQuat(vec3 v, vec4 q) {
    return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
  }

  float sdfShape(vec3 p) {
    if (length(p) > 0.8) return length(p) - 0.7;
    // Mirror depth axis for front/back symmetry with a soft seam
    p.z = sqrt(p.z * p.z + 0.0215) - sqrt(0.012);
    // Rotate by quaternion (0.5, 0.5, 0.5, 0.5)
    p = rotateByQuat(p, normalize(vec4(0.5, 0.5, 0.5, 0.5)));

    // Sculpted twisted hollow ring / torus-like form
    float angle = atan(p.y, p.x);
    float twist = sin(angle * 2.0 + p.z * 3.0) * 0.06;
    vec2 q = vec2(length(p.xy) - (0.36 + twist), p.z + sin(angle * 3.0) * 0.04);
    float torus = length(q) - (0.14 + 0.03 * cos(angle * 2.0));
    float wave = sin(p.x * 6.0) * sin(p.y * 6.0) * sin(p.z * 6.0) * 0.025;
    return torus + wave;
  }

  vec3 sdfNormal(vec3 p) {
    float e = 0.001;
    vec3 n = vec3(
      sdfShape(p + vec3(e, 0.0, 0.0)) - sdfShape(p - vec3(e, 0.0, 0.0)),
      sdfShape(p + vec3(0.0, e, 0.0)) - sdfShape(p - vec3(0.0, e, 0.0)),
      sdfShape(p + vec3(0.0, 0.0, e)) - sdfShape(p - vec3(0.0, 0.0, e))
    );
    float len = length(n);
    return len > 0.00001 ? n / len : vec3(0.0, 1.0, 0.0);
  }

  // Analytic curl of three sine-sum potentials (Bridson-style)
  vec3 curlNoise(vec3 p) {
    float e = 0.01;
    vec3 dx = vec3(e, 0.0, 0.0);
    vec3 dy = vec3(0.0, e, 0.0);
    vec3 dz = vec3(0.0, 0.0, e);

    // Potential fields
    float p_y1 = sin(p.x + dy.x) + cos(p.y + dy.y) + sin(p.z + dy.z);
    float p_y0 = sin(p.x - dy.x) + cos(p.y - dy.y) + sin(p.z - dy.z);
    float p_z1 = cos(p.x + dz.x) + sin(p.y + dz.y) + cos(p.z + dz.z);
    float p_z0 = cos(p.x - dz.x) + sin(p.y - dz.y) + cos(p.z - dz.z);
    float p_x1 = sin(p.x + dx.x) * cos(p.y) + sin(p.z);
    float p_x0 = sin(p.x - dx.x) * cos(p.y) + sin(p.z);

    float dFz_dy = (p_y1 - p_y0) / (2.0 * e);
    float dFy_dz = (p_z1 - p_z0) / (2.0 * e);
    float dFx_dz = (p_z1 - p_z0) / (2.0 * e);
    float dFz_dx = (p_x1 - p_x0) / (2.0 * e);
    float dFy_dx = (p_x1 - p_x0) / (2.0 * e);
    float dFx_dy = (p_y1 - p_y0) / (2.0 * e);

    vec3 c = vec3(dFz_dy - dFy_dz, dFx_dz - dFz_dx, dFy_dx - dFx_dy);
    float len = length(c);
    return len > 0.00001 ? c / len : vec3(0.0);
  }

  void main() {
    vec3 pos = texture2D(uPosTex, vUv).xyz;
    vec3 origin = texture2D(uOriginTex, vUv).xyz;
    vec3 posF = texture2D(uTexF, vUv).xyz;
    vec3 posFabri = texture2D(uTexFabri, vUv).xyz;

    // Let the particles gather visibly before handing off to the existing morph.
    if (uIntroTime < uMonogramGatherDuration) {
      float gather = smoothstep(0.0, uMonogramGatherDuration, uIntroTime);
      gl_FragColor = vec4(mix(origin, posF, mix(0.25, 1.0, gather)), 1.0);
      return;
    }

    // Sample mouse fluid
    float localDensity = 0.0;
    vec3 fluidFlow = vec3(0.0);
    vec4 clipPos = uProjMatrix * uModelMatrix * vec4(pos, 1.0);
    if (abs(clipPos.w) > 0.0001) {
      vec2 screenUV = (clipPos.xy / clipPos.w) * 0.5 + 0.5;
      if (screenUV.x >= 0.0 && screenUV.x <= 1.0 && screenUV.y >= 0.0 && screenUV.y <= 1.0) {
        vec2 vel = texture2D(uFluidVel, screenUV).xy;
        localDensity = clamp(texture2D(uFluidDensity, screenUV).a, 0.0, 1.0);
        fluidFlow = (uCameraWorld * vec4(vel.x, vel.y, 0.0, 0.0)).xyz;
      }
    }

    // Intro sequence:
    // 0.0 - 2.0s: form "F."
    // 2.0 - 3.4s: morph "F." -> "The Fabri"
    // 3.4 - 4.5s: hold "The Fabri"
    // 4.5 - 6.5s: scatter & settle into sculpted ring shape
    float morphToFabri = smoothstep(${morphStart.toFixed(1)}, ${morphEnd.toFixed(1)}, uIntroTime);
    float scatterBlend = smoothstep(${scatterStart.toFixed(1)}, ${scatterEnd.toFixed(1)}, uIntroTime);

    if (scatterBlend < 0.999) {
      vec3 textTarget = mix(posF, posFabri, morphToFabri);
      // Graceful curl swirl during morph & scatter
      float morphArc = sin(morphToFabri * 3.1415926) * 0.015;
      float scatterBurst = sin(scatterBlend * 3.1415926) * 0.024;
      vec3 cNoise = curlNoise(pos * 1.8 + uTime * 0.4);
      vec3 textPos = pos + (textTarget - pos) * min(0.22 * uHZ, 0.45);
      textPos += cNoise * (morphArc + scatterBurst) * uHZ;

      // Blend into SDF shape as scatterBlend approaches 1
      vec3 sdfPos = pos + curlNoise(pos * 0.1 + uTime * 0.05) * 0.0002 * uHZ;
      vec3 gradient = sdfNormal(sdfPos);
      float sdf = sdfShape(sdfPos);
      sdfPos += -gradient * sdf * 0.35;
      sdfPos += (origin - sdfPos) * 0.004 * uHZ;

      pos = mix(textPos, sdfPos, scatterBlend);
      pos += fluidFlow * 0.0001 * uHZ * 0.35 * localDensity;
      gl_FragColor = vec4(pos, 1.0);
      return;
    }

    if (length(pos) > 0.7) pos /= 2.0;

    pos += curlNoise(pos * 0.1 + uTime * 0.05) * 1.0 * 0.0002 * uHZ;

    vec3 gradient = sdfNormal(pos);
    float sdf = sdfShape(pos);

    float healFactor = 1.0 - localDensity;
    float posLen = length(pos);
    vec3 posNorm = posLen > 0.00001 ? pos / posLen : vec3(0.0, 1.0, 0.0);

    // Surface swirl + smooth reverse-healing pull back onto the sculpted form
    pos += cross(posNorm, gradient) * 0.0005 * uHZ;
    pos += -gradient * sdf * mix(0.18, 0.48, healFactor);
    pos += (origin - pos) * mix(0.0002, 0.006, healFactor * healFactor) * uHZ;

    // Apply fluid push where cursor is active
    pos += fluidFlow * 0.0001 * uHZ * 0.4 * localDensity;

    gl_FragColor = vec4(pos, 1.0);
  }
`;

const PARTICLE_RENDER_VERT = /* glsl */ `
  attribute vec4 aRandom;
  uniform sampler2D uPosTex;
  uniform float uDpr;
  varying vec4 vRandom;
  varying float vScale;

  void main() {
    vRandom = aRandom;
    vec3 pos = texture2D(uPosTex, position.xy).xyz;
    pos *= mix(1.0, 1.5, pow(aRandom.y, 125.0));

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float viewDistance = max(-mvPosition.z, 0.01);
    float scale = smoothstep(3.0, 15.0, viewDistance) * mix(0.5, 1.0, aRandom.z);
    vScale = scale;

    gl_PointSize = 0.04 * uDpr * 2.0 * scale * (1000.0 / viewDistance);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_RENDER_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uMatcap;
  uniform float uTime;
  varying vec4 vRandom;
  varying float vScale;

  float blendSoftLight(float base, float blend) {
    return (blend < 0.5)
      ? (2.0 * base * blend + base * base * (1.0 - 2.0 * blend))
      : (sqrt(base) * (2.0 * blend - 1.0) + 2.0 * base * (1.0 - blend));
  }

  vec3 blendSoftLight(vec3 base, vec3 blend) {
    return vec3(
      blendSoftLight(base.r, blend.r),
      blendSoftLight(base.g, blend.g),
      blendSoftLight(base.b, blend.b)
    );
  }

  float blendOverlay(float base, float blend) {
    return base < 0.5 ? (2.0 * base * blend) : (1.0 - 2.0 * (1.0 - base) * (1.0 - blend));
  }

  vec3 blendOverlay(vec3 base, vec3 blend) {
    return vec3(
      blendOverlay(base.r, blend.r),
      blendOverlay(base.g, blend.g),
      blendOverlay(base.b, blend.b)
    );
  }

  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    if (length(centered) > 0.5 || vScale < 0.1) discard;

    // Warm ivory-obsidian base + Crimson Ruby (#D92638) accent sparkles matching Hero theme
    vec3 baseIvory = vec3(0.96, 0.94, 0.90) * mix(0.015, 0.22, vRandom.x);
    vec3 crimsonRuby = vec3(0.92, 0.15, 0.23);
    vec3 col = mix(baseIvory, crimsonRuby, pow(vRandom.z, 82.0));

    float sparkle = 0.5 + (0.4 + sin(uTime * 4.0 + vRandom.y * 20.0)) * pow(vRandom.z, 8.2) * 2.5;
    col *= sparkle;

    float angle = sin(uTime + vRandom.z * 20.0) * 0.5 + 1.0;
    float s = sin(angle);
    float c = cos(angle);
    vec2 rotUv = mat2(c, -s, s, c) * centered + 0.5;
    vec3 matcapCol = texture2D(uMatcap, clamp(rotUv, 0.0, 1.0)).rgb;

    col = mix(col, blendSoftLight(col, matcapCol), 0.8);
    col = mix(col, blendOverlay(col, matcapCol), 0.2);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function DarkModeParticleHero({ introFallbackSrc }: { introFallbackSrc?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [staticFallback, setStaticFallback] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch (error) {
      if (!introFallbackSrc) throw error;
      setStaticFallback(true);
      return;
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 1);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const baseCamPos = new THREE.Vector3(-1.17, 0, 6);
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 1000);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 0, 0);

    // Check float texture support
    const gl = renderer.getContext();
    const hasFloatLinear =
      gl.getExtension('OES_texture_float_linear') ||
      gl.getExtension('EXT_color_buffer_float');
    const rtType = hasFloatLinear ? THREE.FloatType : THREE.HalfFloatType;

    // 1. Particle Simulation Setup
    const isMobile = window.innerWidth < 768;
    const texSize = isMobile ? 128 : 512; // 16,384 on mobile, 262,144 on desktop
    const count = texSize * texSize;

    const originData = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      originData[i * 4 + 0] = (Math.random() * 2 - 1) * 0.7;
      originData[i * 4 + 1] = (Math.random() * 2 - 1) * 0.7;
      originData[i * 4 + 2] = (Math.random() * 2 - 1) * 0.7;
      originData[i * 4 + 3] = 1.0;
    }

    const originTex = new THREE.DataTexture(
      originData,
      texSize,
      texSize,
      THREE.RGBAFormat,
      THREE.FloatType
    );
    originTex.needsUpdate = true;

    const posRTParams: THREE.RenderTargetOptions = {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      format: THREE.RGBAFormat,
      type: rtType,
      depthBuffer: false,
      stencilBuffer: false,
    };
    let posRT1 = new THREE.WebGLRenderTarget(texSize, texSize, posRTParams);
    let posRT2 = new THREE.WebGLRenderTarget(texSize, texSize, posRTParams);

    // Seed initial position texture from originTex
    const orthoScene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const copyMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_CLEAR_FRAG,
      uniforms: {
        uTexture: { value: originTex },
        uValue: { value: 1.0 },
      },
    });
    const quadMesh = new THREE.Mesh(quadGeo, copyMat);
    orthoScene.add(quadMesh);
    renderer.setRenderTarget(posRT1);
    renderer.render(orthoScene, orthoCam);
    renderer.setRenderTarget(null);

    // 2. GPU Fluid Simulation Targets
    const simRes = 256;
    const dyeRes = 512;
    const fluidOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
    };

    const createDoubleFBO = (w: number, h: number) => ({
      read: new THREE.WebGLRenderTarget(w, h, fluidOpts),
      write: new THREE.WebGLRenderTarget(w, h, fluidOpts),
      swap() {
        const tmp = this.read;
        this.read = this.write;
        this.write = tmp;
      },
    });

    const velocityFBO = createDoubleFBO(simRes, simRes);
    const densityFBO = createDoubleFBO(dyeRes, dyeRes);
    const pressureFBO = createDoubleFBO(simRes, simRes);
    const curlRT = new THREE.WebGLRenderTarget(simRes, simRes, fluidOpts);
    const divergenceRT = new THREE.WebGLRenderTarget(simRes, simRes, fluidOpts);
    let displayRT = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(width * 0.5)),
      Math.max(1, Math.floor(height * 0.5)),
      fluidOpts
    );

    const splatMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_SPLAT_FRAG,
      uniforms: {
        uTarget: { value: null },
        uAspect: { value: width / height },
        uColor: { value: new THREE.Vector3() },
        uPoint: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevPoint: { value: new THREE.Vector2(0.5, 0.5) },
        uRadius: { value: 0.05 },
      },
    });

    const curlMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_CURL_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const vorticityMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_VORTICITY_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uCurl: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
        uCurlStrength: { value: 30.0 },
        uDt: { value: 1 / 60 },
      },
    });

    const divergenceMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_DIVERGENCE_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const clearMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_CLEAR_FRAG,
      uniforms: {
        uTexture: { value: null },
        uValue: { value: 0.95 },
      },
    });

    const pressureMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_PRESSURE_FRAG,
      uniforms: {
        uPressure: { value: null },
        uDivergence: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const gradientMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_GRADIENT_FRAG,
      uniforms: {
        uPressure: { value: null },
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const advectMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_ADVECT_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uSource: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
        uDt: { value: 1 / 60 },
        uDissipation: { value: 0.98 },
      },
    });

    const displayMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: FLUID_DISPLAY_FRAG,
      uniforms: {
        uTexture: { value: null },
      },
    });

    // 3. Particle Group & Geometry
    const particleGroup = new THREE.Group();
    particleGroup.position.set(0.343, 0.16, -1);
    particleGroup.rotation.set(
      THREE.MathUtils.degToRad(-28.4),
      THREE.MathUtils.degToRad(390),
      THREE.MathUtils.degToRad(4.92)
    );
    particleGroup.scale.set(5, 5, 6);
    scene.add(particleGroup);
    particleGroup.updateMatrixWorld(true);
    const invGroupMatrix = particleGroup.matrixWorld.clone().invert();

    // Build "F." and "The Fabri" target textures in theme font (Instrument Serif italic)
    const mobileIntro = isMobile && Boolean(introFallbackSrc);
    const textOffsetX = mobileIntro ? 0.02 : isMobile ? -0.4 : 1;
    const textOffsetY = mobileIntro ? 0.98 : 0.05;
    const fScaleW = isMobile ? 2.4 : 3.4;
    const fScaleH = isMobile ? 0.9 : 1.15;
    const fabriScaleW = isMobile ? 2.85 : 4.3;
    const fabriScaleH = isMobile ? 0.95 : 1.25;
    let texF = createTextTargetTexture('F.', 260, texSize, invGroupMatrix, fScaleW, fScaleH, textOffsetX, textOffsetY, 8);
    let texFabri = createTextTargetTexture('The Fabri', 175, texSize, invGroupMatrix, fabriScaleW, fabriScaleH, textOffsetX, textOffsetY, 16);

    const simMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: PARTICLE_SIM_FRAG,
      uniforms: {
        uPosTex: { value: posRT1.texture },
        uOriginTex: { value: originTex },
        uTexF: { value: texF },
        uTexFabri: { value: texFabri },
        uFluidVel: { value: velocityFBO.read.texture },
        uFluidDensity: { value: displayRT.texture },
        uTime: { value: 0 },
        uIntroTime: { value: 0 },
        uMonogramGatherDuration: { value: introFallbackSrc ? 1.35 : 0 },
        uHZ: { value: 1 },
        uProjMatrix: { value: new THREE.Matrix4() },
        uModelMatrix: { value: new THREE.Matrix4() },
        uCameraWorld: { value: new THREE.Matrix4() },
      },
    });

    // Ensure Instrument Serif is loaded if fonts finish streaming after mount
    let unmounted = false;
    document.fonts?.ready?.then(() => {
      if (unmounted) return;
      const nextF = createTextTargetTexture('F.', 260, texSize, invGroupMatrix, fScaleW, fScaleH, textOffsetX, textOffsetY, 8);
      const nextFabri = createTextTargetTexture('The Fabri', 175, texSize, invGroupMatrix, fabriScaleW, fabriScaleH, textOffsetX, textOffsetY, 16);
      texF.dispose();
      texFabri.dispose();
      texF = nextF;
      texFabri = nextFabri;
      simMat.uniforms.uTexF.value = texF;
      simMat.uniforms.uTexFabri.value = texFabri;
    });

    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const randoms = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const u = (i % texSize + 0.5) / texSize;
      const v = (Math.floor(i / texSize) + 0.5) / texSize;
      positions[i * 3 + 0] = u;
      positions[i * 3 + 1] = v;
      positions[i * 3 + 2] = 0;

      randoms[i * 4 + 0] = Math.random();
      randoms[i * 4 + 1] = Math.random();
      randoms[i * 4 + 2] = Math.random();
      randoms[i * 4 + 3] = Math.random();
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 4));

    const matcapTex = createMatcapTexture();
    const pointsMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_RENDER_VERT,
      fragmentShader: PARTICLE_RENDER_FRAG,
      uniforms: {
        uPosTex: { value: posRT1.texture },
        uMatcap: { value: matcapTex },
        uDpr: { value: dpr },
        uTime: { value: 0 },
      },
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, pointsMat);
    points.frustumCulled = false;
    particleGroup.add(points);

    // 4. Cursor & Touch Tracking
    let mousePxX = width * 0.5;
    let mousePxY = height * 0.5;
    let prevPxX = mousePxX;
    let prevPxY = mousePxY;
    let lastSplatTime = performance.now();
    let normMouseX = 0;
    let normMouseY = 0;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      mousePxX = x;
      mousePxY = y;
      normMouseX = (x / Math.max(rect.width, 1)) * 2 - 1;
      normMouseY = (y / Math.max(rect.height, 1)) * 2 - 1;
    };

    const onMouseMove = (e: MouseEvent) => updatePointer(e.clientX, e.clientY);
    const onMouseLeave = () => {
      normMouseX = 0;
      normMouseY = 0;
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches[0]) {
        updatePointer(e.touches[0].clientX, e.touches[0].clientY);
        prevPxX = mousePxX;
        prevPxY = mousePxY;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) updatePointer(e.touches[0].clientX, e.touches[0].clientY);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      splatMat.uniforms.uAspect.value = w / h;
      displayRT.setSize(
        Math.max(1, Math.floor(w * 0.5)),
        Math.max(1, Math.floor(h * 0.5))
      );
    };
    window.addEventListener('resize', onResize);

    // Helper for fullscreen pass
    const blit = (mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
      quadMesh.material = mat;
      renderer.setRenderTarget(target);
      renderer.render(orthoScene, orthoCam);
    };

    const clampMap = (v: number, inMin: number, inMax: number, outMin: number, outMax: number) => {
      const t = Math.max(0, Math.min(1, (v - inMin) / (inMax - inMin)));
      return outMin + t * (outMax - outMin);
    };

    // 5. Animation Loop
    const frameBudget = visibilityBudget(renderer.domElement);
    let animId = 0;
    const mountTime = performance.now();
    let lastFrameTime = mountTime;
    let drawnIntroTime = 0;
    let introPhase = '';
    const camTarget = new THREE.Vector3();
    const projMatrix = new THREE.Matrix4();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      if (!frameBudget.shouldDraw()) return;
      const now = performance.now();
      const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;
      const timeSec = now * 0.001;
      const hz = dt * 60;
      // The sequenced intro advances only while the canvas can draw.
      const introTime = introFallbackSrc ? (drawnIntroTime += dt) : (now - mountTime) * 0.001;
      const interactive = !introFallbackSrc || introTime >= scatterEnd;
      if (introFallbackSrc) {
        const phase = introTime < morphStart ? 'monogram'
          : introTime < morphEnd ? 'morph'
          : introTime < scatterStart ? 'wordmark'
          : interactive ? 'interactive' : 'settling';
        if (phase !== introPhase) {
          introPhase = phase;
          container.dataset.cinemaParticlePhase = phase;
        }
      }

      // Gaze camera lerp
      camTarget.set(
        baseCamPos.x - (interactive ? normMouseX : 0),
        baseCamPos.y + (interactive ? normMouseY * 2 : 0),
        baseCamPos.z
      );
      camera.position.lerp(camTarget, 0.05);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      particleGroup.updateMatrixWorld();

      // Fluid splat from cursor delta
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const dx = mousePxX - prevPxX;
      const dy = mousePxY - prevPxY;
      const len = Math.hypot(dx, dy);

      if (interactive && len > 0.01) {
        if (now - lastSplatTime > 50) {
          prevPxX = mousePxX;
          prevPxY = mousePxY;
        }
        lastSplatTime = now;

        const radiusPx = clampMap(len, 0, 5, 0, 60) * 0.6 * (isMobile ? 0.8 : 1.0);
        const mult = clampMap(len, 0, 15, 0, 10);

        splatMat.uniforms.uPoint.value.set(mousePxX / w, 1 - mousePxY / h);
        splatMat.uniforms.uPrevPoint.value.set(prevPxX / w, 1 - prevPxY / h);
        splatMat.uniforms.uRadius.value = Math.max(0.005, radiusPx / 200);

        // Velocity splat
        splatMat.uniforms.uTarget.value = velocityFBO.read.texture;
        splatMat.uniforms.uColor.value.set(dx * mult, -dy * mult, 1);
        blit(splatMat, velocityFBO.write);
        velocityFBO.swap();

        // Density splat
        splatMat.uniforms.uTarget.value = densityFBO.read.texture;
        splatMat.uniforms.uColor.value.set(1, 1, 1);
        blit(splatMat, densityFBO.write);
        densityFBO.swap();
      }
      prevPxX = mousePxX;
      prevPxY = mousePxY;

      // Fluid simulation steps
      curlMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      blit(curlMat, curlRT);

      vorticityMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      vorticityMat.uniforms.uCurl.value = curlRT.texture;
      blit(vorticityMat, velocityFBO.write);
      velocityFBO.swap();

      divergenceMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      blit(divergenceMat, divergenceRT);

      clearMat.uniforms.uTexture.value = pressureFBO.read.texture;
      clearMat.uniforms.uValue.value = 0.95;
      blit(clearMat, pressureFBO.write);
      pressureFBO.swap();

      pressureMat.uniforms.uDivergence.value = divergenceRT.texture;
      for (let i = 0; i < 5; i++) {
        pressureMat.uniforms.uPressure.value = pressureFBO.read.texture;
        blit(pressureMat, pressureFBO.write);
        pressureFBO.swap();
      }

      gradientMat.uniforms.uPressure.value = pressureFBO.read.texture;
      gradientMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      blit(gradientMat, velocityFBO.write);
      velocityFBO.swap();

      // Advect velocity
      advectMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      advectMat.uniforms.uSource.value = velocityFBO.read.texture;
      advectMat.uniforms.uTexelSize.value.set(1 / simRes, 1 / simRes);
      advectMat.uniforms.uDissipation.value = 0.94;
      blit(advectMat, velocityFBO.write);
      velocityFBO.swap();

      // Advect density
      advectMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      advectMat.uniforms.uSource.value = densityFBO.read.texture;
      advectMat.uniforms.uTexelSize.value.set(1 / dyeRes, 1 / dyeRes);
      advectMat.uniforms.uDissipation.value = 0.92;
      blit(advectMat, densityFBO.write);
      densityFBO.swap();

      // Display density mask
      displayMat.uniforms.uTexture.value = densityFBO.read.texture;
      blit(displayMat, displayRT);

      // Particle ping-pong simulation
      projMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      simMat.uniforms.uPosTex.value = posRT1.texture;
      simMat.uniforms.uFluidVel.value = velocityFBO.read.texture;
      simMat.uniforms.uFluidDensity.value = displayRT.texture;
      simMat.uniforms.uTime.value = timeSec;
      simMat.uniforms.uIntroTime.value = introTime;
      simMat.uniforms.uHZ.value = hz;
      simMat.uniforms.uProjMatrix.value.copy(projMatrix);
      simMat.uniforms.uModelMatrix.value.copy(particleGroup.matrixWorld);
      simMat.uniforms.uCameraWorld.value.copy(camera.matrixWorld);
      blit(simMat, posRT2);

      // Swap ping-pong
      const tmp = posRT1;
      posRT1 = posRT2;
      posRT2 = tmp;

      // Render particles to screen
      pointsMat.uniforms.uPosTex.value = posRT1.texture;
      pointsMat.uniforms.uTime.value = timeSec;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      unmounted = true;
      cancelAnimationFrame(animId);
      frameBudget.dispose();
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);

      posRT1.dispose();
      posRT2.dispose();
      originTex.dispose();
      texF.dispose();
      texFabri.dispose();
      matcapTex.dispose();
      velocityFBO.read.dispose();
      velocityFBO.write.dispose();
      densityFBO.read.dispose();
      densityFBO.write.dispose();
      pressureFBO.read.dispose();
      pressureFBO.write.dispose();
      curlRT.dispose();
      divergenceRT.dispose();
      displayRT.dispose();
      quadGeo.dispose();
      geo.dispose();
      copyMat.dispose();
      splatMat.dispose();
      curlMat.dispose();
      vorticityMat.dispose();
      divergenceMat.dispose();
      clearMat.dispose();
      pressureMat.dispose();
      gradientMat.dispose();
      advectMat.dispose();
      displayMat.dispose();
      simMat.dispose();
      pointsMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [introFallbackSrc]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-cinema-particle-phase={staticFallback ? 'static' : undefined}
      className="absolute inset-0 w-full h-full pointer-events-none"
    >
      {staticFallback && <img src={introFallbackSrc} alt="" className="h-full w-full object-cover object-right" />}
    </div>
  );
}
