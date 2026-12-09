import { ClientWidgetApi } from 'matrix-widget-api';
import EventEmitter from 'events';
import { CallControlState } from './CallControlState';
import { ElementMediaStateDetail, ElementMediaStatePayload, ElementWidgetActions } from './types';
import { addsAudio } from '../../../element-call/addsAudio';
import type { ShareStore } from '../../../element-call/shareState';

export enum CallControlEvent {
  StateUpdate = 'state_update',
}

// Element Call's output switch for native apps (window.controls in the call page).
type CallWindow = { controls?: { setAudioEnabled?: (enabled: boolean) => void } };

const AUDIO_EVENTS = ['volumechange', 'play'] as const;

export class CallControl extends EventEmitter implements CallControlState {
  private state: CallControlState;

  private call: ClientWidgetApi;

  public readonly iframe: HTMLIFrameElement;

  private bodyMutationObserver: MutationObserver;

  private controlMutationObserver: MutationObserver;

  private audioMutationObserver: MutationObserver;

  private mediaStatePromiseResolver: undefined | (() => void);

  // The microphone state last asked of Element Call and not confirmed yet: a second click before
  // the answer flips this, not the state still shown.
  private requestedMicrophone: boolean | undefined;

  // Deafening muted the microphone, so undeafening turns it back on (as on Discord).
  private micMutedByDeafen = false;

  private mediaRequests = 0;

  private audioDocument: Document | undefined;

  // LiveKit unmutes an audio element whenever it attaches a track to it (attachToElement sets
  // muted from the stream), which happens after the element is added: someone joining, a track
  // coming back after a reconnect. While deafened, any audio element that unmutes or starts
  // playing is muted again right there.
  private keepDeafened = (evt: Event) => {
    if (this.sound) return;
    const el = evt.target as HTMLMediaElement | null;
    // nodeName and not instanceof: the element comes from the call iframe, another realm.
    if (el?.nodeName === 'AUDIO' && !el.muted) el.muted = true;
  };

  private get document(): Document | undefined {
    return this.iframe.contentDocument ?? this.iframe.contentWindow?.document;
  }

  // Set by blazeroom-screenshare.js inside the call page, which shares our origin.
  public get shares(): ShareStore | undefined {
    return (this.iframe.contentWindow as { blazeroomShares?: ShareStore } | null)?.blazeroomShares;
  }

  private get screenshareButton(): HTMLElement | undefined {
    const screenshareBtn = this.document?.querySelector(
      '[data-testid="incall_screenshare"]'
    ) as HTMLElement | null;

    return screenshareBtn ?? undefined;
  }

  private get leaveButton(): Element | undefined {
    const leaveBtn = this.document?.querySelector('[data-testid="incall_leave"]');

    return leaveBtn ?? undefined;
  }

  private get settingsButton(): HTMLElement | undefined {
    const settingsButtonLeft = this.document?.querySelector(
      '[data-testid="settings-bottom-left"]'
    ) as HTMLButtonElement | undefined;
    const settingsButtonCenter = this.document?.querySelector(
      '[data-testid="settings-bottom-center"]'
    ) as HTMLButtonElement | undefined;

    return settingsButtonLeft ?? settingsButtonCenter ?? undefined;
  }

  private get reactionsButton(): HTMLElement | undefined {
    const reactionsButton = this.leaveButton?.previousElementSibling as HTMLElement | null;

    return reactionsButton ?? undefined;
  }

  private get spotlightButton(): HTMLInputElement | undefined {
    const spotlightButton = this.document?.querySelector(
      'input[value="spotlight"]'
    ) as HTMLInputElement | null;

    return spotlightButton ?? undefined;
  }

  private get gridButton(): HTMLInputElement | undefined {
    const gridButton = this.document?.querySelector(
      'input[value="grid"]'
    ) as HTMLInputElement | null;

    return gridButton ?? undefined;
  }

  constructor(state: CallControlState, call: ClientWidgetApi, iframe: HTMLIFrameElement) {
    super();

    this.state = state;
    this.call = call;
    this.iframe = iframe;

    this.bodyMutationObserver = new MutationObserver(this.onBodyMutation.bind(this));
    this.controlMutationObserver = new MutationObserver(this.onControlMutation.bind(this));
    // A share's audio element is created when it's watched, and must start deafened too.
    this.audioMutationObserver = new MutationObserver((records) => {
      if (addsAudio(records)) this.applySound();
    });
  }

