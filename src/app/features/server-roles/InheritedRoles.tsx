import React from 'react';
import { Box, Button, Text } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useCloseRoomSettings } from '../../state/hooks/roomSettings';
import { useOpenSpaceSettings } from '../../state/hooks/spaceSettings';
import { SpaceSettingsPage } from '../../state/spaceSettings';
import { tr } from '../translation/tr';

export function InheritedRoles({ serverId }: { serverId: string }) {
  const space = useMatrixClient().getRoom(serverId);
  const open = useOpenSpaceSettings();
  const close = useCloseRoomSettings();
  return (
    <Box alignItems="Center" gap="300" wrap="Wrap" justifyContent="SpaceBetween">
      <Text size="T300" style={{ overflowWrap: 'anywhere' }}>
        {tr('server_roles.inherited', 'This room inherits its roles from {{name}}.', {
          name: space?.name || serverId,
        })}
      </Text>
      <Button
        variant="Secondary"
        size="400"
        fill="Soft"
        outlined
        disabled={space?.getMyMembership() !== 'join'}
        onClick={() => {
          close();
          open(serverId, undefined, SpaceSettingsPage.PermissionsPage);
        }}
      >
        <Text size="B300">{tr('server_roles.open', 'Open server roles')}</Text>
      </Button>
    </Box>
  );
}
