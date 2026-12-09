import { describe, expect, it } from 'vitest';
import {
  SPEAKING_HOLD_MS,
  SPEAKING_LEVEL,
  createSpeakerRegistry,
  createSpeakingTracker,
  receivedLevel,
} from './speakers';

const LOUD = 0.1;
const QUIET = 0.001;

// A LiveKit participant as the call page sees it. levels are the RTP audio levels of the mic's
// receiver (remote only); timestamps are on the performance clock.
type FakeOptions = {
  isLocal?: boolean;
  isSpeaking?: boolean;
  isMicrophoneEnabled?: boolean;
  levels?: { audioLevel?: number; timestamp: number }[];
  noMic?: boolean;
  throws?: boolean;
};

const participant = (options: FakeOptions = {}) => {
  const p = {
    isLocal: options.isLocal ?? false,
    isSpeaking: options.isSpeaking ?? false,
    isMicrophoneEnabled: options.isMicrophoneEnabled ?? true,
    levels: options.levels ?? [],
    getTrackPublication(source: string) {
      if (source !== 'microphone' || options.noMic) return undefined;
      return {
        track: p.isLocal
          ? {}
          : {
              receiver: {
                getSynchronizationSources: () => {
                  if (options.throws) throw new Error('closed');
                  return p.levels;
                },
              },
            },
      };
    },
  };
  return p;
};

describe('createSpeakingTracker', () => {
  it('lights a voice above the threshold and keeps it lit between words', () => {
    const t = createSpeakingTracker();
    expect(t.update([{ userId: '@a:x', level: LOUD }], 0)).toEqual(['@a:x']);
    expect(t.update([{ userId: '@a:x', level: QUIET }], 200)).toEqual(['@a:x']);
    expect(t.update([{ userId: '@a:x', level: QUIET }], SPEAKING_HOLD_MS)).toEqual(['@a:x']);
    expect(t.update([{ userId: '@a:x', level: QUIET }], SPEAKING_HOLD_MS + 1)).toEqual([]);
  });

  it('a quiet voice the server would miss still lights', () => {
    const t = createSpeakingTracker();
    expect(t.update([{ userId: '@a:x', level: SPEAKING_LEVEL, speaking: false }], 0)).toEqual([
      '@a:x',
    ]);
  });

  it("the server's isSpeaking lights a person whose level is unknown", () => {
    const t = createSpeakingTracker();
    expect(t.update([{ userId: '@a:x', speaking: true }], 0)).toEqual(['@a:x']);
    expect(t.update([{ userId: '@a:x', speaking: false }], 100)).toEqual(['@a:x']);
  });

  it('noise below the threshold never lights', () => {
    const t = createSpeakingTracker();
    expect(t.update([{ userId: '@a:x', level: SPEAKING_LEVEL / 2 }], 0)).toEqual([]);
  });

  it('a muted mic never lights, and muting turns the ring off at once', () => {
    const t = createSpeakingTracker();
    expect(t.update([{ userId: '@a:x', micOn: false, level: LOUD, speaking: true }], 0)).toEqual(
      []
    );
    t.update([{ userId: '@a:x', level: LOUD }], 100);
    expect(t.update([{ userId: '@a:x', micOn: false, level: LOUD }], 150)).toEqual([]);
  });

  it('one muted device does not hide the same person talking on another', () => {
    const t = createSpeakingTracker();
    const samples = [
      { userId: '@a:x', micOn: false },
      { userId: '@a:x', micOn: true, level: LOUD },
    ];
    expect(t.update(samples, 0)).toEqual(['@a:x']);
    expect(t.update([samples[0], { ...samples[1], level: QUIET }], 100)).toEqual(['@a:x']);
  });

  it('a person who left the call is off at once', () => {
    const t = createSpeakingTracker();
    t.update([{ userId: '@a:x', level: LOUD }], 0);
    expect(t.update([], 10)).toEqual([]);
  });

  it('several people at once, sorted', () => {
    const t = createSpeakingTracker();
    expect(
      t.update(
        [
          { userId: '@b:x', level: LOUD },
          { userId: '@a:x', speaking: true },
          { userId: '@c:x', level: QUIET },
        ],
        0
      )
    ).toEqual(['@a:x', '@b:x']);
  });

  it('returns the same array while nothing changes, a new one when it does', () => {
    const t = createSpeakingTracker();
    const first = t.update([{ userId: '@a:x', level: LOUD }], 0);
    expect(t.update([{ userId: '@a:x', level: LOUD }], 100)).toBe(first);
    expect(t.update([{ userId: '@a:x', level: QUIET }], 200)).toBe(first);
    const off = t.update([{ userId: '@a:x', level: QUIET }], 2000);
    expect(off).not.toBe(first);
    expect(t.update([{ userId: '@a:x', level: QUIET }], 2100)).toBe(off);
  });
});

