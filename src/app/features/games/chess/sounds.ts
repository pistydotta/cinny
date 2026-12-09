// Synthesized board sounds, so no recorded set has to be licensed: a wooden tock for a move, a
// harder double knock for a capture, a bright ping on check, a short chime when a game starts
// or ends, and a soft tick when your clock runs low.

export type ChessSound =
  | 'move'
  | 'capture'
  | 'check'
  | 'castle'
  | 'start'
  | 'end'
  | 'low'
  | 'notify';

let context: AudioContext | undefined;

function audio() {
  if (!context) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return undefined;
    context = new Ctor();
  }
  if (context.state === 'suspended') context.resume().catch(() => undefined);
  return context;
}

function knock(ctx: AudioContext, at: number, pitch: number, level: number, decay = 0.07) {
  // The body: a low sine that drops quickly.
  const body = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  body.frequency.setValueAtTime(pitch * 1.6, at);
  body.frequency.exponentialRampToValueAtTime(pitch, at + 0.02);
  bodyGain.gain.setValueAtTime(0, at);
  bodyGain.gain.linearRampToValueAtTime(level, at + 0.002);
  bodyGain.gain.exponentialRampToValueAtTime(0.0005, at + decay);
  body.connect(bodyGain).connect(ctx.destination);
  body.start(at);
  body.stop(at + decay + 0.02);

  // The click of wood on wood: filtered noise.
  const length = Math.ceil(ctx.sampleRate * 0.03);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = pitch * 9;
  filter.Q.value = 1.4;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = level * 0.9;
  noise.connect(filter).connect(noiseGain).connect(ctx.destination);
  noise.start(at);
}

function bell(ctx: AudioContext, at: number, frequency: number, level: number, decay: number) {
  [1, 2.76, 5.4].forEach((ratio, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = frequency * ratio;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level / (i + 1.5), at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0005, at + decay / (i + 1));
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + decay + 0.05);
  });
}

export function playSound(sound: ChessSound) {
  const ctx = audio();
  if (!ctx) return;
  const at = ctx.currentTime + 0.005;
  switch (sound) {
    case 'move':
      knock(ctx, at, 190, 0.5);
      break;
    case 'castle':
      knock(ctx, at, 190, 0.45);
      knock(ctx, at + 0.09, 175, 0.45);
      break;
    case 'capture':
      knock(ctx, at, 150, 0.7, 0.09);
      knock(ctx, at + 0.045, 230, 0.45);
      break;
    case 'check':
      knock(ctx, at, 190, 0.5);
      bell(ctx, at + 0.03, 1320, 0.12, 0.35);
      break;
    case 'start':
      bell(ctx, at, 660, 0.14, 0.5);
      bell(ctx, at + 0.12, 880, 0.14, 0.7);
      break;
    case 'end':
      bell(ctx, at, 880, 0.14, 0.5);
      bell(ctx, at + 0.14, 660, 0.14, 0.5);
      bell(ctx, at + 0.28, 523, 0.16, 0.9);
      break;
    case 'low':
      knock(ctx, at, 900, 0.12, 0.03);
      break;
    case 'notify':
      bell(ctx, at, 990, 0.12, 0.45);
      break;
    default:
  }
}

/** The sound for a move in SAN. */
export const soundOfMove = (san: string): ChessSound => {
  if (san.includes('+') || san.includes('#')) return 'check';
  if (san.startsWith('O-O')) return 'castle';
  if (san.includes('x')) return 'capture';
  return 'move';
};
