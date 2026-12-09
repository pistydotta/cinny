// Runs inside the bundled Element Call page (public/element-call), which is served as-is, so
// this is plain browser JavaScript with no imports.

// How long a share that left the call layout is remembered, so a short reconnect doesn't
// bring back a share the person already closed, or make them pick a volume again.
const FORGET_AFTER_MS = 30_000;

// LiveKit's Track.Source values.
const VIDEO_SOURCE = 'screen_share';
const SOUND_SOURCE = 'screen_share_audio';

// This code runs inside Element Call's layout pipeline, where a throw breaks the layout.
const guarded = (fn) => {
  try {
    fn();
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error('blazeroom screen share:', e);
  }
};

// LiveKit subscribes to every track and adaptiveStream only stops a video that was once
// attached, so a share nobody opened would keep downloading. Dropping the subscription also
// spares the sound a race: a volume of 0 set before the element attaches gets skipped, and the
// share plays at 100%.
const subscribeTo = (participant, source, on) =>
  guarded(() => {
    const publication = participant.getTrackPublication(source);
    if (publication && publication.isDesired !== on) publication.setSubscribed(on);
  });

const sameRemote = (a, b) =>
  a.id === b.id &&
  a.userId === b.userId &&
  a.name === b.name &&
  a.hasSound === b.hasSound &&
  a.watching === b.watching &&
  a.volume === b.volume &&
  a.muted === b.muted &&
  a.decided === b.decided &&
  a.preview === b.preview;

const sameLocal = (a, b) =>
  a === b ||
  (!!a &&
    !!b &&
    a.name === b.name &&
    a.hasSound === b.hasSound &&
    a.soundOn === b.soundOn &&
    a.volume === b.volume &&
    a.videoTrack === b.videoTrack);

const sameSnapshot = (a, b) =>
  a.peopleHidden === b.peopleHidden &&
  a.issue === b.issue &&
  sameLocal(a.local, b.local) &&
  a.remotes.length === b.remotes.length &&
  a.remotes.every((r, i) => sameRemote(r, b.remotes[i]));

// The share state for one call: which screen shares the person is watching, at what volume,
// and what they are sharing themselves. Cinny reads it through getSnapshot/subscribe (React's
// useSyncExternalStore); Element Call's layout pipeline goes through layoutShares and `changes`.
// How often someone not watching a share gets a fresh picture of it.
const PEEK_EVERY_MS = 15_000;
// A picture is small: it only stands for the share on a blurred tile.
const PREVIEW_WIDTH = 320;
const PREVIEW_WAIT_MS = 8_000;

const wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
const timeout = (promise, ms) =>
  Promise.race([promise, wait(ms).then(() => Promise.reject(new Error('timed out')))]);

// One JPEG of a subscribed screen share. The video element is never shown or attached through
// LiveKit, so adaptiveStream leaves the track alone and nothing plays it.
export const grabFrame = async (publication) => {
  const until = Date.now() + PREVIEW_WAIT_MS;
  while (!publication.track?.mediaStreamTrack) {
    if (Date.now() > until) return null;
    // eslint-disable-next-line no-await-in-loop
    await wait(200);
  }
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = new MediaStream([publication.track.mediaStreamTrack]);
  try {
    await timeout(video.play(), PREVIEW_WAIT_MS);
    // The first decoded frame can be the black one before the keyframe; wait for a later one.
    await timeout(
      new Promise((resolve) => {
        if (video.requestVideoFrameCallback) {
          video.requestVideoFrameCallback(() => video.requestVideoFrameCallback(resolve));
        } else setTimeout(resolve, 500);
      }),
      PREVIEW_WAIT_MS
    );
    if (!video.videoWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width = PREVIEW_WIDTH;
    canvas.height = Math.round((PREVIEW_WIDTH * video.videoHeight) / video.videoWidth);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.6);
  } finally {
    video.pause();
    video.srcObject = null;
  }
};

