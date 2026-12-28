import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Project } from '../data/projects';

interface BentImageCarouselProps {
  items: Project[];
  isDarkMode: boolean;
  reduced: boolean;
  onSelect: (project: Project) => void;
}

const MARQUEE_SPEED = 0.8; // px per ~60fps frame matching drag/inertia strip spec

const VERTEX_SHADER = /* glsl */ `
  uniform float uHalfViewW;
  uniform float uWarp;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);

    // Normalized horizontal coordinate across the viewport (-1 = left edge, +1 = right edge)
    float nx = world.x / max(uHalfViewW, 0.001);
    float absX = abs(nx);

    // Hyperbolic pincushion warp: flat rectangular center cards, dramatic outer edge flare
    float edge = smoothstep(0.32, 1.05, absX);
    float curve = pow(edge, 2.15);

    // Bend top & bottom edges steeply outward and gently stretch horizontally toward outer lens rim
    world.y *= 1.0 + uWarp * curve;
    world.x += sign(nx) * (uHalfViewW * 0.032) * curve;

    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uCardAspect;
  uniform float uTexAspect;
  uniform float uRadius;
  varying vec2 vUv;

  void main() {
    // Aspect-preserving object-cover UV mapping
    vec2 uv = vUv - 0.5;
    if (uCardAspect > uTexAspect) {
      uv.y *= uTexAspect / uCardAspect;
    } else {
      uv.x *= uCardAspect / uTexAspect;
    }
    vec2 coverUv = uv + 0.5;

    // Anti-aliased SDF rounded corners that naturally warp with vertices
    vec2 halfBox = vec2(uCardAspect, 1.0) * 0.5;
    vec2 q = abs(vUv - 0.5) * vec2(uCardAspect, 1.0) - (halfBox - vec2(uRadius));
    float dist = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRadius;
    float alpha = 1.0 - smoothstep(-0.004, 0.004, dist);

    if (alpha < 0.01) discard;

    vec4 tex = texture2D(uMap, clamp(coverUv, 0.0, 1.0));
    gl_FragColor = vec4(tex.rgb, tex.a * alpha);
  }
`;

/**
 * Interactive WebGL infinite carousel featuring genuine pincushion/cylindrical optical bend
 * on outer viewport edges, hairline card dividers, rAF auto-crawl, pointer drag, and velocity inertia.
 */
