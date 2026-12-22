import React from 'react';
import { Text, Icon, Icons, Button } from 'folds';
import { SettingTile } from '../../../components/setting-tile';
import { clearCacheAndReload } from '../../../../client/initMatrix';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { sourceUrl } from '../../source/sourceUrl';
import { SettingsRow, SettingsSection } from '../SettingsSection';
import { FeedbackSection } from '../../feedback/FeedbackPage';
import { tr } from '../../translation/tr';

import * as shell from '../../settings-shell/settingsShell.css';
import * as css from './about.css';

const credits = [
  [
    ['matrix-js-sdk', 'https://github.com/matrix-org/matrix-js-sdk'],
    ['The Matrix.org Foundation C.I.C', 'https://matrix.org/foundation'],
    ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'],
  ],
  [
    ['twemoji-colr', 'https://github.com/mozilla/twemoji-colr'],
    ['Mozilla Foundation', 'https://mozilla.org/'],
    ['Apache 2.0', 'https://www.apache.org/licenses/LICENSE-2.0'],
  ],
  [
    ['Twemoji', 'https://twemoji.twitter.com'],
    ['Twitter, Inc and other contributors', 'https://twemoji.twitter.com'],
    ['CC-BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  ],
  [
    ['Material sound resources', 'https://material.io/design/sound/sound-resources.html'],
    ['Google', 'https://google.com'],
    ['CC-BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  ],
];

export function ClearCacheSetting() {
  const mx = useMatrixClient();
  return (
    <SettingsRow>
      <SettingTile
        title={tr('settings.clear_cache', 'Clear cache and reload')}
        description={tr(
          'settings.clear_cache_description',
          'Clear all your locally stored data and reload from server.'
        )}
        after={
          <Button
            onClick={() => clearCacheAndReload(mx)}
            variant="Secondary"
            fill="Soft"
            size="300"
            radii="300"
            outlined
          >
            <Text size="B300">{tr('settings.clear_cache_button', 'Clear cache')}</Text>
          </Button>
        }
      />
    </SettingsRow>
  );
}

export function About() {
  return (
    <>
      <FeedbackSection />
      <SettingsSection title={tr('settings.section.about', 'About')}>
        <SettingsRow>
          <SettingTile
            title={tr('settings.about_version', 'blazeroom, built on Cinny v4.12.8')}
            description={tr(
              'settings.about_description',
              'A Matrix client, open source like Cinny.'
            )}
            after={
              <div className={shell.Actions}>
                <Button
                  as="a"
                  href={sourceUrl}
                  rel="noreferrer noopener"
                  target="_blank"
                  variant="Secondary"
                  fill="Soft"
                  outlined
                  size="300"
                  radii="300"
                  before={<Icon src={Icons.Code} size="100" filled />}
                >
                  <Text size="B300">{tr('settings.source_code', 'Source code')}</Text>
                </Button>
                <Button
                  as="a"
                  href="https://cinny.in/#sponsor"
                  rel="noreferrer noopener"
                  target="_blank"
                  variant="Secondary"
                  fill="Soft"
                  outlined
                  size="300"
                  radii="300"
                  before={<Icon src={Icons.Heart} size="100" filled />}
                >
                  <Text size="B300">{tr('settings.support_cinny', 'Support Cinny')}</Text>
                </Button>
              </div>
            }
          />
        </SettingsRow>
      </SettingsSection>
      <SettingsSection title={tr('settings.section.credits', 'Credits')}>
        {credits.map(([[project, home], [author, site], [license, terms]]) => (
          <SettingsRow key={project}>
            <div className={css.Credit}>
              <div>
                <a href={home} target="_blank" rel="noreferrer noopener">
                  {project}
                </a>
                <a href={site} target="_blank" rel="noreferrer noopener">
                  © {author}
                </a>
              </div>
              <a href={terms} target="_blank" rel="noreferrer noopener">
                {license}
              </a>
            </div>
          </SettingsRow>
        ))}
      </SettingsSection>
    </>
  );
}
