import { animateWhileVisible } from '../utils/visibleAnimation';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { KineticText } from './KineticText';
import { Compass, PenTool, Code2, Rocket, CheckCircle2 } from 'lucide-react';

interface ProcessProps {
  isDarkMode: boolean;
}

const VIDEO_1080P =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/e02bb27f-80d8-445f-a03e-1b609dac4261.mp4';
const VIDEO_720P =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/e8eb434f-d097-4b1b-b9e6-c8b46fa43040.mp4';
const POSTER_URL =
  'https://d2ol7oe51mr4n9.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/5e018553-cb8a-420a-819f-fcdfa08e5df0.jpg';

const CLOUD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const CLOUD_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform float uTime;
  uniform float uTopCloud;
  uniform float uBottomCloud;
  uniform float uIsDark;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;

    // Gentle real-world wind drift + domain warping for organic billowing clouds
    vec2 wind = vec2(uTime * 0.032, uTime * 0.014);
    vec2 q = vec2(
      fbm(uv * 2.6 + wind),
      fbm(uv * 2.6 + vec2(5.2, 1.3) - wind * 0.7)
    );
    float f = fbm(uv * 3.4 + 1.8 * q + wind * 0.6);

    // Top cloud bank (dense opaque anchor at top edge, billows down organically and parts as you scroll in)
    float topMask = smoothstep(0.05, 0.78, uv.y + (f - 0.38) * 0.55);
    float topEdgeAnchor = smoothstep(0.78, 0.99, uv.y) * smoothstep(0.0, 0.35, uTopCloud);
    float topDensity = clamp(max(topMask * uTopCloud * (0.95 + f * 0.95), topEdgeAnchor), 0.0, 1.0);

    // Bottom/exit cloud bank (dense billowing clouds roll in smoothly across the whole frame at the end)
    float edgeMask = smoothstep(0.0, 0.88, (1.0 - uv.y) * 0.8 + (f - 0.30) * 0.7);
    float bottomDensity = clamp((edgeMask * 0.82 + f * 0.85) * uBottomCloud * 1.45, 0.0, 1.0);

    float density = max(topDensity, bottomDensity);
    float alpha = smoothstep(0.03, 0.85, density);

    // Bright mode: matches #FFFFFF (1.0, 1.0, 1.0) seamlessly with soft neutral cloud depth
    vec3 lightShadow = vec3(0.90, 0.90, 0.91);
    vec3 lightHighlight = vec3(1.0, 1.0, 1.0);
    vec3 lightCloud = mix(lightShadow, lightHighlight, smoothstep(0.22, 0.72, f));
    // Anchor dense areas directly to #FFFFFF so page transition is 100% invisible
    lightCloud = mix(lightCloud, lightHighlight, smoothstep(0.65, 1.0, density));

    // Dark mode: matches #0D0D0D (0.051, 0.051, 0.051) seamlessly with subtle smoky storm depth
    vec3 darkShadow = vec3(0.035, 0.035, 0.04);
    vec3 darkHighlight = vec3(0.115, 0.12, 0.135);
    vec3 darkBase = vec3(0.051, 0.051, 0.051);
    vec3 darkCloud = mix(darkShadow, darkHighlight, smoothstep(0.32, 0.82, f));
    darkCloud = mix(darkCloud, darkBase, smoothstep(0.65, 1.0, density));

    vec3 col = mix(lightCloud, darkCloud, uIsDark);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const Process: React.FC<ProcessProps> = ({ isDarkMode }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const cloudCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDarkRef = useRef(isDarkMode);
  const [videoSrc, setVideoSrc] = useState<string>();

  useEffect(() => {
    isDarkRef.current = isDarkMode;
  }, [isDarkMode]);

  const steps = [
    {
      num: '01',
      title: 'Discover',
      tagline: 'Understand Your Brand',
      icon: Compass,
      description:
        'We learn about your business, audience, and goals first—so every design decision has a clear purpose.',
      milestones: [
        'Brand & Goal Discovery Call',
        'Competitor & Market Review',
        'Clear Site Map & Content Plan',
        'Visual Direction & Moodboards',
      ],
      deliverable: 'Project Plan & Visual Direction',
    },
    {
      num: '02',
      title: 'Design',
      tagline: 'Shape the Experience',
      icon: PenTool,
      description:
        'We design clean layouts, typography, and interactive prototypes you can click through before any code is written.',
      milestones: [
        'Page Wireframes & User Flow',
        'Custom Colors, Fonts & UI Kit',
        'Clickable Design Prototype',
        'Motion & Interaction Preview',
      ],
      deliverable: 'Interactive Design Prototype',
    },
    {
      num: '03',
      title: 'Develop',
      tagline: 'Build & Animate',
      icon: Code2,
      description:
        'We write clean code and fine-tune animations for phones, tablets, and laptops.',
      milestones: [
        'Clean, Fast Frontend Code',
        'Phone, Tablet & Laptop Optimisation',
        'Smooth Scroll & 3D Animations',
        'Core Speed & Performance Tuning',
      ],
      deliverable: 'Live Staging Preview Link',
    },
    {
      num: '04',
      title: 'Deliver',
      tagline: 'Test & Launch',
      icon: Rocket,
      description:
        'We test links, forms, and layouts across browsers, connect your domain, and launch your site.',
      milestones: [
        'Full Device & Browser Testing',
        'Google SEO & Social Sharing Setup',
        'Domain, Hosting & SSL Launch',
        'Post-Launch Support & Handover',
      ],
      deliverable: 'Live Website & Handover Kit',
    },
  ];

  // Choose 720p on small screens or Save-Data, 1080p on desktop
  useEffect(() => {
    const conn = (navigator as unknown as { connection?: { saveData?: boolean } }).connection;
    if (!trackRef.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVideoSrc(window.innerWidth <= 900 || conn?.saveData ? VIDEO_720P : VIDEO_1080P);
      observer.disconnect();
    }, { rootMargin: '100% 0px' });
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, []);

  // Scroll-driven video scrubbing + real-time WebGL FBM Volumetric Clouds
  useEffect(() => {
    const track = trackRef.current;
    const content = contentRef.current;
    const video = videoRef.current;
    const canvas = cloudCanvasRef.current;
    if (!videoSrc || !track || !content || !video || !canvas) return;

    // Setup WebGL Cloud Renderer
    const dpr = Math.min(window.devicePixelRatio || 1, 1);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }
    renderer.setPixelRatio(dpr);
    renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);

    const cloudScene = new THREE.Scene();
    const cloudCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const cloudGeo = new THREE.PlaneGeometry(2, 2);
    const cloudMat = new THREE.ShaderMaterial({
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      uniforms: {
        uTime: { value: 0 },
        uTopCloud: { value: 1.0 },
        uBottomCloud: { value: 0.0 },
        uIsDark: { value: isDarkRef.current ? 1.0 : 0.0 },
      },
      transparent: true,
      depthWrite: false,
    });
    cloudScene.add(new THREE.Mesh(cloudGeo, cloudMat));

    const handleResize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    // Scrubbing state:
    // As you scroll DOWN, scrub from clouds/high (0.85) -> down/forward along the train (0.0)
    // so the train visibly drives FORWARD when scrolling down and backward when scrolling up!
    let targetClipProgress = 0.85;
    let currentClipProgress = 0.85;
    let topCloudTarget = 1.0;
    let bottomCloudTarget = 0.0;
    let topCloudSmooth = 1.0;
    let bottomCloudSmooth = 0.0;

    const computeScrollProgress = () => {
      const vh = window.innerHeight || 800;
      const trackRect = track.getBoundingClientRect();
      const contentHeight = content.scrollHeight;
      const end = Math.max(contentHeight, vh * 2);
      const scrolled = Math.max(0, -trackRect.top);
      const p = Math.max(0, Math.min(1, scrolled / end));

      // Top cloud parts smoothly as you enter the section (p: 0 -> 0.28)
      topCloudTarget = Math.max(0, 1.0 - p / 0.28);

      // Train moves FORWARD smoothly as you scroll down (video scrubs 0.78 -> 0.0)
      const moveProgress = Math.min(1, p / 0.92);
      targetClipProgress = 0.78 * (1.0 - moveProgress);

      // Minimal subtle mist at the very end (p: 0.90 -> 1.0)
      bottomCloudTarget = Math.max(0, Math.min(0.55, (p - 0.9) / 0.1));
    };

    const syncSeek = () => {
      if (!video.duration || Number.isNaN(video.duration)) return;
      const maxTime = Math.max(0, video.duration - 1 / 48);
      const desiredTime = Math.max(0, Math.min(maxTime, currentClipProgress * maxTime));
      if (!video.seeking && Math.abs(desiredTime - video.currentTime) > 1 / 60) {
        video.currentTime = desiredTime;
      }
    };

    const tick = (now: number) => {
      computeScrollProgress();
      currentClipProgress += (targetClipProgress - currentClipProgress) * 0.12;
      syncSeek();

      topCloudSmooth += (topCloudTarget - topCloudSmooth) * 0.09;
      bottomCloudSmooth += (bottomCloudTarget - bottomCloudSmooth) * 0.09;

      cloudMat.uniforms.uTime.value = now * 0.001;
      cloudMat.uniforms.uTopCloud.value = topCloudSmooth;
      cloudMat.uniforms.uBottomCloud.value = bottomCloudSmooth;
      cloudMat.uniforms.uIsDark.value += ((isDarkRef.current ? 1.0 : 0.0) - cloudMat.uniforms.uIsDark.value) * 0.1;

      renderer.render(cloudScene, cloudCam);
    };

    const handleSeeked = () => {
      syncSeek();
    };

    video.addEventListener('seeked', handleSeeked);
    const stop = animateWhileVisible(track, tick);

    return () => {
      stop();
      window.removeEventListener('resize', handleResize);
      video.removeEventListener('seeked', handleSeeked);
      cloudGeo.dispose();
      cloudMat.dispose();
      renderer.dispose();
    };
  }, [videoSrc]);

  const renderPhase = (step: (typeof steps)[number], align: 'left' | 'right') => {
    const Icon = step.icon;
    const isRightAligned = align === 'right';

    return (
      <div
        className={`flex flex-col items-center ${
          isRightAligned ? 'md:items-end text-center md:text-right' : 'md:items-start text-center md:text-left'
        }`}
      >
        <Icon
          strokeWidth={1.35}
          className="w-7 h-7 text-[#F7F5EF] mb-4 drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
        />

        <span
          className="text-[11px] font-sans uppercase tracking-[0.22em] text-[#F7F5EF]/75 mb-1.5"
          style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
        >
          Step {step.num}
        </span>

        <h3
          className="text-2xl sm:text-3xl font-display font-semibold tracking-tight text-[#F9F9F9] mb-1"
          style={{ textShadow: '0 6px 24px rgba(0,0,0,0.75)' }}
        >
          {step.title}
        </h3>

        <p
          className="font-serif italic text-base sm:text-lg text-[#F7F5EF]/85 mb-4"
          style={{ textShadow: '0 4px 16px rgba(0,0,0,0.8)' }}
        >
          {step.tagline}
        </p>

        <p
          className="text-sm text-white/90 leading-relaxed max-w-sm mb-5 font-normal"
          style={{ textShadow: '0 4px 18px rgba(0,0,0,0.9)' }}
        >
          {step.description}
        </p>

        <div
          className={`flex flex-col gap-1.5 text-xs text-white/75 mb-4 ${
            isRightAligned ? 'md:items-end' : 'md:items-start'
          }`}
          style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
        >
          {step.milestones.map((m, i) => (
            <span key={i}>{m}</span>
          ))}
        </div>

        <p
          className="text-xs text-[#F7F5EF] font-medium pt-3 border-t border-white/20"
          style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
        >
          {step.deliverable}
        </p>
      </div>
    );
  };

  return (
    <section
      id="process"
      className={`relative w-full transition-colors duration-700 ${
        isDarkMode ? 'bg-[#0D0D0D] text-[#F7F5EF]' : 'bg-white text-[#F7F5EF]'
      }`}
    >
      <div ref={trackRef} className="relative w-full">
        {/* Top Seam Bridge into Previous Section */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-0 inset-x-0 h-[18vh] z-20 bg-gradient-to-b to-transparent ${
            isDarkMode ? 'from-[#0D0D0D]' : 'from-white'
          }`}
        />

        {/* Sticky Full-Viewport Scrubbed Aerial Video + Real-Time Volumetric Clouds */}
        <div className="sticky top-0 h-screen w-full overflow-hidden z-0 pointer-events-none">
          <video
            ref={videoRef}
            src={videoSrc}
            poster={POSTER_URL}
            muted
            playsInline
            preload="auto"
            className={`w-full h-full object-cover object-center transition-all duration-700 ${
              isDarkMode ? 'brightness-90 contrast-105' : 'brightness-100'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/20 to-black/50 pointer-events-none" />

          {/* Real-time WebGL FBM Volumetric Clouds (billows at start & end, black in Dark Mode, white/cream in Bright Mode) */}
          <canvas
            ref={cloudCanvasRef}
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
        </div>

        {/* Scrolling Editorial Content Layer */}
        <div
          ref={contentRef}
          className="relative z-10 -mt-[35vh] pb-[8vh] px-5 sm:px-8 md:px-12 max-w-[1280px] mx-auto"
        >
          {/* Intro Block: Centered on the Vertical Axis */}
          <div className="flex flex-col items-center text-center pt-[22vh] mb-[26vh] sm:mb-[32vh]">
            <h2
              className="text-4xl sm:text-6xl md:text-7xl lg:text-[78px] font-display font-bold tracking-tight leading-[1.04] text-[#F7F5EF] mb-6"
              style={{ textShadow: '0 12px 32px rgba(0,0,0,0.6)' }}
            >
              <span className="block">From First</span>
              <span className="block">Thought to</span>
              <span className="block">
                <KineticText
                  text="Final Pixel."
                  className="font-serif-italic font-bold text-[#D92638]"
                />
              </span>
            </h2>

            <p
              className="max-w-xl text-sm sm:text-base md:text-lg text-[#F7F5EF]/90 leading-relaxed font-normal"
              style={{ textShadow: '0 4px 20px rgba(0,0,0,0.75)' }}
            >
              Every project starts with understanding your business. We plan, design, build and refine your experience, keeping you involved at every stage.
            </p>
          </div>

          {/* Row 1: Discover (Left, right-aligned) & Design (Right, left-aligned) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-36 lg:gap-48 mb-8 sm:mb-[22vh] items-start">
            {renderPhase(steps[0], 'right')}
            <div className="md:mt-16">{renderPhase(steps[1], 'left')}</div>
          </div>

          {/* Row 2: Develop (Left, right-aligned) & Deliver (Right, left-aligned) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-40 lg:gap-52 mb-16 sm:mb-[24vh] items-start">
            {renderPhase(steps[2], 'right')}
            <div className="md:mt-16">{renderPhase(steps[3], 'left')}</div>
          </div>

          {/* Row 3: Centered Closing Statement */}
          <div className="flex flex-col items-center text-center max-w-md mx-auto">
            <CheckCircle2
              strokeWidth={1.35}
              className={`w-7 h-7 mb-4 transition-colors duration-500 ${
                isDarkMode
                  ? 'text-[#F7F5EF] drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]'
                  : 'text-[#111111]'
              }`}
            />
            <h3
              className={`text-2xl sm:text-3xl font-display font-semibold tracking-tight mb-3 transition-colors duration-500 ${
                isDarkMode ? 'text-[#F9F9F9]' : 'text-[#111111]'
              }`}
              style={isDarkMode ? { textShadow: '0 6px 24px rgba(0,0,0,0.8)' } : undefined}
            >
              Clear Milestones.
            </h3>
            <p
              className={`text-sm leading-relaxed font-normal transition-colors duration-500 ${
                isDarkMode ? 'text-white/90' : 'text-[#111111]/85'
              }`}
              style={isDarkMode ? { textShadow: '0 4px 18px rgba(0,0,0,0.9)' } : undefined}
            >
              Every milestone ends with demonstrable deliverables that you review and approve before we advance to the next step.
            </p>
          </div>
        </div>

        {/* Smooth Cloud Fade into Next Section */}
        <div
          aria-hidden="true"
          className={`pointer-events-none relative z-20 -mt-[10vh] h-[10vh] w-full bg-gradient-to-b from-transparent ${
            isDarkMode ? 'to-[#0B0B0D]' : 'to-white'
          }`}
        />
      </div>
    </section>
  );
};
