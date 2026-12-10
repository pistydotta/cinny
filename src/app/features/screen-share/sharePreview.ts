// The picture on a share's tile for people not watching it. The sharer takes it from their own
// screen and sends it to the call's other devices as an encrypted to-device message. Viewers used
// to subscribe to the share for a moment to take it themselves, which made the sharer send a fresh
// keyframe every time and blurred the share for everyone watching it.
export const SHARE_PREVIEW_EVENT = 'br.com.blazeroom.share_preview';
export const SHARE_PREVIEW_EVERY_MS = 20_000;
// The tile blurs the picture, so a small one is enough and keeps each message small.
const PREVIEW_WIDTH = 160;
// Well under what a to-device message may carry once encrypted.
export const MAX_PREVIEW_LENGTH = 32_000;
const JPEG = 'data:image/jpeg;base64,';
const WAIT_MS = 5_000;

export type SharePreview = { roomId: string; image: string; at: number };
export type ReceivedPreview = { userId: string; deviceId: string; image: string; at: number };

export const previewKey = (userId: string, deviceId: string) => JSON.stringify([userId, deviceId]);

export function validSharePreview(
  value: Partial<SharePreview>,
  roomId: string,
  now = Date.now()
): value is SharePreview {
  return (
    value.roomId === roomId &&
    typeof value.image === 'string' &&
    value.image.length <= MAX_PREVIEW_LENGTH &&
    value.image.startsWith(JPEG) &&
    /^[A-Za-z0-9+/]*={0,2}$/.test(value.image.slice(JPEG.length)) &&
    typeof value.at === 'number' &&
    Number.isFinite(value.at) &&
    value.at <= now + 15_000
  );
}

// Element Call names a share after its sharer's LiveKit identity, "<user>:<device>:<n>".
export const previewForShare = (
  previews: ReadonlyMap<string, ReceivedPreview>,
  shareId: string
): string | undefined =>
  [...previews.values()].find((p) => shareId.startsWith(`${p.userId}:${p.deviceId}:`))?.image;

const timeout = <T>(promise: Promise<T>, ms: number) =>
  Promise.race([
    promise,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('timed out')), ms);
    }),
  ]);

// One small JPEG of the person's own share, from the captured track: nothing goes over the network.
export async function capturePreview(track: MediaStreamTrack): Promise<string | null> {
  if (track.readyState !== 'live') return null;
  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.srcObject = new MediaStream([track]);
  try {
    await timeout(video.play(), WAIT_MS);
    // The first frame can still be black; wait for a later one.
    await timeout(
      new Promise<void>((resolve) => {
        if (video.requestVideoFrameCallback) {
          video.requestVideoFrameCallback(() => video.requestVideoFrameCallback(() => resolve()));
        } else setTimeout(resolve, 500);
      }),
      WAIT_MS
    );
    if (!video.videoWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width = PREVIEW_WIDTH;
    canvas.height = Math.round((PREVIEW_WIDTH * video.videoHeight) / video.videoWidth);
    canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
    const image = canvas.toDataURL('image/jpeg', 0.6);
    return image.length <= MAX_PREVIEW_LENGTH ? image : null;
  } catch {
    return null;
  } finally {
    video.pause();
    video.srcObject = null;
  }
}
