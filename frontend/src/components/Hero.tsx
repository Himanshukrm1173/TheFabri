import { createGlassLens } from '../utils/glassLens'
import { motionReduced, useStudioMotion } from '../utils/motion'
import { isHeroLocked } from '../utils/introGate'
import React, { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, Clapperboard, Orbit, ScanFace } from 'lucide-react';
import './SceneSwitcher.css';
import { KineticText } from './KineticText';
import { DarkModeParticleHero } from './DarkModeParticleHero';
const NoaBustHero = React.lazy(() => import('./NoaBustHero').then(m => ({ default: m.NoaBustHero })));
import { MagneticPull, LusionHoverSweep } from './NoomoMotion';

interface HeroProps {
  slideIndex: number;
  onSlideIndexChange: (index: number) => void;
  onExploreServices: () => void;
}

const HERO_VIDEO_URL =
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260601_110537_3a579fa0-7bbc-4d94-9d25-0e816c7840f5.mp4';

export const heroSlides = [
  {
    id: 'cinema' as const,
    label: 'Cinema',
    icon: Clapperboard,
    mode: 'dark' as const,
    tag: 'The Fabri Presents',
    titleLine1: 'Visions into',
    highlightWord: 'Pure Cinema.',
    subtitle:
      'Short brand films, 3D motion, and bold visuals.',
    bgImage: '/assets/hero-dark-sculpture-exact.jpg',
    bgMobileImage: '/assets/hero-dark-sculpture-exact.jpg',
  },
  {
    id: 'glass' as const,
    label: 'Glass',
    icon: Orbit,
    mode: 'light' as const,
    tag: 'The Fabri Presents',
    titleLine1: 'Ideas into',
    highlightWord: 'Extraordinary.',
    subtitle:
      'We build custom websites, 3D visuals, and smooth online experiences.',
    bgImage: '/assets/hero-glass-sculpture-exact.jpg',
    bgMobileImage: '/assets/hero-glass-sculpture-mobile.jpg',
  },
  {
    id: 'portrait' as const,
    label: 'Portrait',
    icon: ScanFace,
    mode: 'dark' as const,
    tag: 'Custom Code • Clean Design',
    titleLine1: 'Concepts into',
    highlightWord: 'Digital Life.',
    subtitle:
      'Fast websites, interactive web apps, and clean custom code.',
    bgImage: '/assets/card-mountain-new.jpg',
    bgMobileImage: '/assets/card-mountain-new.jpg',
  },
];

