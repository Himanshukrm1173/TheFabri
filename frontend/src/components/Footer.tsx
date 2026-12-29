import { InstallApp } from './InstallApp'
import { useStudioMotion } from '../utils/motion'
import { Links } from '../help/Reach'
import { servicesData } from '../data/services';
import { instagramUrl, linkedInUrl, studioAvailability, whatsappLink } from '../data/contact';
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { FabriLogo } from './FabriLogo';
import { RollingText } from './LandoMotion';

interface FooterProps {
  isDarkMode?: boolean;
  onOpenTalk: () => void;
}

const VIRTUAL_W = 1600;
const VIRTUAL_H = 900;
const INTERACTIVE_SELECTOR = "a, button, input, textarea, select, summary, [role='button']";

const FULLSCREEN_VERT = /* glsl */ `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  gl_Position = vec4(p, 0.0, 1.0);
}
`;

const GLSL_GNOISE = /* glsl */ `
vec2 hash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return -1.0 + 2.0 * fract(sin(p) * 43758.5453123);
}
float gnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(dot(hash2(i + vec2(0.0, 0.0)), f - vec2(0.0, 0.0)), dot(hash2(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0)), u.x),
    mix(dot(hash2(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), dot(hash2(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0)), u.x),
    u.y
  );
}
`;

const STICKS_SCENE_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform vec2 uRes, uOrigin, uPointer;
uniform float uWaveT, uColorT, uPress, uHover, uOpacity;

const float TAU = 6.28318530718;
const vec2 START = vec2(0.0, 0.78);
const vec2 END = vec2(1.028597, 1.12);
const float SPREAD = 0.48, SOFTNESS_P = 1.5, AMPLITUDE = 3.2, FREQUENCY = 0.2;
const float LINE_COUNT = 7.0, LINE_WIDTH = 0.0;
const float COLOR_SCALE = 1.0, COLOR_VARIANCE = 1.0;
const float ENG_ANGLE = 8.0, ENG_FREQ = 90.0, ENG_RELIEF = 0.6;
const float ENG_WAVINESS = 0.35, ENG_CONTRAST = 1.4, ENG_OPACITY = 0.085;
const float DISRUPT_REACH = 0.40, DISRUPT_PUSH = 0.125, DISRUPT_CHURN = 2.5;

// The Fabri Signature Palette: Deep Obsidian Ground + Crimson -> Champagne Gold -> Warm Ivory
const vec3 GROUND = vec3(0.035294, 0.035294, 0.043137);   // #09090B
const vec3 STOP_0 = vec3(0.658824, 0.090196, 0.188235);   // #A81730
const vec3 STOP_1 = vec3(0.831373, 0.686275, 0.415686);   // #D4AF6A
const vec3 STOP_2 = vec3(0.980392, 0.960784, 0.921569);   // #FAF5EB

vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
vec3 linearToSrgb(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
vec3 linearToOklab(vec3 c) {
  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;
  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;
  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  vec3 q = pow(max(vec3(l, m, s), 0.0), vec3(1.0 / 3.0));
  return vec3(
    0.2104542553 * q.x + 0.7936177850 * q.y - 0.0040720468 * q.z,
    1.9779984951 * q.x - 2.4285922050 * q.y + 0.4505937099 * q.z,
    0.0259040371 * q.x + 0.7827717662 * q.y - 0.8086757660 * q.z
  );
}
vec3 oklabToLinear(vec3 lab) {
  float l_ = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;
  float m_ = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;
  float s_ = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;
  vec3 q = vec3(l_ * l_ * l_, m_ * m_ * m_, s_ * s_ * s_);
  return vec3(
     4.0767416621 * q.x - 3.3077115913 * q.y + 0.2309699292 * q.z,
    -1.2684380046 * q.x + 2.6097574011 * q.y - 0.3413193965 * q.z,
    -0.0041960863 * q.x - 0.7034186147 * q.y + 1.7076147010 * q.z
  );
}

${GLSL_GNOISE}

vec3 gradient(float t) {
  vec3 a0 = linearToOklab(srgbToLinear(STOP_0));
  vec3 a1 = linearToOklab(srgbToLinear(STOP_1));
  vec3 a2 = linearToOklab(srgbToLinear(STOP_2));
  t = clamp(t, 0.0, 1.0);
  float p1 = 0.5335;
  vec3 lab = t < p1 ? mix(a0, a1, t / p1) : mix(a1, a2, (t - p1) / (1.0 - p1));
  return linearToSrgb(oklabToLinear(lab));
}

vec4 strands(vec2 uv) {
  float aspect = uRes.x / max(uRes.y, 1e-6);
  vec2 sp = vec2(START.x * aspect, 1.0 - START.y);
  vec2 ep = vec2(END.x * aspect, 1.0 - END.y);
  vec2 auv = vec2(uv.x * aspect, uv.y);

  // Cursor field: gentle luminous hover bend + full refraction bubble when held
  vec2 fromPointer = auv - vec2(uPointer.x * aspect, uPointer.y);
  float pointerDist = length(fromPointer);
  float hoverField = exp(-pointerDist * pointerDist / (0.28 * 0.28)) * uHover;
  float pressField = exp(-pointerDist * pointerDist / (DISRUPT_REACH * DISRUPT_REACH)) * uPress;
  float pushAmount = pressField * DISRUPT_PUSH + hoverField * 0.028;
  auv += fromPointer / max(pointerDist, 1e-5) * pushAmount;

  vec2 dir = ep - sp;
  float len = max(length(dir), 1e-6);
  vec2 nd = dir / len;
  vec2 perp = vec2(-nd.y, nd.x);
  vec2 rel = auv - sp;
  float progress = dot(rel, nd) / len;
  float perpDist = dot(rel, perp);

  float thickness = LINE_WIDTH * 0.07;
  float softness = SOFTNESS_P * 0.08 + 0.0008;
  float denom = max(LINE_COUNT - 1.0, 1.0);
  vec3 acc = vec3(0.0);
  float accW = 0.0;
  float waveBase = progress * TAU * FREQUENCY;
  float shimBase = progress * 8.0 + uWaveT * 2.0;
  float colorBase = progress * COLOR_SCALE + uColorT;

  int n = int(LINE_COUNT + 0.5);
  for (int idx = 0; idx < n; idx++) {
    float fi = float(idx);
    float norm = fi / denom;
    float phase = fi * 0.9;
    float strandT = uWaveT * (norm * 0.6 + 0.7);
    float wave = sin(waveBase + strandT + phase) + sin(waveBase * 2.1 - strandT * 0.7 + phase) * 0.5;
    float churn = 1.0 + pressField * DISRUPT_CHURN + hoverField * 0.35;
    float centre = (norm - 0.5) * SPREAD + wave * AMPLITUDE * 0.06 * churn;
    float dd = abs(perpDist - centre);
    float line = 1.0 - smoothstep(thickness, thickness + softness, dd);
    float shimmer = sin(shimBase + fi) * 0.15 + 0.85;
    float cc = colorBase + norm * COLOR_VARIANCE;
    float coord = 1.0 - abs(fract(cc * 0.5) * 2.0 - 1.0);
    float w = line * shimmer * (1.0 + hoverField * 0.28 + pressField * 0.45);
    acc += gradient(coord) * w;
    accW += w;
  }

  return vec4(acc / max(accW, 1e-4), clamp(accW, 0.0, 1.0));
}

float plate(vec2 p, float angleDeg, float freq, float reliefPhase, float level, float aa) {
  float a = radians(angleDeg);
  float w = p.x * -sin(a) + p.y * cos(a);
  float v = cos(w * freq * TAU + reliefPhase);
  float thr = mix(-1.15, 1.15, clamp(level, 0.0, 1.0));
  return smoothstep(thr - aa, thr + aa, v);
}

vec3 blendOverlay(vec3 b, vec3 s) {
  return mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(vec3(0.5), b));
}

