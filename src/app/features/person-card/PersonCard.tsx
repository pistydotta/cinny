import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAtomValue } from 'jotai';
import { Box, Icon, Icons, Line, MenuItem, Text } from 'folds';
import { useRoom } from '../../hooks/useRoom';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useIgnoredUsers } from '../../hooks/useIgnoredUsers';
import { useCallJoined } from '../../hooks/useCallEmbed';
import { callEmbedAtom } from '../../state/callEmbed';
import { useOpenUserRoomProfile } from '../../state/hooks/userRoomProfile';
import { getDirectCreatePath, withSearchParam } from '../../pages/pathUtils';
import { DirectCreateSearchParams } from '../../pages/paths';
import { PowerChip } from '../../components/user-profile/PowerChip';
import { CreatorChip } from '../../components/user-profile/CreatorChip';
import { MutualRoomsChip } from '../../components/user-profile/UserChips';
import { SelfChatButton } from '../self-chat/SelfChatButton';
import { FriendCardButton } from '../friends/FriendCardButton';
import { InviteToServerButton } from '../invite-to-server/InviteToServerButton';
import { UserDescription } from '../profile-description/UserDescription';
import { tr } from '../translation/tr';
import { PersonHeader } from './PersonHeader';
import { CallBadges, PersonBadge, SelfCallRows, VoiceRows } from './PersonCall';
import { PersonModeration, usePersonPowers } from './PersonModeration';
import { PersonMore } from './PersonMore';
import * as css from './personCard.css';
import { useStateEvent } from '../../hooks/useStateEvent';
import { StateEvent } from '../../../types/matrix/room';
import { visibleRole } from '../server-roles/roles';

export type PersonCardMode = 'profile' | 'call';

type PersonCardProps = {
  userId: string;
  // 'call' is the card a voice room opens: the call's badges and controls instead of rooms in
  // common and role, and Ver perfil for the rest.
  mode: PersonCardMode;
  onClose: () => void;
};

// The one card for a person (docs/design-direction.md, "Person cards"): who they are, what state
// they're in, then actions as menu rows, with the dangerous ones last.
export function PersonCard({ userId, mode, onClose }: PersonCardProps) {
  const mx = useMatrixClient();
  const room = useRoom();
  const navigate = useNavigate();
  const openProfile = useOpenUserRoomProfile();
  const self = userId === mx.getSafeUserId();
  const ignored = useIgnoredUsers().includes(userId);
  const { creator } = usePersonPowers(room, userId);
  const membership = useStateEvent(room, StateEvent.RoomMember, userId)?.getContent();

  const call = useAtomValue(callEmbedAtom);
  const joined = useCallJoined(call);
  const myCall = call && joined && call.roomId === room.roomId ? call : undefined;

  const message = () => {
    onClose();
    const params: DirectCreateSearchParams = { userId };
    navigate(withSearchParam(getDirectCreatePath(), params));
  };

  return (
    <Box direction="Column">
      <PersonHeader room={room} userId={userId} />
      <Box direction="Column" gap="200" className={css.Section}>
        <UserDescription userId={userId} />
        <Box gap="100" wrap="Wrap" alignItems="Center">
          {ignored && (
            <PersonBadge icon={Icons.Prohibited}>
              {tr('person_card.blocked', 'Blocked')}
            </PersonBadge>
          )}
          {mode === 'call' && <CallBadges room={room} userId={userId} call={myCall} />}
          {mode === 'profile' &&
            visibleRole(membership?.membership, membership) &&
            (creator ? <CreatorChip /> : <PowerChip userId={userId} />)}
          {mode === 'profile' && !self && <MutualRoomsChip userId={userId} />}
        </Box>
      </Box>
      <Line size="300" />
      <Box direction="Column" className={css.Rows}>
        {self ? (
          <SelfChatButton onOpen={onClose} />
        ) : (
          <MenuItem
            size="300"
            radii="300"
            variant="Surface"
            fill="None"
            before={<Icon size="100" src={Icons.Message} />}
            onClick={message}
          >
            <Text size="T300">{tr('profile.message', 'Message')}</Text>
          </MenuItem>
        )}
        {mode === 'call' && (
          <MenuItem
            size="300"
            radii="300"
            variant="Surface"
            fill="None"
            before={<Icon size="100" src={Icons.User} />}
            onClick={(evt: React.MouseEvent<HTMLButtonElement>) =>
              openProfile(
                room.roomId,
                undefined,
                userId,
                evt.currentTarget.getBoundingClientRect(),
                'Right'
              )
            }
          >
            <Text size="T300">{tr('call_member.profile', 'View profile')}</Text>
          </MenuItem>
        )}
        {mode === 'profile' && <FriendCardButton userId={userId} />}
        {mode === 'profile' && <InviteToServerButton userId={userId} />}
        {mode === 'profile' && <PersonMore userId={userId} onClose={onClose} />}
      </Box>
      {mode === 'call' && myCall && (
        <>
          <Line size="300" />
          <Box direction="Column" className={css.Rows}>
            {self ? <SelfCallRows call={myCall} /> : <VoiceRows call={myCall} userId={userId} />}
          </Box>
        </>
      )}
      {!self && <PersonModeration room={room} userId={userId} mode={mode} onClose={onClose} />}
    </Box>
  );
}