  public getState(): CallControlState {
    return this.state;
  }

  public get microphone(): boolean {
    return this.state.microphone;
  }

  public get video(): boolean {
    return this.state.video;
  }

  public get sound(): boolean {
    return this.state.sound;
  }

  public get screenshare(): boolean {
    return this.state.screenshare;
  }

  public get spotlight(): boolean {
    return this.state.spotlight;
  }

  public async applyState() {
    // Sound first: the media state's promise may wait for an answer that never changes anything.
    this.setSound(this.sound);
    this.emitStateUpdate();
    await this.setMediaState({
      audio_enabled: this.microphone,
      video_enabled: this.video,
    });
  }

  public startObserving() {
    const doc = this.document;
    if (!doc) return;
    this.listenToAudio(doc);
    // A call page that loaded again starts with its sound on.
    this.applySound();
    if (!doc.body) return;

    this.bodyMutationObserver.observe(doc.body, {
      childList: true,
      subtree: false, // only direct children of body
    });
    this.audioMutationObserver.disconnect();
    this.audioMutationObserver.observe(doc.body, { childList: true, subtree: true });
    this.onBodyMutation();
  }

  private listenToAudio(doc: Document | undefined) {
    if (this.audioDocument === doc) return;
    AUDIO_EVENTS.forEach((type) => {
      this.audioDocument?.removeEventListener(type, this.keepDeafened, true);
      // These events don't bubble: capture sees every element's.
      doc?.addEventListener(type, this.keepDeafened, true);
    });
    this.audioDocument = doc;
  }

  private onBodyMutation() {
    if (!this.document) return;

    this.document.body.style.setProperty('background', 'none', 'important');

    const controls = this.leaveButton?.parentElement?.parentElement;
    if (controls) {
      controls.style.setProperty('position', 'absolute');
      controls.style.setProperty('visibility', 'hidden');
    }

    this.observeControls();
  }

  private observeControls() {
    this.controlMutationObserver.disconnect();

    const screenshareBtn = this.screenshareButton;
    if (screenshareBtn) {
      this.controlMutationObserver.observe(screenshareBtn, {
        attributes: true,
        attributeFilter: ['data-kind'],
      });
    }
    const spotlightBtn = this.spotlightButton;
    if (spotlightBtn) {
      this.controlMutationObserver.observe(spotlightBtn, {
        attributes: true,
      });
    }

    this.onControlMutation();
  }

  public applySound() {
    this.setSound(this.sound);
  }

  private settleMediaState() {
    const resolve = this.mediaStatePromiseResolver;
    this.mediaStatePromiseResolver = undefined;
    resolve?.();
  }

  // Resolves once Element Call reports the new state, or answers that nothing will change.
  private async setMediaState(state: ElementMediaStatePayload): Promise<void> {
    // Element Call sends its new state before it answers the request, so the promise must be
    // waiting before the request goes out.
    this.settleMediaState();
    this.mediaRequests += 1;
    const request = this.mediaRequests;
    const settled = new Promise<void>((resolve) => {
      this.mediaStatePromiseResolver = resolve;
    });
    if (state.audio_enabled !== undefined) this.requestedMicrophone = state.audio_enabled;

    let applied: ElementMediaStatePayload | undefined;
    try {
      applied = (await this.call.transport.send(ElementWidgetActions.DeviceMute, state)) as
        | ElementMediaStatePayload
        | undefined;
    } catch (e) {
      if (this.requestedMicrophone === state.audio_enabled) this.requestedMicrophone = undefined;
      this.settleMediaState();
      throw e;
    }

    // The answer is the state Element Call applied. A device it can't switch (none, or no
    // permission) keeps its value and no new state follows, so show what it has.
    const refused =
      (state.audio_enabled !== undefined &&
        typeof applied?.audio_enabled === 'boolean' &&
        applied.audio_enabled !== state.audio_enabled) ||
      (state.video_enabled !== undefined &&
        typeof applied?.video_enabled === 'boolean' &&
        applied.video_enabled !== state.video_enabled);
    // Already in that state (or the new state arrived first): no further report will come.
    const done =
      (state.audio_enabled === undefined || state.audio_enabled === this.microphone) &&
      (state.video_enabled === undefined || state.video_enabled === this.video);
    if (refused || done) {
      // A later request is still on its way: what it asked for is what counts.
      const latest = request === this.mediaRequests;
      if (latest && this.requestedMicrophone === state.audio_enabled)
        this.requestedMicrophone = undefined;
      if (refused && applied) this.updateMedia(applied);
      if (latest) this.settleMediaState();
    }
    return settled;
  }