function SceneSwitcher({
  index,
  isDarkMode,
  select,
}: {
  index: number;
  isDarkMode: boolean;
  select: (next: number) => void;
}) {
  const total = heroSlides.length;

  function navigate(event: React.KeyboardEvent<HTMLDivElement>) {
    let next: number;
    switch (event.key) {
      case 'ArrowRight': case 'ArrowDown': next = (index + 1) % total; break;
      case 'ArrowLeft': case 'ArrowUp': next = (index + total - 1) % total; break;
      case 'Home': next = 0; break;
      case 'End': next = total - 1; break;
      default: return;
    }
    event.preventDefault();
    select(next);
  }

  return (
    <div
      className="scene-switch"
      role="group"
      aria-label="Hero slides"
      onKeyDown={navigate}
    >
      <div
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border backdrop-blur-md transition-colors ${
          isDarkMode
            ? 'border-white/20 bg-black/55'
            : 'border-black/15 bg-white/80'
        }`}
      >
        <button
          type="button"
          onClick={() => select((index + total - 1) % total)}
          aria-label="Previous slide"
          title="Previous slide"
          className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
            isDarkMode ? 'text-white/60 hover:text-white' : 'text-black/55 hover:text-black'
          }`}
        >
          <ArrowLeft className="w-3 h-3" />
        </button>

        <div className="flex items-center gap-1 px-0.5">
          {heroSlides.map((slide, position) => {
            const active = position === index;
            return (
              <button
                key={slide.id}
                type="button"
                aria-label={`Slide ${String(position + 1).padStart(2, '0')}: ${slide.highlightWord}`}
                aria-pressed={active}
                title={slide.highlightWord}
                onClick={() => select(position)}
                className="flex items-center justify-center py-1.5 px-0.5 rounded-full focus-visible:outline-2"
              >
                <span
                  className={`h-1 rounded-full transition-all duration-300 ${
                    active
                      ? isDarkMode
                        ? 'w-4 bg-white'
                        : 'w-4 bg-[#111111]'
                      : isDarkMode
                      ? 'w-1 bg-white/30 hover:bg-white/60'
                      : 'w-1 bg-black/25 hover:bg-black/50'
                  }`}
                />
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => select((index + 1) % total)}
          aria-label="Next slide"
          title="Next slide"
          className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
            isDarkMode ? 'text-white/60 hover:text-white' : 'text-black/55 hover:text-black'
          }`}
        >
          <ArrowRight className="w-3 h-3" />
        </button>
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

  // Clear the previous scene before the browser paints the next one.
  useLayoutEffect(() => {
    setDisplayed('');
    setDone(false);
    if (!enabled) return;
    if (speed === 0) {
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
  onSlideIndexChange,
  onExploreServices,
}) => {
  const currentSlide = heroSlides[slideIndex];
  const previousScene = useRef(slideIndex);
  const section = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const before = previousScene.current;
    previousScene.current = slideIndex;
    if (before === slideIndex || motionReduced()) return;
    const artwork = section.current?.querySelector('.hero-art');
    const reverse = (before + 1) % heroSlides.length !== slideIndex;
    const reveal = artwork?.animate([
      { clipPath: reverse ? 'ellipse(4% 40% at 0% 50%)' : 'ellipse(4% 40% at 100% 50%)', opacity:.24 },
      { clipPath: reverse ? 'ellipse(124% 104% at 0% 50%)' : 'ellipse(124% 104% at 100% 50%)', opacity:1 },
    ], { duration:680, easing:'cubic-bezier(.22,1,.36,1)' });
    return () => reveal?.cancel();
  }, [slideIndex]);
  const isDarkMode = currentSlide.mode === 'dark';
  const videoRef = useRef<HTMLVideoElement>(null);
  const lensRef = useRef<HTMLCanvasElement>(null);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  // Smooth all-direction cursor tracking for 3D gaze tilt & parallax (+20% range)
  const cursorX = useMotionValue(0.5);
  const cursorY = useMotionValue(0.45);
  const gazeSpring = { stiffness: 95, damping: 24, mass: 0.7 };
  const gazeRotateY = useSpring(useTransform(cursorX, [0, 0.72, 1], [-6, 0, 4.2]), gazeSpring);
  const gazeRotateX = useSpring(useTransform(cursorY, [0, 0.45, 1], [5.4, 0, -5.4]), gazeSpring);
  const gazeShiftX = useSpring(useTransform(cursorX, [0, 1], [-17, 17]), gazeSpring);
  const gazeShiftY = useSpring(useTransform(cursorY, [0, 1], [-12, 12]), gazeSpring);

  const fullHeadline = `${currentSlide.titleLine1}\n${currentSlide.highlightWord}`;
  const cinema = currentSlide.id === 'cinema';
  const reduced = useStudioMotion();
  const [waitingForWordmark, setWaitingForWordmark] = useState(cinema);
  useLayoutEffect(() => {
    setWaitingForWordmark(cinema && !reduced);
    if (!cinema || reduced) return;
    let reveal = 0;
    const finish = () => {
      window.clearTimeout(reveal);
      setWaitingForWordmark(false);
    };
    const scheduleReveal = () => {
      window.clearTimeout(reveal);
      reveal = window.setTimeout(finish, 4100);
    };

    if (!isHeroLocked()) {
      scheduleReveal();
    } else {
      window.addEventListener('fabri-hero-start', scheduleReveal, { once: true });
    }

    const onKeySkip = (e: KeyboardEvent) => {
      if (!isHeroLocked() && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) finish();
    };
    window.addEventListener('fabri-skip', finish);
    window.addEventListener('keydown', onKeySkip);
    return () => {
      window.clearTimeout(reveal);
      window.removeEventListener('fabri-hero-start', scheduleReveal);
      window.removeEventListener('fabri-skip', finish);
      window.removeEventListener('keydown', onKeySkip);
    };
  }, [cinema, reduced]);

  const showingWordmark = cinema && waitingForWordmark && !reduced;
  const instant = Boolean(reduced);
  const { displayed, done } = useTypewriter(
    fullHeadline, instant ? 0 : cinema ? 21 : 17, cinema ? 0 : 140,
    !showingWordmark,
  );

  // Split typed text across the newline so line 2 keeps The Fabri's serif italic highlight
  const newlineIdx = displayed.indexOf('\n');
  const typedLine1 = newlineIdx === -1 ? displayed : displayed.slice(0, newlineIdx);
  const typedLine2 = newlineIdx === -1 ? '' : displayed.slice(newlineIdx + 1);

  // Desktop scrubs a single video. The lens samples only its local patch.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || reduced) return;
    const desktop = window.matchMedia('(min-width: 1024px)');
    let targetNormX = .5;
    let smoothedNormX = .5;
    let userMovedMouse = false;
    let sweepStart = 0;
    const sweepDurationMs = 6800;
    let changed = true;
    const handleLoadedMetadata = () => {
      if (!desktop.matches || !Number.isFinite(video.duration)) return;
      video.currentTime = video.duration * targetNormX;
      sweepStart = performance.now();
    };
    if (video.readyState >= 1) handleLoadedMetadata();

    const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

    let lens: ReturnType<typeof createGlassLens>;
    let attemptedLens = false;
    let lastMove = -Infinity;
    let lastTime = 0;
    let pointerX = 0, pointerY = 0, prevX = 0, prevY = 0;
    const tick = (now: number) => {
      const dt = Math.min(50, now - lastTime);
      lastTime = now;
      frame = requestAnimationFrame(tick);
      if (window.innerWidth >= 1024) {
        // The glass artwork gently breathes until the visitor moves the pointer.
        if (!userMovedMouse && sweepStart > 0) {
          const elapsed = performance.now() - sweepStart;
          let autoX = 0.5;
          if (elapsed <= sweepDurationMs) {
            const p = elapsed / sweepDurationMs;
            if (p < 0.25) {
              autoX = 0.5 - 0.5 * easeInOutSine(p / 0.25);
            } else if (p < 0.75) {
              autoX = easeInOutSine((p - 0.25) / 0.5);
            } else {
              autoX = 1.0 - 0.5 * easeInOutSine((p - 0.75) / 0.25);
            }
          } else {
            autoX = 0.5 + 0.032 * Math.sin((elapsed - sweepDurationMs) * 0.0008);
          }
          targetNormX = autoX;
          cursorX.set(autoX);
        }

        smoothedNormX += (targetNormX - smoothedNormX) * (1 - Math.exp(-dt * .006));
        if (video.videoWidth) {
          const overlay = lensRef.current;
          if (overlay) {
            const age = now - lastMove;
            if (age < 750 && video.clientWidth) {
              if (!attemptedLens) {
                attemptedLens = true;
                lens = createGlassLens(overlay);
              }
              if (lens && video.readyState >= 2 && (changed || age < 45 || age > 420 || overlay.style.opacity !== '1')) {
                const box = video.getBoundingClientRect();
                const x = (pointerX - box.left) * video.clientWidth / box.width;
                const y = (pointerY - box.top) * video.clientHeight / box.height;
                lens.draw(video, x, y, (x-prevX)/35, (y-prevY)/35, Math.min(1, (750-age)/330));
                prevX = x;
                prevY = y;
                changed = false;
                overlay.style.opacity = '1';
              }
            } else if (overlay.style.opacity !== '0') overlay.style.opacity = '0';
          }
        }
        if (Number.isFinite(video.duration) && video.readyState >= 2 && !video.seeking) {
          const time = smoothedNormX * Math.max(0, video.duration - .04);
          if (Math.abs(time - video.currentTime) > .025) video.currentTime = time;
        }
      }
    };

    const handleSeeked = () => { changed = true; };

    const handleMouseMove = (e: MouseEvent) => {
      userMovedMouse = true;
      const normX = Math.max(0, Math.min(1, e.clientX / window.innerWidth));
      const normY = Math.max(0, Math.min(1, e.clientY / window.innerHeight));

      cursorX.set(normX);
      cursorY.set(normY);
      targetNormX = normX;
      if (normX > .42 && normY > .12 && normY < .85) {
        pointerX = e.clientX;
        pointerY = e.clientY;
        lastMove = performance.now();
      } else lastMove = -Infinity;

    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      userMovedMouse = true;
      cursorX.set(Math.max(0, Math.min(1, touch.clientX / window.innerWidth)));
      cursorY.set(Math.max(0, Math.min(1, touch.clientY / window.innerHeight)));
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('seeked', handleSeeked);
    let frame = 0;
    let visible = false;
    const syncPlayback = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
      if (desktop.matches) {
        video.pause();
        if (visible && !document.hidden) {
          changed = true;
          window.addEventListener('mousemove', handleMouseMove, { passive: true });
          frame = requestAnimationFrame(tick);
        }
      } else if (visible && !document.hidden) {
        window.addEventListener('touchmove', handleTouchMove, { passive: true });
        video.loop = true;
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };
    const sizeObserver = new ResizeObserver(() => { changed = true; });
    sizeObserver.observe(video);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    desktop.addEventListener('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);

    return () => {

      lens?.dispose();
      cancelAnimationFrame(frame);
      video.pause();
      observer.disconnect();
      sizeObserver.disconnect();
      desktop.removeEventListener('change', syncPlayback);
      document.removeEventListener('visibilitychange', syncPlayback);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('seeked', handleSeeked);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [cursorX, cursorY, slideIndex, reduced]);

  return (
    <section
      ref={section}
      id="home"
      data-scene={currentSlide.id}
      data-wordmark={showingWordmark || undefined}
      onTouchStart={(e) => {
        const t = e.touches[0];
        if (t) swipeStartRef.current = { x: t.clientX, y: t.clientY };
      }}
      onTouchEnd={(e) => {
        const start = swipeStartRef.current;
        swipeStartRef.current = null;
        const t = e.changedTouches[0];
        if (!start || !t) return;
        const dx = t.clientX - start.x;
        const dy = t.clientY - start.y;
        if (Math.abs(dx) > 64 && Math.abs(dy) < 48) {
          const total = heroSlides.length;
          onSlideIndexChange(dx < 0 ? (slideIndex + 1) % total : (slideIndex + total - 1) % total);
        }
      }}
      className={`relative z-20 w-full font-sans overflow-x-clip flex flex-col min-h-[100dvh] lg:min-h-screen transition-colors duration-700 ${
        isDarkMode
          ? 'bg-black text-[#F4F3EF] selection:bg-[#D92638] selection:text-white'
          : 'bg-white text-neutral-900 selection:bg-[#EAECE9] selection:text-[#1C2E1E]'
      }`}
    >
      {/* Artwork fills the viewport identically across mobile, tablet, and desktop */}
      {isDarkMode ? (
        <div
          className={`hero-art absolute inset-0 z-0 overflow-hidden pointer-events-none ${
            currentSlide.id === 'portrait' ? 'bg-[#050507]' : 'bg-black'
          }`}
        >
          {currentSlide.id === 'portrait' ? <React.Suspense fallback={null}><NoaBustHero /></React.Suspense> : reduced ? <div className="cinema-still" aria-hidden="true" /> : <DarkModeParticleHero />}
          {/* Balanced readability vignette over full-bleed 3D stage */}
          <div className="lg:hidden absolute inset-0 pointer-events-none bg-gradient-to-b from-black/30 via-black/60 to-black/65" />
          <div className="hidden lg:block absolute inset-y-0 left-0 w-[58%] pointer-events-none bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 h-14 pointer-events-none bg-gradient-to-t from-[#0B0B0D] to-transparent" />
        </div>
      ) : (
        <div
          className="hero-art absolute inset-0 z-0 overflow-hidden pointer-events-none bg-white"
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
              crossOrigin="anonymous"
              src={HERO_VIDEO_URL}
              poster={window.innerWidth >= 768 ? currentSlide.bgImage : currentSlide.bgMobileImage}
              loop
              muted
              playsInline
              preload={reduced ? "none" : "auto"}
              className="w-full h-full object-cover object-center sm:object-right lg:object-right-bottom"
            />
            <canvas ref={lensRef} aria-hidden="true" className="absolute top-0 left-0 w-[164px] h-[164px] opacity-0 hidden lg:block pointer-events-none" />
          </motion.div>

          {/* Atmospheric readability gradients across all viewports */}
          <div className="lg:hidden absolute inset-0 pointer-events-none bg-gradient-to-b from-white/75 via-white/35 to-white/75" />
          <div className="hidden lg:block absolute inset-y-0 left-0 w-[56%] pointer-events-none bg-gradient-to-r from-white via-white/80 to-transparent" />

          {/* Bottom vignette into ticker bar */}
          <div className="absolute bottom-0 inset-x-0 h-12 pointer-events-none bg-gradient-to-t from-white to-transparent" />
        </div>
      )}

      {/* 2. Content Layout Container */}
      <div className="relative z-10 flex flex-col flex-1 w-full min-h-[100dvh] lg:min-h-screen pt-20 sm:pt-24 bg-transparent transition-colors duration-700">
        <div
          id="spade-hero"
          className={`w-full max-w-7xl mx-auto px-5 sm:px-6 pt-4 pb-2 lg:py-12 flex-1 flex flex-col justify-center relative transition-opacity duration-[700ms] ease-out ${
            showingWordmark ? 'invisible opacity-0 !transition-none'
              : 'opacity-100'
          }`}
        >
          <div className="max-w-3xl">
            {/* Eyebrow Text */}
            <p
              className={`text-[14px] sm:text-[15px] md:text-[16px] font-medium tracking-tight mb-3 sm:mb-4 transition-colors duration-500 ${
                isDarkMode ? 'text-white/90' : 'text-[#111111]'
              }`}
            >
              {currentSlide.tag}
            </p>

            {/* Typewriter Headline */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <h1
                aria-label={fullHeadline.replace('\n', ' ')}
                className={`${
                  currentSlide.id !== 'cinema'
                    ? 'text-[clamp(2.25rem,10.5vw,4rem)] md:text-6xl lg:text-[clamp(3.75rem,6vw,5rem)]'
                    : 'min-h-[2.12em] text-[clamp(2.25rem,11.2vw,4rem)] md:text-6xl lg:text-[84px] xl:text-[92px]'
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
                          isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                        }`}
                      />
                    ) : (
                      <span
                        className={`font-serif italic font-bold tracking-tight transition-colors duration-500 ${
                          isDarkMode ? 'text-[#D92638]' : 'text-[#7B1427]'
                        }`}
                      >
                        {typedLine2}
                      </span>
                    )}
                  </>
                )}
                {!done && displayed.length > 0 && (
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
                className={`hero-subtitle text-[16px] sm:text-[17px] md:text-[18px] leading-[1.55] font-normal mb-7 sm:mb-10 max-w-[460px] transition-colors duration-500 ${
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
                    className={`group relative overflow-hidden inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-full text-[13px] sm:text-[14px] font-medium transition-colors shadow-md whitespace-nowrap ${
                      isDarkMode
                        ? 'bg-white hover:bg-cream-100 text-[#111111] shadow-white/10'
                        : 'bg-[#111111] hover:bg-black text-white shadow-[0_6px_20px_rgba(0,0,0,0.16)]'
                    }`}
                  >
                    <motion.span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent ${
                        isDarkMode ? 'via-black/10' : 'via-white/20'
                      } to-transparent`}
                      animate={reduced ? { opacity: 0 } : { opacity: 1, x: ['-120%', '220%'] }}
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
        <SceneSwitcher index={slideIndex} isDarkMode={isDarkMode} select={onSlideIndexChange} />
      </div>
    </section>
  );
};
