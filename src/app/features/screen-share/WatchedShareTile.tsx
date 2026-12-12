import React, { useEffect, useRef } from 'react';
import { Icon, Icons, Text } from 'folds';
import type { RemoteShare, ShareStore } from '../../../element-call/shareState';
import { tr } from '../translation/tr';
import { ENTER_FULL, Glyph } from './Glyph';
import * as css from './styles.css';

type Box = { top: number; left: number; width: number; height: number };

// Narrower than these, the name goes, then the buttons keep only their icons.
const NAME_MIN_WIDTH = 360;
const WORDS_MIN_WIDTH = 280;
// How often the picture's track is looked up: it arrives a moment after the share is minimized
// and changes if the sharer's connection does.
const TRACK_POLL_MS = 500;

// A share the person is watching but sent back to the grid ("Back to the cards"): it keeps
// playing live, with its sound, on its tile among the people and the other shares. Clicking it
// puts it back on the stage; Stop ends watching it.
export function WatchedShareTile({
  box,
  share,
  store,
}: {
  box: Box;
  share: RemoteShare;
  store: ShareStore;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  // The track lives in the call iframe, but a MediaStream built here plays it fine.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    let shown: MediaStreamTrack | null = null;
    const show = () => {
      const track = store.videoTrackOf(share.id);
      if (track === shown) return;
      shown = track;
      video.srcObject = track ? new MediaStream([track]) : null;
    };
    show();
    const timer = window.setInterval(show, TRACK_POLL_MS);
    return () => {
      window.clearInterval(timer);
      video.srcObject = null;
    };
  }, [store, share.id]);

  const expand = () => store.setMinimized(share.id, false);
  const words = box.width >= WORDS_MIN_WIDTH;
  const expandLabel = tr('screen_share.expand', 'Expand');
  const stopLabel = tr('screen_share.stop_watching', 'Stop watching');
  const soundLabel = share.muted
    ? tr('screen_share.unmute', 'Unmute share')
    : tr('screen_share.mute', 'Mute share');

  return (
    // The whole tile expands it, like the unwatched tiles' Watch; its buttons are the keyboard way.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      className={css.WatchedTile}
      style={{ top: box.top, left: box.left, width: box.width, height: box.height }}
      onClick={expand}
    >
      <video ref={videoRef} className={css.OwnTileVideo} autoPlay playsInline muted />
      <span className={css.LiveBadge}>
        <span className={css.LiveBadgeDot} />
        <Text as="span" size="L400">
          {tr('screen_share.badge', 'Live')}
        </Text>
      </span>
      <span className={css.LiveTileFoot} />
      {box.width >= NAME_MIN_WIDTH && (
        <span className={css.OwnTileName}>
          <Icon size="100" src={Icons.ScreenShare} />
          <Text as="span" size="T300" truncate>
            {share.name}
          </Text>
        </span>
      )}
      <div
        className={css.OwnTileControls}
        style={box.width >= NAME_MIN_WIDTH ? undefined : { left: 12 }}
      >
        {share.hasSound && (
          <button
            type="button"
            className={css.OwnTileButton({ on: !share.muted })}
            aria-pressed={!share.muted}
            aria-label={soundLabel}
            title={soundLabel}
            onClick={(e) => {
              e.stopPropagation();
              store.setMuted(share.id, !share.muted);
            }}
          >
            <Icon size="100" src={share.muted ? Icons.VolumeMute : Icons.VolumeHigh} />
          </button>
        )}
        <button
          type="button"
          className={css.WatchedTileButton}
          aria-label={stopLabel}
          title={stopLabel}
          onClick={(e) => {
            e.stopPropagation();
            store.unwatch(share.id);
          }}
        >
          <Icon size="100" src={Icons.EyeBlind} />
          {words && (
            <Text as="span" size="B300">
              {tr('screen_share.stop', 'Stop')}
            </Text>
          )}
        </button>
        <button
          type="button"
          className={css.WatchedTileExpand}
          aria-label={expandLabel}
          title={expandLabel}
          onClick={(e) => {
            e.stopPropagation();
            expand();
          }}
        >
          <Glyph d={ENTER_FULL} size={14} />
          {words && (
            <Text as="span" size="B300">
              {expandLabel}
            </Text>
          )}
        </button>
      </div>
    </div>
  );
}
