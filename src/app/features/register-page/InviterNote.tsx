import React from 'react';
import { Avatar, Box, Icon, Icons, Text, color, config } from 'folds';
import { UserAvatar } from '../../components/user-avatar';
import { tr } from '../translation/tr';
import { Inviter } from './inviter';

// A newcomer who sees a friend's name and face knows the link isn't from a stranger.
export function InviterNote({ inviter }: { inviter: Inviter }) {
  return (
    <Box
      alignItems="Center"
      gap="300"
      style={{
        padding: config.space.S300,
        borderRadius: config.radii.R400,
        background: color.SurfaceVariant.Container,
        color: color.SurfaceVariant.OnContainer,
      }}
    >
      <Avatar size="400">
        <UserAvatar
          userId={inviter.displayName}
          src={inviter.avatar ?? undefined}
          alt=""
          renderFallback={() => <Icon size="200" src={Icons.User} filled />}
        />
      </Avatar>
      <Text size="T300" style={{ minWidth: 0, overflowWrap: 'anywhere' }}>
        {tr('register.invited_by', '{{name}} invited you to blazeroom', {
          name: inviter.displayName,
        })}
      </Text>
    </Box>
  );
}