void main() {
  vec2 frag = gl_FragCoord.xy + uOrigin;
  vec2 uv = vec2(1.0 - frag.x / uRes.x, frag.y / uRes.y);
  float aspect = uRes.x / max(uRes.y, 1e-6);

  vec3 col = GROUND;
  vec4 st = strands(uv);

  // Smooth fade over upper footer links so top columns remain crisp and readable
  float topFade = smoothstep(0.96, 0.44, uv.y);
  col = mix(col, st.rgb, st.a * uOpacity * topFade);

  // Ambient cursor hover warmth near pointer
  vec2 fromPtr = vec2(uv.x * aspect, uv.y) - vec2(uPointer.x * aspect, uPointer.y);
  float ptrGlow = exp(-dot(fromPtr, fromPtr) / (0.22 * 0.22)) * uHover * topFade;
  col += mix(STOP_0, STOP_1, 0.65) * ptrGlow * (0.07 + 0.14 * uPress);

  // Engraved prism relief plate overlay
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  float level = clamp(0.5 + (lum - 0.5) * ENG_CONTRAST, 0.0, 1.0);
  vec2 pa = vec2(uv.x * aspect, uv.y);
  vec2 p = pa + vec2(gnoise(pa * 3.1), gnoise(pa * 3.1 + vec2(7.31, 3.77))) * (ENG_WAVINESS * 0.06);
  float aa = clamp(ENG_FREQ * TAU / max(uRes.y, 1.0), 0.02, 1.0);
  float cover = plate(p, ENG_ANGLE, ENG_FREQ, ENG_RELIEF * level * 9.42, level, aa);
  vec3 ink = mix(vec3(1.0), vec3(0.0), cover);
  col = mix(col, blendOverlay(col, ink), ENG_OPACITY * (0.45 + 0.55 * topFade));

  outColor = vec4(col, 1.0);
}
`;

const STICKS_GLASS_FRAG = /* glsl */ `#version 300 es
precision highp float;
out vec4 outColor;

uniform sampler2D uTex;
uniform vec2 uRes, uOrigin, uView;

const float RADIUS = 3.0;
const float PAPER = 0.05;

${GLSL_GNOISE}

