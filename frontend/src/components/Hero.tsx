import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { Clapperboard, Orbit, ScanFace } from 'lucide-react';
import './SceneSwitcher.css';
import { KineticText } from './KineticText';
import { DarkModeParticleHero } from './DarkModeParticleHero';
import { NoaBustHero } from './NoaBustHero';
import { MagneticPull, LusionHoverSweep } from './NoomoMotion';

interface HeroProps {
  slideIndex: number;
  introReady: boolean;
  hideText?: boolean;
  onSlideIndexChange: (index: number) => void;
  onExploreServices: () => void;
}

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260601_110537_3a579fa0-7bbc-4d94-9d25-0e816c7840f5.mp4';

// Module-level cache for zero-stutter butter-smooth desktop frame scrubbing
let cachedHeroFrames: ImageBitmap[] | null = null;
let heroFramePromise: Promise<ImageBitmap[]> | null = null;

function loadHeroFrames(): Promise<ImageBitmap[]> {
  if (cachedHeroFrames) return Promise.resolve(cachedHeroFrames);
  if (heroFramePromise) return heroFramePromise;

  heroFramePromise = (async () => {
    const resp = await fetch(HERO_VIDEO_URL);
    if (!resp.ok) throw new Error('Failed to fetch hero video');
    const blob = await resp.blob();
    const blobUrl = URL.createObjectURL(blob);

    const frames: ImageBitmap[] = [];
    try {
      const hiddenVideo = document.createElement('video');
      hiddenVideo.muted = true;
      hiddenVideo.playsInline = true;
      hiddenVideo.preload = 'auto';
      hiddenVideo.src = blobUrl;

      await new Promise<void>((resolve, reject) => {
        hiddenVideo.onloadedmetadata = () => resolve();
        hiddenVideo.onerror = () => reject(new Error('Hidden video metadata error'));
      });

      // Limit decoded pixel memory even for high-resolution source videos.
      const totalFrames = 64;
      const scale = Math.min(1, Math.sqrt(128 * 1024 * 1024 /
        (totalFrames * 4 * hiddenVideo.videoWidth * hiddenVideo.videoHeight)));
      const duration = hiddenVideo.duration || 1;

      for (let i = 0; i < totalFrames; i++) {
        const t = (i / (totalFrames - 1)) * Math.max(0, duration - 0.04);
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            hiddenVideo.removeEventListener('seeked', onSeeked);
            resolve();
          };
          hiddenVideo.addEventListener('seeked', onSeeked);
          hiddenVideo.currentTime = t;
        });
        const bmp = await createImageBitmap(hiddenVideo, {
          resizeWidth: Math.max(1, Math.round(hiddenVideo.videoWidth * scale)),
          resizeHeight: Math.max(1, Math.round(hiddenVideo.videoHeight * scale)),
        });
        frames.push(bmp);
      }

    } catch (error) {
      frames.forEach(frame => frame.close());
      throw error;
    } finally {
      URL.revokeObjectURL(blobUrl);
    }
    cachedHeroFrames = frames;
    return frames;
  })();

  return heroFramePromise;
}

export const heroSlides = [
  {
    id: 'cinema',
    label: 'Cinema',
    icon: Clapperboard,
    mode: 'dark' as const,
    tag: 'AI Video & 3D Studio',
    titleLine1: 'Visions into',
    highlightWord: 'Pure Cinema.',
    subtitle:
      'Product videos, social media reels and cinematic advertisements, all created with AI and a human creative touch.',
    bgImage: '/assets/hero-dark-sculpture-exact.jpg',
    bgMobileImage: '/assets/hero-dark-sculpture-exact.jpg',
  },
  {
    id: 'glass',
    label: 'Glass',
    icon: Orbit,
    mode: 'light' as const,
    tag: 'The Fabri Presents',
    titleLine1: 'Ordinary Ideas.',
    highlightWord: 'Extraordinary Experiences.',
    subtitle:
      'We design websites, create AI images and produce AI videos for businesses, brands and creators.',
    bgImage: '/assets/hero-glass-sculpture-exact.jpg',
    bgMobileImage: '/assets/hero-glass-sculpture-mobile.jpg',
  },
  {
    id: 'portrait',
    label: 'Portrait',
    icon: ScanFace,
    mode: 'dark' as const,
    tag: 'Custom Code • Clean Design',
    titleLine1: 'Designed to Impress.',
    highlightWord: 'Built to Perform.',
    subtitle:
      'We build custom websites and web apps that are fast, easy to use and designed to grow with your business.',
    bgImage: '/assets/card-mountain-new.jpg',
    bgMobileImage: '/assets/card-mountain-new.jpg',
  },
];