export const BentImageCarousel: React.FC<BentImageCarouselProps> = ({
  items,
  isDarkMode,
  reduced,
  onSelect,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const darkRef = useRef(isDarkMode);
  darkRef.current = isDarkMode;
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [isDragging, setIsDragging] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  // Seamless base list repeated if narrow count so loop wraps cleanly on ultra-wide monitors
  const baseItems: Project[] = React.useMemo(() => {
    if (!items.length) return [];
    const reps = items.length < 6 ? Math.ceil(6 / items.length) : 1;
    const list: Project[] = [];
    for (let i = 0; i < reps; i++) list.push(...items);
    return list;
  }, [items]);

  const engineRef = useRef({
    offsetPx: 0,
    velocityPx: 0,
    dragging: false,
    startX: 0,
    startOffset: 0,
    lastX: 0,
    lastTime: 0,
    moved: 0,
    pitchPx: 320,
    cardW: 300,
    loopPx: 1920,
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !baseItems.length || reduced) return;

    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (!gl) {
      setWebglFailed(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    canvas.style.cssText = 'width:100%;height:100%;display:block;pointer-events:none';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 5;

    // Duplicate once cleanly for seamless half-width wrap
    const slides = [...baseItems, ...baseItems];
    // High subdivision so curved top/bottom edges & internal image pixels bend silk-smoothly
    const cardGeo = new THREE.PlaneGeometry(1, 1, 36, 36);
    const lineGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    const lineMat = new THREE.MeshBasicMaterial({
      color: darkRef.current ? '#ffffff' : '#111111',
      transparent: true,
      opacity: darkRef.current ? 0.16 : 0.14,
      depthWrite: false,
    });

    const loader = new THREE.TextureLoader();
    const textures = new Map<string, THREE.Texture>();
    const texAspects = new Map<string, number>();

    const entries: {
      project: Project;
      mesh: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      divider: THREE.Mesh;
    }[] = [];

    for (let i = 0; i < slides.length; i++) {
      const project = slides[i];
      let tex = textures.get(project.thumbnail);
      if (!tex) {
        tex = loader.load(project.thumbnail, (loaded) => {
          const img = loaded.image as { width?: number; height?: number } | undefined;
          if (img?.width && img?.height) {
            texAspects.set(project.thumbnail, img.width / img.height);
          }
        });
        tex.colorSpace = THREE.NoColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        textures.set(project.thumbnail, tex);
        texAspects.set(project.thumbnail, 1);
      }

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: tex },
          uCardAspect: { value: 0.78 },
          uTexAspect: { value: texAspects.get(project.thumbnail) ?? 1 },
          uRadius: { value: 0.038 },
          uHalfViewW: { value: 1 },
          uWarp: { value: 0.76 },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
      });

      const mesh = new THREE.Mesh(cardGeo, mat);
      const divider = new THREE.Mesh(lineGeo, lineMat);
      scene.add(mesh);
      scene.add(divider);
      entries.push({ project, mesh, mat, divider });
    }

    let width = host.clientWidth;
    let height = host.clientHeight;
    let visible = false;
    let rafId = 0;

    const layout = () => {
      width = host.clientWidth;
      height = host.clientHeight;
      if (!width || !height) return;

      renderer.setSize(width, height, false);
      const aspect = width / height;
      camera.left = -aspect;
      camera.right = aspect;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();

      // Match 4.5-card desktop density / 1.8-card mobile density from screenshot
      const cardsOnScreen = width < 640 ? 1.85 : width < 1024 ? 3.1 : 4.45;
      const gapPx = width < 640 ? 18 : 26;
      const pitchPx = width / cardsOnScreen;
      const cardWPx = Math.max(120, pitchPx - gapPx);
      // Tall full-length proportions matching the curved lens showcase
      const cardHPx = Math.min(height * 0.63, cardWPx * 1.24);

      const pxToWorld = (2 * aspect) / width;
      const cardWWorld = cardWPx * pxToWorld;
      const cardHWorld = cardHPx * pxToWorld;
      const lineWWorld = Math.max(1, window.devicePixelRatio > 1 ? 1.1 : 1) * pxToWorld;
      const lineHWorld = cardHWorld * 1.14;
      const cardAspect = cardWPx / cardHPx;

      const s = engineRef.current;
      s.pitchPx = pitchPx;
      s.cardW = cardWPx;
      s.loopPx = baseItems.length * pitchPx;

      for (const entry of entries) {
        entry.mesh.scale.set(cardWWorld, cardHWorld, 1);
        entry.divider.scale.set(lineWWorld, lineHWorld, 1);
        entry.mat.uniforms.uCardAspect.value = cardAspect;
        entry.mat.uniforms.uHalfViewW.value = aspect;
        entry.mat.uniforms.uRadius.value = width < 640 ? 0.042 : 0.036;
        entry.mat.uniforms.uWarp.value = width < 640 ? 0.42 : 0.78;
      }
    };

    let lastDraw = 0;
    const renderFrame = (now:number) => {
      rafId = 0;
      if (!visible || gl.isContextLost()) return;

      const s = engineRef.current;
      const frames = lastDraw ? Math.min(3,(now-lastDraw)*.06) : 1;
      lastDraw = now;
      if (!s.dragging && s.loopPx > 0) {
        if (Math.abs(s.velocityPx) > 0.1) {
          s.offsetPx += s.velocityPx * frames;
          s.velocityPx *= 0.95 ** frames;
        } else {
          s.velocityPx = 0;
          s.offsetPx -= MARQUEE_SPEED * frames;
        }
      }

      if (s.loopPx > 10) {
        while (s.offsetPx <= -s.loopPx) s.offsetPx += s.loopPx;
        while (s.offsetPx > 0) s.offsetPx -= s.loopPx;
      }

      if (width > 0 && height > 0) {
        const aspect = width / height;
        const pxToWorld = (2 * aspect) / width;
        lineMat.color.set(darkRef.current ? '#ffffff' : '#111111');
        lineMat.opacity = darkRef.current ? 0.16 : 0.14;

        for (let i = 0; i < entries.length; i++) {
          const entry = entries[i];
          const texAspect = texAspects.get(entry.project.thumbnail);
          if (texAspect) entry.mat.uniforms.uTexAspect.value = texAspect;

          const xPx = i * s.pitchPx + s.offsetPx;
          // Shift so cards span cleanly left-to-right across the viewport without left edge gap
          const shiftedXPx = xPx - s.loopPx * 0.15;
          const xWorld = (shiftedXPx - width * 0.5) * pxToWorld;

          entry.mesh.position.x = xWorld;
          entry.divider.position.x = xWorld + (s.pitchPx * 0.5) * pxToWorld;
        }
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderFrame);
    };

    const ro = new ResizeObserver(() => layout());
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      lastDraw = 0;
      if (visible && !rafId) rafId = requestAnimationFrame(renderFrame);
      else if (!visible && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });

    ro.observe(host);
    io.observe(host);
    layout();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
      cardGeo.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      entries.forEach((e) => e.mat.dispose());
      textures.forEach((t) => t.dispose());
      canvas.remove();
      renderer.dispose();
    };
  }, [baseItems, reduced]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = engineRef.current;
    s.dragging = true;
    s.velocityPx = 0;
    s.startX = e.clientX;
    s.lastX = e.clientX;
    s.lastTime = performance.now();
    s.startOffset = s.offsetPx;
    s.moved = 0;
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore synthetic pointer events */
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = engineRef.current;
    if (!s.dragging) return;
    const now = performance.now();
    const dt = Math.max(now - s.lastTime, 1);
    const dx = e.clientX - s.lastX;
    s.velocityPx = (dx / dt) * 16;
    s.offsetPx = s.startOffset + (e.clientX - s.startX);
    s.moved = Math.max(s.moved, Math.abs(e.clientX - s.startX));
    s.lastX = e.clientX;
    s.lastTime = now;
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = engineRef.current;
    if (!s.dragging) return;
    s.dragging = false;
    setIsDragging(false);

    if (s.moved < 6 && hostRef.current && baseItems.length) {
      const rect = hostRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const slideIdx = Math.round((clickX + s.loopPx * 0.15 - s.offsetPx) / s.pitchPx);
      const count = baseItems.length * 2;
      const wrapped = ((slideIdx % count) + count) % count;
      const chosen = baseItems[wrapped % baseItems.length];
      if (chosen) onSelectRef.current(chosen);
    }
  };

  // Accessible / reduced-motion / no-WebGL clean static gallery fallback
  if (reduced || webglFailed) {
    return (
      <div className="max-w-[1400px] mx-auto px-5 sm:px-8 py-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {items.map((project) => (
          <button
            key={project.id}
            type="button"
            onClick={() => onSelect(project)}
            className="aspect-[3/4] rounded-2xl overflow-hidden bg-neutral-100 dark:bg-neutral-900"
            aria-label={`Enlarge ${project.name}`}
          >
            <img src={project.thumbnail} alt={project.alt || project.name} className="w-full h-full object-cover" />
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={hostRef}
      role="region"
      aria-label="AI Image Concepts Gallery — drag to scroll, click to enlarge"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      style={{ touchAction: 'pan-y' }}
      className={`relative w-full h-[54vh] min-h-[360px] max-h-[560px] overflow-hidden select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    />
  );
};
