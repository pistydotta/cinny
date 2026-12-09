// Runs inside the bundled Element Call page (copied next to it at build time), so plain JS.
//
// Who is talking right now, for the app's green rings. LiveKit's own `isSpeaking` comes from the
// server, which needs a fairly loud voice and lags by up to a second, so a quiet person often
// never lit up. Each person's audio level is read here too: our own from the mic we process
// (blazeroom-noise.js) and everyone else's from the RTP audio level of the packets we receive.
// Either one lights a person; a muted microphone never does.

// RTP audio level (0 silent to 1 loudest, linear). About -34 dBov: a quiet voice, above the
// comfort noise a muted or silent mic sends.
export const SPEAKING_LEVEL = 0.02;
// Speech has gaps between words: the ring stays on this long after the last loud moment.
export const SPEAKING_HOLD_MS = 450;
// An RTP level older than this is from packets that stopped coming.
const LEVEL_FRESH_MS = 1000;

// getSynchronizationSources' timestamp is on the performance clock in current browsers and was on
// the wall clock in older ones: either one being recent is enough.
const isFresh = (timestamp, now, perfNow) =>
  typeof timestamp === 'number' &&
  (Math.abs(perfNow - timestamp) < LEVEL_FRESH_MS || Math.abs(now - timestamp) < LEVEL_FRESH_MS);

// The level of a remote person's microphone as last received, or undefined when unknown (no
// track, no packets yet, or a browser without the RTP level).
export const receivedLevel = (participant, now = Date.now(), perfNow = performance.now()) => {
  const receiver = participant?.getTrackPublication?.('microphone')?.track?.receiver;
  let sources;
  try {
    sources = receiver?.getSynchronizationSources?.();
  } catch {
    return undefined;
  }
  let level;
  sources?.forEach((source) => {
    if (typeof source.audioLevel !== 'number' || !isFresh(source.timestamp, now, perfNow)) return;
    level = Math.max(level ?? 0, source.audioLevel);
  });
  return level;
};

// A participant counts only while it has a microphone track: one that left keeps the last
// isSpeaking the server sent it.
const hasMicrophone = (participant) =>
  !!participant?.getTrackPublication?.('microphone') ||
  // Test doubles and older LiveKit builds may not have publications; trust the flag then.
  typeof participant?.getTrackPublication !== 'function';

// A sample: { userId, micOn, speaking, level }. micOn false (muted) and an unknown level are
// both normal; one device of a person that is loud lights the person.
export function createSpeakingTracker({
  threshold = SPEAKING_LEVEL,
  hold = SPEAKING_HOLD_MS,
} = {}) {
  const lastLoud = new Map();
  let current = [];

  return {
    update(samples, now) {
      const present = new Set();
      const loud = new Set();
      const muted = new Map();
      samples.forEach(({ userId, micOn, speaking, level }) => {
        present.add(userId);
        const off = micOn === false;
        muted.set(userId, (muted.get(userId) ?? true) && off);
        if (!off && (speaking === true || (typeof level === 'number' && level >= threshold)))
          loud.add(userId);
      });

      [...lastLoud.keys()].forEach((userId) => {
        // Gone, or muted on every device: off at once, without the hold.
        if (!present.has(userId) || muted.get(userId)) lastLoud.delete(userId);
      });
      loud.forEach((userId) => lastLoud.set(userId, now));

      const next = [...lastLoud]
        .filter(([, at]) => now - at <= hold)
        .map(([userId]) => userId)
        .sort();
      // The same array while nothing changed, so a caller can compare by identity.
      if (next.length !== current.length || next.some((userId, i) => userId !== current[i]))
        current = next;
      return current;
    },
  };
}

// Each LiveKit participant the call shows, local and remote, keyed by the tile that holds it.
export function createSpeakerRegistry({ localLevel = () => undefined, tracker } = {}) {
  const slots = new Map();
  const speaking = tracker ?? createSpeakingTracker();

  const sample = (userId, participant, now, perfNow) => ({
    userId,
    micOn:
      typeof participant.isMicrophoneEnabled === 'boolean'
        ? participant.isMicrophoneEnabled
        : undefined,
    speaking: participant.isSpeaking === true,
    level: participant.isLocal ? localLevel() : receivedLevel(participant, now, perfNow),
  });

  return {
    observe(userId, slot, participant) {
      if (participant && userId) slots.set(slot, { userId, participant });
      else slots.delete(slot);
    },
    // Sorted user IDs; the same array until the answer changes.
    speakers(now = Date.now(), perfNow = globalThis.performance?.now?.() ?? now) {
      const samples = [];
      const seen = new Set();
      slots.forEach(({ userId, participant }) => {
        // The same participant in two tiles (a debug option) is one sample.
        if (seen.has(participant) || !hasMicrophone(participant)) return;
        seen.add(participant);
        samples.push(sample(userId, participant, now, perfNow));
      });
      return speaking.update(samples, now);
    },
  };
}