function SceneSwitcher({ index, select }: { index: number; select: (next: number) => void }) {
  const controls = useRef<Array<HTMLButtonElement | null>>([]);
  const total = heroSlides.length;

  function navigate(event: React.KeyboardEvent<HTMLButtonElement>, from: number) {
    let next: number;
    switch (event.key) {
      case 'ArrowRight': case 'ArrowDown': next = (from + 1) % total; break;
      case 'ArrowLeft': case 'ArrowUp': next = (from + total - 1) % total; break;
      case 'Home': next = 0; break;
      case 'End': next = total - 1; break;
      default: return;
    }
    event.preventDefault();
    controls.current[next]?.focus({ preventScroll: true });
    select(next);
  }

  return (
    <div className="scene-switch" role="group" aria-label="Switch theme">
      <div className="scene-switch__caption" aria-hidden="true">
        <span>Switch theme</span>
        <span className="scene-switch__count">{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
      </div>
      <div className="scene-switch__options">
        <span className="scene-switch__selection" aria-hidden="true" style={{ transform: `translateX(${index * 100}%)` }} />
        {heroSlides.map(({ id, label, icon: Icon }, position) => (
          <button
            key={id}
            type="button"
            ref={element => { controls.current[position] = element; }}
            aria-pressed={position === index}
            onClick={() => select(position)}
            onKeyDown={event => navigate(event, position)}
          >
            <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * Custom Typewriter Hook
 * Iteratively builds a string slice by slice and returns { displayed, done }.
 */
const useTypewriter = (text: string, speed = 38, startDelay = 600, enabled = true) => {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    if (!enabled) return;
    if (window.matchMedia('(max-width: 767px), (prefers-reduced-motion: reduce)').matches) {
      setDisplayed(text);
      setDone(true);
      return;
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const timeoutId = setTimeout(() => {
      let index = 0;
      intervalId = setInterval(() => {
        index += 1;
        setDisplayed(text.slice(0, index));
        if (index >= text.length) {
          setDone(true);
          if (intervalId) clearInterval(intervalId);
        }
      }, speed);
    }, startDelay);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [text, speed, startDelay, enabled]);

  return { displayed, done };
};

export const Hero: React.FC<HeroProps> = ({
  slideIndex,
  introReady,
  hideText = false,
  onSlideIndexChange,
  onExploreServices,
}) => {
  const currentSlide = heroSlides[slideIndex];
  const isDarkMode = currentSlide.mode === 'dark';
  const [framesReady, setFramesReady] = useState(Boolean(cachedHeroFrames));
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Smooth all-direction cursor tracking for 3D gaze tilt & parallax (+20% range)
  const cursorX = useMotionValue(0.5);
  const cursorY = useMotionValue(0.45);
  const gazeSpring = { stiffness: 95, damping: 24, mass: 0.7 };
  const gazeRotateY = useSpring(useTransform(cursorX, [0, 0.72, 1], [-6, 0, 4.2]), gazeSpring);
  const gazeRotateX = useSpring(useTransform(cursorY, [0, 0.45, 1], [5.4, 0, -5.4]), gazeSpring);
  const gazeShiftX = useSpring(useTransform(cursorX, [0, 1], [-17, 17]), gazeSpring);
  const gazeShiftY = useSpring(useTransform(cursorY, [0, 1], [-12, 12]), gazeSpring);

  const fullHeadline = `${currentSlide.titleLine1}\n${currentSlide.highlightWord}`;
  const { displayed, done } = useTypewriter(fullHeadline, 24, hideText ? 0 : 140, !hideText);

  // Split typed text across the newline so line 2 keeps The Fabri's serif italic highlight
  const newlineIdx = displayed.indexOf('\n');
  const typedLine1 = newlineIdx === -1 ? displayed : displayed.slice(0, newlineIdx);
  const typedLine2 = newlineIdx === -1 ? '' : displayed.slice(newlineIdx + 1);

  // Desktop Butter-Smooth Canvas Frame Scrubbing & Fallback Video Scrubbing (>= 1024px)
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video) return;

    let targetNormX = 0.5;
    let smoothedNormX = 0.5;
    let targetTime = 0;
    let smoothedTime = 0;
    let isSeeking = false;
    const desktop = window.matchMedia('(min-width: 1024px)');
    let frames: ImageBitmap[] | null = cachedHeroFrames;
    let lastDrawnIdx = -1;
    let disposed = false;
    let userMovedMouse = false;
    let sweepStart = frames ? performance.now() : 0;
    const sweepDurationMs = 6800; // Center -> Left -> Right -> Center slowly & smoothly

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (desktop.matches) {
      loadHeroFrames()
        .then((loaded) => {
          if (disposed) return;
          frames = loaded;
          if (!sweepStart) sweepStart = performance.now();
          setFramesReady(true);
        })
        .catch(() => {
          // Graceful fallback to <video> scrubbing
        });
    }

    const drawFrame = (bmp: ImageBitmap) => {
      if (!canvas) return;
      const cw = canvas.clientWidth;
      const ch = canvas.clientHeight;
      if (!cw || !ch) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rw = Math.floor(cw * dpr);
      const rh = Math.floor(ch * dpr);
      if (canvas.width !== rw || canvas.height !== rh) {
        canvas.width = rw;
        canvas.height = rh;
      }
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;

      // Emulate object-cover object-right-bottom
      const imgAspect = bmp.width / bmp.height;
      const canvasAspect = rw / rh;
      let drawW = rw;
      let drawH = rh;
      let dx = 0;
      let dy = 0;
      if (canvasAspect > imgAspect) {
        drawW = rw;
        drawH = rw / imgAspect;
        dx = 0;
        dy = rh - drawH;
      } else {
        drawH = rh;
        drawW = rh * imgAspect;
        dx = rw - drawW;
        dy = 0;
      }
      ctx.drawImage(bmp, dx, dy, drawW, drawH);
    };

    const handleLoadedMetadata = () => {
      if (window.innerWidth >= 1024 && video.duration && !Number.isNaN(video.duration)) {
        const initial = video.duration * 0.5;
        targetTime = initial;
        smoothedTime = initial;
        video.currentTime = initial;
      }
    };

    const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (window.innerWidth >= 1024) {
        // The glass artwork turns on its own until the visitor moves the pointer.
        if (!userMovedMouse && frames && sweepStart > 0) {
          const elapsed = performance.now() - sweepStart;
          if (elapsed <= sweepDurationMs) {
            const p = elapsed / sweepDurationMs;
            let autoX = 0.5;
            if (p < 0.25) {
              autoX = 0.5 - 0.5 * easeInOutSine(p / 0.25);
            } else if (p < 0.75) {
              autoX = easeInOutSine((p - 0.25) / 0.5);
            } else {
              autoX = 1.0 - 0.5 * easeInOutSine((p - 0.75) / 0.25);
            }
            targetNormX = autoX;
            cursorX.set(autoX);
            if (video.duration && !Number.isNaN(video.duration)) {
              targetTime = autoX * video.duration;
            }
          }
        }

        smoothedNormX += (targetNormX - smoothedNormX) * 0.085;

        if (frames && frames.length > 0 && canvas) {
          const idx = Math.max(
            0,
            Math.min(frames.length - 1, Math.round(smoothedNormX * (frames.length - 1)))
          );
          if (idx !== lastDrawnIdx) {
            drawFrame(frames[idx]);
            lastDrawnIdx = idx;
          }
        } else if (video.duration && !Number.isNaN(video.duration)) {
          smoothedTime += (targetTime - smoothedTime) * 0.14;
          if (!isSeeking && Math.abs(smoothedTime - video.currentTime) > 0.015) {
            isSeeking = true;
            video.currentTime = Math.max(0, Math.min(video.duration, smoothedTime));
          }
        }
      }
    };

    const handleSeeked = () => {
      isSeeking = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
      userMovedMouse = true;
      const normX = Math.max(0, Math.min(1, e.clientX / window.innerWidth));
      const normY = Math.max(0, Math.min(1, e.clientY / window.innerHeight));

      cursorX.set(normX);
      cursorY.set(normY);
      targetNormX = normX;

      if (window.innerWidth < 1024) return;
      if (video.duration && !Number.isNaN(video.duration)) {
        targetTime = Math.max(0, Math.min(video.duration, normX * video.duration));
      }
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('seeked', handleSeeked);
    let frame = 0;
    let visible = false;
    const syncPlayback = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousemove', handleMouseMove);
      if (desktop.matches) {
        video.pause();
        if (visible && !document.hidden) {
          lastDrawnIdx = -1;
          window.addEventListener('mousemove', handleMouseMove, { passive: true });
          frame = requestAnimationFrame(tick);
        }
      } else if (visible && !document.hidden) {
        video.loop = true;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    desktop.addEventListener('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      video.pause();
      observer.disconnect();
      desktop.removeEventListener('change', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('seeked', handleSeeked);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [cursorX, cursorY, slideIndex]);

  return (
    <section
      id="home"
      data-scene={currentSlide.id}
      className={`relative z-20 w-full font-sans overflow-x-clip flex flex-col lg:block lg:min-h-screen transition-colors duration-700 ${
        isDarkMode
          ? 'bg-black text-[#F4F3EF] selection:bg-[#D92638] selection:text-white md:min-h-[100dvh]'
          : 'bg-white text-neutral-900 selection:bg-[#EAECE9] selection:text-[#1C2E1E]'
      }`}
    >
      {/* Artwork is keyed by scene so presentation order can change independently. */}
      {isDarkMode ? (
        <div
          className={`hero-art relative order-last aspect-square md:max-lg:mx-auto md:max-lg:w-[min(100%,540px)] lg:aspect-auto lg:absolute lg:inset-0 z-0 overflow-hidden pointer-events-none ${
            currentSlide.id === 'portrait' ? 'bg-[#050507]' : 'bg-black'
          }`}
        >
          {currentSlide.id === 'portrait' ? <NoaBustHero /> : introReady && <DarkModeParticleHero />}
          {/* Subtle left readability vignette over particles */}
          <div className="hidden lg:block absolute inset-y-0 left-0 w-[44%] pointer-events-none bg-gradient-to-r from-black/75 via-black/30 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 h-14 pointer-events-none bg-gradient-to-t from-[#0B0B0D] to-transparent" />
        </div>
      ) : (
        <div
          className="mx-4 mb-5 rounded-[28px] md:mx-0 md:mb-0 md:rounded-none order-last lg:order-none relative lg:absolute lg:inset-0 lg:z-0 overflow-hidden pointer-events-none w-auto md:w-full aspect-square md:aspect-video lg:aspect-auto lg:h-full bg-white lg:bg-transparent"
          style={{ perspective: 1200 }}
        >
          <motion.div
            style={{
              rotateX: gazeRotateX,
              rotateY: gazeRotateY,
              x: gazeShiftX,
              y: gazeShiftY,
              scale: 1.07,
              transformStyle: 'preserve-3d',
            }}
            className="relative w-full h-full will-change-transform transform-gpu"
          >
            <video
              ref={videoRef}
              src={HERO_VIDEO_URL}
              poster={currentSlide.bgMobileImage}
              muted
              playsInline
              preload="auto"
              className={`w-full h-full object-cover object-right lg:object-right-bottom transition-opacity duration-500 ${
                framesReady ? 'lg:opacity-0' : 'opacity-100'
              }`}
            />
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className={`hidden lg:block absolute inset-0 w-full h-full transition-opacity duration-500 ${
                framesReady ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </motion.div>

          {/* Atmospheric left readability gradient */}
          <div className="hidden lg:block absolute inset-y-0 left-0 w-[56%] pointer-events-none bg-gradient-to-r from-white via-white/80 to-transparent" />

          {/* Bottom vignette into ticker bar */}
          <div className="hidden md:block absolute bottom-0 inset-x-0 h-12 pointer-events-none bg-gradient-to-t from-white to-transparent" />
        </div>
      )}

      {/* 2. Content Layout Container */}
      <div
        className={`relative z-10 flex flex-col order-first lg:order-none w-full lg:min-h-screen pt-20 sm:pt-24 transition-colors duration-700 ${
          isDarkMode ? 'bg-transparent lg:min-h-[100dvh]' : 'bg-white max-md:bg-[radial-gradient(ellipse_at_top_right,#fce6eb,transparent_65%)] lg:bg-transparent'
        }`}
      >
        <div
          id="spade-hero"
          className={`w-full max-w-7xl mx-auto px-5 pt-6 pb-4 md:px-6 lg:py-12 flex-1 flex flex-col justify-center relative transition-opacity duration-[700ms] ease-out ${
            hideText ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <div className="max-w-3xl">
            {/* Eyebrow Text (Preserved) */}
            <p
              className={`max-md:flex max-md:items-center max-md:gap-2 max-md:uppercase max-md:tracking-[0.16em] max-md:font-semibold max-md:text-[11px] text-[14px] sm:text-[15px] md:text-[16px] font-medium tracking-tight mb-3 sm:mb-4 transition-colors duration-500 ${
                isDarkMode ? 'text-white/90' : 'text-[#111111]'
              }`}
            >
              <span aria-hidden="true" className="h-0.5 w-6 bg-[#D92638] md:hidden" />
              {currentSlide.tag}
            </p>

            {/* Typewriter Headline (Preserved Text) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1
                aria-label={fullHeadline.replace('\n', ' ')}
                className={`${
                  currentSlide.id !== 'cinema'
                    ? 'text-[clamp(2rem,10.8vw,4rem)] md:text-6xl lg:text-[clamp(3.75rem,6vw,5rem)]'
                    : 'text-[clamp(2rem,12vw,4rem)] md:text-6xl lg:text-[84px] xl:text-[92px]'
                } font-bold tracking-[-0.03em] leading-[1.06] mb-4 md:mb-6 select-none w-full whitespace-pre-wrap transition-colors duration-500 ${
                  isDarkMode ? 'text-white' : 'text-[#111111]'
                }`}
              >
                <span>{typedLine1}</span>
                {newlineIdx !== -1 && (
                  <>
                    <br />
                    {done ? (
                      <KineticText
                        text={currentSlide.highlightWord}
                        className={`font-serif italic font-bold tracking-tight transition-colors duration-500 ${
                          isDarkMode ? 'text-[#D92638] max-md:text-[#ff6478]' : 'text-[#7B1427]'
                        }`}
                      />
                    ) : (
                      <span
                        className={`font-serif italic font-bold tracking-tight transition-colors duration-500 ${
                          isDarkMode ? 'text-[#D92638] max-md:text-[#ff6478]' : 'text-[#7B1427]'
                        }`}
                      >
                        {typedLine2}
                      </span>
                    )}
                  </>
                )}
                {!done && (
                  <span
                    className={`inline-block w-[2px] h-[1.1em] align-middle ml-[2px] animate-blink ${
                      isDarkMode ? 'bg-white' : 'bg-[#111111]'
                    }`}
                  />
                )}
              </h1>
            </motion.div>

            {/* Secondary Description Text */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <p
                className={`hero-subtitle text-[16px] sm:text-[17px] md:text-[18px] leading-[1.55] font-normal mb-5 sm:mb-10 max-w-[460px] transition-colors duration-500 ${
                  isDarkMode ? 'text-white/75' : 'text-[#555555]'
                }`}
              >
                {currentSlide.subtitle}
              </p>
            </motion.div>

            {/* Services CTA */}
            <div className="flex items-center">
              <MagneticPull strength={0.24}>
                <LusionHoverSweep>
                  <motion.button
                    onClick={() => onExploreServices()}
                    whileHover={{ scale: 1.05, y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                    className={`group relative overflow-hidden inline-flex items-center justify-center gap-2.5 max-[379px]:gap-1.5 max-[379px]:px-3 px-4 sm:px-7 py-3.5 rounded-full text-[13px] sm:text-[14px] font-medium transition-colors shadow-md whitespace-nowrap ${
                      isDarkMode
                        ? 'bg-white hover:bg-cream-100 text-[#111111] shadow-white/10'
                        : 'max-md:bg-[#83142c] bg-[#111111] hover:bg-black text-white shadow-[0_6px_20px_rgba(0,0,0,0.16)]'
                    }`}
                  >
                    <motion.span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent ${
                        isDarkMode ? 'via-black/10' : 'via-white/20'
                      } to-transparent`}
                      animate={{ x: ['-120%', '220%'] }}
                      transition={{ duration: 3.4, repeat: Infinity, repeatDelay: 2.0, ease: 'easeInOut' }}
                    />
                    <span className="relative">Explore Our Services</span>
                    <span className="relative font-sans text-sm inline-block transition-transform duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </motion.button>
                </LusionHoverSweep>
              </MagneticPull>
            </div>
          </div>
        </div>
        <SceneSwitcher index={slideIndex} select={onSlideIndexChange} />
      </div>
    </section>
  );
};
