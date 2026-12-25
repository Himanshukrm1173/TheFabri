import { motionReduced } from '../utils/motion'
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const SPLAT_FRAG = /* glsl */ `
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

const CURL_FRAG = /* glsl */ `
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

const VORTICITY_FRAG = /* glsl */ `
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

const DIVERGENCE_FRAG = /* glsl */ `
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

const CLEAR_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uTexture;
  uniform float uValue;

  void main() {
    gl_FragColor = uValue * texture2D(uTexture, vUv);
  }
`;

const PRESSURE_FRAG = /* glsl */ `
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

const GRADIENT_FRAG = /* glsl */ `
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

const ADVECT_FRAG = /* glsl */ `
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

const DISPLAY_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D uDye;
  uniform float uIsDark;

  void main() {
    vec3 raw = texture2D(uDye, vUv).rgb;
    float density = max(raw.r, max(raw.g, raw.b));
    if (density < 0.004) discard;

    float d = clamp(density, 0.0, 1.5);
    vec3 normDye = raw / max(density, 0.001);

    // Map fluid channel energy into The Fabri's signature palette
    vec3 crimsonDark = vec3(0.85, 0.15, 0.22);   // #D92638
    vec3 goldDark    = vec3(0.83, 0.69, 0.42);   // #D4AF6A
    vec3 ivoryDark   = vec3(0.98, 0.96, 0.92);   // #FAF5EB

    vec3 burgundyLight = vec3(0.48, 0.08, 0.15); // #7B1427
    vec3 goldLight     = vec3(0.60, 0.48, 0.24); // #9A7B3E
    vec3 blushLight    = vec3(0.84, 0.22, 0.30); // #D6384C

    vec3 darkCol = crimsonDark * normDye.r + goldDark * normDye.g + ivoryDark * normDye.b * 0.45;
    vec3 lightCol = burgundyLight * normDye.r + goldLight * normDye.g + blushLight * normDye.b * 0.55;

    vec3 col = mix(lightCol, darkCol, uIsDark);
    float alphaDark = smoothstep(0.01, 0.95, d) * 0.36;
    float alphaLight = smoothstep(0.01, 0.95, d) * 0.16;
    float alpha = mix(alphaLight, alphaDark, uIsDark);

    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Lusion-inspired real-time GPGPU Navier-Stokes fluid trail & chromatic cursor wake
 * running cleanly behind page sections with zero circle cursor element.
 */
export const FluidBackgroundCanvas: React.FC<{ isDarkMode: boolean }> = ({ isDarkMode }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isDarkRef = useRef(isDarkMode);

  useEffect(() => {
    isDarkRef.current = isDarkMode;
  }, [isDarkMode]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (motionReduced()) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: true,
        premultipliedAlpha: false,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    // Keep the same fluid passes on touch devices with smaller render targets.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, touch ? 0.75 : 1.25));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const simRes = touch ? 64 : 96;
    const dyeRes = touch ? 160 : 256;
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
    const dyeFBO = createDoubleFBO(dyeRes, dyeRes);
    const pressureFBO = createDoubleFBO(simRes, simRes);
    const curlRT = new THREE.WebGLRenderTarget(simRes, simRes, fluidOpts);
    const divergenceRT = new THREE.WebGLRenderTarget(simRes, simRes, fluidOpts);

    const orthoScene = new THREE.Scene();
    const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const splatMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: SPLAT_FRAG,
      uniforms: {
        uTarget: { value: null },
        uAspect: { value: width / Math.max(height, 1) },
        uColor: { value: new THREE.Vector3() },
        uPoint: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevPoint: { value: new THREE.Vector2(0.5, 0.5) },
        uRadius: { value: 0.045 },
      },
    });

    const curlMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: CURL_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const vorticityMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: VORTICITY_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uCurl: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
        uCurlStrength: { value: 26.0 },
        uDt: { value: 1 / 60 },
      },
    });

    const divergenceMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: DIVERGENCE_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const clearMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: CLEAR_FRAG,
      uniforms: {
        uTexture: { value: null },
        uValue: { value: 0.92 },
      },
    });

    const pressureMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: PRESSURE_FRAG,
      uniforms: {
        uPressure: { value: null },
        uDivergence: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const gradientMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: GRADIENT_FRAG,
      uniforms: {
        uPressure: { value: null },
        uVelocity: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
      },
    });

    const advectMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: ADVECT_FRAG,
      uniforms: {
        uVelocity: { value: null },
        uSource: { value: null },
        uTexelSize: { value: new THREE.Vector2(1 / simRes, 1 / simRes) },
        uDt: { value: 1 / 60 },
        uDissipation: { value: 0.97 },
      },
    });

    const displayMat = new THREE.ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: DISPLAY_FRAG,
      uniforms: {
        uDye: { value: null },
        uIsDark: { value: isDarkRef.current ? 1 : 0 },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });

    const quadMesh = new THREE.Mesh(quadGeo, displayMat);
    orthoScene.add(quadMesh);

    const blit = (mat: THREE.ShaderMaterial, target: THREE.WebGLRenderTarget | null) => {
      quadMesh.material = mat;
      renderer.setRenderTarget(target);
      renderer.render(orthoScene, orthoCam);
    };

    let mouseX = width * 0.5;
    let mouseY = height * 0.5;
    let prevX = mouseX;
    let prevY = mouseY;
    let hasPointer = false;
    let lastScrollY = window.scrollY;
    let pendingBurst: { x: number; y: number } | null = null;

    const onMouseMove = (e: MouseEvent) => {
      if (!hasPointer) {
        prevX = e.clientX;
        prevY = e.clientY;
        hasPointer = true;
      }
      mouseX = e.clientX;
      mouseY = e.clientY;
      wake();
    };

    const onPointerDown = (e: PointerEvent) => {
      if (window.scrollY < window.innerHeight * 0.65) return;
      hasPointer = true;
      mouseX = e.clientX;
      mouseY = e.clientY;
      pendingBurst = { x: e.clientX, y: e.clientY };
      wake();
    };

    const onTouchStart = (e: TouchEvent) => {
      const point = e.touches[0];
      if (!point) return;
      prevX = mouseX = point.clientX;
      prevY = mouseY = point.clientY;
      hasPointer = true;
      if (window.scrollY >= window.innerHeight * 0.65) {
        pendingBurst = { x: point.clientX, y: point.clientY };
        wake();
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      if (!hasPointer) {
        prevX = t.clientX;
        prevY = t.clientY;
        hasPointer = true;
      }
      mouseX = t.clientX;
      mouseY = t.clientY;
      wake();
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setSize(w, h, false);
      splatMat.uniforms.uAspect.value = w / Math.max(h, 1);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('resize', onResize);

    let animId = 0;
    let remainingFrames = 0;
    let darkMix = isDarkRef.current ? 1 : 0;

    function wake() {
      if (!animId && hasPointer && !document.hidden) animId = requestAnimationFrame(animate);
    }

    const animate = () => {
      animId = 0;
      if (document.hidden || window.scrollY < window.innerHeight * 0.65) {
        prevX = mouseX;
        prevY = mouseY;
        lastScrollY = window.scrollY;
        return;
      }

      const now = performance.now() * 0.001;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);

      const curScroll = window.scrollY;
      const scrollDelta = curScroll - lastScrollY;
      lastScrollY = curScroll;

      const dx = mouseX - prevX;
      const dy = mouseY - prevY;
      const speed = Math.hypot(dx, dy);

      if (pendingBurst) {
        remainingFrames = 210;
        const bx = pendingBurst.x / w;
        const by = 1 - pendingBurst.y / h;
        splatMat.uniforms.uRadius.value = 0.036;
        for (let p = 0; p < 6; p++) {
          const ang = (p / 6) * Math.PI * 2 + now * 0.6;
          const vx = Math.cos(ang);
          const vy = Math.sin(ang);
          splatMat.uniforms.uPoint.value.set(bx + vx * 0.015, by + vy * 0.015);
          splatMat.uniforms.uPrevPoint.value.set(bx, by);
          splatMat.uniforms.uTarget.value = velocityFBO.read.texture;
          splatMat.uniforms.uColor.value.set(vx * 3.4, vy * 3.4, 1);
          blit(splatMat, velocityFBO.write);
          velocityFBO.swap();

          splatMat.uniforms.uTarget.value = dyeFBO.read.texture;
          splatMat.uniforms.uColor.value.set(p % 2 === 0 ? 0.75 : 0.28, p % 2 === 0 ? 0.35 : 0.72, 0.24);
          blit(splatMat, dyeFBO.write);
          dyeFBO.swap();
        }
        pendingBurst = null;
      }

      if (hasPointer && (speed > 0.4 || Math.abs(scrollDelta) > 4)) {
        remainingFrames = 180;
        const radius = Math.min(0.068, Math.max(0.022, speed * 0.0018));
        const velMult = Math.min(4.2, Math.max(0.8, speed * 0.14));

        splatMat.uniforms.uPoint.value.set(mouseX / w, 1 - mouseY / h);
        splatMat.uniforms.uPrevPoint.value.set(prevX / w, 1 - prevY / h);
        splatMat.uniforms.uRadius.value = radius;

        // Velocity splat (also responds gently to scroll momentum)
        splatMat.uniforms.uTarget.value = velocityFBO.read.texture;
        splatMat.uniforms.uColor.value.set(
          dx * velMult,
          (-dy + scrollDelta * 0.35) * velMult,
          1
        );
        blit(splatMat, velocityFBO.write);
        velocityFBO.swap();

        // Smoothly cycling Crimson <-> Champagne Gold <-> Pearl dye weights
        const c1 = 0.5 + 0.5 * Math.sin(now * 0.85);
        const c2 = 0.5 + 0.5 * Math.cos(now * 0.65 + 1.2);
        const c3 = 0.35 + 0.35 * Math.sin(now * 1.1 + 2.4);
        const intensity = Math.min(0.85, 0.28 + speed * 0.022);

        splatMat.uniforms.uTarget.value = dyeFBO.read.texture;
        splatMat.uniforms.uColor.value.set(c1 * intensity, c2 * intensity, c3 * intensity);
        blit(splatMat, dyeFBO.write);
        dyeFBO.swap();
      }
      prevX = mouseX;
      prevY = mouseY;
      if (remainingFrames === 0) return;
      remainingFrames--;
      if (remainingFrames) wake();

      // Vorticity & pressure projection
      curlMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      blit(curlMat, curlRT);

      vorticityMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      vorticityMat.uniforms.uCurl.value = curlRT.texture;
      blit(vorticityMat, velocityFBO.write);
      velocityFBO.swap();

      divergenceMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      blit(divergenceMat, divergenceRT);

      clearMat.uniforms.uTexture.value = pressureFBO.read.texture;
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

      // Advect velocity & dye
      advectMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      advectMat.uniforms.uSource.value = velocityFBO.read.texture;
      advectMat.uniforms.uTexelSize.value.set(1 / simRes, 1 / simRes);
      advectMat.uniforms.uDissipation.value = 0.965;
      blit(advectMat, velocityFBO.write);
      velocityFBO.swap();

      advectMat.uniforms.uVelocity.value = velocityFBO.read.texture;
      advectMat.uniforms.uSource.value = dyeFBO.read.texture;
      advectMat.uniforms.uTexelSize.value.set(1 / dyeRes, 1 / dyeRes);
      advectMat.uniforms.uDissipation.value = 0.968;
      blit(advectMat, dyeFBO.write);
      dyeFBO.swap();

      darkMix += ((isDarkRef.current ? 1 : 0) - darkMix) * 0.08;
      displayMat.uniforms.uDye.value = dyeFBO.read.texture;
      displayMat.uniforms.uIsDark.value = darkMix;
      blit(displayMat, null);
    };

    window.addEventListener('scroll', wake, { passive: true });

    return () => {
      window.removeEventListener('scroll', wake);
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('resize', onResize);

      velocityFBO.read.dispose();
      velocityFBO.write.dispose();
      dyeFBO.read.dispose();
      dyeFBO.write.dispose();
      pressureFBO.read.dispose();
      pressureFBO.write.dispose();
      curlRT.dispose();
      divergenceRT.dispose();
      quadGeo.dispose();
      splatMat.dispose();
      curlMat.dispose();
      vorticityMat.dispose();
      divergenceMat.dispose();
      clearMat.dispose();
      pressureMat.dispose();
      gradientMat.dispose();
      advectMat.dispose();
      displayMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-[1]"
    />
  );
};
