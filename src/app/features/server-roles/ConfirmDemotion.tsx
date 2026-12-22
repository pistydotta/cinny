import React from 'react';
import { Text } from 'folds';
import { useRoom } from '../../hooks/useRoom';
import { getRoomCreatorsForRoomId } from '../../hooks/useRoomCreators';
import { getSpaceChildren } from '../../utils/room';
import { tr } from '../translation/tr';
import { ConfirmAction } from './ConfirmAction';
import { demotionCopy } from './roles';

type Props = {
  userId: string;
  role: 'admin' | 'mod';
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmDemotion({ userId, role, onCancel, onConfirm }: Props) {
  const room = useRoom();
  const mx = room.client;
  const name = room.getMember(userId)?.name || userId;
  const children = getSpaceChildren(room).filter((id) => !mx.getRoom(id)?.isSpaceRoom());
  const legacy = children.filter((id) => getRoomCreatorsForRoomId(mx, id).has(userId));
  const { title, description } = demotionCopy(role, name, room.name, children.length);
  return (
    <ConfirmAction
      title={title}
      label={tr('server_roles.remove', 'Remove role')}
      danger
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <Text size="T300">{description}</Text>
      {mx.getUserId() === userId && (
        <Text size="T300">
          {tr('server_roles.self', 'You may not be able to restore your own role.')}
        </Text>
      )}
      {legacy.length > 0 && (
        <Text size="T300" priority="400">
          {tr(
            'server_roles.legacy',
            'As a founding member, {{name}} still controls these older rooms: {{rooms}}.',
            { name, rooms: legacy.map((id) => mx.getRoom(id)?.name || id).join(', ') }
          )}
        </Text>
      )}
    </ConfirmAction>
  );
}