export const createShareStore = ({ grab = grabFrame, peekEveryMs = PEEK_EVERY_MS } = {}) => {
  // id -> { id, userId, vm, unsubs, participant, offPublished, name, hasSound, watching, volume,
  // muted, decided, timer, peeking, preview }
  const entries = new Map();
  const listeners = new Set();
  const observers = new Set();
  let revision = 0;

  // Set while the call shows in Cinny's floating viewer, which only has room for the share.
  let pipHidden = false;
  // Whether the people column beside a watched share is hidden. A share opens without it;
  // the viewer can bring it back.
  let peopleHidden = true;
  const hidingPeople = () => peopleHidden && [...entries.values()].some((e) => e.vm && e.watching);

  let localStream = null;
  let localVideo = null;
  let localAudio = null;
  let localMixer = null;
  let localVolume = 1;
  let localEnded = null;
  // The last thing that went wrong with the person's own share, for Cinny to say once.
  let issue = null;
  let sawLocalVm = false;

  let snapshot = { local: null, remotes: [], peopleHidden: false, issue: null };
  let batching = false;

  const build = () => ({
    peopleHidden: hidingPeople(),
    issue,
    local: localVideo
      ? {
          name: localVideo.label,
          hasSound: !!localAudio,
          soundOn: !!localAudio && localAudio.enabled,
          volume: localMixer ? localVolume : undefined,
          videoTrack: localVideo,
        }
      : null,
    remotes: [...entries.values()]
      .filter((e) => e.vm)
      .map((e) => ({
        id: e.id,
        userId: e.userId,
        name: e.name,
        hasSound: e.hasSound,
        watching: e.watching,
        volume: e.volume,
        muted: e.muted,
        decided: e.decided,
        preview: e.preview,
      })),
  });

  // Swaps in a new snapshot object, and tells the listeners, only if something differs.
  const refresh = () => {
    if (batching) return;
    const next = build();
    if (sameSnapshot(snapshot, next)) return;
    snapshot = next;
    [...listeners].forEach((listener) => listener());
  };

  const applyVolume = (e) => {
    if (!e.vm) return;
    e.vm.adjustPlaybackVolume(e.watching && !e.muted ? e.volume : 0);
    e.vm.commitPlaybackVolume();
  };

  // Not at volume 0 either: LiveKit's attach skips a volume of 0, so the element would play at 1.
  const wantsSound = (e) => e.watching && !e.muted && e.volume > 0;

  const applySubscriptions = (e) => {
    if (!e.vm || !e.participant) return;
    subscribeTo(e.participant, VIDEO_SOURCE, e.watching || !!e.peeking);
    subscribeTo(e.participant, SOUND_SOURCE, wantsSound(e));
    // A sound silenced on arrival (guardParticipant) may still be the one that plays now.
    if (wantsSound(e))
      guarded(() => {
        const track = e.participant.getTrackPublication(SOUND_SOURCE)?.track?.mediaStreamTrack;
        if (track) track.enabled = true;
      });
  };

  // LiveKit subscribes to every new track by itself, and the rules above only drop a share's sound
  // once Element Call has made the share's view model. Until then a share nobody opened played at
  // full volume: a moment when it starts, longer for someone joining a call that already has it.
  // Every remote person is guarded as soon as the call sees them, so share sound nobody asked for
  // is silenced the moment it arrives. A share's id starts with its sharer's LiveKit identity.
  const guardedParticipants = new WeakSet();
  const soundWanted = (participant) =>
    [...entries.values()].some(
      (e) =>
        (e.participant === participant ||
          (!!participant.identity && e.id.startsWith(`${participant.identity}:`))) &&
        wantsSound(e)
    );
  const silenceUnwanted = (participant, track, publication) =>
    guarded(() => {
      if (publication?.source !== SOUND_SOURCE || soundWanted(participant)) return;
      const media = track?.mediaStreamTrack;
      if (media) media.enabled = false;
      if (publication.isDesired) publication.setSubscribed(false);
    });
  const guardParticipant = (participant) =>
    guarded(() => {
      if (!participant || guardedParticipants.has(participant)) return;
      guardedParticipants.add(participant);
      participant.on('trackSubscribed', (track, publication) =>
        silenceUnwanted(participant, track, publication)
      );
      const publication = participant.getTrackPublication(SOUND_SOURCE);
      if (publication?.track) silenceUnwanted(participant, publication.track, publication);
    });

  // A share nobody is watching downloads nothing, so its tile gets a picture by subscribing for
  // a moment: one frame, then the subscription goes again. Never emits on changes: the layout
  // doesn't depend on the picture, and this can run from inside the layout pipeline.
  const peek = async (e) => {
    if (!grab || e.peeking || e.watching || !e.vm || !e.participant) return;
    const publication = e.participant.getTrackPublication(VIDEO_SOURCE);
    if (!publication) return;
    e.peeking = true;
    applySubscriptions(e);
    let preview = null;
    try {
      preview = await grab(publication);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('blazeroom screen share preview:', err);
    }
    e.peeking = false;
    applySubscriptions(e);
    if (preview && entries.get(e.id) === e) {
      e.preview = preview;
      refresh();
    }
  };
  if (grab && peekEveryMs > 0) setInterval(() => entries.forEach((e) => peek(e)), peekEveryMs);

  const unbindParticipant = (e) => {
    e.offPublished?.();
    e.offPublished = null;
    e.participant = null;
  };

  // The sound can be published after the view model appears, when layoutShares won't run again.
  const bindParticipant = (e, participant) => {
    if (e.participant !== participant) {
      unbindParticipant(e);
      if (participant) {
        guardParticipant(participant);
        e.participant = participant;
        const onPublished = () => {
          applySubscriptions(e);
          if (!e.preview) peek(e);
        };
        guarded(() => {
          participant.on('trackPublished', onPublished);
          e.offPublished = () => guarded(() => participant.off('trackPublished', onPublished));
        });
      }
    }
    applySubscriptions(e);
    if (!e.preview) peek(e);
  };

  const release = (e) => {
    e.unsubs.forEach((u) => u.unsubscribe());
    e.unsubs = [];
    unbindParticipant(e);
    e.vm = null;
  };

  const attach = (e, vm) => {
    e.vm = vm;
    e.userId = vm.userId;
    e.unsubs = [
      vm.displayName$.subscribe((name) => {
        e.name = name;
        refresh();
      }),
    ];
    if (vm.audioEnabled$) {
      e.unsubs.push(
        vm.audioEnabled$.subscribe((on) => {
          e.hasSound = !!on;
          refresh();
        })
      );
    }
    // After the volume: a track subscribed from here attaches at the volume already set.
    applyVolume(e);
    if (vm.video$) {
      e.unsubs.push(vm.video$.subscribe((ref) => bindParticipant(e, ref?.participant ?? null)));
    }
  };

  const clearLocal = () => {
    localMixer?.dispose();
    localMixer = null;
    localVolume = 1;
    if (localVideo && localEnded) localVideo.removeEventListener('ended', localEnded);
    localStream = null;
    localVideo = null;
    localAudio = null;
    localEnded = null;
    sawLocalVm = false;
  };

  const layoutShares = (vms) => {
    batching = true;
    try {
      const present = new Set();
      let localVm = false;
      vms.forEach((vm) => {
        if (vm.local) {
          localVm = true;
          return;
        }
        present.add(vm.id);
        let e = entries.get(vm.id);
        if (!e) {
          e = {
            id: vm.id,
            userId: vm.userId,
            vm: null,
            unsubs: [],
            participant: null,
            offPublished: null,
            name: '',
            hasSound: false,
            watching: false,
            volume: 1,
            muted: false,
            decided: false,
            timer: null,
          };
          entries.set(vm.id, e);
        }
        clearTimeout(e.timer);
        e.timer = null;
        if (e.vm !== vm) {
          release(e);
          attach(e, vm);
        }
      });

      entries.forEach((e, id) => {
        if (present.has(id) || e.timer) return;
        release(e);
        // eslint-disable-next-line no-param-reassign
        e.timer = setTimeout(() => {
          entries.delete(id);
          refresh();
        }, FORGET_AFTER_MS);
      });

      if (localVm) sawLocalVm = true;
      // The view model also goes away for a moment in a reconnect, with the share still live.
      else if (sawLocalVm && localVideo?.readyState === 'ended') clearLocal();

      return vms.filter((vm) => !vm.local && entries.get(vm.id)?.watching);
    } finally {
      batching = false;
      refresh();
    }
  };

  // The people's grid with a stand-in tile for each share not watched yet, right after its
  // sharer's own tile (a share's id starts with its sharer's). The stand-ins are kept per view
  // model, so the grid sees the same object each time and keeps the tile where it is.
  const standIns = new WeakMap();
  const standIn = (vm) => {
    let tile = standIns.get(vm);
    if (!tile) {
      tile = {
        id: `blazeroom-share:${vm.id}`,
        type: 'blazeroom share',
        local: false,
        shareId: vm.id,
        userId: vm.userId,
        displayName$: vm.displayName$,
        mxcAvatarUrl$: vm.mxcAvatarUrl$ ?? vm.displayName$,
      };
      standIns.set(vm, tile);
    }
    return tile;
  };
  const gridShares = (people, shares) => {
    const waiting = shares.filter((vm) => !vm.local && !entries.get(vm.id)?.watching);
    if (waiting.length === 0) return people;
    const grid = [...people];
    waiting.forEach((vm) => {
      let at = grid.length;
      grid.forEach((tile, i) => {
        if (tile.type === 'user' && vm.id.startsWith(`${tile.id}:`)) at = i + 1;
      });
      grid.splice(at, 0, standIn(vm));
    });
    return grid;
  };

  const update = (id, change) => {
    const e = entries.get(id);
    if (!e) return;
    change(e);
    applyVolume(e);
    applySubscriptions(e);
    refresh();
  };

  // What Element Call's layout pipeline combines with the view models, so it runs layoutShares
  // again when a share is watched or unwatched. It must never emit from layoutShares itself:
  // that feeds the same pipeline. RxJS can't find Symbol.observable in a browser, so it looks
  // up the string key '@@observable' instead; it emits once on subscribe because combineLatest
  // stays silent until every source has.
  const changes = {
    subscribe: (observer) => {
      const next = typeof observer === 'function' ? observer : (v) => observer.next?.(v);
      observers.add(next);
      next(revision);
      return { unsubscribe: () => observers.delete(next) };
    },
    '@@observable': () => changes,
  };
  if (Symbol.observable) changes[Symbol.observable] = () => changes;

  const emitChange = () => {
    revision += 1;
    [...observers].forEach((next) => next(revision));
  };

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    changes,
    layoutShares,
    guardParticipant,
    gridShares: (people, shares) => {
      try {
        return gridShares(people, shares);
      } catch (e) {
        // eslint-disable-next-line no-console
        console.error('blazeroom screen share:', e);
        return people;
      }
    },

    // Hiding the people also hides the sharer's small picture over the share. It only counts
    // while a share is watched: with nothing to watch the people are all there is.
    pipHidden: () => pipHidden || hidingPeople(),
    peopleHidden: hidingPeople,
    setPeopleHidden: (hidden) => {
      if (peopleHidden === hidden) return;
      peopleHidden = hidden;
      emitChange();
      refresh();
    },
    setPipHidden: (hidden) => {
      if (pipHidden === hidden) return;
      pipHidden = hidden;
      emitChange();
    },

    watch: (id, volume) => {
      update(id, (e) => {
        e.watching = true;
        e.volume = volume;
      });
      if (entries.has(id)) emitChange();
    },
    unwatch: (id) => {
      update(id, (e) => {
        e.watching = false;
      });
      if (entries.has(id)) emitChange();
    },
    setVolume: (id, volume) =>
      update(id, (e) => {
        e.volume = volume;
      }),
    setMuted: (id, muted) =>
      update(id, (e) => {
        e.muted = muted;
      }),
    markDecided: (id) =>
      update(id, (e) => {
        e.decided = true;
      }),

    setLocalStream: (stream, mixer) => {
      clearLocal();
      localMixer = mixer ?? null;
      localStream = stream;
      [localVideo] = stream.getVideoTracks();
      [localAudio] = stream.getAudioTracks();
      if (localVideo) {
        const video = localVideo;
        localEnded = () => {
          if (localVideo !== video) return;
          clearLocal();
          refresh();
        };
        video.addEventListener('ended', localEnded);
      }
      refresh();
    },
    setLocalSound: (on) => {
      if (!localStream || !localAudio) return;
      localAudio.enabled = on;
      refresh();
    },
    // A new object each time, so the same problem twice is said twice.
    reportShareIssue: (kind) => {
      issue = { kind };
      refresh();
    },
    setLocalVolume: (value) => {
      if (!localMixer || !Number.isFinite(value)) return;
      localVolume = Math.max(0, Math.min(1, value));
      localMixer.setVolume(localVolume);
      refresh();
    },
  };
};

