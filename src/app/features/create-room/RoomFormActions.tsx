import React from 'react';
import { Box, Button, Spinner, Text } from 'folds';
import { CreateRoomType } from '../../components/create-room/types';
import { tr } from '../translation/tr';
import * as css from './createRoom.css';

export const newRoomTitle = (type: CreateRoomType) =>
  type === CreateRoomType.VoiceRoom
    ? tr('create_room.new_voice', 'New voice room')
    : tr('create_room.new_text', 'New text room');

export function RoomFormActions({
  onCancel,
  loading,
  retryJoin,
}: {
  onCancel: () => void;
  loading: boolean;
  retryJoin?: boolean;
}) {
  return (
    <Box className={css.Actions} gap="200" justifyContent="End">
      <Button type="button" size="400" variant="Secondary" disabled={loading} onClick={onCancel}>
        <Text size="B400">{tr('common.cancel', 'Cancel')}</Text>
      </Button>
      <Button
        type="submit"
        size="400"
        variant="Primary"
        fill="Solid"
        disabled={loading}
        before={loading && <Spinner variant="Primary" fill="Solid" size="200" />}
      >
        <Text size="B400">
          {retryJoin
            ? tr('create_room.join', 'Join room')
            : tr('create_room.create', 'Create room')}
        </Text>
      </Button>
    </Box>
  );
}