describe('receivedLevel', () => {
  it('reads the loudest fresh RTP level of the mic', () => {
    const p = participant({
      levels: [
        { audioLevel: 0.05, timestamp: 990 },
        { audioLevel: 0.2, timestamp: 995 },
      ],
    });
    expect(receivedLevel(p, 5_000_000, 1000)).toBe(0.2);
  });

  it('accepts a wall-clock timestamp (older browsers)', () => {
    const p = participant({ levels: [{ audioLevel: 0.2, timestamp: 4_999_900 }] });
    expect(receivedLevel(p, 5_000_000, 1000)).toBe(0.2);
  });

  it('ignores a level from packets that stopped coming', () => {
    const p = participant({ levels: [{ audioLevel: 0.2, timestamp: 10 }] });
    expect(receivedLevel(p, 5_000_000, 5000)).toBeUndefined();
  });

  it('is unknown without a level, a track, or a working receiver', () => {
    expect(receivedLevel(participant({ levels: [{ timestamp: 1000 }] }), 0, 1000)).toBeUndefined();
    expect(receivedLevel(participant({ noMic: true }), 0, 1000)).toBeUndefined();
    expect(receivedLevel(participant({ throws: true }), 0, 1000)).toBeUndefined();
    expect(receivedLevel(undefined, 0, 1000)).toBeUndefined();
  });
});

describe('createSpeakerRegistry', () => {
  it('reads our own level from the processed mic and the others from their packets', () => {
    let mine = 0;
    const registry = createSpeakerRegistry({ localLevel: () => mine });
    const me = participant({ isLocal: true });
    const friend = participant({ levels: [{ audioLevel: QUIET, timestamp: 1000 }] });
    registry.observe('@me:x', {}, me);
    registry.observe('@friend:x', {}, friend);

    expect(registry.speakers(0, 1000)).toEqual([]);
    mine = LOUD;
    expect(registry.speakers(100, 1000)).toEqual(['@me:x']);
    friend.levels = [{ audioLevel: LOUD, timestamp: 1200 }];
    expect(registry.speakers(200, 1200)).toEqual(['@friend:x', '@me:x']);
  });

  it('our muted mic stays dark even if the meter hears something', () => {
    const registry = createSpeakerRegistry({ localLevel: () => LOUD });
    registry.observe('@me:x', {}, participant({ isLocal: true, isMicrophoneEnabled: false }));
    expect(registry.speakers(0, 0)).toEqual([]);
  });

  it("falls back to the server's isSpeaking when there is no level (e.g. while deafened)", () => {
    const registry = createSpeakerRegistry();
    const friend = participant({ isSpeaking: true });
    registry.observe('@friend:x', {}, friend);
    expect(registry.speakers(0, 0)).toEqual(['@friend:x']);
  });

  it('drops a tile when it goes away, and a participant that has no mic any more', () => {
    const registry = createSpeakerRegistry();
    const slot = {};
    const friend = participant({ isSpeaking: true });
    registry.observe('@friend:x', slot, friend);
    expect(registry.speakers(0, 0)).toEqual(['@friend:x']);
    registry.observe('@friend:x', slot, null);
    expect(registry.speakers(10, 10)).toEqual([]);

    const left = participant({ isSpeaking: true, noMic: true });
    registry.observe('@left:x', {}, left);
    expect(registry.speakers(20, 20)).toEqual([]);
  });

  it('counts a participant shown in two tiles once', () => {
    const registry = createSpeakerRegistry();
    const friend = participant({ isSpeaking: true });
    registry.observe('@friend:x', {}, friend);
    registry.observe('@friend:x', {}, friend);
    expect(registry.speakers(0, 0)).toEqual(['@friend:x']);
  });
});
