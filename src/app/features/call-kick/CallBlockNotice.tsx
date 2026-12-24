import React, { useCallback, useEffect, useState } from 'react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Box, color, Icon, Icons, MenuItem, Spinner, Text } from 'folds';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { BreakWord } from '../../styles/Text.css';
import { personName } from '../person-card/PersonHeader';
import * as cardCss from '../person-card/personCard.css';
import { tr } from '../translation/tr';
import { callKickError, countdown } from './callKick';
import { useCallKickApi } from './myCallKicks';

// For who may kick: this person can't come back to the call yet, and the way to let them.
export function CallBlockNotice({ room, userId }: { room: Room; userId: string }) {
  const api = useCallKickApi();
  const [block, setBlock] = useState<{ by: string; until: number }>();
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    let current = true;
    setBlock(undefined);
    api
      .last(room.roomId, userId)
      .then((kick) => {
        if (current && kick?.blockedMs) {
          setNow(Date.now());
          setBlock({ by: kick.by, until: Date.now() + kick.blockedMs });
        }
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [api, room, userId]);

  useEffect(() => {
    if (!block) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [block]);

  const [state, allow] = useAsyncCallback<unknown, unknown, []>(
    useCallback(async () => {
      await api.allow(room.roomId, userId);
      setBlock(undefined);
    }, [api, room, userId])
  );
  const busy = state.status === AsyncStatus.Loading;

  if (!block || block.until <= now) return null;
  return (
    <>
      <Box direction="Column" className={cardCss.NoticeBlock} gap="100">
        <Text size="T200" className={BreakWord}>
          {tr(
            'call_kick.blocked_by',
            'Kicked from the call by {{by}}. Can come back in {{time}}.',
            {
              by: personName(room, block.by),
              time: countdown(block.until - now),
            }
          )}
        </Text>
        {state.status === AsyncStatus.Error && (
          <Text size="T200" style={{ color: color.Critical.Main }} role="alert">
            {callKickError(state.error)}
          </Text>
        )}
      </Box>
      <Box direction="Column" className={cardCss.Rows}>
        <MenuItem
          size="300"
          radii="300"
          variant="Surface"
          fill="None"
          className={cardCss.TouchRow}
          disabled={busy}
          before={busy ? <Spinner size="100" /> : <Icon size="100" src={Icons.Phone} />}
          onClick={() => allow()}
        >
          <Text size="T300">{tr('call_kick.allow', 'Let them back in the call')}</Text>
        </MenuItem>
      </Box>
    </>
  );
}