void main() {
  vec2 frag = gl_FragCoord.xy + uOrigin;
  vec2 uv = frag / uRes;
  vec2 base = frag + vec2(gnoise(uv * 12.0), gnoise(uv * 12.0 + vec2(4.7, 9.1))) * RADIUS;

  vec3 sum = vec3(0.0);
  float wsum = 0.0;
  for (int i = 0; i < 12; i++) {
    float a = 6.28318530718 * float(i) / 12.0;
    for (int r = 1; r <= 2; r++) {
      float rad = RADIUS * float(r) / 2.0;
      float w = 1.0 / (1.0 + rad);
      sum += texture(uTex, (base + vec2(cos(a), sin(a)) * rad - uOrigin) / uView).rgb * w;
      wsum += w;
    }
  }

  vec3 col = sum / wsum;
  float grain = gnoise(frag * 0.9) * 0.5 + 0.5;
  col = mix(col, col * (0.85 + 0.3 * grain), PAPER);
  outColor = vec4(col, 1.0);
}
`;

interface ViewportRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function computeCoverViewport(w: number, h: number): ViewportRect {
  if (w <= 0 || h <= 0) {
    return { x: 0, y: 0, width: VIRTUAL_W, height: VIRTUAL_H };
  }
  const scale = Math.max(w / VIRTUAL_W, h / VIRTUAL_H);
  const vw = Math.min(VIRTUAL_W, Math.ceil(w / scale));
  const vh = Math.min(VIRTUAL_H, Math.ceil(h / scale));
  return {
    x: Math.round((VIRTUAL_W - vw) * 0.5),
    y: Math.round((VIRTUAL_H - vh) * 0.5),
    width: vw,
    height: vh,
  };
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(gl: WebGL2RenderingContext, vertSrc: string, fragSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    if (prog) gl.deleteProgram(prog);
    return null;
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

const damp = (cur: number, target: number, dt: number, tau: number) =>
  cur + (target - cur) * (1 - Math.exp(-dt / tau));

interface GlowingSticksProps {
  footerRef: React.RefObject<HTMLElement | null>;
  labelWrapRef: React.RefObject<HTMLDivElement | null>;
  labelPillRef: React.RefObject<HTMLSpanElement | null>;
}

const GlowingSticksBackground: React.FC<GlowingSticksProps> = ({
  footerRef,
  labelWrapRef,
  labelPillRef,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    if (!footer || !wrapper || !canvas) return;

    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;

    const sceneProg = linkProgram(gl, FULLSCREEN_VERT, STICKS_SCENE_FRAG);
    const glassProg = linkProgram(gl, FULLSCREEN_VERT, STICKS_GLASS_FRAG);
    if (!sceneProg || !glassProg) return;

    const tex = gl.createTexture();
    const fbo = gl.createFramebuffer();
    if (!tex || !fbo) return;

    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const locs = {
      sceneRes: gl.getUniformLocation(sceneProg, 'uRes'),
      sceneOrigin: gl.getUniformLocation(sceneProg, 'uOrigin'),
      scenePointer: gl.getUniformLocation(sceneProg, 'uPointer'),
      sceneWaveT: gl.getUniformLocation(sceneProg, 'uWaveT'),
      sceneColorT: gl.getUniformLocation(sceneProg, 'uColorT'),
      scenePress: gl.getUniformLocation(sceneProg, 'uPress'),
      sceneHover: gl.getUniformLocation(sceneProg, 'uHover'),
      sceneOpacity: gl.getUniformLocation(sceneProg, 'uOpacity'),
      glassTex: gl.getUniformLocation(glassProg, 'uTex'),
      glassRes: gl.getUniformLocation(glassProg, 'uRes'),
      glassOrigin: gl.getUniformLocation(glassProg, 'uOrigin'),
      glassView: gl.getUniformLocation(glassProg, 'uView'),
    };

    let viewport: ViewportRect = { x: 0, y: 0, width: 0, height: 0 };
    const syncSize = (force = false) => {
      const next = computeCoverViewport(wrapper.clientWidth, wrapper.clientHeight);
      if (
        !force &&
        next.x === viewport.x &&
        next.y === viewport.y &&
        next.width === viewport.width &&
        next.height === viewport.height
      ) {
        return false;
      }
      viewport = next;
      canvas.width = next.width;
      canvas.height = next.height;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, next.width, next.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return true;
    };
    syncSize(true);

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let isVisible = false;
    let isReady = false;
    let rafId: number | null = null;
    let lastTime: number | null = null;

    let waveT = 2.4 * 0.2;
    let colorT = 2.4 * 0.55;
    let scale = 1;
    let offX = 0;
    let offY = 0;
    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let isHovered = false;
    let isPressed = false;
    let hoverAmt = 0;
    let pressAmt = 0;
    let showPill = false;

    const updateMetricsAndPointer = (e: PointerEvent) => {
      const rect = wrapper.getBoundingClientRect();
      scale = Math.max(rect.width / VIRTUAL_W, rect.height / VIRTUAL_H);
      offX = (rect.width - VIRTUAL_W * scale) * 0.5;
      offY = (rect.height - VIRTUAL_H * scale) * 0.5;
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
    };

    const setPillVisible = (next: boolean) => {
      if (next === showPill) return;
      showPill = next;
      if (labelPillRef.current) {
        labelPillRef.current.dataset.visible = next ? 'true' : 'false';
      }
    };

    const isOverInteractive = (e: PointerEvent) =>
      e.target instanceof Element && e.target.closest(INTERACTIVE_SELECTOR) !== null;

    const isFineMouse = (e: PointerEvent) => e.pointerType === 'mouse';

    const onPointerEnter = (e: PointerEvent) => {
      updateMetricsAndPointer(e);
      curX = targetX;
      curY = targetY;
      isHovered = true;
      setPillVisible(isFineMouse(e) && !isOverInteractive(e));
    };

    const onPointerMove = (e: PointerEvent) => {
      updateMetricsAndPointer(e);
      isHovered = true;
      setPillVisible(isFineMouse(e) && !isOverInteractive(e));
    };

    const onPointerLeave = () => {
      isHovered = false;
      setPillVisible(false);
      releasePress();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || isOverInteractive(e)) return;
      updateMetricsAndPointer(e);
      if (isFineMouse(e)) e.preventDefault();
      isPressed = true;
      if (labelPillRef.current) labelPillRef.current.dataset.pressed = 'true';
      window.addEventListener('pointerup', releasePress);
      window.addEventListener('pointercancel', releasePress);
      window.addEventListener('blur', releasePress);
    };

    const releasePress = () => {
      if (!isPressed) return;
      isPressed = false;
      if (labelPillRef.current) labelPillRef.current.dataset.pressed = 'false';
      window.removeEventListener('pointerup', releasePress);
      window.removeEventListener('pointercancel', releasePress);
      window.removeEventListener('blur', releasePress);
    };

    const renderFrame = () => {
      const vw = VIRTUAL_W * scale;
      const vh = VIRTUAL_H * scale;
      const nx = vw > 0 ? (curX - offX) / vw : 0.5;
      const ny = vh > 0 ? (curY - offY) / vh : 0.5;

      gl.viewport(0, 0, viewport.width, viewport.height);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.useProgram(sceneProg);
      gl.uniform2f(locs.sceneRes, VIRTUAL_W, VIRTUAL_H);
      gl.uniform2f(locs.sceneOrigin, viewport.x, viewport.y);
      gl.uniform2f(locs.scenePointer, 1 - nx, 1 - ny);
      gl.uniform1f(locs.sceneWaveT, waveT);
      gl.uniform1f(locs.sceneColorT, colorT);
      gl.uniform1f(locs.scenePress, pressAmt);
      gl.uniform1f(locs.sceneHover, hoverAmt);
      gl.uniform1f(locs.sceneOpacity, 0.92);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(glassProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(locs.glassTex, 0);
      gl.uniform2f(locs.glassRes, VIRTUAL_W, VIRTUAL_H);
      gl.uniform2f(locs.glassOrigin, viewport.x, viewport.y);
      gl.uniform2f(locs.glassView, viewport.width, viewport.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (!isReady) {
        isReady = true;
        canvas.style.opacity = '1';
      }
    };

    const tick = (now: number) => {
      const dt = lastTime === null ? 0 : Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;

      pressAmt = damp(pressAmt, isPressed ? 1 : 0, dt, isPressed ? 0.16 : 0.6);
      hoverAmt = damp(hoverAmt, isHovered ? 1 : 0, dt, isHovered ? 0.24 : 0.55);
      curX = damp(curX, targetX, dt, 0.11);
      curY = damp(curY, targetY, dt, 0.11);

      if (labelWrapRef.current) {
        const pillScale = 1 - pressAmt * 0.08;
        labelWrapRef.current.style.transform = `translate3d(${curX}px, ${curY}px, 0) scale(${pillScale})`;
      }

      waveT += dt * 0.2 * (1 + pressAmt * 3.5);
      colorT += dt * 0.55 * (1 + pressAmt * 1.5);
      renderFrame();

      rafId = requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null) return;
      if (reducedMotion.matches) {
        waveT = 2.4 * 0.2;
        colorT = 2.4 * 0.55;
        pressAmt = 0;
        hoverAmt = 0;
        renderFrame();
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      lastTime = null;
    };

    const attachPointer = () => {
      if (reducedMotion.matches) return;
      footer.addEventListener('pointerenter', onPointerEnter);
      footer.addEventListener('pointermove', onPointerMove);
      footer.addEventListener('pointerleave', onPointerLeave);
      footer.addEventListener('pointerdown', onPointerDown);
    };

    const detachPointer = () => {
      releasePress();
      setPillVisible(false);
      footer.removeEventListener('pointerenter', onPointerEnter);
      footer.removeEventListener('pointermove', onPointerMove);
      footer.removeEventListener('pointerleave', onPointerLeave);
      footer.removeEventListener('pointerdown', onPointerDown);
    };

    const onMotionChange = () => {
      stopLoop();
      detachPointer();
      if (!reducedMotion.matches) attachPointer();
      if (isVisible) startLoop();
    };

    renderFrame();
    attachPointer();
    reducedMotion.addEventListener('change', onMotionChange);

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) startLoop();
        else stopLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(wrapper);

    const ro = new ResizeObserver(() => {
      if (syncSize()) renderFrame();
    });
    ro.observe(wrapper);

    return () => {
      stopLoop();
      detachPointer();
      reducedMotion.removeEventListener('change', onMotionChange);
      io.disconnect();
      ro.disconnect();
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      gl.deleteProgram(sceneProg);
      gl.deleteProgram(glassProg);
    };
  }, [footerRef, labelWrapRef, labelPillRef]);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
      style={{
        backgroundColor: '#09090B',
        backgroundImage:
          'linear-gradient(to bottom, #09090B 40%, transparent 100%), linear-gradient(270deg, #A81730 0%, #D4AF6A 53.35%, #FAF5EB 100%)',
      }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full object-cover object-center opacity-0 transition-opacity duration-700 ease-out"
      />
    </div>
  );
};

export const Footer: React.FC<FooterProps> = ({ onOpenTalk }) => {
  const reducedMotion = useStudioMotion();
  const footerRef = useRef<HTMLElement>(null);
  const labelWrapRef = useRef<HTMLDivElement>(null);
  const labelPillRef = useRef<HTMLSpanElement>(null);
  const [shaderActive, setShaderActive] = useState(false);

  // Lifecycle guard: allocate Footer WebGL2 context only once user nears bottom of document
  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShaderActive(true);
          io.disconnect();
        }
      },
      { rootMargin: '900px 0px' }
    );
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  return (
    <footer id="contact"
      ref={footerRef}
      className="relative isolate bg-[#09090B] text-white pt-20 pb-0 border-t border-white/10 transition-colors duration-700 overflow-hidden"
    >
      {shaderActive && !reducedMotion && (
        <GlowingSticksBackground
          footerRef={footerRef}
          labelWrapRef={labelWrapRef}
          labelPillRef={labelPillRef}
        />
      )}

      {/* Floating Cursor Hover Pill ("Hold to refract") */}
      <div
        ref={labelWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 z-30 origin-top-left will-change-transform"
      >
        <span
          ref={labelPillRef}
          data-visible="false"
          data-pressed="false"
          className="inline-flex items-center gap-2 origin-top-left translate-x-4 translate-y-4 rounded-lg bg-[#FAF5EB] px-2.5 py-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[#09090B] uppercase shadow-lg shadow-black/40 transition-all duration-300 ease-out data-[visible=false]:scale-90 data-[visible=false]:opacity-0 data-[visible=true]:scale-100 data-[visible=true]:opacity-100 data-[pressed=true]:bg-[#D4AF6A]"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#A81730]" />
          Hold to refract
        </span>
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-6 md:px-12">
        {/* Main Footer Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-12 pb-16 border-b border-white/10">
          {/* Brand Col (Span 4) */}
          <div className="lg:col-span-4">
            <a href="#home" className="flex items-center gap-2.5 mb-6 group">
              <FabriLogo className="w-7 h-7 text-white group-hover:scale-105 transition-transform duration-500 ease-out" />
              <span className="font-display font-medium text-2xl tracking-tight text-white">
                THE FABRI
              </span>
            </a>

            <motion.p className="text-white font-serif-italic text-2xl mb-4"
              initial={reducedMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
              Your Vision. <span className="text-[#EF4053]">Our Craft.</span>
            </motion.p>
            <p className="text-sm text-[#F2F0EA]">Based in India · Working Worldwide</p>
          </div>

          {/* Navigation Links (Span 2) */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#F2D28B] mb-4 font-semibold">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#F5F4F0]">
              <li><a href="#home" className="lusion-link-line hover:text-white transition inline-block"><RollingText text="Home" /></a></li>
              <li><a href="#services" className="lusion-link-line hover:text-white transition inline-block"><RollingText text="Services" /></a></li>
              <li><a href="#work" className="lusion-link-line hover:text-white transition inline-block"><RollingText text="Our Work" /></a></li>
              <li><a href="#process" className="lusion-link-line hover:text-white transition inline-block"><RollingText text="How We Work" /></a></li>
              <li><a href="#about" className="lusion-link-line hover:text-white transition inline-block"><RollingText text="About Us" /></a></li>
              <li><a href="#pricing" className="lusion-link-line hover:text-white transition inline-block"><RollingText text="Custom Pricing" /></a></li>
              <li><button type="button" onClick={onOpenTalk} className="lusion-link-line hover:text-white transition inline-block"><RollingText text="Contact Us" /></button></li>
            </ul>
          </div>

          {/* Services Links (Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#F2D28B] mb-4 font-semibold">
              Services
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#F5F4F0]">
              {servicesData.map(({ id, title }) => (
                <li key={id}><a href={`#service-${id}`} className="lusion-link-line hover:text-white transition inline-block"><RollingText text={title} /></a></li>
              ))}
              <li><a href="/gifts/" className="lusion-link-line hover:text-white transition inline-block"><RollingText text="The Fabri Gifts" /></a></li>
            </ul>
          </div>

          {/* Connect & Social (Span 3) */}
          <div className="lg:col-span-3">
            <h4 className="text-xs font-mono uppercase tracking-widest text-[#F2D28B] mb-4 font-semibold">
              Connect
            </h4>
            <ul className="space-y-2.5 text-[13px] text-[#F5F4F0] mb-6">
              <li>
                <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">
                  <RollingText text="WhatsApp" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/95" />
                </a>
              </li>
              <li>
                <a href={linkedInUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">
                  <RollingText text="LinkedIn" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/95" />
                </a>
              </li>
              <li>
                <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">
                  <RollingText text="Instagram" />
                  <ArrowUpRight className="w-3.5 h-3.5 text-white/95" />
                </a>
              </li>
              <li className="max-w-xs leading-relaxed">{studioAvailability}</li>
              <li><a href="#callback">Request a callback</a></li><li><Links/></li>
              <li className="empty:hidden"><InstallApp/></li>
            </ul>
          </div>
        </div>
      </div>

      {/* Monument Wordmark & Bottom Bar over the Glowing Refraction Field */}
      <div className="relative z-10 w-full min-h-[260px] sm:min-h-[320px] flex flex-col justify-end">
        <div className="max-w-[1400px] w-full mx-auto px-6 md:px-12 pt-14 pb-8">
          {/* Monument Logo + Wordmark */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/20">
            <div className="flex items-center gap-5 sm:gap-7 select-none">
              <a href="#home" aria-label="The Fabri home" className="w-16 h-16 sm:w-24 sm:h-24 rounded-2xl border border-white/25 bg-white/[0.06] backdrop-blur-sm flex items-center justify-center shrink-0">
                <FabriLogo className="w-9 h-9 sm:w-14 sm:h-14 text-white" />
              </a>

              <div className="flex items-center">
                {'The Fabri'.split('').map((char, idx) => (
                  <motion.span
                    key={idx}
                    initial={reducedMotion ? false : { y: 18, opacity: 0 }}
                    whileInView={{y:0,opacity:1,transition:{delay:reducedMotion?0:idx*.045,duration:reducedMotion?0:.52}}}
                    viewport={{once:true}}
                    whileHover={{
                      y: -8,
                      color: idx >= 4 ? '#EF4053' : '#FFFFFF',
                    }}
                    transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                    className={`font-display font-medium tracking-tight leading-none text-4xl sm:text-6xl lg:text-[78px] cursor-default text-white/95 ${
                      char === ' ' ? 'w-3 sm:w-5' : ''
                    }`}
                  >
                    {char === ' ' ? '\u00A0' : char}
                  </motion.span>
                ))}
              </div>
            </div>

            <p className="text-xs font-mono uppercase tracking-[0.18em] text-[#F5F4F0] md:text-right">
              ORDINARY IDEAS. EXTRAORDINARY EXPERIENCES.
            </p>
          </div>

          {/* Bottom Copyright & Back to Top */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs font-mono text-[#F5F4F0] gap-4">
            <p>
              © {new Date().getFullYear()} <span className="text-white font-medium">The Fabri.</span> Crafted in India. Built for the World.
              <br />All rights reserved. · <a href={linkedInUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white underline underline-offset-2">LinkedIn</a>
            </p>
            <div className="flex items-center gap-6">
              <a href="#services" className="hover:text-white transition inline-block"><RollingText text="Services" /></a>
              <a href="#pricing" className="hover:text-white transition inline-block"><RollingText text="Pricing" /></a>
              <motion.a
                href="#home"
                whileHover={{ y: -2, scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                className="px-3.5 py-1.5 rounded-full border border-white/25 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition inline-flex items-center gap-1.5"
              >
                <RollingText text="Back to Top" />
                <span>↑</span>
              </motion.a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
