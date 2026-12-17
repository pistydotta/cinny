import React, { CSSProperties, MouseEventHandler, useId, useState } from 'react';
import { useAtomValue } from 'jotai';
import FocusTrap from 'focus-trap-react';
import { Button, Icon, Icons, Menu, PopOut, RectCords, Switch, Text } from 'folds';
import { callEmbedAtom } from '../../state/callEmbed';
import { useSetting } from '../../state/hooks/settings';
import { settingsAtom } from '../../state/settings';
import { stopPropagation } from '../../utils/keyboard';
import { MAX_INPUT_GAIN, MAX_OUTPUT_VOLUME } from '../../../element-call/audioSettings';
import { SettingTile } from '../../components/setting-tile';
import { SettingsRow, SettingsSection } from '../settings/SettingsPage';
import { tr } from '../translation/tr';
import {
  setInputDevice,
  setInputGain,
  setOutputDevice,
  setOutputVolume,
  useAudioDevices,
  useCallAudio,
} from './callAudio';
import { useMicTest, useSoundTest } from './audioTest';
import { deviceNames } from './deviceNames';
import { DeviceList } from './AudioSettingsParts';
import * as css from './callAudio.css';
import * as rows from './voiceRows.css';
import { Field } from '../settings-shell/settingsShell.css';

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
function DeviceSelect({ label, devices, selected, onSelect, ...list }: DeviceSelectProps) {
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

type VolumeProps = {
  label: string;
  value: number;
  max: number;
  onChange: (value: number) => void;
};

function Volume({ label, value, max, onChange }: VolumeProps) {
  const id = useId();
  const percent = Math.round(value * 100);
  return (
    <div className={`${rows.Volume} ${Field}`}>
      <input
        id={id}
        className={css.Slider}
        type="range"
        min="0"
        max={max}
        step="0.05"
        value={value}
        aria-label={label}
        aria-valuetext={`${percent}%`}
        style={{ '--level': `${(value / max) * 100}%` } as CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <Text as="output" htmlFor={id} size="T200" priority="300" className={css.LevelValue}>
        {percent}%
      </Text>
    </div>
  );
}

// Settings > Voz e vídeo: the call's mic and sound as rows like every other tab.
export function VoiceSettingsRows() {
  const embed = useAtomValue(callEmbedAtom);
  const audio = useCallAudio();
  const devices = useAudioDevices();
  const [noise, setNoise] = useSetting(settingsAtom, 'callNoiseSuppression');
  const listen = useMicTest({
    inputDevice: audio.inputDevice,
    outputDevice: audio.outputDevice,
    inputGain: audio.inputGain,
    outputVolume: audio.outputVolume,
    onAllowed: devices.named ? undefined : devices.refresh,
  });
  const sound = useSoundTest(audio.outputDevice, audio.outputVolume);
  const outputUnsupported = devices.named && devices.outputs.length === 0;

  const inputLabel = tr('call_audio.input_device', 'Input device');
  const outputLabel = tr('call_audio.output_device', 'Output device');
  const hearLabel = tr('call_audio.listen', 'Hear myself');
  const noiseLabel = tr('call_audio.noise', 'Noise suppression');

  return (
    <>
      <SettingsSection
        title={tr('call_audio.input', 'Microphone')}
        description={tr(
          'call_audio.saved_here',
          'Saved on this device, including for the current call.'
        )}
      >
        <SettingsRow>
          <SettingTile
            title={inputLabel}
            description={
              devices.named
                ? undefined
                : tr('call_audio.permission', 'Allow the microphone to see each device by name.')
            }
            after={
              <DeviceSelect
                label={inputLabel}
                icon={Icons.Mic}
                devices={devices.inputs}
                selected={audio.inputDevice}
                onSelect={(id) => setInputDevice(id, embed)}
                named={devices.named}
                askPermission={devices.askPermission}
                live
              />
            }
          />
        </SettingsRow>
        <SettingsRow>
          <SettingTile
            title={tr('call_audio.input_volume_title', 'Input volume')}
            after={
              <Volume
                label={tr('call_audio.input_volume_title', 'Input volume')}
                value={audio.inputGain}
                max={MAX_INPUT_GAIN}
                onChange={setInputGain}
              />
            }
          />
        </SettingsRow>
        <SettingsRow>
          <SettingTile
            title={hearLabel}
            description={
              listen.failed
                ? tr('call_audio.mic_test_failed', "Couldn't open this microphone.")
                : tr('call_audio.listen_hint', 'Hear your voice in your headphones')
            }
            after={
              <Switch
                variant="Primary"
                value={listen.testing}
                onChange={listen.toggle}
                aria-label={hearLabel}
              />
            }
          />
        </SettingsRow>
        <SettingsRow>
          <SettingTile
            title={noiseLabel}
            description={tr('call_audio.noise_next_call', 'Applies from the next call you join.')}
            after={
              <Switch variant="Primary" value={noise} onChange={setNoise} aria-label={noiseLabel} />
            }
          />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection
        title={tr('call_audio.output', 'Sound')}
        description={tr(
          'call_audio.output_hint',
          'Choose where you hear calls and test the volume.'
        )}
      >
        <SettingsRow>
          <SettingTile
            title={outputLabel}
            description={
              outputUnsupported
                ? tr(
                    'call_audio.output_unsupported',
                    "This browser plays calls on the system's device. Change it in the system settings."
                  )
                : undefined
            }
            after={
              !outputUnsupported && (
                <DeviceSelect
                  label={outputLabel}
                  icon={Icons.VolumeHigh}
                  devices={devices.outputs}
                  selected={audio.outputDevice}
                  onSelect={(id) => setOutputDevice(id, embed)}
                  named={devices.named}
                  askPermission={devices.askPermission}
                />
              )
            }
          />
        </SettingsRow>
        <SettingsRow>
          <SettingTile
            title={tr('call_audio.output_volume_title', 'Output volume')}
            after={
              <Volume
                label={tr('call_audio.output_volume_title', 'Output volume')}
                value={audio.outputVolume}
                max={MAX_OUTPUT_VOLUME}
                onChange={(volume) => setOutputVolume(volume, embed)}
              />
            }
          />
        </SettingsRow>
        <SettingsRow>
          <SettingTile
            title={tr('call_audio.sound_test', 'Play test sound')}
            description={tr(
              'call_audio.sound_test_hint',
              'Plays a short sound on the device above.'
            )}
            after={
              <Button
                size="300"
                variant="Secondary"
                outlined
                fill="Soft"
                radii="300"
                aria-pressed={sound.playing}
                onClick={sound.play}
                before={<Icon size="100" src={Icons.VolumeHigh} />}
              >
                <Text size="B300">
                  {sound.playing
                    ? tr('call_audio.sound_playing', 'Playing…')
                    : tr('call_audio.sound_play', 'Play')}
                </Text>
              </Button>
            }
          />
        </SettingsRow>
      </SettingsSection>
    </>
  );
}
