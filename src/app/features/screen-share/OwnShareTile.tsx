import React, { useEffect, useRef } from 'react';
import { Icon, Icons, Text } from 'folds';
import type { LocalShare, ShareStore } from '../../../element-call/shareState';
import { tr } from '../translation/tr';
import { readableShareLabel } from './shareLabel';
import * as css from './styles.css';

type Box = { top: number; left: number; width: number; height: number };

// Below this width the controls take the whole foot of the tile and the name goes.
const NAME_MIN_WIDTH = 420;
// One notch of the mouse wheel over the volume.
const STEP = 0.05;

type OwnShareProps = {
  local: LocalShare;
  store: ShareStore;
  onStop: () => void;
};

// The PC sound and Stop. The volume is the widest control, with its number beside it and the
// mouse wheel over it, since it's the one people reach for while sharing a game or a video.
function OwnShareControls({ local, store, onStop }: OwnShareProps) {
  const { volume } = local;
  const percent = local.soundOn && volume !== undefined ? Math.round(volume * 100) : 0;
  // Moving the volume while the sound is off turns it back on: that's what the person wants.
  const setVolume = (value: number) => {
    store.setLocalVolume(Math.max(0, Math.min(1, value)));
    if (!local.soundOn) store.setLocalSound(true);
  };
  const soundLabel = local.soundOn
    ? tr('screen_share.pc_sound_on', 'PC sound: on')
    : tr('screen_share.pc_sound_off', 'PC sound: off');

  return (
    <>
      {local.hasSound ? (
        <div
          className={css.OwnTileVolume}
          onWheel={(e) => volume !== undefined && setVolume(volume + (e.deltaY < 0 ? STEP : -STEP))}
        >
          <button
            type="button"
            className={css.OwnTileButton({ on: local.soundOn, bare: true })}
            aria-pressed={local.soundOn}
            aria-label={soundLabel}
            title={soundLabel}
            onClick={() => store.setLocalSound(!local.soundOn)}
          >
            <Icon size="100" src={local.soundOn ? Icons.VolumeHigh : Icons.VolumeMute} />
          </button>
          {volume !== undefined && (
            <>
              <input
                className={css.OwnTileSlider}
                style={{ '--own-volume': `${percent}%` } as React.CSSProperties}
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={local.soundOn ? volume : 0}
                aria-label={tr('screen_share.pc_volume', 'Shared PC volume')}
                aria-valuetext={`${percent}%`}
                onChange={(e) => setVolume(Number(e.target.value))}
              />
              <span className={css.OwnTileVolumeValue}>{percent}%</span>
            </>
          )}
        </div>
      ) : (
        <span
          className={css.OwnTileButton({ dim: true })}
          role="img"
          aria-label={tr('screen_share.no_sound', 'No sound')}
          title={tr('screen_share.no_sound', 'No sound')}
        >
          <Icon size="100" src={Icons.VolumeMute} />
        </span>
      )}
      <button type="button" className={css.OwnTileStop} onClick={onStop}>
        <Text as="span" size="B300">
          {tr('screen_share.stop', 'Stop')}
        </Text>
      </button>
    </>
  );
}

function LiveMark() {
  return (
    <span className={css.LiveBadge}>
      <span className={css.LiveBadgeDot} />
      <Text as="span" size="L400">
        {tr('screen_share.badge', 'Live')}
      </Text>
    </span>
  );
}

// What the person sharing sees: their own share as a tile in the call's grid, right after their
// camera, with what is captured and its controls. It replaced a bar under the stage.
export function OwnShareTile({ box, ...props }: OwnShareProps & { box: Box }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const track = props.local.videoTrack;

  // The track comes from the call iframe, but a MediaStream built here plays it fine.
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !track) return undefined;
    video.srcObject = new MediaStream([track]);
    return () => {
      video.srcObject = null;
    };
  }, [track]);

  const wide = box.width >= NAME_MIN_WIDTH;

  return (
    <div
      className={css.OwnTile}
      style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
    >
      <video ref={videoRef} className={css.OwnTileVideo} autoPlay playsInline muted />
      <LiveMark />
      <span className={css.LiveTileFoot} />
      {wide && (
        <span className={css.OwnTileName} title={readableShareLabel(props.local.name)}>
          <Icon size="100" src={Icons.ScreenShare} />
          <Text as="span" size="T300" truncate>
            {tr('screen_share.your_screen', 'Your screen')}
          </Text>
        </span>
      )}
      <div className={css.OwnTileControls} style={wide ? undefined : { left: 12 }}>
        <OwnShareControls {...props} />
      </div>
    </div>
  );
}

// The same controls when the call shows no grid to put the tile in: alone in the call, a short
// window (Element Call's "flat" layout) or a share being watched. One dark strip in the call's
// top left corner.
export function OwnShareStrip(props: OwnShareProps) {
  return (
    <div className={css.OwnStrip}>
      <LiveMark />
      <OwnShareControls {...props} />
    </div>
  );
}
