import { useEffect, useMemo } from 'react';
import { atom, useSetAtom } from 'jotai';
import { ClientEvent, ReceivedToDeviceMessage } from 'matrix-js-sdk';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useCallJoined } from '../../hooks/useCallEmbed';
import { useCallMembers, useCallSession } from '../../hooks/useCall';
import { CallEmbed } from '../../plugins/call';
import { useShares } from './useShares';
import {
  ReceivedPreview,
  SHARE_PREVIEW_EVENT,
  SHARE_PREVIEW_EVERY_MS,
  SharePreview,
  capturePreview,
  previewKey,
  validSharePreview,
} from './sharePreview';

// The latest picture from each sharing device in the current call.
export const sharePreviewsAtom = atom<ReadonlyMap<string, ReceivedPreview>>(new Map());

export function useSendSharePreview(embed: CallEmbed) {
  const mx = useMatrixClient();
  const joined = useCallJoined(embed);
  const { local } = useShares(embed.control);
  const members = useCallMembers(useCallSession(embed.room));
  const track = local?.videoTrack;

  const recipientsKey = JSON.stringify(
    [
      ...new Set(
        members
          .filter((m) => !(m.userId === mx.getSafeUserId() && m.deviceId === mx.getDeviceId()))
          .map((m) => previewKey(m.userId, m.deviceId))
      ),
    ].sort()
  );
  const recipients = useMemo(
    () =>
      (JSON.parse(recipientsKey) as string[]).map((key) => {
        const [userId, deviceId] = JSON.parse(key) as [string, string];
        return { userId, deviceId };
      }),
    [recipientsKey]
  );

  // Sent again when someone joins, so they don't wait for the next round.
  useEffect(() => {
    if (!joined || !track || recipients.length === 0) return undefined;
    let stopped = false;
    const send = async () => {
      const image = await capturePreview(track);
      if (stopped || !image) return;
      const preview: SharePreview = { roomId: embed.roomId, image, at: Date.now() };
      mx.encryptAndSendToDevice(SHARE_PREVIEW_EVENT, recipients, preview).catch(() => {
        /* The next round sends a new one. */
      });
    };
    send();
    const timer = setInterval(send, SHARE_PREVIEW_EVERY_MS);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [mx, embed, joined, track, recipients]);
}

// Only encrypted pictures from a device that is in this call count.
export function useReceiveSharePreviews(embed: CallEmbed) {
  const mx = useMatrixClient();
  const members = useCallMembers(useCallSession(embed.room));
  const setPreviews = useSetAtom(sharePreviewsAtom);

  useEffect(() => {
    setPreviews(new Map());
  }, [embed, setPreviews]);

  useEffect(() => {
    const receive = ({ message, encryptionInfo }: ReceivedToDeviceMessage) => {
      if (message.type !== SHARE_PREVIEW_EVENT || !encryptionInfo) return;
      const userId = encryptionInfo.sender;
      const deviceId = encryptionInfo.senderDevice;
      if (!deviceId || userId !== message.sender) return;
      if (!members.some((m) => m.userId === userId && m.deviceId === deviceId)) return;
      const value = message.content as Partial<SharePreview>;
      if (!validSharePreview(value, embed.roomId)) return;
      const key = previewKey(userId, deviceId);
      setPreviews((old) => {
        if ((old.get(key)?.at ?? 0) > value.at) return old;
        return new Map(old).set(key, { userId, deviceId, image: value.image, at: value.at });
      });
    };
    mx.on(ClientEvent.ReceivedToDeviceMessage, receive);
    return () => {
      mx.removeListener(ClientEvent.ReceivedToDeviceMessage, receive);
    };
  }, [mx, embed, members, setPreviews]);
}
