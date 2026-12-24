import React, { useEffect } from 'react';
import { Room } from 'matrix-js-sdk';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { personName } from '../person-card/PersonHeader';
import { tr } from '../translation/tr';
import { countdown } from './callKick';
import { useCallKickApi, useMyCallKick, useSetMyCallKick } from './myCallKicks';
import * as css from './callKick.css';

/** Asks the server once whether I'm still kept out of this call: a reload forgets the kick. */
export const useKeptOut = (roomId: string) => {
  const mx = useMatrixClient();
  const api = useCallKickApi();
  const setMyKick = useSetMyCallKick();
  useEffect(() => {
    let current = true;
    api
      .last(roomId, mx.getSafeUserId())
      .then((kick) => {
        if (current && kick?.blockedMs) setMyKick(roomId, kick);
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [api, mx, roomId, setMyKick]);
  return useMyCallKick(roomId);
};

export function CallKickNotice({ room, by, leftMs }: { room: Room; by: string; leftMs: number }) {
  return (
    <div className={css.Notice}>
      <p className={css.NoticeTitle} role="status">
        {tr('call_kick.title', '{{name}} took you out of the call', { name: personName(room, by) })}
      </p>
      {leftMs > 0 ? (
        <>
          <p className={css.NoticeLine}>{tr('call_kick.back_in', 'You can come back in')}</p>
          <p className={css.NoticeTime}>{countdown(leftMs)}</p>
        </>
      ) : (
        <p className={css.NoticeLine}>{tr('call_kick.back_now', 'You can come back now')}</p>
      )}
    </div>
  );
}
