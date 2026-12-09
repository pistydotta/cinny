// Runs inside the bundled Element Call page (public/element-call), which is served as-is, so
// this is plain browser JavaScript with no imports.

// Wraps an audio track coming out of a filter so it still looks like the mic it came from:
// Element Call and LiveKit read the device from getSettings(), and stopping or muting it must
// reach the real mic.
export const disguiseTrack = (output, source, onStop) => {
  const stopOutput = output.stop.bind(output);
  const outputSettings = output.getSettings.bind(output);
  let stopped = false;
  const stopAll = () => {
    if (stopped) return;
    stopped = true;
    stopOutput();
    source.stop();
    onStop();
  };

  Object.defineProperties(output, {
    label: { get: () => source.label },
    enabled: {
      get: () => source.enabled,
      set: (value) => {
        // eslint-disable-next-line no-param-reassign
        source.enabled = value;
      },
    },
    getSettings: { value: () => ({ ...outputSettings(), ...source.getSettings() }) },
    getConstraints: { value: () => source.getConstraints() },
    getCapabilities: { value: () => source.getCapabilities?.() ?? {} },
    applyConstraints: { value: (constraints) => source.applyConstraints(constraints) },
    stop: { value: stopAll },
  });
  source.addEventListener('ended', () => {
    if (stopped) return;
    stopAll();
    output.dispatchEvent(new Event('ended'));
  });
  return output;
};

// Replaces mediaDevices.getUserMedia so every mic stream goes through `filter(track)`, which
// resolves to a filtered track. Video and screen share are untouched. If the filter fails the
// raw mic is used, so a call never breaks because of it.
export const wrapGetUserMedia = (mediaDevices, filter, isEnabled, log = console) => {
  const getUserMedia = mediaDevices.getUserMedia.bind(mediaDevices);

  // eslint-disable-next-line no-param-reassign
  mediaDevices.getUserMedia = async (constraints) => {
    const stream = await getUserMedia(constraints);
    const [mic] = stream.getAudioTracks();
    if (!constraints?.audio || !mic || !isEnabled()) return stream;

    try {
      const filtered = await filter(mic);
      return new MediaStream([...stream.getVideoTracks(), filtered]);
    } catch (e) {
      log.warn('[blazeroom] Noise suppression unavailable, using the raw mic', e);
      return stream;
    }
  };
};

// Whether the "Noise suppression" setting is on; Cinny keeps its settings in localStorage
// under "settings", on the same origin as this page. On by default.
export const noiseSuppressionEnabled = (storage) => {
  try {
    const settings = JSON.parse(storage.getItem('settings') ?? '{}');
    return settings?.callNoiseSuppression !== false;
  } catch {
    return true;
  }
};

// RMS of a block of samples (-1 to 1): the scale RTP's audio level uses, so our own level and the
// ones received from others light the speaking ring at the same loudness.
export const rmsLevel = (samples) => {
  if (!samples?.length) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i += 1) sum += samples[i] * samples[i];
  return Math.sqrt(sum / samples.length);
};

// The mics being processed right now (a new one replaces the old on a device change, and both
// may overlap for a moment). level() is the loudest, or undefined with none.
export function createMicLevels() {
  const meters = new Set();
  return {
    add(read) {
      meters.add(read);
      return () => meters.delete(read);
    },
    level() {
      let max;
      meters.forEach((read) => {
        const value = read();
        if (typeof value === 'number' && Number.isFinite(value)) max = Math.max(max ?? 0, value);
      });
      return max;
    },
  };
}
