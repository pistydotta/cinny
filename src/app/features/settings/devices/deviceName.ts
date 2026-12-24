import { isAndroidApp } from '../../android-app/androidApp';
import { isDesktopApp } from '../../desktop-download/desktopDownload';
import { tr } from '../../translation/tr';

// Names the app gave every device before they said what each one is.
const GENERIC = new Set(['blazeroom web', 'blazeroom android', '']);

export const isGenericDeviceName = (name: string | null | undefined): boolean =>
  GENERIC.has((name ?? '').trim().toLowerCase());

const browserOf = (ua: string): string | undefined => {
  if (/Edg\//.test(ua)) return 'Edge';
  if (/OPR\//.test(ua)) return 'Opera';
  if (/Firefox\//.test(ua)) return 'Firefox';
  if (/Chrome\//.test(ua)) return 'Chrome';
  if (/Safari\//.test(ua)) return 'Safari';
  return undefined;
};

const systemOf = (ua: string): string | undefined => {
  if (/iPhone/.test(ua)) return 'iPhone';
  if (/iPad/.test(ua)) return 'iPad';
  if (/Android/.test(ua)) return 'Android';
  if (/Windows/.test(ua)) return 'Windows';
  if (/Mac OS X|Macintosh/.test(ua)) return 'Mac';
  if (/Linux/.test(ua)) return 'Linux';
  return undefined;
};

// What a person recognises in the device list: "Chrome no Windows", "App do Windows".
export const describeDevice = (ua: string): string => {
  if (isAndroidApp(ua)) return tr('devices.android_app', 'Android app');
  if (isDesktopApp(ua)) return tr('devices.windows_app', 'Windows app');
  const browser = browserOf(ua);
  const system = systemOf(ua);
  if (browser && system)
    return tr('devices.browser_on', '{{browser}} on {{system}}', { browser, system });
  return browser ?? system ?? 'blazeroom';
};
