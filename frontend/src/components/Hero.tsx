import React, { useState, useEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { LusionText } from './LusionText';
import { DarkModeParticleHero } from './DarkModeParticleHero';
import { NoaBustHero } from './NoaBustHero';

interface HeroProps {
  isDarkMode: boolean;
  onHeroSlideChange: (mode: 'light' | 'dark', index: number) => void;
  selectedSlide?: number;
  alternateLook?: 'paper' | 'color';
  onExploreWork: () => void;
  primaryCtaLabel?: string;
  instantCopy?: boolean;
  onWatchShowreel?: () => void;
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

    const hiddenVideo = document.createElement('video');
    hiddenVideo.muted = true;
    hiddenVideo.playsInline = true;
    hiddenVideo.preload = 'auto';
    hiddenVideo.src = blobUrl;

    await new Promise<void>((resolve, reject) => {
      hiddenVideo.onloadedmetadata = () => resolve();
      hiddenVideo.onerror = () => reject(new Error('Hidden video metadata error'));
    });

    const totalFrames = 64;
    const duration = hiddenVideo.duration || 1;
    const frames: ImageBitmap[] = [];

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
      const bmp = await createImageBitmap(hiddenVideo);
      frames.push(bmp);
    }

    URL.revokeObjectURL(blobUrl);
    cachedHeroFrames = frames;
    return frames;
  })();

  return heroFramePromise;
}

const cinemaScene = {
  id: 2,
  key: 'cinematic-dark',
  mode: 'dark' as const,
  tag: 'Motion & Cinema • Nocturnal Studio',
  titleLine1: 'Visions into',
  highlightWord: 'Pure Cinema.',
  subtitle:
    'Cinematic brand storytelling, architectural 3D motion, and dramatic crimson caustic lighting.',
  bgImage: '/assets/hero-dark-sculpture-exact.jpg',
  bgMobileImage: '/assets/hero-dark-sculpture-exact.jpg',
};

export const heroSlides = [
  {
    id: 1,
    key: 'white-editorial',
    mode: 'light' as const,
    tag: 'The Fabri Presents',
    titleLine1: 'Ideas into',
    highlightWord: 'Extraordinary.',
    subtitle:
      'The Fabri is a creative studio crafting stunning websites, visuals and digital experiences.',
    bgImage: '/assets/hero-glass-sculpture-exact.jpg',
    bgMobileImage: '/assets/hero-glass-sculpture-mobile.jpg',
  },
  cinemaScene,
  {
    id: 3,
    key: 'obsidian-3d',
    mode: 'dark' as const,
    tag: 'Living Code • Brutalist Obsidian',
    titleLine1: 'Concepts into',
    highlightWord: 'Digital Life.',
    subtitle:
      'High-speed flagship websites, headless e-commerce, and bespoke software experiences.',
    bgImage: '/assets/card-mountain-new.jpg',
    bgMobileImage: '/assets/card-mountain-new.jpg',
  },
  { ...cinemaScene, id: 4, key: 'pure-cinema-red' },
];

export const defaultHeroSlideIndex = 1;
export const pureCinemaRedSlideIndex = 3;

/**
 * Custom Typewriter Hook
 * Iteratively builds a string slice by slice and returns { displayed, done }.
 */
