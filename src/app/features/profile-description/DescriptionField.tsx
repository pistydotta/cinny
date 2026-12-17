import React from 'react';
import { TextArea, Text } from 'folds';
import { SettingTile } from '../../components/setting-tile';
import { tr } from '../translation/tr';
import { Field } from '../settings-shell/settingsShell.css';
import { MAX_DESCRIPTION_LENGTH } from './profileDescription';
import { ProfileDraft } from './useProfileDraft';

// Settings > Account's description row; the settings save bar saves it with the name.
export function DescriptionField({ draft }: { draft: ProfileDraft }) {
  const label = tr('profile_description.title', 'Description');
  return (
    <SettingTile
      title={
        <Text as="span" size="L400">
          {label}
        </Text>
      }
      description={`${draft.description.length}/${MAX_DESCRIPTION_LENGTH}`}
      after={
        <TextArea
          size="400"
          rows={3}
          className={Field}
          aria-label={label}
          value={draft.description}
          onChange={(evt) => draft.setDescription(evt.currentTarget.value)}
          onKeyDown={(evt) => {
            if (evt.key === 'Enter' && (evt.ctrlKey || evt.metaKey)) {
              evt.preventDefault();
              if (draft.changed && draft.canSave) draft.save();
            }
          }}
          maxLength={MAX_DESCRIPTION_LENGTH}
          placeholder={tr('profile_description.placeholder', 'Shows on your profile card')}
          variant="Secondary"
          radii="300"
          readOnly={draft.saving || !draft.descriptionLoaded}
        />
      }
    />
  );
}
