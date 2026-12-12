import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// rxjs is only a transitive dependency here; it proves `changes` interoperates with the real thing.
// eslint-disable-next-line import/no-extraneous-dependencies
import { combineLatest, of } from 'rxjs';
import { LOCAL_SHARE_ID, createShareStore, soundRetryFor, wrapGetDisplayMedia } from './shareState';

// Same shape as the BehaviorSubjects in the Element Call bundle: subscribe(fn) emits the
// current value at once and returns { unsubscribe }.
const fakeSubject = <T>(initial: T) => {
  let value = initial;
  const listeners = new Set<(v: T) => void>();
  return {
    subscribe: (fn: (v: T) => void) => {
      listeners.add(fn);
      fn(value);
      return { unsubscribe: () => listeners.delete(fn) };
    },
    next: (v: T) => {
      value = v;
      listeners.forEach((fn) => fn(v));
    },
    count: () => listeners.size,
  };
};

const fakeVm = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  userId: '@alice:example.org',
  local: false,
  displayName$: fakeSubject('Alice'),
  audioEnabled$: fakeSubject(true),
  adjustPlaybackVolume: vi.fn(),
  commitPlaybackVolume: vi.fn(),
  ...extra,
});
type FakeVm = ReturnType<typeof fakeVm>;
const asVms = (vms: FakeVm[]) =>
  vms as unknown as Parameters<ReturnType<typeof createShareStore>['layoutShares']>[0];

// As with a real track, stop() ends it without firing the 'ended' event.
const fakeTrack = (kind: string, label = '') => {
  const track = Object.assign(new EventTarget(), {
    kind,
    label,
    enabled: true,
    readyState: 'live',
    stop: () => {
      track.readyState = 'ended';
    },
  });
  return track;
};
type FakeTrack = ReturnType<typeof fakeTrack>;

const fakeStream = (tracks: FakeTrack[]) =>
  ({
    getAudioTracks: () => tracks.filter((t) => t.kind === 'audio'),
    getVideoTracks: () => tracks.filter((t) => t.kind === 'video'),
  } as unknown as MediaStream);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const newStore = () => createShareStore();

const fakePublication = () => {
  const publication = {
    isDesired: true,
    setSubscribed: vi.fn((on: boolean) => {
      publication.isDesired = on;
    }),
  };
  return publication;
};
type FakePublication = ReturnType<typeof fakePublication>;

// Same shape as LiveKit's RemoteParticipant, for what the store uses.
const fakeParticipant = (sources: Record<string, FakePublication>) => {
  const publications = new Map(Object.entries(sources));
  const listeners = new Set<() => void>();
  return {
    getTrackPublication: (source: string) => publications.get(source),
    on: (event: string, fn: () => void) => {
      if (event === 'trackPublished') listeners.add(fn);
    },
    off: (event: string, fn: () => void) => {
      if (event === 'trackPublished') listeners.delete(fn);
    },
    publish: (source: string, publication: FakePublication) => {
      publications.set(source, publication);
      listeners.forEach((fn) => fn());
    },
    listenerCount: () => listeners.size,
  };
};

const fakeShare = (id = 'a', withSound = true) => {
  const video = fakePublication();
  const sound = fakePublication();
  const participant = fakeParticipant({
    screen_share: video,
    ...(withSound ? { screen_share_audio: sound } : {}),
  });
  const video$ = fakeSubject<unknown>({ participant, publication: video, source: 'screen_share' });
  return { vm: fakeVm(id, { video$ }), video, sound, participant, video$ };
};

