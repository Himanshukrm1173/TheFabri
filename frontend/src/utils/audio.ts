/**
 * Audio Utility for The Fabri
 * Provides zero-latency, multi-channel sound playback for card interactions
 * using the Web Audio API with HTML5 Audio fallback.
 */

const AUDIO_SRC = '/assets/card-tap.wav';

let audioCtx: AudioContext | null = null;
let audioBuffer: AudioBuffer | null = null;
let isLoadingBuffer = false;
let lastPlayTimestamp = 0;
const MIN_PLAY_INTERVAL = 60; // 60ms debounce prevents double-triggers on bubbling

// Initialize Web Audio Context and pre-load audio buffer
const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  return audioCtx;
};

// Pre-load and decode audio data
export const preloadCardSound = async () => {
  if (audioBuffer || isLoadingBuffer || typeof window === 'undefined') return;
  isLoadingBuffer = true;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const response = await fetch(AUDIO_SRC);
    const arrayBuffer = await response.arrayBuffer();
    audioBuffer = await ctx.decodeAudioData(arrayBuffer);
  } catch {
    // If decoding fails, fallback to HTMLAudioElement on play
    audioBuffer = null;
  } finally {
    isLoadingBuffer = false;
  }
};

/**
 * Play the card click sound effect
 */
export const playCardSound = () => {
  if (typeof window === 'undefined') return;

  const now = performance.now();
  if (now - lastPlayTimestamp < MIN_PLAY_INTERVAL) {
    return;
  }
  lastPlayTimestamp = now;

  const ctx = getAudioContext();

  // If Web Audio API is available and buffer is loaded
  if (ctx && audioBuffer) {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    try {
      const source = ctx.createBufferSource();
      const gainNode = ctx.createGain();

      source.buffer = audioBuffer;
      // Refined volume level (0.8) for clean, tactile, non-fatiguing feedback
      gainNode.gain.setValueAtTime(0.8, ctx.currentTime);

      source.connect(gainNode);
      gainNode.connect(ctx.destination);

      source.start(0);
      return;
    } catch {
      // Fallback below
    }
  }

  // HTML5 Audio fallback
  try {
    const audio = new Audio(AUDIO_SRC);
    audio.volume = 0.8;
    audio.play().catch(() => {});
  } catch {
    // Ignore autoplay or audio playback errors silently
  }
};

/**
 * Automatically initializes document-level card click delegation so that
 * clicking ANY card across the webpage triggers the tactile sound effect.
 */
export const initCardSoundListener = () => {
  if (typeof window === 'undefined') return () => {};

  // Kick off preload immediately
  preloadCardSound();

  const handleDocumentClick = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    // Check if clicked element or any parent is a card
    const cardElement = target.closest<HTMLElement>(
      '.apple-glass, .liquid-glass, .agentic-liquid-glass, [data-card], [data-card-sound], button.apple-glass, article.apple-glass, .p-6.sm\\:p-7.rounded-2xl'
    );

    if (cardElement) {
      playCardSound();
    }
  };

  // Add click listener with passive flag for high performance
  document.addEventListener('click', handleDocumentClick, { passive: true, capture: true });

  // Unlock AudioContext on first user interaction
  const unlockAudio = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    preloadCardSound();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };

  window.addEventListener('pointerdown', unlockAudio, { passive: true, once: true });
  window.addEventListener('keydown', unlockAudio, { passive: true, once: true });

  return () => {
    document.removeEventListener('click', handleDocumentClick, { capture: true });
  };
};