const useTypewriter = (scene: string, text: string, speed = 38, startDelay = 600) => {
  const [typed, setTyped] = useState({ scene: '', length: 0 });

  useEffect(() => {
    setTyped({ scene, length: 0 });
    if (!text) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const timeoutId = setTimeout(() => {
      let index = 0;
      intervalId = setInterval(() => {
        index += 1;
        setTyped({ scene, length: index });
        if (index >= text.length) {
          if (intervalId) clearInterval(intervalId);
        }
      }, speed);
    }, startDelay);

    return () => {
      clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, [scene, text, speed, startDelay]);

  const displayed = typed.scene === scene ? text.slice(0, typed.length) : '';
  return { displayed, done: displayed === text };
};

export const Hero: React.FC<HeroProps> = ({
  isDarkMode: isGlobalDarkMode,
  onHeroSlideChange,
  onExploreWork,
  primaryCtaLabel = 'Explore Our Work',
  instantCopy = false,
  selectedSlide,
  alternateLook,
}) => {
  const reduceMotion = useReducedMotion();
  const [internalSlide, setSlideIndex] = useState(defaultHeroSlideIndex);
  const slideIndex = selectedSlide ?? internalSlide;
  const isOriginalCinema = slideIndex === pureCinemaRedSlideIndex;
  const isDarkMode = isGlobalDarkMode || isOriginalCinema;
  const sceneLook = isOriginalCinema ? undefined : alternateLook;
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

  const currentSlide = heroSlides[slideIndex];
  const accent = isOriginalCinema ? 'text-[#D92638]' : 'text-fabri-accent';
  const fullHeadline = `${currentSlide.titleLine1}\n${currentSlide.highlightWord}`;
  const animateHeadline = isOriginalCinema ? !reduceMotion : !instantCopy;
  const typed = useTypewriter(currentSlide.key, animateHeadline ? fullHeadline : '');
  const { displayed, done } = animateHeadline ? typed : { displayed: fullHeadline, done: true };
  const typingCinemaHeadline = isOriginalCinema && !done;

  // Split typed text across the newline so line 2 keeps The Fabri's serif italic highlight
  const newlineIdx = displayed.indexOf('\n');
  const typedLine1 = newlineIdx === -1 ? displayed : displayed.slice(0, newlineIdx);
  const typedLine2 = newlineIdx === -1 ? '' : displayed.slice(newlineIdx + 1);
  const highlightClass = 'font-serif italic font-bold tracking-tight transition-colors duration-500';
  const headline = (
    <>
      <span>{typedLine1}</span>
      {newlineIdx !== -1 && (
        <>
          <br />
          {done ? (
            <LusionText text={currentSlide.highlightWord}
              className={`${highlightClass} ${isDarkMode ? accent : 'text-[#7B1427]'}`} />
          ) : (
            <span className={`${highlightClass} ${accent}`}>{typedLine2}</span>
          )}
        </>
      )}
      {!done && (
        <span aria-hidden="true" className={`inline-block w-[2px] h-[1.1em] align-middle ml-[2px] animate-blink ${isDarkMode ? 'bg-white' : 'bg-[#111111]'}`} />
      )}
    </>
  );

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
    let rafId: number | null = null;
    let frames: ImageBitmap[] | null = cachedHeroFrames;
    let lastDrawnIdx = -1;
    let disposed = false;

    if (window.innerWidth >= 1024) {
      loadHeroFrames()
        .then((loaded) => {
          if (disposed) return;
          frames = loaded;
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rw = Math.floor(cw * dpr);
      const rh = Math.floor(ch * dpr);
      if (canvas.width !== rw || canvas.height !== rh) {
        canvas.width = rw;
        canvas.height = rh;
      }
      const ctx = canvas.getContext('2d');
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

    const tick = () => {
      if (window.innerWidth >= 1024) {
        smoothedNormX += (targetNormX - smoothedNormX) * 0.1;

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
      rafId = requestAnimationFrame(tick);
    };

    const handleSeeked = () => {
      isSeeking = false;
    };

    const handleMouseMove = (e: MouseEvent) => {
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
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('seeked', handleSeeked);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [cursorX, cursorY, isDarkMode]);

  // Mobile Autoplay Hook (< 1024px)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const syncPlaybackMode = () => {
      if (window.innerWidth < 1024) {
        video.autoplay = true;
        video.loop = true;
        video.play().catch(() => {});
      } else {
        video.autoplay = false;
        video.pause();
      }
    };

    syncPlaybackMode();
    window.addEventListener('resize', syncPlaybackMode);
    return () => window.removeEventListener('resize', syncPlaybackMode);
  }, [isDarkMode]);

  const changeSlide = (newIndex: number) => {
    const nextIndex = (newIndex + heroSlides.length) % heroSlides.length;
    setSlideIndex(nextIndex);
    const targetSlide = heroSlides[nextIndex];
    onHeroSlideChange(targetSlide.mode, nextIndex);
  };

  const handleNext = () => changeSlide(slideIndex + 1);
  const handlePrev = () => changeSlide(slideIndex - 1);

  return (
    <section
      id="home"
      data-hero-scene={currentSlide.key}
      className={`relative z-20 w-full font-sans overflow-x-hidden flex flex-col lg:block lg:min-h-screen transition-colors duration-700 ${
        isDarkMode
          ? 'bg-fabri-ink text-fabri-paper selection:bg-fabri-paper selection:text-fabri-ink min-h-[720px] sm:min-h-[800px]'
          : 'bg-white text-neutral-900 selection:bg-[#EAECE9] selection:text-[#1C2E1E]'
      }`}
    >
      {/* 1. Background: Slide 3 Dark -> Noa 66,000-Dot Bust | Other Dark -> Particle Fluid | Light -> Scrubbing Video */}
      {reduceMotion && !sceneLook ? <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <img src={currentSlide.bgImage} alt="" className="h-full w-full object-cover object-right" />
        <div className={`absolute inset-0 bg-gradient-to-r ${isDarkMode ? 'from-black via-black/75' : 'from-white via-white/85'} to-transparent`} />
      </div> : sceneLook ? <div className="fabri-alt-hero pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true" /> : isDarkMode ? (
        <div
          className={`absolute inset-0 z-0 overflow-hidden pointer-events-none ${
            slideIndex === 2 ? 'bg-[#050507]' : 'bg-black'
          }`}
        >
          {slideIndex === 2 ? <NoaBustHero /> : !typingCinemaHeadline && (
            <DarkModeParticleHero
              key={isOriginalCinema ? 'original-red' : 'cinematic-dark'}
              introFallbackSrc={isOriginalCinema ? currentSlide.bgImage : undefined}
            />
          )}
          {/* Subtle left readability vignette over particles */}
          <div className={`absolute inset-y-0 left-0 w-full lg:w-[67%] pointer-events-none bg-gradient-to-r from-black/90 via-black/65 to-transparent ${
            isOriginalCinema ? 'max-md:[mask-image:linear-gradient(to_bottom,transparent_18%,black_32%)]' : ''
          }`} />
          <div className="absolute bottom-0 inset-x-0 h-14 pointer-events-none bg-gradient-to-t from-[#0D0D0D] to-transparent" />
        </div>
      ) : (
        <div
          className="order-last lg:order-none relative lg:absolute lg:inset-0 lg:z-0 overflow-hidden pointer-events-none w-full aspect-square md:aspect-video lg:aspect-auto lg:h-full bg-neutral-50 lg:bg-transparent"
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
          <div className="absolute bottom-0 inset-x-0 h-12 pointer-events-none bg-gradient-to-t from-[#F4F3EF] to-transparent" />
        </div>
      )}

      {/* 2. Content Layout Container */}
      <div
        className={`relative z-10 flex flex-col order-first lg:order-none w-full pb-8 lg:pb-0 lg:min-h-screen pt-20 sm:pt-24 transition-colors duration-700 ${
          isDarkMode ? 'bg-transparent min-h-[720px] sm:min-h-[800px]' : 'bg-white lg:bg-transparent'
        }`}
      >
        <div
          id="spade-hero"
          className="w-full max-w-7xl mx-auto px-6 py-12 flex-1 flex flex-col justify-center relative"
        >
          <div className="max-w-3xl">
            {/* Eyebrow Text (Preserved) */}
            <p
              className={`text-[14px] sm:text-[15px] md:text-[16px] font-medium tracking-tight mb-3 sm:mb-4 transition-colors duration-500 ${
                isDarkMode ? 'text-white/90' : 'text-[#111111]'
              }`}
            >
              The Fabri Presents
            </p>

            {/* Typewriter Headline (Preserved Text) */}
            <motion.div
              initial={instantCopy ? false : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1 aria-label={typingCinemaHeadline ? fullHeadline.replace('\n', ' ') : undefined}
                data-cinema-typing={typingCinemaHeadline ? '' : undefined}
                className={`text-5xl md:text-6xl lg:text-[84px] xl:text-[92px] font-bold tracking-[-0.03em] leading-[1.06] mb-6 select-none w-full whitespace-pre-wrap transition-colors duration-500 ${
                  isDarkMode ? 'text-white' : 'text-[#111111]'
                }`}
              >
                {typingCinemaHeadline ? (
                  <span className="grid" aria-hidden="true">
                    <span className="invisible col-start-1 row-start-1">
                      {currentSlide.titleLine1}<br />
                      <span className={`inline-block ${highlightClass}`}>{currentSlide.highlightWord}</span>
                    </span>
                    <span className="col-start-1 row-start-1" data-cinema-typed-copy>{headline}</span>
                  </span>
                ) : headline}
              </h1>
            </motion.div>

            {/* Secondary Description Text */}
            <motion.div
              initial={instantCopy ? false : { opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <p
                className={`text-[15px] sm:text-[17px] md:text-[18px] leading-[1.55] font-normal mb-8 sm:mb-10 max-w-[460px] transition-colors duration-500 ${
                  isDarkMode ? 'text-white/90' : 'text-[#555555]'
                }`}
              >
                {instantCopy ? 'Custom websites, AI videos, and design for your next launch.' : currentSlide.subtitle}
              </p>
            </motion.div>

            {/* Primary CTA Button */}
            <div className="flex flex-row items-center">
              <button
                onClick={onExploreWork}
                className={`inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 sm:py-3.5 rounded-full text-[13px] sm:text-[14px] font-medium transition-all shadow-md hover:scale-[1.01] active:scale-[0.99] whitespace-nowrap ${
                  isDarkMode
                    ? 'bg-fabri-paper hover:bg-cream-200 text-fabri-ink shadow-white/10'
                    : 'bg-[#111111] hover:bg-black text-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]'
                }`}
              >
                <span>{primaryCtaLabel}</span>
                <span className="font-sans text-sm">→</span>
              </button>
            </div>
          </div>

          <div role="group" aria-label="Hero scenes"
            className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 lg:absolute lg:right-6 lg:top-1/2 lg:mt-0 lg:-translate-y-1/2 lg:flex-col lg:items-end lg:gap-2.5 pointer-events-auto">
            <span
              aria-live="polite"
              className={`basis-full text-[12px] font-mono font-medium tracking-wider transition-colors lg:basis-auto ${
                isDarkMode ? 'text-white/60' : 'text-[#555555]'
              }`}
            >
              Scene 0{currentSlide.id} / 0{heroSlides.length}
            </span>

            <div
              className={`hidden lg:block w-[1.5px] h-14 relative overflow-hidden rounded-full transition-colors ${
                isDarkMode ? 'bg-white/20' : 'bg-black/15'
              }`}
            >
              <div
                className={`absolute top-0 left-0 w-full transition-all duration-300 ${
                  isDarkMode ? 'bg-white' : 'bg-[#111111]'
                }`}
                style={{
                  height: `${(currentSlide.id / heroSlides.length) * 100}%`,
                }}
              />
            </div>

            <div className="flex gap-1 lg:mt-1 lg:flex-col lg:gap-1.5">
              <button
                type="button"
                onClick={handlePrev}
                className="apple-glass-pill flex h-11 w-11 items-center justify-center rounded-full text-xs motion-safe:transition-transform motion-safe:hover:scale-110 motion-safe:active:scale-95 lg:h-7 lg:w-7"
                aria-label="Previous slide"
                title="Previous slide"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="apple-glass-pill flex h-11 w-11 items-center justify-center rounded-full text-xs motion-safe:transition-transform motion-safe:hover:scale-110 motion-safe:active:scale-95 lg:h-7 lg:w-7"
                aria-label="Next slide"
                title="Next slide"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center lg:mt-3 lg:flex-col">
              {heroSlides.map((s, idx) => {
                const label = `Slide 0${s.id} · ${s.highlightWord}${idx === pureCinemaRedSlideIndex ? ' (Original Red)' : ''}`;
                const selected = slideIndex === idx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => changeSlide(idx)}
                    aria-label={label}
                    aria-pressed={selected}
                    data-hero-scene-option={s.key}
                    className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] lg:h-7 lg:w-7"
                    title={label}
                  >
                    <span aria-hidden="true" className={`rounded-full motion-safe:transition-all ${
                      selected ? 'h-2.5 w-6 bg-current lg:h-6 lg:w-2.5' : 'h-2.5 w-2.5 bg-current opacity-40'
                    }`} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