describe('remote share downloads', () => {
  it('subscribes to neither video nor sound while never watched', () => {
    const store = newStore();
    const { vm, video, sound } = fakeShare();
    store.layoutShares(asVms([vm]));
    expect(video.isDesired).toBe(false);
    expect(sound.isDesired).toBe(false);
  });

  it('subscribes to both on watch and to neither on unwatch', () => {
    const store = newStore();
    const { vm, video, sound } = fakeShare();
    store.layoutShares(asVms([vm]));
    store.watch('a', 0.5);
    expect(video.isDesired).toBe(true);
    expect(sound.isDesired).toBe(true);
    store.unwatch('a');
    expect(video.isDesired).toBe(false);
    expect(sound.isDesired).toBe(false);
  });

  it('sets the volume before subscribing, so the element attaches at the right value', () => {
    const store = newStore();
    const { vm, sound } = fakeShare();
    store.layoutShares(asVms([vm]));
    sound.setSubscribed.mockClear();
    vm.adjustPlaybackVolume.mockClear();
    store.watch('a', 0.5);
    expect(vm.adjustPlaybackVolume).toHaveBeenCalledWith(0.5);
    expect(vm.adjustPlaybackVolume.mock.invocationCallOrder[0]).toBeLessThan(
      sound.setSubscribed.mock.invocationCallOrder[0]
    );
  });

  it('muting only drops the sound, and unmuting brings it back', () => {
    const store = newStore();
    const { vm, video, sound } = fakeShare();
    store.layoutShares(asVms([vm]));
    store.watch('a', 0.5);
    store.setMuted('a', true);
    expect(video.isDesired).toBe(true);
    expect(sound.isDesired).toBe(false);
    store.setMuted('a', false);
    expect(video.isDesired).toBe(true);
    expect(sound.isDesired).toBe(true);
  });

  it('keeps a muted share muted when watched again', () => {
    const store = newStore();
    const { vm, video, sound } = fakeShare();
    store.layoutShares(asVms([vm]));
    store.watch('a', 0.5);
    store.setMuted('a', true);
    store.unwatch('a');
    store.watch('a', 0.5);
    expect(video.isDesired).toBe(true);
    expect(sound.isDesired).toBe(false);
  });

  it('leaves the sound unsubscribed at volume 0, keeping the video', () => {
    const store = newStore();
    const { vm, video, sound } = fakeShare();
    store.layoutShares(asVms([vm]));
    store.watch('a', 0);
    expect(video.isDesired).toBe(true);
    expect(sound.isDesired).toBe(false);
  });

  it('drops the sound when dragged to 0, and sets the volume first when raised', () => {
    const store = newStore();
    const { vm, sound } = fakeShare();
    store.layoutShares(asVms([vm]));
    store.watch('a', 0.5);
    store.setVolume('a', 0);
    expect(sound.isDesired).toBe(false);
    sound.setSubscribed.mockClear();
    vm.adjustPlaybackVolume.mockClear();
    store.setVolume('a', 0.5);
    expect(sound.isDesired).toBe(true);
    expect(vm.adjustPlaybackVolume).toHaveBeenCalledWith(0.5);
    expect(vm.adjustPlaybackVolume.mock.invocationCallOrder[0]).toBeLessThan(
      sound.setSubscribed.mock.invocationCallOrder[0]
    );
  });

  it('a late sound publication stays off at volume 0', () => {
    const store = newStore();
    const { vm, participant } = fakeShare('a', false);
    store.layoutShares(asVms([vm]));
    store.watch('a', 0);
    const late = fakePublication();
    participant.publish('screen_share_audio', late);
    expect(late.isDesired).toBe(false);
  });

  it('only calls setSubscribed when the wish changes', () => {
    const store = newStore();
    const { vm, video } = fakeShare();
    store.layoutShares(asVms([vm]));
    store.layoutShares(asVms([vm]));
    store.setVolume('a', 0.3);
    expect(video.setSubscribed).toHaveBeenCalledTimes(1);
  });

  it('a late sound publication follows the state: not watching', () => {
    const store = newStore();
    const { vm, participant } = fakeShare('a', false);
    store.layoutShares(asVms([vm]));
    const late = fakePublication();
    participant.publish('screen_share_audio', late);
    expect(late.isDesired).toBe(false);
  });

  it('a late sound publication follows the state: watching', () => {
    const store = newStore();
    const { vm, participant } = fakeShare('a', false);
    store.layoutShares(asVms([vm]));
    store.watch('a', 0.5);
    const late = fakePublication();
    participant.publish('screen_share_audio', late);
    expect(late.setSubscribed).not.toHaveBeenCalled();
    expect(late.isDesired).toBe(true);
  });

  it('a late sound publication follows the state: watching but muted', () => {
    const store = newStore();
    const { vm, participant } = fakeShare('a', false);
    store.layoutShares(asVms([vm]));
    store.watch('a', 0.5);
    store.setMuted('a', true);
    const late = fakePublication();
    participant.publish('screen_share_audio', late);
    expect(late.isDesired).toBe(false);
  });

  it('applies the rule when the participant shows up after the view model', () => {
    const store = newStore();
    const { vm, video, sound, video$, participant } = fakeShare();
    video$.next(undefined);
    store.layoutShares(asVms([vm]));
    expect(video.isDesired).toBe(true);
    video$.next({ participant, publication: video, source: 'screen_share' });
    expect(video.isDesired).toBe(false);
    expect(sound.isDesired).toBe(false);
  });

  it('lets go of the publication listener when the view model goes', () => {
    const store = newStore();
    const { vm, participant, video$ } = fakeShare();
    store.layoutShares(asVms([vm]));
    store.layoutShares(asVms([vm]));
    expect(participant.listenerCount()).toBe(1);
    store.layoutShares([]);
    expect(participant.listenerCount()).toBe(0);
    expect(video$.count()).toBe(0);
  });

  it('moves the listener when the participant changes', () => {
    const store = newStore();
    const { vm, participant, video$ } = fakeShare();
    store.layoutShares(asVms([vm]));
    const next = fakeParticipant({ screen_share: fakePublication() });
    video$.next({ participant: next });
    expect(participant.listenerCount()).toBe(0);
    expect(next.listenerCount()).toBe(1);
  });

  it('re-applies the rule to a returning view model', () => {
    const store = newStore();
    const first = fakeShare();
    store.layoutShares(asVms([first.vm]));
    store.watch('a', 0.5);
    store.setMuted('a', true);
    store.layoutShares([]);
    vi.advanceTimersByTime(10_000);
    const again = fakeShare();
    store.layoutShares(asVms([again.vm]));
    expect(again.video.isDesired).toBe(true);
    expect(again.sound.isDesired).toBe(false);
  });

  it('copes with a view model without the API', () => {
    const store = newStore();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const a = fakeVm('a');
    expect(() => store.layoutShares(asVms([a]))).not.toThrow();
    expect(() => store.watch('a', 0.5)).not.toThrow();
    const b = fakeVm('b', { video$: fakeSubject(undefined) });
    expect(() => store.layoutShares(asVms([a, b]))).not.toThrow();
    const c = fakeVm('c', { video$: fakeSubject({ participant: {} }) });
    expect(() => store.layoutShares(asVms([a, b, c]))).not.toThrow();
    expect(() => store.watch('c', 0.5)).not.toThrow();
    error.mockRestore();
  });

  it('logs and carries on when the publication API throws', () => {
    const store = newStore();
    const { vm, video, sound } = fakeShare();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    video.setSubscribed.mockImplementation(() => {
      throw new Error('boom');
    });
    expect(store.layoutShares(asVms([vm]))).toEqual([]);
    expect(error).toHaveBeenCalled();
    expect(sound.isDesired).toBe(false);
    expect(() => store.watch('a', 0.5)).not.toThrow();
    expect(store.layoutShares(asVms([vm]))).toEqual([vm]);
    error.mockRestore();
  });

  it('never emits on changes from layoutShares or a late publication', () => {
    const store = newStore();
    const { vm, participant } = fakeShare('a', false);
    const next = vi.fn();
    store.changes.subscribe(next);
    next.mockClear();
    store.layoutShares(asVms([vm]));
    participant.publish('screen_share_audio', fakePublication());
    store.layoutShares([]);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('share sound arriving before its view model', () => {
  // A LiveKit participant that delivers tracks: its share sound is subscribed by the server on its
  // own, before Element Call has made the share's view model.
  const sharer = (identity = '@bob:example.org:DEV') => {
    let onSubscribed: ((track: unknown, publication: unknown) => void) | undefined;
    const sound = {
      ...fakePublication(),
      source: 'screen_share_audio',
      track: undefined as { mediaStreamTrack: { enabled: boolean } } | undefined,
    };
    const video = { ...fakePublication(), source: 'screen_share' };
    sound.setSubscribed = vi.fn((on: boolean) => {
      sound.isDesired = on;
    });
    const participant = {
      identity,
      getTrackPublication: (source: string) =>
        (({ screen_share_audio: sound, screen_share: video } as Record<string, unknown>)[source]),
      on: vi.fn((event: string, fn: (track: unknown, publication: unknown) => void) => {
        if (event === 'trackSubscribed') onSubscribed = fn;
      }),
      off: vi.fn(),
    };
    const deliver = () => {
      sound.track = { mediaStreamTrack: { enabled: true } };
      onSubscribed?.(sound.track, sound);
      return sound.track.mediaStreamTrack as { enabled: boolean };
    };
    return { participant, sound, video, deliver };
  };
  const asParticipant = (p: unknown) =>
    p as Parameters<ReturnType<typeof createShareStore>['guardParticipant']>[0];

  it('silences and drops share sound from someone nobody is watching', () => {
    const store = newStore();
    const { participant, sound, deliver } = sharer();
    store.guardParticipant(asParticipant(participant));
    const track = deliver();
    expect(track.enabled).toBe(false);
    expect(sound.setSubscribed).toHaveBeenCalledWith(false);
  });

  it('silences sound already playing when the person is first seen', () => {
    const store = newStore();
    const { participant, sound } = sharer();
    sound.track = { mediaStreamTrack: { enabled: true } };
    store.guardParticipant(asParticipant(participant));
    expect(sound.track?.mediaStreamTrack.enabled).toBe(false);
  });

  it('leaves the sound of a watched share alone, and listens once per person', () => {
    const store = newStore();
    const { participant, sound, deliver } = sharer('@alice:example.org:DEV');
    const vm = fakeVm('@alice:example.org:DEV:0:screen-share');
    store.layoutShares(asVms([vm]));
    store.watch(vm.id, 0.5);
    store.guardParticipant(asParticipant(participant));
    store.guardParticipant(asParticipant(participant));
    expect(participant.on).toHaveBeenCalledTimes(1);
    expect(deliver().enabled).toBe(true);
    expect(sound.setSubscribed).not.toHaveBeenCalled();
  });

  it('turns a silenced sound back on when the share is watched', () => {
    const store = newStore();
    const { participant, video, deliver } = sharer('@alice:example.org:DEV');
    store.guardParticipant(asParticipant(participant));
    const track = deliver();
    const video$ = fakeSubject<unknown>({
      participant,
      publication: video,
      source: 'screen_share',
    });
    const vm = fakeVm('@alice:example.org:DEV:0:screen-share', { video$ });
    store.layoutShares(asVms([vm]));
    store.watch(vm.id, 0.5);
    expect(track.enabled).toBe(true);
  });

  it('ignores a missing participant and other tracks', () => {
    const store = newStore();
    expect(() => store.guardParticipant(null)).not.toThrow();
    const { participant, video } = sharer();
    store.guardParticipant(asParticipant(participant));
    const camera = { mediaStreamTrack: { enabled: true } };
    (participant.on.mock.calls[0][1] as (t: unknown, p: unknown) => void)(camera, video);
    expect(camera.mediaStreamTrack.enabled).toBe(true);
  });
});

describe('remote shares', () => {
  it('hides remote shares until watched', () => {
    const store = newStore();
    const a = fakeVm('a');
    expect(store.layoutShares(asVms([a]))).toEqual([]);
    store.watch('a', 0.5);
    expect(store.layoutShares(asVms([a]))).toEqual([a]);
  });

  it('never shows the local share', () => {
    const store = newStore();
    const mine = fakeVm('me', { local: true });
    expect(store.layoutShares(asVms([mine]))).toEqual([]);
    store.watch('me', 1);
    expect(store.layoutShares(asVms([mine]))).toEqual([]);
  });

  it('keeps an unwatched share silent', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    expect(a.adjustPlaybackVolume).toHaveBeenCalledWith(0);
    expect(a.commitPlaybackVolume).toHaveBeenCalled();
  });

  it('plays at the given volume once watched, silent again after unwatch', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    store.watch('a', 0.5);
    expect(a.adjustPlaybackVolume).toHaveBeenLastCalledWith(0.5);
    store.unwatch('a');
    expect(a.adjustPlaybackVolume).toHaveBeenLastCalledWith(0);
    expect(a.commitPlaybackVolume).toHaveBeenCalledTimes(3);
  });

  it('muting silences without losing the volume', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    store.watch('a', 0.5);
    store.setMuted('a', true);
    expect(a.adjustPlaybackVolume).toHaveBeenLastCalledWith(0);
    store.setMuted('a', false);
    expect(a.adjustPlaybackVolume).toHaveBeenLastCalledWith(0.5);
    store.setVolume('a', 0.8);
    expect(a.adjustPlaybackVolume).toHaveBeenLastCalledWith(0.8);
  });

  it('describes remote shares in the snapshot', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    expect(store.getSnapshot().remotes).toEqual([
      {
        id: 'a',
        userId: '@alice:example.org',
        name: 'Alice',
        hasSound: true,
        watching: false,
        minimized: false,
        volume: 1,
        muted: false,
        decided: false,
      },
    ]);
    store.watch('a', 0.4);
    store.markDecided('a');
    a.displayName$.next('Alice B');
    a.audioEnabled$.next(false);
    expect(store.getSnapshot().remotes[0]).toMatchObject({
      name: 'Alice B',
      hasSound: false,
      watching: true,
      volume: 0.4,
      decided: true,
    });
  });

  it('copes with a view model that has no audioEnabled$', () => {
    const store = newStore();
    const a = fakeVm('a', { audioEnabled$: undefined });
    store.layoutShares(asVms([a]));
    expect(store.getSnapshot().remotes[0].hasSound).toBe(false);
  });

  it('subscribes to the names once per view model and lets go when it leaves', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    store.layoutShares(asVms([a]));
    expect(a.displayName$.count()).toBe(1);
    expect(a.audioEnabled$.count()).toBe(1);
    store.layoutShares([]);
    expect(a.displayName$.count()).toBe(0);
    expect(a.audioEnabled$.count()).toBe(0);
  });

  it('keeps its state through a short drop', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    store.watch('a', 0.5);
    store.layoutShares([]);
    vi.advanceTimersByTime(10_000);
    const again = fakeVm('a');
    expect(store.layoutShares(asVms([again]))).toEqual([again]);
    expect(again.adjustPlaybackVolume).toHaveBeenLastCalledWith(0.5);
  });

  it('keeps a closed share closed through a short drop', () => {
    const store = newStore();
    store.layoutShares(asVms([fakeVm('a')]));
    store.markDecided('a');
    store.layoutShares([]);
    vi.advanceTimersByTime(10_000);
    store.layoutShares(asVms([fakeVm('a')]));
    expect(store.getSnapshot().remotes[0]).toMatchObject({ decided: true, watching: false });
  });

  it('forgets a share gone for more than 30s', () => {
    const store = newStore();
    store.layoutShares(asVms([fakeVm('a')]));
    store.watch('a', 0.5);
    store.markDecided('a');
    store.layoutShares([]);
    vi.advanceTimersByTime(31_000);
    const again = fakeVm('a');
    expect(store.layoutShares(asVms([again]))).toEqual([]);
    expect(store.getSnapshot().remotes[0]).toMatchObject({ decided: false, watching: false });
    expect(again.adjustPlaybackVolume).toHaveBeenLastCalledWith(0);
  });

  it('leaves a gone share out of the snapshot', () => {
    const store = newStore();
    store.layoutShares(asVms([fakeVm('a')]));
    store.layoutShares([]);
    expect(store.getSnapshot().remotes).toEqual([]);
  });
});

