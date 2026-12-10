import React, { useState } from 'react';
import classNames from 'classnames';
import FocusTrap from 'focus-trap-react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import {
  Avatar,
  Box,
  Icon,
  Icons,
  Modal,
  Overlay,
  OverlayBackdrop,
  OverlayCenter,
  Text,
} from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { useUserPresence } from '../../hooks/useUserPresence';
import { UserAvatar } from '../../components/user-avatar';
import { AvatarPresence, PresenceBadge } from '../../components/presence';
import { ImageViewer } from '../../components/image-viewer';
import { getMemberAvatarMxc, getMemberDisplayName } from '../../utils/room';
import { getMxIdLocalPart, mxcUrlToHttp } from '../../utils/matrix';
import { stopPropagation } from '../../utils/keyboard';
import { BreakWord, LineClamp2 } from '../../styles/Text.css';
import * as css from './personCard.css';

export const personName = (room: Room, userId: string): string =>
  getMemberDisplayName(room, userId) ?? getMxIdLocalPart(userId) ?? userId;

// No banner: a round 48px picture (opens full size), the name and the full ID.
export function PersonHeader({ room, userId }: { room: Room; userId: string }) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const presence = useUserPresence(userId);
  const [viewing, setViewing] = useState(false);

  const name = personName(room, userId);
  const avatarMxc = getMemberAvatarMxc(room, userId);
  const thumb = avatarMxc
    ? mxcUrlToHttp(mx, avatarMxc, useAuthentication, 96, 96) ?? undefined
    : undefined;
  const full = avatarMxc ? mxcUrlToHttp(mx, avatarMxc, useAuthentication) ?? undefined : undefined;

  return (
    <Box className={css.Header} gap="300" alignItems="Center">
      <AvatarPresence
        badge={
          presence &&
          presence.lastActiveTs !== 0 && (
            <PresenceBadge presence={presence.presence} status={presence.status} />
          )
        }
      >
        <Avatar
          as={full ? 'button' : 'div'}
          size="400"
          className={css.AvatarButton}
          onClick={full ? () => setViewing(true) : undefined}
        >
          <UserAvatar
            userId={userId}
            src={thumb}
            alt={name}
            renderFallback={() => <Icon size="300" src={Icons.User} filled />}
          />
        </Avatar>
      </AvatarPresence>
      <Box direction="Column" grow="Yes" style={{ minWidth: 0 }}>
        <Text size="H5" className={classNames(BreakWord, LineClamp2)} title={name}>
          {name}
        </Text>
        <Text size="T200" className={classNames(css.Id, BreakWord)} title={userId}>
          {userId}
        </Text>
      </Box>
      {viewing && full && (
        <Overlay open backdrop={<OverlayBackdrop />}>
          <OverlayCenter>
            <FocusTrap
              focusTrapOptions={{
                initialFocus: false,
                onDeactivate: () => setViewing(false),
                clickOutsideDeactivates: true,
                escapeDeactivates: stopPropagation,
              }}
            >
              <Modal size="500" onContextMenu={(evt: React.MouseEvent) => evt.stopPropagation()}>
                <ImageViewer src={full} alt={name} requestClose={() => setViewing(false)} />
              </Modal>
            </FocusTrap>
          </OverlayCenter>
        </Overlay>
      )}
    </Box>
  );
}
