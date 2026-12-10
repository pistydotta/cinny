import React, { CSSProperties, ReactNode, useId, useState } from 'react';
import type { Room } from 'matrix-js-sdk/lib/models/room';
import { Box, Icon, Icons, IconSrc, MenuItem, Text } from 'folds';
import { useMatrixClient } from '../../hooks/useMatrixClient';
import { useCallMembers, useCallSession } from '../../hooks/useCall';
import { CallEmbed, useCallControlState } from '../../plugins/call';
import { useCallAudioReports } from '../call-member-card/callAudioStatus';
import { userAudioStatus } from '../call-member-card/audioStatus';
import { useSaveVoice, useVoice } from '../call-member-card/voices';
import { VoiceSettingsDialog } from '../call-audio-settings';
import { useShares } from '../screen-share/useShares';
import { Slider } from '../call/voiceMember.css';
import { tr } from '../translation/tr';
import * as css from './personCard.css';

export function PersonBadge({ icon, children }: { icon?: IconSrc; children: ReactNode }) {
  return (
    <span className={css.Badge}>
      {icon && <Icon size="50" src={icon} />}
      {children}
    </span>
  );
}

function SharingBadge({ call, userId, self }: { call: CallEmbed; userId: string; self: boolean }) {
  const { local, remotes } = useShares(call.control);
  const sharing = self ? !!local : remotes.some((share) => share.userId === userId);
  if (!sharing) return null;
  return (
    <PersonBadge icon={Icons.ScreenShare}>
      {tr('call_member.sharing', 'Sharing screen')}
    </PersonBadge>
  );
}

// Mic off and deafened come from the call itself for me, and from what the person's devices
// report for others (audioStatus.ts): never guessed from silence. Sharing is only known in
// the call I'm in.
export function CallBadges({
  room,
  userId,
  call,
}: {
  room: Room;
  userId: string;
  call: CallEmbed | undefined;
}) {
  const mx = useMatrixClient();
  const members = useCallMembers(useCallSession(room));
  const { reports, liveMuted } = useCallAudioReports(room, members);
  const status = userAudioStatus(reports, members, userId);
  const muted = liveMuted.get(userId) ?? status.muted;
  const self = userId === mx.getSafeUserId();
  return (
    <>
      {muted && (
        <PersonBadge icon={Icons.MicMute}>{tr('call_member.mic_off', 'Mic off')}</PersonBadge>
      )}
      {status.deafened && (
        <PersonBadge icon={Icons.HeadphoneMute}>
          {tr('call_member.deafened', 'Deafened')}
        </PersonBadge>
      )}
      {call && <SharingBadge call={call} userId={userId} self={self} />}
    </>
  );
}

// My own card in a call: my mic, the call's sound and the audio settings.
export function SelfCallRows({ call }: { call: CallEmbed }) {
  const { microphone, sound } = useCallControlState(call.control);
  const [settings, setSettings] = useState(false);
  return (
    <>
      {settings && <VoiceSettingsDialog onClose={() => setSettings(false)} />}
      <MenuItem
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        aria-pressed={!microphone}
        before={<Icon size="100" src={microphone ? Icons.Mic : Icons.MicMute} />}
        onClick={() => call.control.toggleMicrophone()}
      >
        <Text size="T300">
          {microphone
            ? tr('call_member.mic_mute', 'Mute my mic')
            : tr('call_member.mic_unmute', 'Unmute my mic')}
        </Text>
      </MenuItem>
      <MenuItem
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        aria-pressed={!sound}
        before={<Icon size="100" src={sound ? Icons.Headphone : Icons.HeadphoneMute} />}
        onClick={() => call.control.toggleSound()}
      >
        <Text size="T300">
          {sound
            ? tr('call_member.deafen', 'Turn off call audio')
            : tr('call_member.undeafen', 'Turn on call audio')}
        </Text>
      </MenuItem>
      <MenuItem
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        before={<Icon size="100" src={Icons.Setting} />}
        onClick={() => setSettings(true)}
      >
        <Text size="T300">{tr('call_member.audio_settings', 'Audio settings')}</Text>
      </MenuItem>
    </>
  );
}

// Someone else in my call: mute them for me and their volume for me, saved in this browser.
export function VoiceRows({ call, userId }: { call: CallEmbed; userId: string }) {
  const volumeId = useId();
  const voice = useVoice(userId);
  const saveVoice = useSaveVoice(userId, call);
  const volume = voice.muted ? 0 : Math.round(voice.volume * 100);
  return (
    <>
      <MenuItem
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        aria-pressed={voice.muted}
        before={<Icon size="100" src={voice.muted ? Icons.VolumeMute : Icons.VolumeHigh} />}
        onClick={() => saveVoice({ ...voice, muted: !voice.muted })}
      >
        <Text size="T300">
          {voice.muted
            ? tr('call_member.unmute', 'Unmute for me')
            : tr('call_member.mute', 'Mute for me')}
        </Text>
      </MenuItem>
      <div className={css.Volume}>
        <label htmlFor={volumeId}>{tr('call_member.volume', 'Volume for me')}</label>
        {/* Element Call plays audio without Web Audio, so 100% is the ceiling. */}
        <Box alignItems="Center" gap="200">
          <input
            id={volumeId}
            className={Slider}
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={voice.volume}
            aria-valuetext={`${volume}%`}
            style={{ '--voice-volume': `${volume}%` } as CSSProperties}
            disabled={voice.muted}
            onChange={(event) => saveVoice({ ...voice, volume: Number(event.target.value) })}
          />
          <output htmlFor={volumeId} className={css.VolumeValue}>
            {volume}%
          </output>
        </Box>
      </div>
    </>
  );
}