describe('snapshot and subscribe', () => {
  it('returns the same snapshot object until something changes', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    const first = store.getSnapshot();
    store.layoutShares(asVms([a]));
    expect(store.getSnapshot()).toBe(first);
    store.watch('a', 0.5);
    expect(store.getSnapshot()).not.toBe(first);
  });

  it('notifies listeners only when the snapshot changed, and stops after unsubscribe', () => {
    const store = newStore();
    const a = fakeVm('a');
    const listener = vi.fn();
    const off = store.subscribe(listener);
    store.layoutShares(asVms([a]));
    expect(listener).toHaveBeenCalledTimes(1);
    store.layoutShares(asVms([a]));
    expect(listener).toHaveBeenCalledTimes(1);
    store.watch('a', 0.5);
    expect(listener).toHaveBeenCalledTimes(2);
    off();
    store.unwatch('a');
    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe('changes', () => {
  it('emits once at once on subscribe, then on watch and unwatch', () => {
    const store = newStore();
    store.layoutShares(asVms([fakeVm('a')]));
    const next = vi.fn();
    store.changes.subscribe(next);
    expect(next).toHaveBeenCalledTimes(1);
    store.watch('a', 0.5);
    expect(next).toHaveBeenCalledTimes(2);
    store.unwatch('a');
    expect(next).toHaveBeenCalledTimes(3);
  });

  it('emits when the small picture is hidden or shown, not when it stays the same', () => {
    const store = newStore();
    const next = vi.fn();
    store.changes.subscribe(next);
    expect(store.pipHidden()).toBe(false);
    store.setPipHidden(true);
    store.setPipHidden(true);
    expect(store.pipHidden()).toBe(true);
    expect(next).toHaveBeenCalledTimes(2);
    store.setPipHidden(false);
    expect(store.pipHidden()).toBe(false);
    expect(next).toHaveBeenCalledTimes(3);
  });

  it('accepts an observer object or a plain function, and returns { unsubscribe }', () => {
    const store = newStore();
    store.layoutShares(asVms([fakeVm('a')]));
    const next = vi.fn();
    const fn = vi.fn();
    const sub = store.changes.subscribe({ next });
    const subFn = store.changes.subscribe(fn);
    expect(next).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledTimes(1);
    sub.unsubscribe();
    subFn.unsubscribe();
    store.watch('a', 1);
    expect(next).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('exposes the interop key RxJS looks up, returning itself', () => {
    const store = newStore();
    const changes = store.changes as unknown as Record<string | symbol, () => unknown>;
    expect(changes['@@observable']()).toBe(changes);
    const symbolObservable = (Symbol as unknown as { observable?: symbol }).observable;
    if (symbolObservable) expect(changes[symbolObservable]()).toBe(changes);
  });

  it('works with combineLatest and emits at once, so the layout is not blanked', () => {
    const store = newStore();
    store.layoutShares(asVms([fakeVm('a')]));
    const seen: unknown[] = [];
    const sub = combineLatest([of('vms'), store.changes as never]).subscribe((v) => seen.push(v));
    expect(seen).toHaveLength(1);
    store.watch('a', 0.5);
    expect(seen).toHaveLength(2);
    sub.unsubscribe();
    store.unwatch('a');
    expect(seen).toHaveLength(2);
  });

  it('never emits from layoutShares, which would loop through the pipeline', () => {
    const store = newStore();
    const next = vi.fn();
    store.changes.subscribe(next);
    next.mockClear();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    store.watch('a', 0.5);
    next.mockClear();
    a.displayName$.next('Other');
    store.layoutShares(asVms([a]));
    store.layoutShares(asVms([fakeVm('b'), a]));
    store.layoutShares([]);
    vi.advanceTimersByTime(31_000);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('local share', () => {
  const setup = () => {
    const store = newStore();
    const video = fakeTrack('video', 'Screen 1');
    const audio = fakeTrack('audio', 'System audio');
    return { store, video, audio };
  };

  it('describes the stream in the snapshot', () => {
    const { store, video, audio } = setup();
    store.setLocalStream(fakeStream([video, audio]));
    expect(store.getSnapshot().local).toEqual({
      name: 'Screen 1',
      hasSound: true,
      soundOn: true,
      videoTrack: video,
    });
  });

  it('sound toggle sets track.enabled', () => {
    const { store, video, audio } = setup();
    store.setLocalStream(fakeStream([video, audio]));
    store.setLocalSound(false);
    expect(audio.enabled).toBe(false);
    expect(store.getSnapshot().local?.soundOn).toBe(false);
    store.setLocalSound(true);
    expect(audio.enabled).toBe(true);
    expect(store.getSnapshot().local?.soundOn).toBe(true);
  });

  it('reports no sound for a video-only stream', () => {
    const { store, video } = setup();
    store.setLocalStream(fakeStream([video]));
    expect(store.getSnapshot().local).toMatchObject({ hasSound: false, soundOn: false });
    store.setLocalSound(true);
    expect(store.getSnapshot().local?.soundOn).toBe(false);
  });

  it('clears the local share when its track ends', () => {
    const { store, video, audio } = setup();
    const listener = vi.fn();
    store.setLocalStream(fakeStream([video, audio]));
    store.subscribe(listener);
    video.dispatchEvent(new Event('ended'));
    expect(store.getSnapshot().local).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('ignores the ended event of a replaced stream', () => {
    const { store, video } = setup();
    store.setLocalStream(fakeStream([video]));
    const next = fakeTrack('video', 'Screen 2');
    store.setLocalStream(fakeStream([next]));
    video.dispatchEvent(new Event('ended'));
    expect(store.getSnapshot().local?.name).toBe('Screen 2');
  });

  it('clears the local share when its vm goes after the track was stopped', () => {
    const { store, video } = setup();
    const mine = fakeVm('me', { local: true });
    store.setLocalStream(fakeStream([video]));
    store.layoutShares(asVms([mine]));
    expect(store.getSnapshot().local).not.toBeNull();
    video.stop();
    store.layoutShares([]);
    expect(store.getSnapshot().local).toBeNull();
  });

  it('keeps a live local share while its vm is gone for a reconnect', () => {
    const { store, video, audio } = setup();
    const mine = fakeVm('me', { local: true });
    store.setLocalStream(fakeStream([video, audio]));
    store.layoutShares(asVms([mine]));
    store.layoutShares([]);
    expect(store.getSnapshot().local).not.toBeNull();
    store.layoutShares(asVms([fakeVm('me', { local: true })]));
    store.setLocalSound(false);
    expect(audio.enabled).toBe(false);
    expect(store.getSnapshot().local?.soundOn).toBe(false);
    video.stop();
    store.layoutShares([]);
    expect(store.getSnapshot().local).toBeNull();
  });

  it('keeps the local share while its vm has not shown up yet', () => {
    const { store, video } = setup();
    store.setLocalStream(fakeStream([video]));
    store.layoutShares([]);
    expect(store.getSnapshot().local).not.toBeNull();
  });
});

describe('wrapGetDisplayMedia', () => {
  it('returns the same stream the original gave', async () => {
    const store = newStore();
    const stream = fakeStream([fakeTrack('video', 'Screen 1')]);
    const mediaDevices = { getDisplayMedia: vi.fn().mockResolvedValue(stream) };
    wrapGetDisplayMedia(mediaDevices as never, store);
    await expect(mediaDevices.getDisplayMedia({ video: true })).resolves.toBe(stream);
    expect(store.getSnapshot().local?.name).toBe('Screen 1');
  });

  it('a cancelled getDisplayMedia leaves the state alone and rethrows', async () => {
    const store = newStore();
    const error = new DOMException('Permission denied', 'NotAllowedError');
    const mediaDevices = { getDisplayMedia: vi.fn().mockRejectedValue(error) };
    wrapGetDisplayMedia(mediaDevices as never, store);
    const before = store.getSnapshot();
    await expect(mediaDevices.getDisplayMedia()).rejects.toBe(error);
    expect(store.getSnapshot()).toBe(before);
  });

  it('asks again without sound when the PC sound fails, in the Windows app', async () => {
    const store = newStore();
    const stream = fakeStream([fakeTrack('video', 'Screen 1')]);
    const failed = new DOMException('Could not start audio source', 'NotReadableError');
    const original = vi.fn().mockRejectedValueOnce(failed).mockResolvedValueOnce(stream);
    const mediaDevices = { getDisplayMedia: original };
    wrapGetDisplayMedia(mediaDevices as never, store, { retryWithoutSound: true });
    await expect(mediaDevices.getDisplayMedia({ video: true, audio: true })).resolves.toBe(stream);
    expect(original).toHaveBeenLastCalledWith({ video: true, audio: false });
    expect(store.getSnapshot().local?.hasSound).toBe(false);
    expect(store.getSnapshot().issue).toEqual({ kind: 'no-sound' });
  });

  it('an older app picks again, and the person is told why', async () => {
    const store = newStore();
    const stream = fakeStream([fakeTrack('video', 'Screen 1')]);
    const failed = new DOMException('Could not start audio source', 'NotReadableError');
    const original = vi.fn().mockRejectedValueOnce(failed).mockResolvedValueOnce(stream);
    const mediaDevices = { getDisplayMedia: original };
    wrapGetDisplayMedia(mediaDevices as never, store, { retryWithoutSound: 'again' });
    await expect(mediaDevices.getDisplayMedia({ video: true, audio: true })).resolves.toBe(stream);
    expect(original).toHaveBeenLastCalledWith({ video: true, audio: false });
    expect(store.getSnapshot().issue).toEqual({ kind: 'pick-again' });
  });

  it('says a share failed instead of doing nothing, but not after a cancel', async () => {
    const failed = new DOMException('Could not start video source', 'NotReadableError');
    const store = newStore();
    const mediaDevices = { getDisplayMedia: vi.fn().mockRejectedValue(failed) };
    wrapGetDisplayMedia(mediaDevices as never, store);
    await expect(mediaDevices.getDisplayMedia({ video: true })).rejects.toBe(failed);
    const first = store.getSnapshot().issue;
    expect(first).toEqual({ kind: 'failed' });
    await expect(mediaDevices.getDisplayMedia({ video: true })).rejects.toBe(failed);
    expect(store.getSnapshot().issue).not.toBe(first);

    const cancelled = newStore();
    const refused = new DOMException('Permission denied', 'NotAllowedError');
    const retried = {
      getDisplayMedia: vi.fn().mockRejectedValueOnce(failed).mockRejectedValueOnce(refused),
    };
    wrapGetDisplayMedia(retried as never, cancelled, { retryWithoutSound: true });
    await expect(retried.getDisplayMedia({ video: true, audio: true })).rejects.toBe(refused);
    expect(cancelled.getSnapshot().issue).toEqual({ kind: 'no-sound' });
  });

  it('does not ask again after a refusal, without sound requested, or outside the app', async () => {
    const refused = new DOMException('Permission denied', 'NotAllowedError');
    const aborted = new DOMException('Invalid capture constraints', 'AbortError');
    const cases: [DOMException, MediaStreamConstraints, boolean][] = [
      [refused, { video: true, audio: true }, true],
      [aborted, { video: true }, true],
      [aborted, { video: true, audio: true }, false],
    ];
    await Promise.all(
      cases.map(async ([error, constraints, retryWithoutSound]) => {
        const original = vi.fn().mockRejectedValue(error);
        const mediaDevices = { getDisplayMedia: original };
        wrapGetDisplayMedia(mediaDevices as never, newStore(), { retryWithoutSound });
        await expect(mediaDevices.getDisplayMedia(constraints)).rejects.toBe(error);
        expect(original).toHaveBeenCalledTimes(1);
      })
    );
  });

  it('retries with the same source in new Windows apps, through the picker in older ones', () => {
    const app = (version: string) =>
      `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Blazeroom/${version} Chrome/140.0.0.0 Electron/45.1.0 Safari/537.36`;
    expect(soundRetryFor(app('0.2.3'))).toBe('same');
    expect(soundRetryFor(app('0.10.0'))).toBe('same');
    expect(soundRetryFor(app('1.0.0'))).toBe('same');
    expect(soundRetryFor(app('0.2.2'))).toBe('again');
    expect(soundRetryFor(app('0.1.9'))).toBe('again');
    expect(
      soundRetryFor(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
      )
    ).toBeNull();
    expect(soundRetryFor(undefined)).toBeNull();
  });
});

describe('hiding the people beside a share', () => {
  it('hides them by default when a share is watched', () => {
    const store = newStore();
    store.layoutShares(asVms([fakeVm('a')]));
    expect(store.peopleHidden()).toBe(false);
    store.watch('a', 1);
    expect(store.peopleHidden()).toBe(true);
    store.setPeopleHidden(false);
    expect(store.peopleHidden()).toBe(false);
  });

  it('only hides them, and the small picture, while a share is watched', () => {
    const store = newStore();
    const a = fakeVm('a');
    store.layoutShares(asVms([a]));
    store.setPeopleHidden(true);
    expect(store.peopleHidden()).toBe(false);
    expect(store.pipHidden()).toBe(false);
    store.watch('a', 1);
    expect(store.peopleHidden()).toBe(true);
    expect(store.pipHidden()).toBe(true);
    expect(store.getSnapshot().peopleHidden).toBe(true);
    store.unwatch('a');
    expect(store.getSnapshot().peopleHidden).toBe(false);
  });

  it('tells the layout and the listeners when it changes', () => {
    const store = newStore();
    const seen: number[] = [];
    store.changes.subscribe((v: number) => seen.push(v));
    const listener = vi.fn();
    store.subscribe(listener);
    store.layoutShares(asVms([fakeVm('a')]));
    store.watch('a', 1);
    const before = seen.length;
    store.setPeopleHidden(false);
    expect(seen.length).toBe(before + 1);
    expect(listener).toHaveBeenCalled();
    store.setPeopleHidden(false);
    expect(seen.length).toBe(before + 1);
  });
});

describe('grid stand-ins', () => {
  const person = (id: string) => ({ id, type: 'user' });
  const people = [person('bob:0'), person('alice:0'), person('carol:0')];

  it('puts a share not watched yet right after its sharer', () => {
    const store = createShareStore();
    const share = fakeVm('alice:0:screen-share');
    const grid = store.gridShares(people, asVms([share]));
    expect(grid.map((tile) => tile.id)).toEqual([
      'bob:0',
      'alice:0',
      'blazeroom-share:alice:0:screen-share',
      'carol:0',
    ]);
    expect(grid[2]).toMatchObject({ type: 'blazeroom share', shareId: 'alice:0:screen-share' });
    // The same object every time, so the grid keeps the tile in place.
    expect(store.gridShares(people, asVms([share]))[2]).toBe(grid[2]);
  });

  it('puts the own share after its sharer once its track is captured', () => {
    const store = createShareStore();
    const own = fakeVm('bob:0:screen-share', { local: true });
    store.setLocalStream(fakeStream([fakeTrack('video', 'Screen 1')]));
    const grid = store.gridShares(people, asVms([own]));
    expect(grid.map((tile) => tile.id)).toEqual([
      'bob:0',
      'blazeroom-share:local',
      'alice:0',
      'carol:0',
    ]);
    expect(grid[1]).toMatchObject({ type: 'blazeroom share', shareId: LOCAL_SHARE_ID });
  });

  it('leaves out watched and own shares, and puts an unknown sharer last', () => {
    const store = createShareStore();
    const watched = fakeVm('alice:0:screen-share');
    store.layoutShares(asVms([watched]));
    store.watch(watched.id, 1);
    const own = fakeVm('bob:0:screen-share', { local: true });
    const stranger = fakeVm('dave:0:screen-share');
    const grid = store.gridShares(people, asVms([watched, own, stranger]));
    expect(grid.map((tile) => tile.id)).toEqual([
      'bob:0',
      'alice:0',
      'carol:0',
      'blazeroom-share:dave:0:screen-share',
    ]);
    expect(store.gridShares(people, [])).toBe(people);
  });
});

describe('minimized shares', () => {
  it('leaves the stage for the grid and keeps downloading and playing', () => {
    const store = newStore();
    const { vm, video, sound } = fakeShare('alice:0:screen-share');
    store.layoutShares(asVms([vm]));
    store.watch(vm.id, 0.5);
    store.setMinimized(vm.id, true);
    expect(store.layoutShares(asVms([vm]))).toEqual([]);
    const people = [{ id: 'alice:0', type: 'user' }];
    expect(store.gridShares(people, asVms([vm])).map((tile) => tile.id)).toEqual([
      'alice:0',
      'blazeroom-share:alice:0:screen-share',
    ]);
    expect(video.isDesired).toBe(true);
    expect(sound.isDesired).toBe(true);
    expect(vm.adjustPlaybackVolume).toHaveBeenLastCalledWith(0.5);
    expect(store.getSnapshot().remotes[0]).toMatchObject({ watching: true, minimized: true });
  });

  it('comes back to the stage when watched again, and forgets it on unwatch', () => {
    const store = newStore();
    const { vm } = fakeShare('a');
    store.layoutShares(asVms([vm]));
    store.watch('a', 1);
    store.setMinimized('a', true);
    store.watch('a', 1);
    expect(store.layoutShares(asVms([vm]))).toEqual([vm]);
    store.setMinimized('a', true);
    store.unwatch('a');
    store.watch('a', 1);
    expect(store.getSnapshot().remotes[0].minimized).toBe(false);
  });

  it('does not minimize a share nobody watches, nor hide the people for one', () => {
    const store = newStore();
    const { vm } = fakeShare('a');
    store.layoutShares(asVms([vm]));
    store.setMinimized('a', true);
    expect(store.getSnapshot().remotes[0].minimized).toBe(false);
    store.watch('a', 1);
    expect(store.peopleHidden()).toBe(true);
    store.setMinimized('a', true);
    expect(store.peopleHidden()).toBe(false);
  });

  it('tells the layout when it changes', () => {
    const store = newStore();
    const { vm } = fakeShare('a');
    store.layoutShares(asVms([vm]));
    store.watch('a', 1);
    const seen: number[] = [];
    store.changes.subscribe((v: number) => seen.push(v));
    store.setMinimized('a', true);
    store.setMinimized('a', true);
    expect(seen.length).toBe(2);
  });
});
