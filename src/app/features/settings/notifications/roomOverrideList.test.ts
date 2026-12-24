import { describe, expect, it } from 'vitest';
import { RoomNotificationMode } from '../../../hooks/useRoomsNotificationPreferences';
import { roomOverrides } from './roomOverrideList';

describe('roomOverrides', () => {
  it('lists joined rooms with their own level, by name', () => {
    const preferences = {
      mute: new Set(['!voz']),
      specialMessages: new Set(['!geral']),
      allMessages: new Set(['!left']),
    };
    const joined = [
      { roomId: '!voz', name: 'Voz' },
      { roomId: '!plain', name: 'Avisos' },
      { roomId: '!geral', name: 'geral' },
    ];
    expect(roomOverrides(preferences, joined)).toEqual([
      { roomId: '!geral', name: 'geral', mode: RoomNotificationMode.SpecialMessages },
      { roomId: '!voz', name: 'Voz', mode: RoomNotificationMode.Mute },
    ]);
  });
});
