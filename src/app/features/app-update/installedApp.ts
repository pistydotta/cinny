import { ANDROID_DOWNLOAD_URL, isAndroidApp } from '../android-app/androidApp';
import { DESKTOP_DOWNLOAD_URL, isDesktopApp } from '../desktop-download/desktopDownload';

export type AppPlatform = 'windows' | 'android';
export type InstalledApp = { platform: AppPlatform; version: string };

export const APP_NAME: Record<AppPlatform, string> = { windows: 'Windows', android: 'Android' };
export const APP_DOWNLOAD_URL: Record<AppPlatform, string> = {
  windows: DESKTOP_DOWNLOAD_URL,
  android: ANDROID_DOWNLOAD_URL,
};

// The first version of each that updates itself. An older one can only download the new one.
const FIRST_SELF_UPDATING: Record<AppPlatform, string> = { windows: '0.2.5', android: '1.1' };

const VERSION = /^\d+(\.\d+)*$/;

export const isNewerVersion = (candidate: string, current: string): boolean => {
  const a = candidate.split('.').map(Number);
  const b = current.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const difference = (a[i] ?? 0) - (b[i] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return false;
};

/** The Windows or Android app this page is open in. Undefined in a browser. */
export const installedApp = (userAgent: string): InstalledApp | undefined => {
  const found = (platform: AppPlatform, pattern: RegExp): InstalledApp | undefined => {
    const version = pattern.exec(userAgent)?.[1];
    return version ? { platform, version } : undefined;
  };
  if (isAndroidApp(userAgent)) return found('android', /BlazeroomAndroid\/(\d+(?:\.\d+)*)/);
  if (isDesktopApp(userAgent)) return found('windows', /\bBlazeroom\/(\d+(?:\.\d+)*)/);
  return undefined;
};

export const updatesItself = ({ platform, version }: InstalledApp): boolean =>
  !isNewerVersion(FIRST_SELF_UPDATING[platform], version);

/** The version the server hands out now. The deploy writes it when it uploads a new app. */
export const publishedAppVersion = async (platform: AppPlatform): Promise<string | undefined> => {
  const response = await fetch(`/download/${platform}.json`, { cache: 'no-store' });
  if (!response.ok) return undefined;
  const version = (await response.json())?.version;
  return typeof version === 'string' && VERSION.test(version) ? version : undefined;
};

export type AppUpdateProgress =
  | { state: 'downloading'; percent: number }
  | { state: 'installing' }
  | { state: 'failed' };

/** What the app says about its own update, over the bridge (Android) or in an event (Windows). */
export const parseProgress = (message: unknown): AppUpdateProgress | undefined => {
  const { state, percent } = (message ?? {}) as { state?: unknown; percent?: unknown };
  if (state === 'installing' || state === 'failed') return { state };
  if (state === 'downloading')
    return { state, percent: typeof percent === 'number' ? Math.round(percent) : 0 };
  return undefined;
};
