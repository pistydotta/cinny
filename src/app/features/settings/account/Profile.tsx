import React, { useCallback, useMemo, useState } from 'react';
import {
  Box,
  Text,
  IconButton,
  Icon,
  Icons,
  Input,
  Avatar,
  Button,
  Overlay,
  OverlayBackdrop,
  OverlayCenter,
  Modal,
  Dialog,
  Header,
  config,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { SettingTile } from '../../../components/setting-tile';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { UserProfile, useUserProfile } from '../../../hooks/useUserProfile';
import { getMxIdLocalPart, mxcUrlToHttp } from '../../../utils/matrix';
import { UserAvatar } from '../../../components/user-avatar';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { nameInitials } from '../../../utils/common';
import { useFilePicker } from '../../../hooks/useFilePicker';
import { useObjectURL } from '../../../hooks/useObjectURL';
import { stopPropagation } from '../../../utils/keyboard';
import { ImageEditor } from '../../../components/image-editor';
import { ModalWide } from '../../../styles/Modal.css';
import { createUploadAtom, UploadSuccess } from '../../../state/upload';
import { CompactUploadCardRenderer } from '../../../components/upload-card';
import { useCapabilities } from '../../../hooks/useCapabilities';
import { DescriptionField } from '../../profile-description/DescriptionField';
import { ProfileDraft } from '../../profile-description/useProfileDraft';
import { Field as FieldStyle } from '../../settings-shell/settingsShell.css';
import { SectionTitle, SettingsRow } from '../SettingsPage';
import { tr } from '../../translation/tr';

type ProfileProps = {
  profile: UserProfile;
  userId: string;
};
function ProfileAvatar({ profile, userId }: ProfileProps) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();
  const capabilities = useCapabilities();
  const [alertRemove, setAlertRemove] = useState(false);
  const disableSetAvatar = capabilities['m.set_avatar_url']?.enabled === false;

  const defaultDisplayName = profile.displayName ?? getMxIdLocalPart(userId) ?? userId;
  const avatarUrl = profile.avatarUrl
    ? mxcUrlToHttp(mx, profile.avatarUrl, useAuthentication, 96, 96, 'crop') ?? undefined
    : undefined;

  // The picked image is cropped in the editor first; only the cropped file is uploaded.
  const [editFile, setEditFile] = useState<File>();
  const editFileURL = useObjectURL(editFile);
  const [imageFile, setImageFile] = useState<File>();
  const uploadAtom = useMemo(() => {
    if (imageFile) return createUploadAtom(imageFile);
    return undefined;
  }, [imageFile]);

  const pickFile = useFilePicker(setEditFile, false);

  const handleCloseEditor = useCallback(() => {
    setEditFile(undefined);
  }, []);

  const handleEdited = useCallback((file: File) => {
    setEditFile(undefined);
    setImageFile(file);
  }, []);

  const handleRemoveUpload = useCallback(() => {
    setImageFile(undefined);
  }, []);

  const handleUploaded = useCallback(
    (upload: UploadSuccess) => {
      const { mxc } = upload;
      mx.setAvatarUrl(mxc);
      handleRemoveUpload();
    },
    [mx, handleRemoveUpload]
  );

  const handleRemoveAvatar = () => {
    mx.setAvatarUrl('');
    setAlertRemove(false);
  };

  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {tr('account_settings.avatar', 'Avatar')}
        </Text>
      }
      description={tr('settings.about_section.profile', 'How others see you.')}
      before={
        <Avatar size="400" radii="300">
          <UserAvatar
            userId={userId}
            src={avatarUrl}
            renderFallback={() => <Text size="H5">{nameInitials(defaultDisplayName)}</Text>}
          />
        </Avatar>
      }
      after={
        !uploadAtom && (
          <Box gap="200">
            {avatarUrl && (
              <Button
                size="300"
                variant="Critical"
                fill="None"
                outlined
                radii="300"
                disabled={disableSetAvatar}
                onClick={() => setAlertRemove(true)}
              >
                <Text size="B300">{tr('account_settings.remove', 'Remove')}</Text>
              </Button>
            )}
            <Button
              onClick={() => pickFile('image/*')}
              size="300"
              variant="Secondary"
              fill="Soft"
              outlined
              radii="300"
              disabled={disableSetAvatar}
            >
              <Text size="B300">{tr('account_settings.upload', 'Upload')}</Text>
            </Button>
          </Box>
        )
      }
    >
      {uploadAtom && (
        <Box gap="200" direction="Column">
          <CompactUploadCardRenderer
            uploadAtom={uploadAtom}
            onRemove={handleRemoveUpload}
            onComplete={handleUploaded}
          />
        </Box>
      )}

      {editFileURL && (
        <Overlay open backdrop={<OverlayBackdrop />}>
          <OverlayCenter>
            <FocusTrap
              focusTrapOptions={{
                initialFocus: false,
                onDeactivate: handleCloseEditor,
                clickOutsideDeactivates: true,
                escapeDeactivates: stopPropagation,
              }}
            >
              <Modal className={ModalWide} variant="Surface" size="500">
                <ImageEditor
                  name={editFile?.name ?? 'Unnamed'}
                  url={editFileURL}
                  requestClose={handleCloseEditor}
                  onSave={handleEdited}
                />
              </Modal>
            </FocusTrap>
          </OverlayCenter>
        </Overlay>
      )}

      <Overlay open={alertRemove} backdrop={<OverlayBackdrop />}>
        <OverlayCenter>
          <FocusTrap
            focusTrapOptions={{
              initialFocus: false,
              onDeactivate: () => setAlertRemove(false),
              clickOutsideDeactivates: true,
              escapeDeactivates: stopPropagation,
            }}
          >
            <Dialog variant="Surface">
              <Header
                style={{
                  padding: `0 ${config.space.S200} 0 ${config.space.S400}`,
                  borderBottomWidth: config.borderWidth.B300,
                }}
                variant="Surface"
                size="500"
              >
                <Box grow="Yes">
                  <Text size="H4">{tr('account_settings.remove_avatar', 'Remove Avatar')}</Text>
                </Box>
                <IconButton size="300" onClick={() => setAlertRemove(false)} radii="300">
                  <Icon src={Icons.Cross} />
                </IconButton>
              </Header>
              <Box style={{ padding: config.space.S400 }} direction="Column" gap="400">
                <Box direction="Column" gap="200">
                  <Text priority="400">
                    {tr(
                      'account_settings.remove_avatar_confirm',
                      'Are you sure you want to remove profile avatar?'
                    )}
                  </Text>
                </Box>
                <Button variant="Critical" onClick={handleRemoveAvatar}>
                  <Text size="B400">{tr('account_settings.remove', 'Remove')}</Text>
                </Button>
              </Box>
            </Dialog>
          </FocusTrap>
        </OverlayCenter>
      </Overlay>
    </SettingTile>
  );
}

