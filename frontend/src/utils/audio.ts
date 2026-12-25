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
  if (!ambientEnabled || document.hidden) return;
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
  if (ambientEnabled) preloadCardSound();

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

  let hoverIndex = 0;
  let lastHoverAt = 0;
  let lastHoveredCard: Element | null = null;
  const handleDocumentPointerOver = (e: PointerEvent) => {
    if (!ambientEnabled || e.pointerType !== 'mouse') return;
    const cardElement = (e.target as HTMLElement | null)?.closest('[data-card-sound], .awwwards-card');
    if (!cardElement || cardElement === lastHoveredCard) return;
    lastHoveredCard = cardElement;
    const now = performance.now();
    if (now - lastHoverAt < 115) return;
    lastHoverAt = now;
    playPentatonicPing(hoverIndex++);
  };

  const onVisibilityChange = () => {
    if (document.hidden && audioCtx && audioCtx.state === 'running') {
      audioCtx.suspend().catch(() => {});
    } else if (!document.hidden && ambientEnabled && audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
  };

  // Add click listener with passive flag for high performance
  document.addEventListener('click', handleDocumentClick, { passive: true, capture: true });
  document.addEventListener('pointerover', handleDocumentPointerOver, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Unlock AudioContext on first user interaction
  const unlockAudio = () => {
    if (!ambientEnabled) return;
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ambientEnabled) preloadCardSound();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  };

  window.addEventListener('pointerdown', unlockAudio, { passive: true, once: true });
  window.addEventListener('keydown', unlockAudio, { passive: true, once: true });

  return () => {
    document.removeEventListener('click', handleDocumentClick, { capture: true });
    document.removeEventListener('pointerover', handleDocumentPointerOver);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
};

// Procedural Pentatonic Studio Audio Engine (Opt-in via Navbar equalizer)
const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
let ambientEnabled = false;
try { ambientEnabled = sessionStorage.getItem('fabri-audio') === '1'; } catch { /* private mode */ }
const ambientListeners = new Set<(on: boolean) => void>();

export function isAmbientAudioEnabled(): boolean {
  return ambientEnabled;
}

export function subscribeAmbientAudio(cb: (on: boolean) => void): () => void {
  ambientListeners.add(cb);
  return () => ambientListeners.delete(cb);
}

export function playPentatonicPing(step = 0): void {
  if (!ambientEnabled || typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(PENTATONIC_HZ[step % PENTATONIC_HZ.length], now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.38);
  } catch {
    // Ignore audio context errors cleanly
  }
}

export function toggleAmbientAudio(): boolean {
  ambientEnabled = !ambientEnabled;
  try {
    sessionStorage.setItem('fabri-audio', ambientEnabled ? '1' : '0');
  } catch {
    // Ignore private mode storage errors
  }
  if (ambientEnabled) {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    preloadCardSound();
    playPentatonicPing(2);
  }
  ambientListeners.forEach(cb => cb(ambientEnabled));
  return ambientEnabled;
}

// Short, opt-in three-note signature. Each scene has a different voicing.
export function playSceneSound(index: number) {
  if (!ambientEnabled || document.hidden) return
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== 'running') return
  const notes = [[147,220,330],[294,440,659],[196,294,392]][index]
  notes?.forEach((hz,i) => {
    const voice = ctx.createOscillator()
    const level = ctx.createGain()
    const at = ctx.currentTime + .047*i
    voice.frequency.value = hz
    level.gain.setValueAtTime(.0001,at)
    level.gain.exponentialRampToValueAtTime(.024,at+.035)
    level.gain.exponentialRampToValueAtTime(.0001,at+.48)
    voice.connect(level)
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner()
      pan.pan.value = (i-1)*.35
      level.connect(pan).connect(ctx.destination)
    } else level.connect(ctx.destination)
    voice.start(at)
    voice.stop(at+.5)
  })
}
