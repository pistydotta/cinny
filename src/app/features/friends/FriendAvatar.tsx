import React from 'react';
import { Avatar, Icon, Icons } from 'folds';
import { nameInitials } from '../../utils/common';
import * as css from './friends.css';
import { UserAvatar } from '../../components/user-avatar';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { friendAvatarUrl, friendDisplayName } from './userDisplay';

type FriendAvatarProps = {
  userId: string;
  large?: boolean;
};
export function FriendAvatar({ userId, large }: FriendAvatarProps) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();

  const name = friendDisplayName(mx, userId);
  return (
    <Avatar size={large ? '400' : '300'}>
      <UserAvatar
        userId={userId}
        src={friendAvatarUrl(mx, userId, useAuthentication)}
        alt={name}
        renderFallback={() =>
          large ? (
            <span className={css.Initial} aria-hidden>
              {nameInitials(name).toUpperCase()}
            </span>
          ) : (
            <Icon size="100" src={Icons.User} filled />
          )
        }
      />
    </Avatar>
  );
}
