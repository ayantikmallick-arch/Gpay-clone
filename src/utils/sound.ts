let sharedCtx: AudioContext | null = null;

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

export function unlockAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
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
 * Authentic Google Pay 2-note percussive bell/marimba confirmation chime
 * Matches the crisp "ding-DING!" confirmation tone (~0.7s total)
 */
export function playPaymentSuccessSound(): void {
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
    const body = ctx.createOscillator();

    const fundGain = ctx.createGain();
    const overGain = ctx.createGain();
    const bodyGain = ctx.createGain();

    // Pure bell fundamental
    fundamental.type = 'sine';
    fundamental.frequency.setValueAtTime(freq, startTime);

    // Bright 2nd harmonic (octave) for crispness
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    // Subtle 3rd harmonic transient for percussive marimba attack
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq * 3, startTime);

    // Snappy percussive envelope
    fundGain.gain.setValueAtTime(0.001, startTime);
    fundGain.gain.linearRampToValueAtTime(volume, startTime + 0.006);
    fundGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

    overGain.gain.setValueAtTime(0.001, startTime);
    overGain.gain.linearRampToValueAtTime(volume * 0.35, startTime + 0.005);
    overGain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration * 0.65);

    bodyGain.gain.setValueAtTime(0.001, startTime);
    bodyGain.gain.linearRampToValueAtTime(volume * 0.14, startTime + 0.004);
    bodyGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.09);

    fundamental.connect(fundGain);
    overtone.connect(overGain);
    body.connect(bodyGain);

    fundGain.connect(ctx.destination);
    overGain.connect(ctx.destination);
    bodyGain.connect(ctx.destination);

    fundamental.start(startTime);
    overtone.start(startTime);
    body.start(startTime);

    fundamental.stop(startTime + duration + 0.02);
    overtone.stop(startTime + duration + 0.02);
    body.stop(startTime + 0.12);
  };

  // Two-note ascending Google Pay chime: B5 (987.77 Hz) -> E6 (1318.51 Hz)
  playChimeNote(987.77, now, 0.19, 0.22);
  playChimeNote(1318.51, now + 0.115, 0.56, 0.28);
}
