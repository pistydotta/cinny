import React from 'react';
import { Avatar, AvatarFallback, AvatarImage, Button, Icon, Icons, Text } from 'folds';
import { useUserImagePack } from '../../../hooks/useImagePacks';
import { SettingTile } from '../../../components/setting-tile';
import { ImagePack, ImageUsage } from '../../../plugins/custom-emoji';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { mxcUrlToHttp } from '../../../utils/matrix';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { SettingsRow } from '../SettingsSection';
import { tr } from '../../translation/tr';

type UserPackProps = {
  onViewPack: (imagePack: ImagePack) => void;
};
export function UserPack({ onViewPack }: UserPackProps) {
  const mx = useMatrixClient();
  const useAuthentication = useMediaAuthentication();

  const userPack = useUserImagePack();
  const avatarMxc = userPack?.getAvatarUrl(ImageUsage.Emoticon);
  const avatarUrl = avatarMxc ? mxcUrlToHttp(mx, avatarMxc, useAuthentication) : undefined;

  const handleView = () => {
    if (userPack) {
      onViewPack(userPack);
    } else {
      const defaultPack = new ImagePack(mx.getUserId() ?? '', {}, undefined);
      onViewPack(defaultPack);
    }
  };

  return (
    <SettingsRow>
      <SettingTile
        title={userPack?.meta.name || tr('settings.pack_default', 'Personal pack')}
        description={
          userPack?.meta.attribution ||
          tr('settings.pack_personal_hint', 'Your emojis and stickers, in every chat.')
        }
        before={
          <Avatar size="300" radii="300">
            {avatarUrl ? (
              <AvatarImage style={{ objectFit: 'contain' }} src={avatarUrl} />
            ) : (
              <AvatarFallback>
                <Icon size="400" src={Icons.Sticker} filled />
              </AvatarFallback>
            )}
          </Avatar>
        }
        after={
          <Button
            variant="Secondary"
            fill="Soft"
            size="300"
            radii="300"
            outlined
            onClick={handleView}
          >
            <Text size="B300">{tr('settings.pack_view', 'View')}</Text>
          </Button>
        }
      />
    </SettingsRow>
  );
}
