import { useEffect, useRef } from 'react';
import { useSetAtom, useStore } from 'jotai';
import { RoomEvent, RoomEventHandlerMap } from 'matrix-js-sdk';
import { CallEmbed } from '../../plugins/call';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useSelectedRoom } from '../../hooks/router/useSelectedRoom';
import { callEmbedAtom } from '../../state/callEmbed';
import { addToast, toastsAtom } from '../../components/toast/toast';
import { leaveCall } from '../call-switch/leaveCall';
import { personName } from '../person-card/PersonHeader';
import { tr } from '../translation/tr';
import { CALL_KICK_TYPE, isNewKick } from './callKick';
import { useCallKickApi, useSetMyCallKick } from './myCallKicks';

// The server has already cut the call; this only waits for Element Call to say goodbye.
const GOODBYE_MS = 1000;

// Leaves the call I was taken out of, on every device, and says who did it.
export function CallKickWatcher({ callEmbed }: { callEmbed?: CallEmbed }) {
  const mx = useMatrixClient();
  const api = useCallKickApi();
  const store = useStore();
  const setMyKick = useSetMyCallKick();
  const setCallEmbed = useSetAtom(callEmbedAtom);
  const setToasts = useSetAtom(toastsAtom);
  const selectedRoom = useSelectedRoom();
  const selected = useRef(selectedRoom);
  selected.current = selectedRoom;
  // When this page opened, joined its call or last dealt with a kick: older ones are over.
  const since = useRef(Date.now());

  // Joining again: either the kick is over, or this page didn't know about it (a reload forgets).
  useEffect(() => {
    if (!callEmbed) return;
    const { roomId } = callEmbed;
    since.current = Date.now();
    setMyKick(roomId, null);
    api
      .last(roomId, mx.getSafeUserId())
      .then((kick) => {
        if (!kick?.blockedMs || store.get(callEmbedAtom) !== callEmbed) return;
        setMyKick(roomId, kick);
        setCallEmbed(undefined);
      })
      .catch(() => undefined);
  }, [mx, api, store, callEmbed, setMyKick, setCallEmbed]);

  useEffect(() => {
    const me = mx.getSafeUserId();
    const onTimeline: RoomEventHandlerMap[RoomEvent.Timeline] = (
      event,
      room,
      _start,
      _gone,
      data
    ) => {
      if (!room || !data?.liveEvent || event.getType() !== CALL_KICK_TYPE) return;
      if (event.getContent().user_id !== me || event.localTimestamp < since.current) return;
      const embed = store.get(callEmbedAtom);
      api
        .last(room.roomId, me)
        .then(async (kick) => {
          if (event.getContent().lifted === true) {
            if (!kick?.blockedMs) setMyKick(room.roomId, null);
            return;
          }
          const isNew = isNewKick(kick, since.current);
          if (!isNew) return;
          setMyKick(room.roomId, kick);
          since.current = Date.now();
          if (selected.current !== room.roomId) {
            setToasts((list) =>
              addToast(
                list,
                tr('call_kick.toast', '{{name}} took you out of the call in {{room}}', {
                  name: personName(room, kick.by),
                  room: room.name,
                }),
                'Critical'
              )
            );
          }
          if (!embed || embed.roomId !== room.roomId) return;
          await leaveCall(embed, GOODBYE_MS);
          if (store.get(callEmbedAtom) === embed) setCallEmbed(undefined);
        })
        // The server refuses me anyway; Element Call then shows the call as lost.
        .catch(() => undefined);
    };
    mx.on(RoomEvent.Timeline, onTimeline);
    return () => {
      mx.removeListener(RoomEvent.Timeline, onTimeline);
    };
  }, [mx, api, store, setMyKick, setCallEmbed, setToasts]);

  return null;
}
