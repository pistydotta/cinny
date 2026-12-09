import { Room } from 'matrix-js-sdk';
import { ReceiptType } from 'matrix-js-sdk/lib/@types/read_receipts';

// When the user last marked the room read, public or private (the call cleaner sends private ones).
export const latestReceiptTs = (room: Room, userId: string): number | undefined => {
  const times = [ReceiptType.Read, ReceiptType.ReadPrivate]
    .map((type) => room.getReadReceiptForUserId(userId, false, type)?.data?.ts)
    .filter((ts): ts is number => typeof ts === 'number');
  return times.length > 0 ? Math.max(...times) : undefined;
};
