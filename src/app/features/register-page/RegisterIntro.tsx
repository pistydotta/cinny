import React from 'react';
import { Box, Text } from 'folds';
import { tr } from '../translation/tr';
import { useInviter } from './inviter';
import { InviterNote } from './InviterNote';

// Someone arriving from an invite link may never have heard of this site.
export function RegisterIntro({ token }: { token?: string }) {
  const inviter = useInviter(token);
  return (
    <Box direction="Column" gap="300">
      {inviter && <InviterNote inviter={inviter} />}
      <Text size="T300" priority="400">
        {tr(
          'register.intro',
          'Blazeroom is a private Discord-style chat for people who got an invite. It is free, and all you need is a username and a password.'
        )}
      </Text>
    </Box>
  );
}
