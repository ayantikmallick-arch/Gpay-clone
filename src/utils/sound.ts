let sharedCtx: AudioContext | null = null;
let cachedChimeUrl: string | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Generates an in-memory WAV Blob URL of the 2-note Google Pay chime
 * so HTML5 <audio> works reliably in Android WebView as well.
 */
function getChimeWavUrl(): string | null {
  if (cachedChimeUrl) return cachedChimeUrl;
  if (typeof window === 'undefined') return null;

  const sampleRate = 22050;
  const durationSec = 0.72;
  const numSamples = Math.floor(sampleRate * durationSec);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;

    // Note 1: B5 (987.77 Hz) from t = 0..0.22s
    if (t < 0.22) {
      const env1 = Math.min(1, t / 0.006) * Math.exp(-t * 14);
      sample +=
        env1 *
        0.38 *
        (Math.sin(2 * Math.PI * 987.77 * t) + 0.32 * Math.sin(2 * Math.PI * 1975.54 * t));
    }

    // Note 2: E6 (1318.51 Hz) from t = 0.115..0.72s
    if (t >= 0.115) {
      const t2 = t - 0.115;
      const env2 = Math.min(1, t2 / 0.006) * Math.exp(-t2 * 6.5);
      sample +=
        env2 *
        0.48 *
        (Math.sin(2 * Math.PI * 1318.51 * t2) + 0.35 * Math.sin(2 * Math.PI * 2637.02 * t2));
    }

    const clamped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }

  const blob = new Blob([buffer], { type: 'audio/wav' });
  cachedChimeUrl = URL.createObjectURL(blob);
  return cachedChimeUrl;
}

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  getChimeWavUrl();
}

/**
 * Crisp tactile click for UPI PIN keypad
 */
export function playKeyClick(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(720, now);
  osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);

  gain.gain.setValueAtTime(0.06, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.035);
}

/**
 * Authentic Google Pay 2-note percussive bell/marimba confirmation chime.
 * Uses HTML5 <audio> WAV for Android WebView reliability, falling back to Web Audio.
 */
export function playPaymentSuccessSound(): void {
  const wavUrl = getChimeWavUrl();
  if (wavUrl) {
    try {
      const audio = new Audio(wavUrl);
      audio.volume = 0.9;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => playWebAudioFallback());
      }
      return;
    } catch {
      // fall through to Web Audio
    }
  }
  playWebAudioFallback();
}

function playWebAudioFallback(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const playChimeNote = (
    freq: number,
    startTime: number,
    duration: number,
    volume: number
  ) => {
    const fundamental = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const fundGain = ctx.createGain();
    const overGain = ctx.createGain();

    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(freq, startTime);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    fundGain.gain.setValueAtTime(0.001, startTime);
    fundGain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    fundGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    overGain.gain.setValueAtTime(0.001, startTime);
    overGain.gain.linearRampToValueAtTime(volume * 0.35, startTime + 0.005);
    overGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration * 0.65);

    fundamental.connect(fundGain);
    overtone.connect(overGain);
    fundGain.connect(ctx.destination);
    overGain.connect(ctx.destination);

    fundamental.start(startTime);
    overtone.start(startTime);
    fundamental.stop(startTime + duration + 0.02);
    overtone.stop(startTime + duration + 0.02);
  };

  playChimeNote(987.77, now, 0.19, 0.22);
  playChimeNote(1318.51, now + 0.115, 0.56, 0.28);
}
