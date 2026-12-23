import { describe, expect, it } from 'vitest';
import { installedApp, isNewerVersion, parseProgress, updatesItself } from './installedApp';

const windows = (version: string) =>
  `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Blazeroom/${version} Chrome/140.0.0.0 Electron/45.1.0 Safari/537.36`;
const android = (version: string) =>
  `Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/143.0.0.0 Mobile Safari/537.36 BlazeroomAndroid/${version}`;

describe('installedApp', () => {
  it('reads which app and version the page is open in', () => {
    expect(installedApp(windows('0.2.4'))).toEqual({ platform: 'windows', version: '0.2.4' });
    expect(installedApp(android('1.60'))).toEqual({ platform: 'android', version: '1.60' });
  });

  it('is undefined in a browser', () => {
    expect(installedApp('Mozilla/5.0 (Windows NT 10.0) Chrome/141.0.0.0')).toBeUndefined();
  });
});

describe('isNewerVersion', () => {
  it('compares the parts as numbers', () => {
    expect(isNewerVersion('0.2.10', '0.2.9')).toBe(true);
    expect(isNewerVersion('1.60', '1.0')).toBe(true);
    expect(isNewerVersion('0.2.5', '0.2.5')).toBe(false);
    expect(isNewerVersion('0.2.4', '0.2.5')).toBe(false);
  });
});

describe('updatesItself', () => {
  it('starts at the first version with the updater', () => {
    expect(updatesItself({ platform: 'windows', version: '0.2.4' })).toBe(false);
    expect(updatesItself({ platform: 'windows', version: '0.2.5' })).toBe(true);
    expect(updatesItself({ platform: 'android', version: '1.0' })).toBe(false);
    expect(updatesItself({ platform: 'android', version: '1.60' })).toBe(true);
  });
});

describe('parseProgress', () => {
  it('accepts only the states it knows', () => {
    expect(parseProgress({ state: 'downloading', percent: 40 })).toEqual({
      state: 'downloading',
      percent: 40,
    });
    expect(parseProgress({ type: 'appUpdate', state: 'failed' })).toEqual({ state: 'failed' });
    expect(parseProgress({ state: 'other' })).toBeUndefined();
    expect(parseProgress(null)).toBeUndefined();
  });
});
