import React, { useCallback, useState } from 'react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Box, Button, color, Spinner, Text } from 'folds';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { BreakWord } from '../../styles/Text.css';
import { Segmented } from '../forge-theme/Segmented';
import { personName } from '../person-card/PersonHeader';
import * as cardCss from '../person-card/personCard.css';
import { tr } from '../translation/tr';
import { BLOCK_MINUTES, BlockMinutes, callKickError, minutesLabel } from './callKick';
import { useCallKickApi } from './myCallKicks';

type CallKickConfirmProps = {
  room: Room;
  userId: string;
  onCancel: () => void;
  onDone: () => void;
};

// Only out of the call: the room and its chat stay theirs, so this asks how long, not why.
export function CallKickConfirm({ room, userId, onCancel, onDone }: CallKickConfirmProps) {
  const api = useCallKickApi();
  const [minutes, setMinutes] = useState<BlockMinutes>(0);
  const [state, kick] = useAsyncCallback<unknown, unknown, []>(
    useCallback(async () => {
      await api.kick(room.roomId, userId, minutes);
      onDone();
    }, [api, room, userId, minutes, onDone])
  );
  const busy = state.status === AsyncStatus.Loading;

  return (
    <Box
      as="form"
      direction="Column"
      gap="200"
      className={cardCss.Confirm}
      onSubmit={(evt: React.FormEvent) => {
        evt.preventDefault();
        if (!busy) kick();
      }}
    >
      <Text size="T300" className={BreakWord}>
        {tr('call_kick.confirm', 'Take {{name}} out of the call? They stay in the room.', {
          name: personName(room, userId),
        })}
      </Text>
      <Text size="T200" className={cardCss.Notice}>
        {tr('call_kick.when', 'Can come back')}
      </Text>
      <Segmented
        even
        label={tr('call_kick.when', 'Can come back')}
        disabled={busy}
        value={String(minutes)}
        options={BLOCK_MINUTES.map((m) => ({
          value: String(m),
          name: m === 0 ? tr('call_kick.now', 'Now') : minutesLabel(m),
        }))}
        onChange={(value) => setMinutes(Number(value) as BlockMinutes)}
      />
      {state.status === AsyncStatus.Error && (
        <Text size="T200" className={BreakWord} style={{ color: color.Critical.Main }} role="alert">
          {callKickError(state.error)}
        </Text>
      )}
      <Box gap="200" justifyContent="End">
        <Button
          type="button"
          size="300"
          className={cardCss.TouchRow}
          radii="300"
          variant="Secondary"
          fill="Soft"
          outlined
          disabled={busy}
          onClick={onCancel}
        >
          <Text size="B300">{tr('call_member.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          type="submit"
          size="300"
          className={cardCss.TouchRow}
          radii="300"
          variant="Critical"
          fill="None"
          outlined
          disabled={busy}
          before={busy && <Spinner size="100" variant="Critical" />}
        >
          <Text size="B300">{tr('call_kick.do', 'Kick from call')}</Text>
        </Button>
      </Box>
    </Box>
  );
}
