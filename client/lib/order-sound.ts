// Web Audio API Order Alert Chime generator (Zero external dependencies, works offline & instantly)

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function enableAudioOnFirstInteraction() {
  if (typeof window === "undefined") return;
  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    window.removeEventListener("click", unlock);
    window.removeEventListener("keydown", unlock);
    window.removeEventListener("touchstart", unlock);
  };
  window.addEventListener("click", unlock, { once: true, passive: true });
  window.addEventListener("keydown", unlock, { once: true, passive: true });
  window.addEventListener("touchstart", unlock, { once: true, passive: true });
}

/**
 * Plays a pleasant, crisp restaurant order bell chime.
 * Uses two harmonic bell tones (D5 -> A5) with natural exponential decay.
 */
export function playOrderNotificationSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().then(() => playChime(ctx)).catch(() => {});
    } else {
      playChime(ctx);
    }
  } catch (err) {
    console.warn("Could not play order notification sound:", err);
  }
}

/**
 * Distinct, attention-grabbing two-tone "ding-dong" used for waiter calls.
 */
export function playWaiterCallSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().then(() => playWaiterTone(ctx)).catch(() => {});
    } else {
      playWaiterTone(ctx);
    }
  } catch (err) {
    console.warn("Could not play waiter call sound:", err);
  }
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startAt: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine"
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startAt);
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.05);
}

function playWaiterTone(ctx: AudioContext) {
  const now = ctx.currentTime;
  // "Ding-dong": E5 then C5 with a short gap
  playTone(ctx, 659.25, now, 0.5, 0.45, "sine");
  playTone(ctx, 523.25, now + 0.22, 0.6, 0.45, "sine");
  // Subtle upper harmonic for a brighter ring
  playTone(ctx, 1318.5, now, 0.4, 0.12);
}

function playChime(ctx: AudioContext) {
  const now = ctx.currentTime;

  // Primary tone 1: D5 (587.33 Hz)
  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = "sine";
  osc1.frequency.setValueAtTime(587.33, now);
  osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12);

  gain1.gain.setValueAtTime(0, now);
  gain1.gain.linearRampToValueAtTime(0.4, now + 0.02);
  gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

  osc1.connect(gain1);
  gain1.connect(ctx.destination);
  osc1.start(now);
  osc1.stop(now + 0.65);

  // Harmonic tone 2: A5 (880 Hz) with sparkle ring
  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(880, now + 0.15);
  osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.28); // D6

  gain2.gain.setValueAtTime(0, now + 0.15);
  gain2.gain.linearRampToValueAtTime(0.5, now + 0.18);
  gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

  osc2.connect(gain2);
  gain2.connect(ctx.destination);
  osc2.start(now + 0.15);
  osc2.stop(now + 1.0);

  // Low subtle body resonance: (293.66 Hz)
  const osc3 = ctx.createOscillator();
  const gain3 = ctx.createGain();
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(293.66, now);

  gain3.gain.setValueAtTime(0, now);
  gain3.gain.linearRampToValueAtTime(0.2, now + 0.03);
  gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

  osc3.connect(gain3);
  gain3.connect(ctx.destination);
  osc3.start(now);
  osc3.stop(now + 0.55);
}