  private setSound(sound: boolean): void {
    try {
      // Element Call's own switch for all call audio: its renderer disables every remote audio
      // track, so a deafened person receives none (the elements below can't be trusted alone,
      // see keepDeafened), and the call's sound effects go quiet too.
      (this.iframe.contentWindow as CallWindow | null)?.controls?.setAudioEnabled?.(sound);
    } catch {
      // The call page hasn't loaded yet: startObserving applies it on load.
    }
    this.listenToAudio(this.document);
    this.document?.querySelectorAll('audio').forEach((el) => {
      // eslint-disable-next-line no-param-reassign
      el.muted = !sound;
    });
  }

  private updateMedia(data: ElementMediaStatePayload) {
    this.state = new CallControlState(
      data.audio_enabled ?? this.microphone,
      data.video_enabled ?? this.video,
      this.sound,
      this.screenshare,
      this.spotlight
    );
    this.emitStateUpdate();
  }

  public onMediaState(evt: CustomEvent<ElementMediaStateDetail>) {
    const { data } = evt.detail;
    if (!data) return;

    const microphone = data.audio_enabled ?? this.microphone;
    // The microphone coming on while deafened undeafens, unless the last thing asked of it was
    // to go off: an unmute answered after a deafen click must not undo the deafen.
    const undeafen = microphone && !this.sound && this.requestedMicrophone !== false;
    if (this.requestedMicrophone === microphone) this.requestedMicrophone = undefined;

    if (undeafen) {
      this.micMutedByDeafen = false;
      this.setSound(true);
      this.state = new CallControlState(
        this.microphone,
        this.video,
        true,
        this.screenshare,
        this.spotlight
      );
    }
    this.updateMedia(data);
    this.settleMediaState();
  }

  private onControlMutation() {
    const screenshare: boolean = this.screenshareButton?.getAttribute('data-kind') === 'primary';
    const spotlight: boolean = this.spotlightButton?.checked ?? false;

    this.state = new CallControlState(
      this.microphone,
      this.video,
      this.sound,
      screenshare,
      spotlight
    );
    this.emitStateUpdate();
  }

  // What the microphone will be once the last request lands.
  private get microphoneWanted(): boolean {
    return this.requestedMicrophone ?? this.microphone;
  }

  // Each request names only what it changes: sending the other one too would undo a click on it
  // that Element Call hasn't confirmed yet.
  public toggleMicrophone() {
    this.micMutedByDeafen = false;
    return this.setMediaState({ audio_enabled: !this.microphoneWanted });
  }

  public toggleVideo() {
    return this.setMediaState({ video_enabled: !this.video });
  }

  public toggleSound() {
    const sound = !this.sound;
    const microphone = this.microphoneWanted;

    this.setSound(sound);
    this.state = new CallControlState(
      this.microphone,
      this.video,
      sound,
      this.screenshare,
      this.spotlight
    );
    this.emitStateUpdate();

    if (!sound && microphone) {
      this.micMutedByDeafen = true;
      this.setMediaState({ audio_enabled: false }).catch(() => undefined);
    } else if (sound && this.micMutedByDeafen) {
      this.micMutedByDeafen = false;
      if (!microphone) this.setMediaState({ audio_enabled: true }).catch(() => undefined);
    }
  }

  public toggleScreenshare() {
    this.screenshareButton?.click();
  }

  public toggleSpotlight() {
    if (this.spotlight) {
      this.gridButton?.click();
      return;
    }
    this.spotlightButton?.click();
  }

  public toggleReactions() {
    this.reactionsButton?.click();
  }

  public toggleSettings() {
    this.settingsButton?.click();
  }

  public dispose() {
    this.bodyMutationObserver.disconnect();
    this.controlMutationObserver.disconnect();
    this.audioMutationObserver.disconnect();
    this.listenToAudio(undefined);
    this.settleMediaState();
  }

  private emitStateUpdate() {
    this.emit(CallControlEvent.StateUpdate);
  }
}
