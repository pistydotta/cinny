import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

// Element Call keeps the camera choice in this key, like the mic's (element-call/audioSettings.js),
// so every call starts with it. Unlike the mic, a call in progress keeps the camera it opened.
export const CAMERA_KEY = 'matrix-setting-video-input';

const listeners = new Set<() => void>();

const read = (): string | undefined => {
  try {
    const raw = localStorage.getItem(CAMERA_KEY);
    const value = raw === null ? undefined : JSON.parse(raw);
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CAMERA_KEY) listener();
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
};

export const useCameraChoice = (): string | undefined => useSyncExternalStore(subscribe, read);

export const setCamera = (deviceId: string | undefined) => {
  try {
    if (deviceId === undefined) localStorage.removeItem(CAMERA_KEY);
    else localStorage.setItem(CAMERA_KEY, JSON.stringify(deviceId));
  } catch {
    // Private mode or full storage: nothing to keep.
  }
  listeners.forEach((listener) => listener());
};

export type Cameras = {
  cameras: MediaDeviceInfo[];
  named: boolean;
  askPermission: () => Promise<void>;
};

export const useCameras = (): Cameras => {
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const refresh = useCallback(async () => {
    try {
      const all = (await navigator.mediaDevices?.enumerateDevices()) ?? [];
      setDevices(all.filter((d) => d.kind === 'videoinput' && d.deviceId !== ''));
    } catch {
      setDevices([]);
    }
  }, []);

  useEffect(() => {
    refresh();
    navigator.mediaDevices?.addEventListener('devicechange', refresh);
    return () => navigator.mediaDevices?.removeEventListener('devicechange', refresh);
  }, [refresh]);

  const askPermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      // Refused: the list stays unnamed and the system camera keeps being used.
    }
    await refresh();
  }, [refresh]);

  return { cameras: devices, named: devices.some((d) => d.label !== ''), askPermission };
};

// The picture from the chosen camera while the preview is on; stopped as soon as it's off.
export const useCameraPreview = (on: boolean, deviceId: string | undefined) => {
  const [stream, setStream] = useState<MediaStream>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!on) return undefined;
    let current: MediaStream | undefined;
    let alive = true;
    setFailed(false);
    navigator.mediaDevices
      .getUserMedia({ video: deviceId ? { deviceId: { exact: deviceId } } : true })
      .then((opened) => {
        if (!alive) {
          opened.getTracks().forEach((track) => track.stop());
          return;
        }
        current = opened;
        setStream(opened);
      })
      .catch(() => alive && setFailed(true));
    return () => {
      alive = false;
      current?.getTracks().forEach((track) => track.stop());
      setStream(undefined);
    };
  }, [on, deviceId]);

  return { stream, failed };
};
