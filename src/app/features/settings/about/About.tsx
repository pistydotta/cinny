import React from 'react';
import { Text, Button } from 'folds';
import { SettingTile } from '../../../components/setting-tile';
import { clearCacheAndReload } from '../../../../client/initMatrix';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { sourceUrl } from '../../source/sourceUrl';
import { SettingsRow, SettingsSection } from '../SettingsSection';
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

type Question = { id: string; question: string; answer: string; keywords?: string };

const questions = (): Question[] => [
  {
    id: 'mute',
    question: tr('help.mute_q', 'Mute a single room'),
    answer: tr(
      'help.mute_a',
      'Right-click the room (or long-press it on a phone) › Notifications › Nothing. It then shows under Notifications › Rooms with their own setting, where you can undo it.'
    ),
    keywords: tr('help.mute_k', 'notifications silence quiet'),
  },
  {
    id: 'devices',
    question: tr('help.devices_q', 'Read my messages on another device'),
    answer: tr(
      'help.devices_a',
      'Create a recovery key: the strip at the top of the app, or Overview › To set up. On the other device, type the key when it asks.'
    ),
    keywords: tr('help.devices_k', 'recovery key encryption phone'),
  },
  {
    id: 'guests',
    question: tr('help.guests_q', 'How a friend comes in as a guest'),
    answer: tr(
      'help.guests_a',
      'On the login page they pick "Enter as a guest" and type a name and the 4-letter code an admin made, or ask to come in and wait. A guest who makes a password keeps the account; otherwise it goes after 24 hours without use.'
    ),
    keywords: tr('help.guests_k', 'visitor invite code'),
  },
  {
    id: 'apps',
    question: tr('help.apps_q', 'Install on the phone or on Windows'),
    answer: tr(
      'help.apps_a',
      "Overview › Available apps has the Windows and Android downloads. There's no iPhone or Mac app yet: use the site in the browser."
    ),
    keywords: tr('help.apps_k', 'download android windows app'),
  },
];

// Ajuda: the questions people actually ask, each opening in place, then the feedback form.
export function About() {
  return (
    <>
      <SettingsSection title={tr('help.common', 'Common questions')}>
        {questions().map(({ id, question, answer, keywords }) => (
          <SettingsRow key={id} keywords={keywords}>
            <details className={css.Question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          </SettingsRow>
        ))}
      </SettingsSection>
      <FeedbackSection title={tr('help.talk_to_us', 'Talk to us')} />
    </>
  );
}

// The foot of Ajuda: what this is, in one line, with the licences folded away.
export function AboutFooter() {
  return (
    <SettingsSection>
      <SettingsRow keywords={tr('help.about_k', 'about version credits licences cinny')}>
        <div className={css.Foot}>
          <span>{tr('settings.about_version', 'blazeroom, built on Cinny v4.12.8')}</span>
          <a href={sourceUrl} target="_blank" rel="noreferrer noopener">
            {tr('settings.source_code', 'Source code')}
          </a>
          <a href="https://cinny.in/#sponsor" target="_blank" rel="noreferrer noopener">
            {tr('settings.support_cinny', 'Support Cinny')}
          </a>
        </div>
        <details className={css.Licences}>
          <summary>{tr('help.licences', 'Licences')}</summary>
          {credits.map(([[project, home], [author, site], [license, terms]]) => (
            <div key={project} className={css.Credit}>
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
          ))}
        </details>
      </SettingsRow>
    </SettingsSection>
  );
}
