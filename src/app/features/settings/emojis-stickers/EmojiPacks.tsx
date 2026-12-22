import React, { useState } from 'react';
import { tr } from '../../translation/tr';
import { SettingsSection } from '../SettingsSection';
import { SubView, useLeaveSearch } from '../../settings-shell';
import { GlobalPacks } from './GlobalPacks';
import { UserPack } from './UserPack';
import { ImagePack } from '../../../plugins/custom-emoji';
import { ImagePackView } from '../../../components/image-pack-view';

export function EmojiPacks() {
  const [imagePack, setImagePack] = useState<ImagePack>();
  const leaveSearch = useLeaveSearch();

  const handleView = (pack: ImagePack) => {
    leaveSearch();
    setImagePack(pack);
  };

  return (
    <>
      <SettingsSection title={tr('settings.section.emojis', 'Emojis and stickers')}>
        <UserPack onViewPack={handleView} />
        <GlobalPacks onViewPack={handleView} />
      </SettingsSection>
      {imagePack && (
        <SubView>
          <ImagePackView address={imagePack.address} requestClose={() => setImagePack(undefined)} />
        </SubView>
      )}
    </>
  );
}
