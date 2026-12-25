import React, { useEffect, useRef, useState } from 'react';
import { Icons, Switch, Text, color } from 'folds';
import { SettingTile } from '../../components/setting-tile';
import { SettingsRow, SettingsSection } from '../settings/SettingsSection';
import { tr } from '../translation/tr';
import { setCamera, useCameraChoice, useCameraPreview, useCameras } from './camera';
import { AllowButton, DeviceSelect } from './DeviceSelect';
import * as rows from './voiceRows.css';

// Settings > Voz e vídeo > Câmera: which camera calls open, and a look at it before a call.
export function CameraRows() {
  const { cameras, named, askPermission } = useCameras();
  const selected = useCameraChoice();
  const [preview, setPreview] = useState(false);
  const { stream, failed } = useCameraPreview(preview, selected);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (video.current) video.current.srcObject = stream ?? null;
  }, [stream]);

  const deviceLabel = tr('call_camera.device', 'Camera');
  const previewLabel = tr('call_camera.preview', 'See my camera');

  return (
    <SettingsSection
      title={tr('call_camera.title', 'Camera')}
      description={tr(
        'call_camera.saved_here',
        'Saved on this device. Applies from the next call.'
      )}
    >
      <SettingsRow>
        <SettingTile
          title={deviceLabel}
          after={
            named ? (
              <DeviceSelect
                label={deviceLabel}
                icon={Icons.VideoCamera}
                devices={cameras}
                selected={selected}
                onSelect={setCamera}
                named={named}
                askPermission={askPermission}
              />
            ) : (
              <AllowButton
                label={tr('call_camera.allow', 'Allow camera')}
                onClick={askPermission}
              />
            )
          }
        />
      </SettingsRow>
      <SettingsRow>
        <SettingTile
          title={previewLabel}
          description={
            failed ? (
              <Text as="span" size="T200" style={{ color: color.Critical.Main }}>
                {tr('call_camera.failed', "Couldn't open this camera.")}
              </Text>
            ) : (
              tr('call_camera.preview_hint', 'Only you see it. It turns off when you leave.')
            )
          }
          after={
            <Switch
              variant="Primary"
              value={preview}
              onChange={setPreview}
              aria-label={previewLabel}
            />
          }
        />
        {stream && (
          <video
            ref={video}
            className={rows.CameraPreview}
            autoPlay
            muted
            playsInline
            aria-label={previewLabel}
          />
        )}
      </SettingsRow>
    </SettingsSection>
  );
}
