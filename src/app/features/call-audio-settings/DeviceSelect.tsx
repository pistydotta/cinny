import React, { MouseEventHandler, useState } from 'react';
import FocusTrap from 'focus-trap-react';
import { Button, Icon, Icons, Menu, PopOut, RectCords, Text } from 'folds';
import { stopPropagation } from '../../utils/keyboard';
import { tr } from '../translation/tr';
import { deviceNames } from './deviceNames';
import { DeviceList } from './AudioSettingsParts';
import * as rows from './voiceRows.css';

type DeviceSelectProps = {
  label: string;
  icon: typeof Icons[keyof typeof Icons];
  devices: MediaDeviceInfo[];
  selected: string | undefined;
  onSelect: (deviceId: string | undefined) => void;
  named: boolean;
  askPermission: () => Promise<void>;
  live?: boolean;
};

// A dropdown like the other settings' choices; it opens on the same list as the call's quick
// menu, so mics still show what each one hears.
export function DeviceSelect({ label, devices, selected, onSelect, ...list }: DeviceSelectProps) {
  const [cords, setCords] = useState<RectCords>();
  const current = devices.find((d) => d.deviceId === selected);
  const name = current
    ? deviceNames(devices.map((d) => d.label))[devices.indexOf(current)] || label
    : tr('call_audio.system_default', 'System default');

  const open: MouseEventHandler<HTMLButtonElement> = (evt) =>
    setCords(evt.currentTarget.getBoundingClientRect());

  return (
    <>
      <Button
        size="300"
        variant="Secondary"
        outlined
        fill="Soft"
        radii="300"
        className={rows.DeviceSelect}
        aria-label={label}
        aria-haspopup="menu"
        after={<Icon size="100" src={Icons.ChevronBottom} />}
        onClick={open}
      >
        <Text size="T300" truncate>
          {name}
        </Text>
      </Button>
      <PopOut
        anchor={cords}
        offset={5}
        position="Bottom"
        align="End"
        content={
          <FocusTrap
            focusTrapOptions={{
              initialFocus: false,
              onDeactivate: () => setCords(undefined),
              clickOutsideDeactivates: true,
              escapeDeactivates: stopPropagation,
            }}
          >
            <Menu className={rows.DeviceMenu}>
              <DeviceList
                label={label}
                devices={devices}
                selected={selected}
                onSelect={(id) => {
                  onSelect(id);
                  setCords(undefined);
                }}
                {...list}
              />
            </Menu>
          </FocusTrap>
        }
      />
    </>
  );
}

// In the dropdown's place until the browser lets us see the devices: one short action, no
// paragraph beside it. Afterwards the list shows each device by name.
export function AllowButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button size="300" variant="Primary" fill="Solid" radii="300" onClick={onClick}>
      <Text size="B300">{label}</Text>
    </Button>
  );
}
