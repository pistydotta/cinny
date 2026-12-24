import { useEffect } from 'react';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { describeDevice, isGenericDeviceName } from './deviceName';

// A device still called "blazeroom Web" renames itself once to what it is ("Chrome on Windows"),
// so the device list says something recognisable. A name someone chose is left alone.
export const useNameThisDevice = (): void => {
  const mx = useMatrixClient();
  useEffect(() => {
    const deviceId = mx.getDeviceId();
    if (!deviceId) return;
    mx.getDevice(deviceId)
      .then((device: { display_name?: string | null }) => {
        if (!isGenericDeviceName(device.display_name)) return undefined;
        return mx.setDeviceDetails(deviceId, { display_name: describeDevice(navigator.userAgent) });
      })
      // Only a nicer name: the next load tries again.
      .catch(() => undefined);
  }, [mx]);
};

export function NameThisDevice() {
  useNameThisDevice();
  return null;
}
