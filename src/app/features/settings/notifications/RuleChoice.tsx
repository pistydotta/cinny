import React, { useEffect, useRef, useState } from 'react';
import { color } from 'folds';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { getNotificationModeActions, NotificationMode } from '../../../hooks/useNotificationMode';
import { PushRuleData } from '../../../hooks/usePushRule';
import { useAlive } from '../../../hooks/useAlive';
import { SettingTile } from '../../../components/setting-tile';
import { Segmented } from '../../forge-theme/Segmented';
import { tr } from '../../translation/tr';
import { sharedMode } from './pushRuleGroups';

type RuleChoiceProps = {
  title: string;
  description?: string;
  rules: PushRuleData[];
  highlight: boolean;
  // Beside the choice, like a word's remove button.
  action?: React.ReactNode;
};

// Off, silent or with sound, for every rule given.
export function RuleChoice({ title, description, rules, highlight, action }: RuleChoiceProps) {
  const mx = useMatrixClient();
  const alive = useAlive();
  const saved = sharedMode(rules);
  // What was picked shows at once and stays until the server's copy says the same.
  const [picked, setPicked] = useState<NotificationMode>();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const wanted = useRef<NotificationMode>();

  useEffect(() => {
    if (!saving && picked === saved) setPicked(undefined);
  }, [saving, picked, saved]);

  const apply = async (mode: NotificationMode) => {
    const actions = getNotificationModeActions(mode, { highlight });
    // eslint-disable-next-line no-restricted-syntax
    for (const { kind, pushRule } of rules) {
      // One at a time: they all write the same account data.
      // eslint-disable-next-line no-await-in-loop
      await mx.setPushRuleActions('global', kind, pushRule.rule_id, actions);
      if (pushRule.enabled === false && mode !== NotificationMode.OFF)
        // eslint-disable-next-line no-await-in-loop
        await mx.setPushRuleEnabled('global', kind, pushRule.rule_id, true);
    }
  };

  // The arrow keys can pass over an option on the way to another: only the last pick counts.
  const choose = async (mode: NotificationMode) => {
    setPicked(mode);
    setFailed(false);
    wanted.current = mode;
    if (saving) return;
    setSaving(true);
    try {
      let applied: NotificationMode | undefined;
      while (wanted.current !== applied) {
        applied = wanted.current;
        // eslint-disable-next-line no-await-in-loop
        await apply(applied);
      }
    } catch {
      if (alive()) {
        setPicked(undefined);
        setFailed(true);
      }
    }
    if (alive()) setSaving(false);
  };

  if (rules.length === 0) return null;
  const value = picked ?? saved;

  let hint: React.ReactNode = description;
  if (failed)
    hint = (
      <span role="alert" style={{ color: color.Critical.Main }}>
        {tr('push.failed', "Couldn't change this. Try again.")}
      </span>
    );
  else if (value === undefined)
    hint = tr(
      'notification_settings.mixed',
      'You have different choices for parts of this. Pick one to set them all.'
    );

  return (
    <SettingTile
      title={title}
      description={hint}
      after={
        <>
          <Segmented
            label={title}
            options={[
              { value: NotificationMode.OFF, name: tr('notification_settings.off', 'Off') },
              {
                value: NotificationMode.Notify,
                name: tr('notification_settings.silent', 'Silent'),
              },
              {
                value: NotificationMode.NotifyLoud,
                name: tr('notification_settings.with_sound', 'Sound'),
              },
            ]}
            value={value}
            onChange={choose}
          />
          {action}
        </>
      }
    />
  );
}
