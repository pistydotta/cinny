import React from 'react';
import { Box, Text, IconButton, Icon, Icons, Scroll, Button } from 'folds';
import { Page, PageContent, PageHeader } from '../../../components/page';
import { SequenceCard } from '../../../components/sequence-card';
import { SequenceCardStyle } from '../styles.css';
import { SettingTile } from '../../../components/setting-tile';
import { clearCacheAndReload } from '../../../../client/initMatrix';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { sourceUrl } from '../../source/sourceUrl';
import {
  SettingsRow,
  SettingsSection,
  SectionTitle,
  SettingsColumn,
  SettingsColumns,
} from '../SettingsPage';
import { FeedbackSection } from '../../feedback/FeedbackPage';
import { tr } from '../../translation/tr';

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

type AboutProps = {
  requestClose: () => void;
};
export function About({ requestClose }: AboutProps) {
  return (
    <Page>
      <PageHeader outlined={false}>
        <Box grow="Yes" gap="200">
          <Box grow="Yes" alignItems="Center" gap="200">
            <Text size="H3" truncate>
              {tr('settings.tab.help_about', 'Help & about')}
            </Text>
          </Box>
          <Box shrink="No">
            <IconButton onClick={requestClose} variant="Surface">
              <Icon src={Icons.Cross} />
            </IconButton>
          </Box>
        </Box>
      </PageHeader>
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <SettingsColumns>
              <FeedbackSection />
              <SettingsColumn>
                <SettingsSection
                  title={tr('settings.section.about', 'About')}
                  description={tr(
                    'settings.about_section.about',
                    'The app and the code behind it.'
                  )}
                >
                  <SettingsRow>
                    <SettingTile
                      title={tr('settings.about_version', 'blazeroom, built on Cinny v4.12.8')}
                      description={tr(
                        'settings.about_description',
                        'A Matrix client, open source like Cinny.'
                      )}
                      after={
                        <Box gap="200" wrap="Wrap">
                          <Button
                            as="a"
                            href={sourceUrl}
                            rel="noreferrer noopener"
                            target="_blank"
                            variant="Secondary"
                            fill="Soft"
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
                            size="300"
                            radii="300"
                            before={<Icon src={Icons.Heart} size="100" filled />}
                          >
                            <Text size="B300">{tr('settings.support_cinny', 'Support Cinny')}</Text>
                          </Button>
                        </Box>
                      }
                    />
                  </SettingsRow>
                </SettingsSection>
                <Box direction="Column" gap="100">
                  <SectionTitle
                    title={tr('settings.section.credits', 'Credits')}
                    description={tr(
                      'settings.about_section.credits',
                      'Open projects blazeroom is built with.'
                    )}
                  />
                  <SequenceCard
                    className={SequenceCardStyle}
                    variant="SurfaceVariant"
                    direction="Column"
                    gap="400"
                  >
                    <ul className={css.Credits}>
                      {credits.map(([[project, home], [author, site], [license, terms]]) => (
                        <li key={project}>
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
                        </li>
                      ))}
                    </ul>
                  </SequenceCard>
                </Box>
              </SettingsColumn>
            </SettingsColumns>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
