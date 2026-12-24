import { describe, expect, it } from 'vitest';
import { describeDevice, isGenericDeviceName } from './deviceName';

const chromeWin =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

describe('device names', () => {
  it('says which browser on which system, or which app', () => {
    expect(describeDevice(chromeWin)).toBe('Chrome on Windows');
    expect(describeDevice(`${chromeWin} Electron/38.0`)).toBe('Windows app');
    expect(
      describeDevice('Mozilla/5.0 (Linux; Android 15; wv) Chrome/140.0 BlazeroomAndroid/1.4')
    ).toBe('Android app');
    expect(
      describeDevice(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
      )
    ).toBe('Safari on iPhone');
    expect(describeDevice('Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Firefox/140.0')).toBe(
      'Firefox on Linux'
    );
  });

  it('knows the old names that said nothing', () => {
    expect(isGenericDeviceName('blazeroom Web')).toBe(true);
    expect(isGenericDeviceName(null)).toBe(true);
    expect(isGenericDeviceName('Ondinha QA')).toBe(false);
  });
});
