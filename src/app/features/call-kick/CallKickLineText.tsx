import React from 'react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Box, Text } from 'folds';
import { personName } from '../person-card/PersonHeader';
import { tr } from '../translation/tr';
import { CallKickLine, minutesLabel } from './callKick';

type CallKickLineTextProps = { room: Room; senderId: string; kick: CallKickLine };

/** The chat's line: "Dotta took Alex out of the call for 5 min". */
export function CallKickLineText({ room, senderId, kick }: CallKickLineTextProps) {
  let middle = tr('call_kick.line_out', ' took ');
  let end = tr('call_kick.line_out_end', ' out of the call');
  if (kick.lifted) {
    middle = tr('call_kick.line_back', ' let ');
    end = tr('call_kick.line_back_end', ' back in the call');
  } else if (kick.minutes > 0) {
    end = tr('call_kick.line_out_for', ' out of the call for {{time}}', {
      time: minutesLabel(kick.minutes),
    });
  }
  return (
    <Box grow="Yes" direction="Column">
      <Text size="T300" priority="300">
        <b>{personName(room, senderId)}</b>
        {middle}
        <b>{personName(room, kick.target)}</b>
        {end}
      </Text>
    </Box>
  );
}
