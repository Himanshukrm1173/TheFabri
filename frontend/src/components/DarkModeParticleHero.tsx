import { useStudioMotion } from '../utils/motion'
import { animateWhileVisible } from '../utils/visibleAnimation';
import { isHeroLocked } from '../utils/introGate';
import React, { useEffect, useRef } from 'react';

import * as THREE from 'three';


/**
 * Generates a 64x64 soft spherical matcap texture as a CanvasTexture
 */
function createMatcapTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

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
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;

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

const PARTICLE_SIM_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform sampler2D uPosTex;
  uniform sampler2D uOriginTex;
  uniform sampler2D uTexF;
  uniform sampler2D uTexFabri;
  uniform sampler2D uStructTex;
  uniform bool uFlowActive;
  uniform sampler2D uFluidVel;
  uniform sampler2D uFluidDensity;
  uniform float uTime;
  uniform float uIntroTime;
  uniform float uStructBlend;
  uniform float uEmerge;
  uniform float uDissolve;
  uniform float uHZ;
  uniform float uGravity;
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

    float angle = atan(p.y, p.x);

    // Form 0: Sculpted Twisted Hollow Ring (AXON-inspired)
    float twist = sin(angle * 3.0 + p.z * 3.5 + uTime * 0.85) * 0.085;
    float rMajor = 0.36 + 0.04 * sin(uTime * 0.65 + angle * 2.0);
    vec2 q0 = vec2(length(p.xy) - (rMajor + twist), p.z + sin(angle * 3.0 - uTime * 0.6) * 0.045);
    float ringSdf = length(q0) - (0.14 + 0.03 * cos(angle * 2.0 + uTime * 0.5))
      + sin(p.x * 5.8 + uTime * 0.9) * cos(p.y * 5.8 - uTime * 0.7) * sin(p.z * 5.8) * 0.028;

    // Form 1: Helical Double-Spiral Vortex
    float helixPhase = p.z * 5.5 + angle * 2.0 - uTime * 1.1;
    vec2 q1 = vec2(length(p.xy) - (0.28 + 0.06 * cos(helixPhase)), sin(helixPhase) * 0.13);
    float helixSdf = length(q1) - 0.095;

    // Form 2: Kinetic Starburst / Sculpted Lotus
    float starR = 0.34 + 0.13 * sin(angle * 4.0 + uTime * 0.8) * cos(p.z * 4.5 - uTime * 0.6);
    float starSdf = length(p) - starR;

    // Smoothly morph between all 3 forms continuously
    float phase = mod(uTime * 0.13, 3.0);
    float w01 = smoothstep(0.6, 1.4, phase) * (1.0 - smoothstep(1.6, 2.4, phase));
    float w2 = smoothstep(1.6, 2.4, phase) * (1.0 - smoothstep(2.6, 3.0, phase));
    float wWrap = smoothstep(2.6, 3.0, phase);
    float s01 = mix(ringSdf, helixSdf, w01);
    float s012 = mix(s01, starSdf, w2);
    return mix(s012, ringSdf, wWrap);
  }

  vec3 sdfNormal(vec3 p) {
    // Tetrahedral gradient needs four shape evaluations instead of six.
    const vec2 k = vec2(1., -1.) * .57735027;
    const float e = .001;
    vec3 n = k.xyy * sdfShape(p + e * k.xyy)
           + k.yyx * sdfShape(p + e * k.yyx)
           + k.yxy * sdfShape(p + e * k.yxy)
           + k.xxx * sdfShape(p + e * k.xxx);
    float len = length(n);
    return len > 0.00001 ? n / len : vec3(0.0, 1.0, 0.0);
  }

  // The common finite-difference factor cancels when the flow is normalized.
  vec3 curlNoise(vec3 p) {
    float a = -sin(p.y);
    float b = -sin(p.z);
    float c = cos(p.x) * cos(p.y);
    vec3 flow = vec3(a - b, b - c, c - a);
    float len = length(flow);
    return len > 0.00001 ? flow / len : vec3(0.0);
  }

  void main() {
    vec3 pos = texture2D(uPosTex, vUv).xyz;
    vec3 origin = texture2D(uOriginTex, vUv).xyz;


    // Sample mouse fluid
    float localDensity = 0.0;
    vec3 fluidFlow = vec3(0.0);
    vec4 clipPos = uProjMatrix * uModelMatrix * vec4(pos, 1.0);
    if (uFlowActive && abs(clipPos.w) > 0.0001) {
      vec2 screenUV = (clipPos.xy / clipPos.w) * 0.5 + 0.5;
      if (screenUV.x >= 0.0 && screenUV.x <= 1.0 && screenUV.y >= 0.0 && screenUV.y <= 1.0) {
        vec2 vel = texture2D(uFluidVel, screenUV).xy;
        localDensity = clamp(texture2D(uFluidDensity, screenUV).a, 0.0, 1.0);
        fluidFlow = (uCameraWorld * vec4(vel.x, vel.y, 0.0, 0.0)).xyz;
      }
    }

    // Real seconds. Let the name settle before the ring forms and the
    // headline appears at 4.1s. Smoothstep eases both ends of the morph.
    float morphToFabri = smoothstep(1.0, 2.35, uIntroTime);
    float scatterBlend = smoothstep(3.1, 4.0, uIntroTime);

    if (scatterBlend < 0.999) {
      vec3 posF = texture2D(uTexF, vUv).xyz;
      vec3 posFabri = texture2D(uTexFabri, vUv).xyz;
      vec3 textTarget = mix(posF, posFabri, morphToFabri);
      // Graceful curl swirl during morph & scatter
      float morphArc = sin(morphToFabri * 3.1415926) * 0.015;
      float scatterBurst = sin(scatterBlend * 3.1415926) * 0.024;
      vec3 cNoise = morphArc + scatterBurst > .00001 ? curlNoise(pos * 1.8 + uTime * 0.4) : vec3(0.);
      vec3 textPos = pos + (textTarget - pos) * min(0.22 * uHZ, 0.45);
      textPos += cNoise * (morphArc + scatterBurst) * uHZ;

      // The ring field cannot affect the result until the wordmark releases.
      if (scatterBlend == 0.) {
        gl_FragColor = vec4(textPos + fluidFlow * 0.0001 * uHZ * 0.35 * localDensity, 1.);
        return;
      }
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

    if (uGravity > 0.01) {
      // Gravity fall: sparkles drop to the floor and scatter softly
      pos.y -= (0.012 + 0.008 * fract(vUv.x * 13.7 + vUv.y * 7.3)) * uGravity * uHZ;
      pos.x += (fract(vUv.y * 19.1) - 0.5) * 0.004 * uGravity * uHZ;
      if (pos.y < -0.52) {
        pos.y = -0.52;
      }
      pos += fluidFlow * 0.00012 * uHZ * localDensity;
      gl_FragColor = vec4(pos, 1.0);
      return;
    }

    if (length(pos) > 1.25 && uStructBlend < 0.01 && uDissolve < 0.01) pos /= 2.0;

    float healFactor = 1.0 - localDensity;
    float posLen = length(pos);
    vec3 posNorm = posLen > 0.00001 ? pos / posLen : vec3(0.0, 1.0, 0.0);

    // 1. Irregular organic SDF formation (continuous base state)
    vec3 irregPos = pos + curlNoise(pos * 0.35 + uTime * 0.14) * 0.00085 * uHZ;
    vec3 gradient = sdfNormal(irregPos);
    float sdf = sdfShape(irregPos);
    float irregLen = length(irregPos);
    vec3 irregNorm = irregLen > 0.00001 ? irregPos / irregLen : vec3(0.0, 1.0, 0.0);

    irregPos += cross(irregNorm, gradient) * 0.0022 * uHZ;
    irregPos += -gradient * sdf * mix(0.28, 0.52, healFactor);
    irregPos += (origin - irregPos) * mix(0.0003, 0.006, healFactor * healFactor) * uHZ;
    irregPos += fluidFlow * 0.000045 * uHZ * localDensity;

    // 2. Meaningful 3D Structure Morph -> Hold (~10s) -> Disintegration Cycle
    if (uStructBlend > 0.001 || uDissolve > 0.001) {
      float stagger = fract(sin(dot(vUv, vec2(127.1, 311.7))) * 43758.5453);
      vec3 target = texture2D(uStructTex, vUv).xyz;

      // Subtle living breath & shimmer while structure is formed
      float breath = 1.0 + 0.024 * sin(uTime * 1.35 + length(target) * 3.8);
      target *= breath;
      target += curlNoise(target * 2.6 + uTime * 0.35) * 0.005 * (1.0 - uDissolve * 0.35);

      float pEmerge = uEmerge > 0.0
        ? smoothstep(stagger * 0.36, stagger * 0.36 + 0.64, uEmerge)
        : 1.0;
      float pRelease = uDissolve > 0.0
        ? smoothstep(stagger * 0.42, stagger * 0.42 + 0.58, uDissolve)
        : 0.0;

      float activeWeight = clamp(uStructBlend * pEmerge * (1.0 - pRelease), 0.0, 1.0);

      // Spiral swirl during emergence + turbulent fracture dispersion during disintegration
      float emergeSwirl = uEmerge > 0.0 ? sin(pEmerge * 3.1415926) * 0.013 : 0.0;
      float dissolveBurst = uDissolve > 0.0 ? sin(pRelease * 3.1415926) : 0.0;

      vec3 structPos = pos;
      float pullRate = mix(0.06, 0.23, activeWeight) * min(uHZ, 2.0) * mix(0.18, 1.0, healFactor);
      structPos += (target - pos) * pullRate;
      structPos += (cross(posNorm, vec3(0.0, 1.0, 0.0)) + curlNoise(pos * 1.9 + uTime * 0.55) * 0.7) * emergeSwirl * uHZ;
      structPos += fluidFlow * 0.000095 * uHZ * localDensity;

      // Disintegration distortion & release burst
      vec3 burstForce = curlNoise(pos * 2.4 + uTime * 0.85) * 0.017 * dissolveBurst * uHZ;
      burstForce += posNorm * (0.0075 * dissolveBurst * uHZ);
      burstForce += cross(posNorm, vec3(0.0, 1.0, 0.0)) * (0.006 * dissolveBurst * uHZ);

      pos = mix(irregPos, structPos, activeWeight) + burstForce;
    } else {
      pos = irregPos;
    }

    gl_FragColor = vec4(pos, 1.0);
  }
`;

const PARTICLE_RENDER_VERT = /* glsl */ `
  attribute vec4 aRandom;
  uniform sampler2D uPosTex;
  uniform float uDpr;
  uniform float uStructBlend;
  varying vec4 vRandom;
  varying float vDefocus;
  varying float vScale;
  varying vec3 vPos;

  void main() {
    vRandom = aRandom;
    vec3 pos = texture2D(uPosTex, position.xy).xyz;
    float auraLift = mix(1.5, 1.12, uStructBlend);
    pos *= mix(1.0, auraLift, pow(aRandom.y, 125.0));
    vPos = pos;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float viewDistance = max(-mvPosition.z, 0.01);
    float scale = smoothstep(3.0, 15.0, viewDistance) * mix(0.55, 1.15, aRandom.z);
    // The focal plane tracks the camera distance on portrait screens.
    vDefocus = smoothstep(.65,2.6,abs(viewDistance-length(cameraPosition)));
    vScale = scale;

    gl_PointSize = (1.0+.46*vDefocus) * 0.055 * uDpr * 2.0 * scale * (1000.0 / viewDistance);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PARTICLE_RENDER_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uMatcap;
  uniform float uTime;
  varying vec4 vRandom;
  varying float vDefocus;
  varying float vScale;
  varying vec3 vPos;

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
    float dist = length(centered);
    if (dist > 0.5 || vScale < 0.1) discard;

    // Soft radial star-glow falloff for luminous stardust
    float radialGlow = 1.0 - smoothstep(0.04, 0.5, dist);
    float gem = step(.84,vRandom.x) * (1.-vDefocus);
    vec2 facets = abs(centered);
    float bevel = max(facets.x,facets.y)*.78 + min(facets.x,facets.y)*.58;
    radialGlow = mix(radialGlow,1.-smoothstep(.21,.36,bevel),gem);
    radialGlow *= mix(1.,.48,vDefocus)*mix(.71,1.18,vRandom.w);

    // Traveling 3D crimson-gold energy crest across the sculpture
    float energyWave = pow(max(0.0, sin(vPos.x * 4.8 + vPos.y * 3.6 - vPos.z * 2.8 - uTime * 1.85)), 3.0);

    // Luminous ivory-silver base + Crimson Ruby (#D92638) + Champagne Gold (#D4AF6A) highlights
    vec3 baseIvory = vec3(0.97, 0.95, 0.92) * mix(0.10, 0.46, vRandom.x);
    vec3 crimsonRuby = vec3(1.0, 0.14, 0.24) * mix(0.75, 1.25, vRandom.y);
    vec3 champagneGold = vec3(0.98, 0.82, 0.52);

    float crimsonMask = clamp(pow(vRandom.z, 13.0) + energyWave * 0.42 * vRandom.y, 0.0, 1.0);
    vec3 col = mix(baseIvory, crimsonRuby, crimsonMask);
    col = mix(col, champagneGold, energyWave * pow(vRandom.w, 5.0) * 0.85);

    float sparkle = 0.8 + (0.55 + 0.45 * sin(uTime * 3.8 + vRandom.y * 22.0)) * pow(vRandom.z, 4.8) * 3.4;
    col *= sparkle;

    float angle = sin(uTime + vRandom.z * 20.0) * 0.5 + 1.0;
    float s = sin(angle);
    float c = cos(angle);
    vec2 rotUv = mat2(c, -s, s, c) * centered + 0.5;
    vec3 matcapCol = texture2D(uMatcap, clamp(rotUv, 0.0, 1.0)).rgb;

    col = mix(col, blendSoftLight(col, matcapCol), 0.75);
    col = mix(col, blendOverlay(col, matcapCol), 0.2);

    float glint = pow(max(0.,sin(2.*uTime+vRandom.w*31.)),8.);
    col += vec3(.65,.32,.18)*glint*gem*step(facets.y,facets.x);
    gl_FragColor = vec4(col * radialGlow, radialGlow);
  }
`;

export const DarkModeParticleHero: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useStudioMotion();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, width < 768 ? 1 : 1.25, Math.sqrt(2600000 / (width*height)));

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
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
    const updateBaseCamPos = (w: number, h: number) => {
      const aspect = Math.max(w / Math.max(h, 1), 0.1);
      const offsetX = w >= 1024 ? -1.17 : w >= 768 ? -0.55 : 0;
      const distZ = aspect < 1 ? Math.min(10.2, Math.max(6.4, 4.25 / Math.max(aspect, 0.42))) : 6;
      baseCamPos.set(offsetX, 0, distZ);
    };
    updateBaseCamPos(width, height);
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 1000);
    camera.position.copy(baseCamPos);
    camera.lookAt(0, 0, 0);

    // Check float texture support
    const gl = renderer.getContext();
    const hasFloatLinear =
      gl.getExtension('OES_texture_float_linear') ||
      gl.getExtension('EXT_color_buffer_float');
    const rtType = hasFloatLinear ? THREE.FloatType : THREE.HalfFloatType;

    // Preserve the wordmark density, scaling the output resolution under load.
    const isMobile = width < 768;
    const texSize = isMobile ? 128 : 256;
    // Preserve projected coverage as the desktop simulation grid gets smaller.
    const pointScale = isMobile ? 1 : 320 / texSize;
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
    const simRes = isMobile ? 80 : 128;
    const dyeRes = isMobile ? 160 : 256;
    const fluidOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
    };

    // Only velocity.xy and the scalar fields' red channel are sampled.
    // Preserve half-float precision and the original simulation resolution.
    const narrow = renderer.extensions.has('EXT_color_buffer_float')
    const scalar = narrow ? { ...fluidOpts, format: THREE.RedFormat } : fluidOpts
    const vector = narrow ? { ...fluidOpts, format: THREE.RGFormat } : fluidOpts
    const createDoubleFBO = (w: number, h: number, options: THREE.RenderTargetOptions = fluidOpts) => ({
      read: new THREE.WebGLRenderTarget(w, h, options),
      write: new THREE.WebGLRenderTarget(w, h, options),
      swap() {
        const tmp = this.read;
        this.read = this.write;
        this.write = tmp;
      },
    });

    const velocityFBO = createDoubleFBO(simRes, simRes, vector);
    const densityFBO = createDoubleFBO(dyeRes, dyeRes);
    const pressureFBO = createDoubleFBO(simRes, simRes, scalar);
    const curlRT = new THREE.WebGLRenderTarget(simRes, simRes, scalar);
    const divergenceRT = new THREE.WebGLRenderTarget(simRes, simRes, scalar);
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
    const textOffsetX = isMobile ? -0.4 : 1;
    const fScaleW = isMobile ? 2.4 : 3.4;
    const fScaleH = isMobile ? 0.9 : 1.15;
    const fabriScaleW = isMobile ? 2.85 : 4.3;
    const fabriScaleH = isMobile ? 0.95 : 1.25;
    let texF = createTextTargetTexture('F.', 260, texSize, invGroupMatrix, fScaleW, fScaleH, textOffsetX, 0.05, 8);
    let texFabri = createTextTargetTexture('The Fabri', 175, texSize, invGroupMatrix, fabriScaleW, fabriScaleH, textOffsetX, 0.05, 16);
    let shapes: THREE.DataTexture[] = [];
    let worker: Worker | undefined;
    let preparing = false;
    // The first shape only appears after the 4s intro and 22s free-flow phase.
    const prepareShapes = () => {
      preparing = true;
      const fallback = async () => {
        worker?.terminate();
        const {createMorphStructureTextures} = await import('../utils/particleStructures');
        if (unmounted) return;
        shapes = createMorphStructureTextures(texSize, invGroupMatrix, isMobile).map(s => s.texture);
      };
      if (typeof OffscreenCanvas === 'undefined' || typeof Worker === 'undefined') {
        void fallback();
        return;
      }
      try {
        worker = new Worker(new URL('../utils/particleWorker.ts', import.meta.url), {type:'module'});
        worker.onmessage = ({data}: MessageEvent<Float32Array[]>) => {
          worker?.terminate();
          if (unmounted) return;
          const textures = new Map<Float32Array, THREE.DataTexture>();
          shapes = data.map(array => {
            let texture = textures.get(array);
            if (!texture) {
              texture = new THREE.DataTexture(array, texSize, texSize, THREE.RGBAFormat, THREE.FloatType);
              texture.needsUpdate = true;
              textures.set(array,texture);
            }
            return texture;
          });
        };
        worker.onerror = event => { event.preventDefault(); void fallback(); };
        worker.postMessage({size:texSize, matrix:invGroupMatrix.toArray(), mobile:isMobile});
      } catch { void fallback(); }
    };

    const simMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: PARTICLE_SIM_FRAG,
      uniforms: {
        uPosTex: { value: posRT1.texture },
        uOriginTex: { value: originTex },
        uTexF: { value: texF },
        uTexFabri: { value: texFabri },
        uStructTex: { value: originTex },
        uFlowActive: { value: false },
        uFluidVel: { value: velocityFBO.read.texture },
        uFluidDensity: { value: displayRT.texture },
        uTime: { value: 0 },
        uIntroTime: { value: 0 },
        uStructBlend: { value: 0 },
        uEmerge: { value: 0 },
        uDissolve: { value: 0 },
        uHZ: { value: 1 },
        uGravity: { value: 0 },
        uProjMatrix: { value: new THREE.Matrix4() },
        uModelMatrix: { value: new THREE.Matrix4() },
        uCameraWorld: { value: new THREE.Matrix4() },
      },
    });

    // Ensure Instrument Serif is loaded if fonts finish streaming after mount
    let unmounted = false;
    // Avoid rasterizing both wordmarks twice when the font is already cached.
    if (!document.fonts?.check('italic 700 175px "Instrument Serif"')) document.fonts?.ready?.then(() => {
      if (unmounted) return;
      const nextF = createTextTargetTexture('F.', 260, texSize, invGroupMatrix, fScaleW, fScaleH, textOffsetX, 0.05, 8);
      const nextFabri = createTextTargetTexture('The Fabri', 175, texSize, invGroupMatrix, fabriScaleW, fabriScaleH, textOffsetX, 0.05, 16);
      texF.dispose();
      texFabri.dispose();
      texF = nextF;
      texFabri = nextFabri;
      simMat.uniforms.uTexF.value = texF;
      simMat.uniforms.uTexFabri.value = texFabri;
      if (reducedMotion) drawWordmark();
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
        uDpr: { value: dpr * pointScale },
        uTime: { value: 0 },
        uStructBlend: { value: 0 },
      },
      blending: THREE.AdditiveBlending,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });

    const points = new THREE.Points(geo, pointsMat);
    points.frustumCulled = false;
    particleGroup.add(points);

    // Use the actual particles for a still wordmark without running the simulation.
    function drawWordmark() {
      pointsMat.uniforms.uPosTex.value = texFabri;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    }

    // 4. Cursor & Touch Tracking
    let mousePxX = width * 0.5;
    let mousePxY = height * 0.5;
    let prevPxX = mousePxX;
    let prevPxY = mousePxY;
    let lastSplatTime = performance.now();
    let normMouseX = 0;
    let normMouseY = 0;

    const updatePointer = (clientX: number, clientY: number) => {
      if (window.scrollY > window.innerHeight * 1.15) return;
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

    let lastWidth = width, lastHeight = height;
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      if (lastWidth === w && lastHeight === h) return;
      lastWidth = w; lastHeight = h;
      renderer.setSize(w, h);
      updateBaseCamPos(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (reducedMotion) drawWordmark();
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
    let targetGravity = 0;
    let currentGravity = 0;
    const onGravity = (e: Event) => {
      const detail = (e as CustomEvent<{ active: boolean; restoring: boolean }>).detail;
      if (!detail || !detail.active || detail.restoring) {
        targetGravity = 0;
      } else {
        targetGravity = 1;
      }
    };
    window.addEventListener('fabri-gravity', onGravity);

    const mountTime = performance.now();
    let lastFrameTime = mountTime;
    let activeElapsed = 0;
    const camTarget = new THREE.Vector3();
    const projMatrix = new THREE.Matrix4();

    // Continuous Cycle:
    // 0-4s intro -> [22s irregular -> 4s emerge -> 10s hold -> 5s dissolve] repeat with next structure
    const INTRO_END = 4.0;
    const IRREGULAR_SEC = 22.0;
    const EMERGE_SEC = 4.0;
    const HOLD_SEC = 10.0;
    const DISSOLVE_SEC = 5.0;
    const CYCLE_SEC = IRREGULAR_SEC + EMERGE_SEC + HOLD_SEC + DISSOLVE_SEC;
    let activeStructIdx = -1;
    let fluidFrames = 0;
    let slowFrames = 0;
    let dprThrottled = false;

    const smooth01 = (t: number) => {
      const c = Math.max(0, Math.min(1, t));
      return c * c * (3 - 2 * c);
    };

    const animate = () => {
      if (isHeroLocked()) {
        lastFrameTime = performance.now();
        activeElapsed = 0;
        renderer.setRenderTarget(null);
        renderer.clear();
        return;
      }
      if (document.hidden || window.scrollY > window.innerHeight * 1.15) {
        lastFrameTime = performance.now();
        return;
      }
      const now = performance.now();
      const rawDtMs = now - lastFrameTime;
      if (!dprThrottled && rawDtMs > 24 && rawDtMs < 150) {
        slowFrames++;
        if (slowFrames > 10) {
          dprThrottled = true;
          renderer.setPixelRatio(Math.min(.85,dpr));
          pointsMat.uniforms.uDpr.value = Math.min(.85,dpr) * pointScale;
        }
      } else if (slowFrames > 0) {
        slowFrames--;
      }
      const dt = Math.min(rawDtMs / 1000, 0.05);
      lastFrameTime = now;
      activeElapsed += dt;
      const timeSec = now * 0.001;
      const hz = dt * 60;

      // Evaluate continuous morph cycle (irregular -> emerge -> 10s hold -> dissolve)
      let structBlend = 0;
      let emergeVal = 0;
      let dissolveVal = 0;
      // The first structure appears 22s after the intro. Keep worker startup
      // clear of the headline reveal and skip it when leaving the hero.
      if (!preparing && activeElapsed > INTRO_END + 3 && window.scrollY < window.innerHeight * .5) prepareShapes();
      if (shapes.length && activeElapsed > INTRO_END && targetGravity < 0.01) {
        const postIntro = activeElapsed - INTRO_END;
        const cycleIdx = Math.floor(postIntro / CYCLE_SEC);
        const cycleT = postIntro % CYCLE_SEC;
        const nextStructIdx = cycleIdx % shapes.length;
        if (nextStructIdx !== activeStructIdx) {
          activeStructIdx = nextStructIdx;
          simMat.uniforms.uStructTex.value = shapes[activeStructIdx];
        }

        if (cycleT >= IRREGULAR_SEC && cycleT < IRREGULAR_SEC + EMERGE_SEC) {
          emergeVal = smooth01((cycleT - IRREGULAR_SEC) / EMERGE_SEC);
          structBlend = emergeVal;
        } else if (cycleT >= IRREGULAR_SEC + EMERGE_SEC && cycleT < IRREGULAR_SEC + EMERGE_SEC + HOLD_SEC) {
          structBlend = 1;
        } else if (cycleT >= IRREGULAR_SEC + EMERGE_SEC + HOLD_SEC) {
          dissolveVal = smooth01((cycleT - (IRREGULAR_SEC + EMERGE_SEC + HOLD_SEC)) / DISSOLVE_SEC);
          structBlend = 1 - dissolveVal;
        }
      }

      // Gaze camera lerp
      camTarget.set(
        baseCamPos.x + normMouseX * -1,
        baseCamPos.y + normMouseY * 2,
        baseCamPos.z
      );
      camera.position.lerp(camTarget, 0.05);
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();

      // Continuous sculptural drift & expanded 3D orbital turntable during structure holds
      const yawAmp = 0.22 + structBlend * 0.26;
      const pitchAmp = structBlend * 0.12;
      particleGroup.rotation.x = THREE.MathUtils.degToRad(-28.4) + Math.sin(timeSec * 0.34) * pitchAmp;
      particleGroup.rotation.y = THREE.MathUtils.degToRad(390) + Math.sin(timeSec * 0.38) * yawAmp;
      particleGroup.rotation.z = THREE.MathUtils.degToRad(4.92) + Math.cos(timeSec * 0.22) * 0.08;
      particleGroup.updateMatrixWorld();

      // Reuse the renderer dimensions without forcing layout after scroll writes.
      const w = lastWidth;
      const h = lastHeight;
      const dx = mousePxX - prevPxX;
      const dy = mousePxY - prevPxY;
      const len = Math.hypot(dx, dy);

      if (len > 0.01) {
        fluidFrames = 160;
        if (now - lastSplatTime > 50) {
          prevPxX = mousePxX;
          prevPxY = mousePxY;
        }
        lastSplatTime = now;

        const radiusPx = clampMap(len, 0, 5, 0, 42) * 0.55 * (isMobile ? 0.8 : 1.0);
        const mult = clampMap(len, 0, 15, 0, 4.5);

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

      // Once the dye has faded, skip all eleven fluid passes until new input.
      if (fluidFrames > 0) {
        fluidFrames--;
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
        for (let i = 0; i < 3; i++) {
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
        advectMat.uniforms.uDissipation.value = 0.98;
        blit(advectMat, velocityFBO.write);
        velocityFBO.swap();

        // Advect density
        advectMat.uniforms.uVelocity.value = velocityFBO.read.texture;
        advectMat.uniforms.uSource.value = densityFBO.read.texture;
        advectMat.uniforms.uTexelSize.value.set(1 / dyeRes, 1 / dyeRes);
        advectMat.uniforms.uDissipation.value = 0.97;
        blit(advectMat, densityFBO.write);
        densityFBO.swap();

        // Display density mask
        displayMat.uniforms.uTexture.value = densityFBO.read.texture;
        blit(displayMat, displayRT);
      }

      // Particle ping-pong simulation
      projMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      simMat.uniforms.uPosTex.value = posRT1.texture;
      simMat.uniforms.uFlowActive.value = fluidFrames > 0;
      simMat.uniforms.uFluidVel.value = velocityFBO.read.texture;
      simMat.uniforms.uFluidDensity.value = displayRT.texture;
      simMat.uniforms.uTime.value = timeSec;
      simMat.uniforms.uIntroTime.value = activeElapsed;
      simMat.uniforms.uStructBlend.value = structBlend;
      simMat.uniforms.uEmerge.value = emergeVal;
      simMat.uniforms.uDissolve.value = dissolveVal;
      simMat.uniforms.uHZ.value = hz;
      currentGravity += (targetGravity - currentGravity) * (targetGravity > currentGravity ? 0.08 : 0.03);
      simMat.uniforms.uGravity.value = currentGravity;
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
      pointsMat.uniforms.uStructBlend.value = structBlend;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    };

    if (reducedMotion) drawWordmark();
    // Spread first-touch shader preparation over the intro, one program at a time.
    let warmFrame = 0;
    if (isMobile && !reducedMotion && renderer.extensions.has('KHR_parallel_shader_compile')) {
      const pending = [splatMat, curlMat, vorticityMat, divergenceMat, clearMat,
        pressureMat, gradientMat, advectMat, displayMat];
      const warm = () => {
        const material = pending.shift();
        if (!material || fluidFrames || unmounted) return;
        const previous = quadMesh.material;
        quadMesh.material = material;
        void renderer.compileAsync(orthoScene, orthoCam).catch(() => {});
        quadMesh.material = previous;
        warmFrame = requestAnimationFrame(warm);
      };
      warmFrame = requestAnimationFrame(warm);
    }
    const skip = () => { activeElapsed = Math.max(INTRO_END, activeElapsed); };
    window.addEventListener('fabri-skip', skip);
    const stop = reducedMotion ? undefined : animateWhileVisible(container, animate);

    return () => {
      unmounted = true;
      cancelAnimationFrame(warmFrame);
      window.removeEventListener('fabri-skip', skip);
      stop?.();
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('fabri-gravity', onGravity);

      posRT1.dispose();
      posRT2.dispose();
      originTex.dispose();
      texF.dispose();
      texFabri.dispose();
      worker?.terminate();
      new Set(shapes).forEach(t => t.dispose());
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
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{ background: "radial-gradient(ellipse at 68% 45%,#6f0b23,transparent 45%)" }}
      className="cinema-particles absolute inset-0 w-full h-full pointer-events-none"
    />
  );
};
