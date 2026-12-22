import React, { useMemo, useState } from 'react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Avatar, Box, Checkbox, Input } from 'folds';
import { Search } from 'lucide-react';
import { UserAvatar } from '../../components/user-avatar';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { nameInitials } from '../../utils/common';
import { getMxIdLocalPart, mxcUrlToHttp } from '../../utils/matrix';
import { getMemberAvatarMxc, getMemberDisplayName } from '../../utils/room';
import { ListPanel, ListRow } from '../forge-theme/ListPanel';
import { tr } from '../translation/tr';
import { visibleMembers } from '../server-roles/hiddenMember';
import { pickableMembers } from './spaceRoomAccess';
import * as css from './spaceRoomForm.css';

const MAX_INVITES = 100;

export function MemberPicker({
  space,
  picked,
  onChange,
  disabled,
}: {
  space: Room;
  picked: ReadonlySet<string>;
  onChange: (picked: ReadonlySet<string>) => void;
  disabled: boolean;
}) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const [search, setSearch] = useState('');
  const members = useMemo(
    () =>
      pickableMembers(
        visibleMembers(space.getJoinedMembers()).map(({ userId }) => ({
          userId,
          name: getMemberDisplayName(space, userId) ?? getMxIdLocalPart(userId) ?? userId,
        })),
        mx.getSafeUserId()
      ),
    [space, mx]
  );
  const query = search.trim().toLowerCase();
  const matches = members.filter(
    ({ name, userId }) => name.toLowerCase().includes(query) || userId.toLowerCase().includes(query)
  );
  const toggle = (userId: string) => {
    const next = new Set(picked);
    if (next.has(userId)) next.delete(userId);
    else next.add(userId);
    onChange(next);
  };
  const searchLabel = tr('create_room.search', 'Search members');
  const atLimit = picked.size >= MAX_INVITES;
  return (
    <Box direction="Column" gap="200">
      <Box className={css.Label} justifyContent="SpaceBetween">
        <span>{tr('create_room.members', 'Members')}</span>
        <span aria-live="polite">
          {picked.size === 1
            ? tr('create_room.one_picked', '1 selected')
            : tr('create_room.n_picked', '{{n}} selected', { n: picked.size })}
        </span>
      </Box>
      {members.length === 0 ? (
        <span className={css.Hint}>
          {tr(
            'create_room.nobody_else',
            'Nobody else is on the server yet. You can invite server members later.'
          )}
        </span>
      ) : (
        <>
          <Input
            type="search"
            size="300"
            variant="SurfaceVariant"
            radii="400"
            before={<Search size={16} aria-hidden />}
            placeholder={searchLabel}
            aria-label={searchLabel}
            value={search}
            onChange={(event) => setSearch(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.preventDefault();
            }}
            disabled={disabled}
          />
          {atLimit && (
            <span className={css.Hint}>
              {tr('create_room.limit', 'You can invite up to {{n}} members at once.', {
                n: MAX_INVITES,
              })}
            </span>
          )}
          {matches.length === 0 ? (
            <span className={css.Hint} role="status">
              {tr('create_room.no_matches', 'No matching members.')}
            </span>
          ) : (
            <ListPanel className={css.Members}>
              {matches.map(({ userId, name }) => {
                const avatar = getMemberAvatarMxc(space, userId);
                const checked = picked.has(userId);
                return (
                  <ListRow key={userId} as="label" interactive className={css.Member}>
                    <Checkbox
                      className={css.Check}
                      size="100"
                      variant="Primary"
                      checked={checked}
                      disabled={disabled || (atLimit && !checked)}
                      onClick={() => toggle(userId)}
                    />
                    <Avatar size="200">
                      <UserAvatar
                        userId={userId}
                        alt=""
                        src={
                          avatar
                            ? mxcUrlToHttp(mx, avatar, useAuthentication, 48, 48) ?? undefined
                            : undefined
                        }
                        renderFallback={() => (
                          <span className={css.Label} aria-hidden>
                            {nameInitials(name).toUpperCase()}
                          </span>
                        )}
                      />
                    </Avatar>
                    <span className={css.Name} title={`${name} (${userId})`}>
                      {name}
                    </span>
                  </ListRow>
                );
              })}
            </ListPanel>
          )}
        </>
      )}
    </Box>
  );
}
