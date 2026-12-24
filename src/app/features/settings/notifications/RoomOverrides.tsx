import React, { useMemo } from 'react';
import { useAtomValue } from 'jotai';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { SettingTile } from '../../../components/setting-tile';
import { SettingsRow, SettingsSection } from '../SettingsSection';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import {
  RoomNotificationMode,
  useRoomsNotificationPreferences,
  useSetRoomNotificationPreference,
} from '../../../hooks/useRoomsNotificationPreferences';
import { AsyncStatus } from '../../../hooks/useAsyncCallback';
import { allRoomsAtom } from '../../../state/room-list/roomList';
import { getSpaceChildren } from '../../../utils/room';
import { Select } from '../../forge-theme/Select';
import { tr } from '../../translation/tr';
import { roomOverrides, RoomOverride } from './roomOverrideList';

const modeOptions = () => [
  { value: RoomNotificationMode.Unset, name: tr('room_notify.default', 'Like the rules above') },
  { value: RoomNotificationMode.AllMessages, name: tr('room_notify.all', 'Every message') },
  {
    value: RoomNotificationMode.SpecialMessages,
    name: tr('room_notify.mentions', 'Mentions and words'),
  },
  { value: RoomNotificationMode.Mute, name: tr('room_notify.mute', 'Nothing') },
];

function OverrideRow({ room, space }: { room: RoomOverride; space?: string }) {
  const { modeState, setMode } = useSetRoomNotificationPreference(room.roomId);
  return (
    <SettingsRow keywords={space}>
      <SettingTile
        title={room.name}
        description={space}
        after={
          <Select<RoomNotificationMode>
            label={tr('room_notify.label', 'Notifications for {{room}}', { room: room.name })}
            value={room.mode}
            disabled={modeState.status === AsyncStatus.Loading}
            options={modeOptions()}
            onChange={(mode) => setMode(mode, room.mode)}
          />
        }
      />
    </SettingsRow>
  );
}

// Rooms that notify differently from the rules above. Choosing one is done from the room's
// menu, so this says where; changing or resetting one can be done right here.
export function RoomOverrides() {
  const mx = useMatrixClient();
  const preferences = useRoomsNotificationPreferences();
  const joinedIds = useAtomValue(allRoomsAtom);

  const rooms = useMemo(
    () =>
      roomOverrides(
        preferences,
        joinedIds
          .map((id) => mx.getRoom(id))
          .filter((room): room is Room => !!room && !room.isSpaceRoom())
          .map((room) => ({ roomId: room.roomId, name: room.name }))
      ),
    [mx, preferences, joinedIds]
  );
  const spaceOf = (roomId: string) =>
    mx
      .getRooms()
      .find((space: Room) => space.isSpaceRoom() && getSpaceChildren(space).includes(roomId))?.name;

  return (
    <SettingsSection
      title={tr('settings.section.room_overrides', 'Rooms with their own setting')}
      description={tr(
        'room_notify.hint',
        'For a single room, right-click it (or long-press on a phone) › Notifications.'
      )}
    >
      {rooms.map((room) => (
        <OverrideRow key={room.roomId} room={room} space={spaceOf(room.roomId)} />
      ))}
      {rooms.length === 0 && (
        <SettingsRow>
          <SettingTile
            description={tr('room_notify.none', 'Every room follows the rules above.')}
          />
        </SettingsRow>
      )}
    </SettingsSection>
  );
}