type DraftProps = { draft: ProfileDraft };

function ProfileDisplayName({ draft }: DraftProps) {
  const capabilities = useCapabilities();
  const disableSetDisplayname = capabilities['m.set_displayname']?.enabled === false;
  const label = tr('account_settings.display_name', 'Display Name');

  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {label}
        </Text>
      }
      after={
        <Input
          className={FieldStyle}
          aria-label={label}
          value={draft.name}
          onChange={(evt) => draft.setName(evt.currentTarget.value)}
          onKeyDown={(evt) => {
            if (evt.key === 'Enter' && draft.changed && draft.canSave) draft.save();
          }}
          variant="Secondary"
          radii="300"
          readOnly={draft.saving || disableSetDisplayname}
        />
      }
    />
  );
}

export function Profile({ draft }: DraftProps) {
  const mx = useMatrixClient();
  const userId = mx.getUserId()!;
  const profile = useUserProfile(userId);

  return (
    <Box direction="Column" gap="100">
      <SectionTitle title={tr('settings.section.profile', 'Profile')} />
      <SettingsRow>
        <ProfileAvatar userId={userId} profile={profile} />
      </SettingsRow>
      <SettingsRow>
        <ProfileDisplayName draft={draft} />
      </SettingsRow>
      <SettingsRow>
        <DescriptionField draft={draft} />
      </SettingsRow>
    </Box>
  );
}