// Only the captured system/tab audio passes through this graph, never the microphone.
// No connection to context.destination: the sharer must not hear an echo locally.
export async function createCaptureVolume(stream, Context = globalThis.AudioContext) {
  const [audio] = stream.getAudioTracks();
  if (!audio || !Context) return undefined;
  let context;
  try {
    context = new Context();
    let resumeTimer;
    try {
      await Promise.race([
        context.resume(),
        new Promise((resolve, reject) => {
          resumeTimer = setTimeout(() => reject(new Error('Audio context suspended')), 1000);
        }),
      ]);
    } finally {
      clearTimeout(resumeTimer);
    }
    const source = context.createMediaStreamSource(new MediaStream([audio]));
    const gain = context.createGain();
    const destination = context.createMediaStreamDestination();
    source.connect(gain);
    gain.connect(destination);
    const [output] = destination.stream.getAudioTracks();
    if (!output) throw new Error('No captured audio output');
    stream.removeTrack(audio);
    stream.addTrack(output);
    return {
      setVolume: (value) => gain.gain.setValueAtTime(value, context.currentTime),
      dispose: () => {
        source.disconnect();
        gain.disconnect();
        audio.stop();
        output.stop();
        context.close().catch(() => undefined);
      },
    };
  } catch {
    context?.close().catch(() => undefined);
    return undefined;
  }
}

