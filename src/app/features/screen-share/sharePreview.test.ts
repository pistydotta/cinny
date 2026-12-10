import { describe, expect, it } from 'vitest';
import {
  MAX_PREVIEW_LENGTH,
  ReceivedPreview,
  previewForShare,
  previewKey,
  validSharePreview,
} from './sharePreview';

const image = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
const now = 1_000_000;

describe('validSharePreview', () => {
  it('accepts a small JPEG for this room', () => {
    expect(validSharePreview({ roomId: '!r', image, at: now }, '!r', now)).toBe(true);
  });

  it('refuses another room, another kind of image, a huge one or a bad time', () => {
    expect(validSharePreview({ roomId: '!x', image, at: now }, '!r', now)).toBe(false);
    expect(
      validSharePreview(
        { roomId: '!r', image: 'data:image/svg+xml;base64,PHN2Zz4=', at: now },
        '!r',
        now
      )
    ).toBe(false);
    expect(
      validSharePreview(
        {
          roomId: '!r',
          image: `data:image/jpeg;base64,${'A'.repeat(MAX_PREVIEW_LENGTH)}`,
          at: now,
        },
        '!r',
        now
      )
    ).toBe(false);
    expect(
      validSharePreview({ roomId: '!r', image: 'data:image/jpeg;base64,"><x', at: now }, '!r', now)
    ).toBe(false);
    expect(validSharePreview({ roomId: '!r', image, at: now + 60_000 }, '!r', now)).toBe(false);
    expect(validSharePreview({ roomId: '!r', image }, '!r', now)).toBe(false);
  });
});

describe('previewForShare', () => {
  const previews = new Map<string, ReceivedPreview>([
    [previewKey('@a:x', 'DEV1'), { userId: '@a:x', deviceId: 'DEV1', image: 'one', at: 1 }],
    [previewKey('@a:x', 'DEV2'), { userId: '@a:x', deviceId: 'DEV2', image: 'two', at: 2 }],
  ]);

  it("finds the picture from the share's own device", () => {
    expect(previewForShare(previews, '@a:x:DEV2:0:screen-share')).toBe('two');
  });

  it('has none for a device that sent nothing', () => {
    expect(previewForShare(previews, '@a:x:DEV3:0:screen-share')).toBeUndefined();
    expect(previewForShare(previews, '@b:x:DEV1:0:screen-share')).toBeUndefined();
  });
});
