let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  startTimeOffset = 0,
  type: OscillatorType = 'sine',
  peakGain = 0.08
): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime + startTimeOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playHintSound(kind: 'low' | 'high' | 'error' | 'click' | 'win' | 'lose'): void {
  try {
    switch (kind) {
      case 'low':
        playTone(330, 0.14, 0, 'triangle', 0.06);
        playTone(392, 0.16, 0.08, 'triangle', 0.05);
        break;
      case 'high':
        playTone(494, 0.14, 0, 'triangle', 0.06);
        playTone(415, 0.16, 0.08, 'triangle', 0.05);
        break;
      case 'error':
        playTone(220, 0.12, 0, 'sine', 0.05);
        break;
      case 'click':
        playTone(580, 0.06, 0, 'sine', 0.03);
        break;
      case 'win':
        playTone(523.25, 0.16, 0, 'triangle', 0.08);
        playTone(659.25, 0.16, 0.09, 'triangle', 0.08);
        playTone(783.99, 0.18, 0.18, 'triangle', 0.08);
        playTone(1046.5, 0.36, 0.28, 'sine', 0.09);
        break;
      case 'lose':
        playTone(349.23, 0.2, 0, 'sine', 0.06);
        playTone(311.13, 0.2, 0.14, 'sine', 0.06);
        playTone(261.63, 0.34, 0.28, 'sine', 0.06);
        break;
    }
  } catch {
    // Gracefully skip audio if browser restricts playback.
  }
}