// From this version on, the Windows app answers a request without sound, right after a failed one,
// with the source already picked (desktop/main.js). Older versions open their picker again.
const RETRY_APP_VERSION = [0, 2, 3];

// How a share whose PC sound can't start is asked for again: 'same' source by the app itself,
// picked 'again' in an older app's picker, or null outside the Windows app (a browser's own picker
// would open again with no word on why).
export const soundRetryFor = (userAgent) => {
  const match = / Blazeroom\/(\d+)\.(\d+)\.(\d+)/.exec(userAgent ?? '');
  if (!match || !userAgent.includes('Electron/')) return null;
  const version = match.slice(1).map(Number);
  const at = version.findIndex((n, i) => n !== RETRY_APP_VERSION[i]);
  return at === -1 || version[at] > RETRY_APP_VERSION[at] ? 'same' : 'again';
};

// Replaces mediaDevices.getDisplayMedia so the store learns about the person's own share. The
// Video stays untouched; optional audio gain is applied before publication. Picker errors propagate.
// With retryWithoutSound, a share whose PC sound can't start is asked for again without it, so it
// goes live with "No sound" instead of failing. NotAllowedError is a cancel or a refusal: it isn't
// retried, and nothing is said about it. Any other failure used to vanish into Element Call's log,
// so the button did nothing; the store now reports it (reportShareIssue) for Cinny to say.
export const wrapGetDisplayMedia = (mediaDevices, store, { retryWithoutSound = null } = {}) => {
  const getDisplayMedia = mediaDevices.getDisplayMedia.bind(mediaDevices);
  const retry = retryWithoutSound === true ? 'same' : retryWithoutSound;
  const report = (kind) => guarded(() => store.reportShareIssue?.(kind));
  const capture = async (constraints) => {
    try {
      return await getDisplayMedia(constraints);
    } catch (e) {
      if (e?.name === 'NotAllowedError') throw e;
      if (!retry || !constraints?.audio) {
        report('failed');
        throw e;
      }
      report(retry === 'again' ? 'pick-again' : 'no-sound');
      try {
        return await getDisplayMedia({ ...constraints, audio: false });
      } catch (again) {
        if (again?.name !== 'NotAllowedError') report('failed');
        throw again;
      }
    }
  };
  // eslint-disable-next-line no-param-reassign
  mediaDevices.getDisplayMedia = async (constraints) => {
    const stream = await capture(constraints);
    const mixer = await createCaptureVolume(stream);
    store.setLocalStream(stream, mixer);
    return stream;
  };
};
