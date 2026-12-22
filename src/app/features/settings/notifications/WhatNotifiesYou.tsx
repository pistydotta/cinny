import React from 'react';
import { SettingsRow, SettingsSection } from '../SettingsSection';
import { tr } from '../../translation/tr';
import { presentRules, RULE_GROUPS } from './pushRuleGroups';
import { RuleChoice } from './RuleChoice';
import { usePushRules } from './usePushRules';

export function WhatNotifiesYou() {
  const pushRules = usePushRules();
  const choices: { group: keyof typeof RULE_GROUPS; title: string; description?: string }[] = [
    { group: 'direct', title: tr('notification_settings.direct', 'Direct messages') },
    { group: 'rooms', title: tr('notification_settings.rooms', 'Rooms') },
    {
      group: 'mentions',
      title: tr('notification_settings.mentions', 'When someone mentions you'),
      description: tr('notification_settings.mentions_hint', 'Your name, username or ID.'),
    },
    {
      group: 'everyone',
      title: tr('notification_settings.everyone', 'When someone writes @room'),
    },
  ];

  return (
    <SettingsSection title={tr('settings.section.what_notifies', 'What notifies you')}>
      {choices.map(({ group, title, description }) => (
        <SettingsRow key={group}>
          <RuleChoice
            title={title}
            description={description}
            rules={presentRules(pushRules, RULE_GROUPS[group].ruleIds)}
            highlight={RULE_GROUPS[group].highlight}
          />
        </SettingsRow>
      ))}
    </SettingsSection>
  );
}
