import React from 'react';
import { SettingTile } from '../../components/setting-tile';
import { getLanguage, Language, saveLanguage } from './language';
import { tr } from './tr';
import { SettingsRow } from '../settings/SettingsSection';
import { Segmented } from '../forge-theme/Segmented';

const LANGUAGES: { value: Language; name: string }[] = [
  { value: 'pt', name: 'Português' },
  { value: 'en', name: 'English' },
];

export function LanguageSetting() {
  const current = getLanguage();

  // Text is translated as it renders and dates take the language at start, so a reload is
  // the simplest way to switch everything at once.
  const handleSelect = (language: Language) => {
    if (language === current) return;
    saveLanguage(language);
    window.location.reload();
  };

  return (
    <SettingsRow>
      <SettingTile
        title={tr('settings.language', 'Language')}
        description={tr(
          'settings.language_description',
          'Some less-used screens are only in English.'
        )}
        after={
          <Segmented
            label={tr('settings.language', 'Language')}
            options={LANGUAGES}
            value={current}
            onChange={handleSelect}
          />
        }
      />
    </SettingsRow>
  );
}
