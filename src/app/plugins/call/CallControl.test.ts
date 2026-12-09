import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientWidgetApi } from 'matrix-widget-api';
import { CallControl } from './CallControl';
import { CallControlState } from './CallControlState';
import { ElementMediaStatePayload } from './types';

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

// The call page, reduced to what CallControl touches: audio elements, capture listeners on the
// document, and Element Call's window.controls.
type Listener = (evt: { type: string; target: unknown }) => void;

class FakeAudio {
  nodeName = 'AUDIO';

  muted = false;

  constructor(private doc: FakeDocument) {}

  // What LiveKit's attachToElement does to an element it plays a track on.
  attachTrack() {
    this.muted = false;
    this.doc.fire('volumechange', this);
    this.doc.fire('play', this);
  }
}

class FakeDocument {
  listeners = new Map<string, Set<Listener>>();

  audios: FakeAudio[] = [];

  body = { style: { setProperty: () => undefined } };

  addEventListener(type: string, listener: Listener, capture?: boolean) {
    expect(capture).toBe(true);
    const set = this.listeners.get(type) ?? new Set();
    set.add(listener);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, listener: Listener) {
    this.listeners.get(type)?.delete(listener);
  }

  querySelectorAll(selector: string) {
    return selector === 'audio' ? this.audios : [];
  }

  querySelector() {
    return null;
  }

  addAudio() {
    const audio = new FakeAudio(this);
    this.audios.push(audio);
    return audio;
  }

  fire(type: string, target: unknown) {
    this.listeners.get(type)?.forEach((listener) => listener({ type, target }));
  }

  listening() {
    return [...this.listeners.values()].reduce((n, set) => n + set.size, 0);
  }
}

// Element Call's answer to io.element.device_mute, as in the pinned bundle: it applies each
// field it can, reports its new state to the widget host first, then replies with the state.
// Requests are handled in the order they were sent, each report before its reply.
type Job = { data: ElementMediaStatePayload; resolve: (reply: ElementMediaStatePayload) => void };

class FakeElementCall {
  audio = true;

  video = false;

  hasMic = true;

  // Hold requests back, to answer them later (a busy call page).
  holding = false;

  queue: Job[] = [];

  requests: ElementMediaStatePayload[] = [];

  control!: CallControl;

  handle(data: ElementMediaStatePayload) {
    this.requests.push(data);
    const before = { audio: this.audio, video: this.video };
    if (typeof data.audio_enabled === 'boolean' && this.hasMic) this.audio = data.audio_enabled;
    if (typeof data.video_enabled === 'boolean') this.video = data.video_enabled;
    if (before.audio !== this.audio || before.video !== this.video) this.report();
    return { audio_enabled: this.audio, video_enabled: this.video };
  }

  send(data: ElementMediaStatePayload): Promise<ElementMediaStatePayload> {
    if (!this.holding) return Promise.resolve(this.handle(data));
    return new Promise((resolve) => {
      this.queue.push({ data, resolve });
    });
  }

  report() {
    const data = { audio_enabled: this.audio, video_enabled: this.video };
    this.control.onMediaState({ detail: { data } } as CustomEvent);
  }

  async flush() {
    this.holding = false;
    // eslint-disable-next-line no-restricted-syntax
    for (const { data, resolve } of this.queue.splice(0)) {
      resolve(this.handle(data));
      // eslint-disable-next-line no-await-in-loop
      await flushPromises();
    }
  }

  // Someone toggles the mic inside the call page itself.
  setAudioFromCall(on: boolean) {
    this.audio = on;
    this.report();
  }
}

function setup(state = new CallControlState(true, false, true)) {
  const doc = new FakeDocument();
  const setAudioEnabled = vi.fn();
  const win = { controls: { setAudioEnabled }, document: doc };
  const iframe = { contentDocument: doc, contentWindow: win };
  const ec = new FakeElementCall();
  ec.audio = state.microphone;
  ec.video = state.video;
  const send = vi.fn((_action: string, data: ElementMediaStatePayload) => ec.send(data));
  const call = { transport: { send } } as unknown as ClientWidgetApi;
  const control = new CallControl(state, call, iframe as unknown as HTMLIFrameElement);
  ec.control = control;
  control.startObserving();
  return { control, doc, ec, iframe, send, setAudioEnabled };
}

beforeEach(() => {
  vi.stubGlobal(
    'MutationObserver',
    class {
      observe() {
        return undefined;
      }

      disconnect() {
        return undefined;
      }
    }
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CallControl deafen (sound off)', () => {
  it("switches Element Call's own call audio off and mutes every audio element", () => {
    const { control, doc, setAudioEnabled } = setup();
    const a = doc.addAudio();
    const b = doc.addAudio();

    control.toggleSound();

    expect(control.sound).toBe(false);
    expect(setAudioEnabled).toHaveBeenLastCalledWith(false);
    expect(a.muted).toBe(true);
    expect(b.muted).toBe(true);
  });

  it('keeps a person who joins after the deafen silent (LiveKit unmutes on attach)', () => {
    const { control, doc } = setup();
    control.toggleSound();

    const newcomer = doc.addAudio();
    control.applySound(); // the audio mutation observer, when the element is added
    expect(newcomer.muted).toBe(true);
    newcomer.attachTrack(); // LiveKit attaches the track afterwards and sets muted = false

    expect(newcomer.muted).toBe(true);
  });

  it('keeps a track that comes back after a reconnect silent', () => {
    const { control, doc } = setup();
    const a = doc.addAudio();
    control.toggleSound();

    a.attachTrack();
    expect(a.muted).toBe(true);
    a.muted = false;
    doc.fire('play', a);
    expect(a.muted).toBe(true);
  });

  it('leaves audio alone while not deafened', () => {
    const { doc } = setup();
    const a = doc.addAudio();
    a.attachTrack();
    expect(a.muted).toBe(false);
  });

  it('undeafens: call audio back on and the elements unmuted', () => {
    const { control, doc, setAudioEnabled } = setup();
    const a = doc.addAudio();
    control.toggleSound();
    control.toggleSound();

    expect(control.sound).toBe(true);
    expect(setAudioEnabled).toHaveBeenLastCalledWith(true);
    expect(a.muted).toBe(false);
    a.attachTrack();
    expect(a.muted).toBe(false);
  });

  it('applies a deafen chosen before joining, even when Element Call reports nothing new', async () => {
    const { control, doc, ec, setAudioEnabled } = setup(new CallControlState(false, false, false));
    ec.audio = false; // Element Call already has the mic off: no state report will follow

    await control.applyState();

    expect(setAudioEnabled).toHaveBeenLastCalledWith(false);
    const late = doc.addAudio();
    late.attachTrack();
    expect(late.muted).toBe(true);
  });

  it('applyState resolves when Element Call reports the new state before replying', async () => {
    const { control, setAudioEnabled } = setup(new CallControlState(false, false, false));
    // ec.audio starts true (Element Call's lobby default): the request changes it.
    await expect(control.applyState()).resolves.toBeUndefined();
    expect(control.microphone).toBe(false);
    expect(setAudioEnabled).toHaveBeenLastCalledWith(false);
  });

  it('re-applies the deafen when the call page loads again', () => {
    const { control, iframe, setAudioEnabled } = setup();
    control.toggleSound();
    const reloaded = new FakeDocument();
    const controls = { setAudioEnabled: vi.fn() };
    Object.assign(iframe, {
      contentDocument: reloaded,
      contentWindow: { controls, document: reloaded },
    });

    control.startObserving(); // iframe.onload

    expect(controls.setAudioEnabled).toHaveBeenLastCalledWith(false);
    const a = reloaded.addAudio();
    a.attachTrack();
    expect(a.muted).toBe(true);
    expect(setAudioEnabled).toHaveBeenLastCalledWith(false);
  });

  it('stops listening on dispose', () => {
    const { control, doc } = setup();
    expect(doc.listening()).toBeGreaterThan(0);
    control.dispose();
    expect(doc.listening()).toBe(0);
  });

  it('survives a call page without output controls (older Element Call)', () => {
    const { control, doc, iframe } = setup();
    Object.assign(iframe.contentWindow, {
      controls: {
        setAudioEnabled: () => {
          throw new Error('Output controls are disabled');
        },
      },
    });
    const a = doc.addAudio();
    expect(() => control.toggleSound()).not.toThrow();
    expect(a.muted).toBe(true);
  });
});

describe('CallControl microphone and deafen together', () => {
  it('deafening mutes the mic with a request that touches nothing else', async () => {
    const { control, ec } = setup();
    control.toggleSound();
    await flushPromises();

    expect(ec.requests).toEqual([{ audio_enabled: false }]);
    expect(control.microphone).toBe(false);
    expect(ec.audio).toBe(false);
  });

  it('undeafening turns the mic back on when the deafen had muted it', async () => {
    const { control, ec } = setup();
    control.toggleSound();
    await flushPromises();
    control.toggleSound();
    await flushPromises();

    expect(control.sound).toBe(true);
    expect(control.microphone).toBe(true);
    expect(ec.audio).toBe(true);
  });

  it('undeafening leaves the mic off when it was already off', async () => {
    const { control, ec } = setup(new CallControlState(false, false, true));
    control.toggleSound();
    await flushPromises();
    control.toggleSound();
    await flushPromises();

    expect(control.microphone).toBe(false);
    expect(ec.requests).toEqual([]);
  });

  it('turning the mic on while deafened undeafens', async () => {
    const { control, setAudioEnabled } = setup();
    control.toggleSound();
    await flushPromises();
    await control.toggleMicrophone();

    expect(control.microphone).toBe(true);
    expect(control.sound).toBe(true);
    expect(setAudioEnabled).toHaveBeenLastCalledWith(true);
  });

  it('the mic turned on from inside the call page undeafens too', async () => {
    const { control, ec } = setup();
    control.toggleSound();
    await flushPromises();
    ec.setAudioFromCall(true);

    expect(control.sound).toBe(true);
  });

  it('a manual unmute then mute does not bring the mic back on undeafen', async () => {
    const { control, ec } = setup(new CallControlState(false, false, true));
    await control.toggleMicrophone(); // on
    control.toggleSound(); // deafen: mutes it
    await flushPromises();
    await control.toggleMicrophone(); // on again: undeafens
    await control.toggleMicrophone(); // off by hand
    control.toggleSound(); // deafen
    control.toggleSound(); // undeafen
    await flushPromises();

    expect(control.microphone).toBe(false);
    expect(ec.audio).toBe(false);
  });

  it('a deafen clicked before an unmute is confirmed stays deafened, mic off', async () => {
    const { control, ec } = setup(new CallControlState(false, false, true));
    ec.holding = true;
    const unmute = control.toggleMicrophone();
    control.toggleSound();
    await ec.flush(); // both answered only now, in order

    expect(control.sound).toBe(false);
    expect(control.microphone).toBe(false);
    expect(ec.audio).toBe(false);
    await unmute;
  });

  it('two quick mic clicks cancel out instead of asking for the same thing twice', async () => {
    const { control, ec } = setup(new CallControlState(false, false, true));
    ec.holding = true;
    control.toggleMicrophone();
    control.toggleMicrophone();
    await ec.flush();

    expect(ec.requests).toEqual([{ audio_enabled: true }, { audio_enabled: false }]);
    expect(control.microphone).toBe(false);
  });

  it('a mic click does not undo a camera click Element Call has not confirmed', async () => {
    const { control, ec } = setup(new CallControlState(true, false, true));
    ec.holding = true;
    control.toggleVideo();
    control.toggleMicrophone();
    await ec.flush();

    expect(ec.video).toBe(true);
    expect(ec.audio).toBe(false);
    expect(control.video).toBe(true);
    expect(control.microphone).toBe(false);
  });

  it('shows the mic as off when Element Call cannot turn it on (no device or permission)', async () => {
    const { control, ec } = setup(new CallControlState(false, false, true));
    ec.audio = false;
    ec.hasMic = false;

    await expect(control.toggleMicrophone()).resolves.toBeUndefined();
    expect(control.microphone).toBe(false);
    // The next click asks to turn it on again, not off.
    ec.hasMic = true;
    await control.toggleMicrophone();
    expect(control.microphone).toBe(true);
  });

  it('a pre-join mic preference the call cannot honour is shown as it really is', async () => {
    const { control, ec } = setup(new CallControlState(true, false, true));
    ec.audio = false;
    ec.hasMic = false;
    await control.applyState();
    expect(control.microphone).toBe(false);
  });
});
