import React, { ChangeEventHandler, FormEventHandler, useCallback, useMemo, useState } from 'react';
import { IPushRule, PushRuleKind } from 'matrix-js-sdk';
import { Box, Button, Input, Spinner, Text, color } from 'folds';
import { X } from 'lucide-react';
import { SettingTile } from '../../../components/setting-tile';
import { useMatrixClient } from '../../../hooks/useMatrixClient';
import { getNotificationModeActions, NotificationMode } from '../../../hooks/useNotificationMode';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { useAlive } from '../../../hooks/useAlive';
import { FieldForm } from '../../settings-shell/settingsShell.css';
import { TipIconButton } from '../../tooltips/TipIconButton';
import { SettingsRow, SettingsSection } from '../SettingsSection';
import { tr } from '../../translation/tr';
import { RuleChoice } from './RuleChoice';
import { usePushRules } from './usePushRules';

function WordInput() {
  const mx = useMatrixClient();
  const alive = useAlive();
  const [word, setWord] = useState('');

  const [addState, add] = useAsyncCallback<unknown, unknown, [string]>(
    useCallback(
      (pattern) =>
        mx.addPushRule('global', PushRuleKind.ContentSpecific, pattern, {
          actions: getNotificationModeActions(NotificationMode.Notify, { highlight: true }),
          pattern,
        }),
      [mx]
    )
  );
  const adding = addState.status === AsyncStatus.Loading;

  const handleChange: ChangeEventHandler<HTMLInputElement> = (evt) => {
    setWord(evt.currentTarget.value);
  };

  const handleSubmit: FormEventHandler<HTMLFormElement> = (evt) => {
    evt.preventDefault();
    const pattern = word.trim();
    if (adding || !pattern) return;
    // A failure is shown from addState, and the word stays to try again.
    add(pattern)
      .then(() => {
        if (alive()) setWord('');
      })
      .catch(() => undefined);
  };

  return (
    <Box direction="Column" gap="100">
      <form className={FieldForm} onSubmit={handleSubmit}>
        <Box direction="Column">
          <Input
            required
            size="300"
            aria-label={tr('notification_settings.select_keyword', 'Notify me about a word')}
            placeholder={tr('notification_settings.word_example', 'A word or name')}
            value={word}
            onChange={handleChange}
            variant="Secondary"
            radii="300"
            readOnly={adding}
          />
        </Box>
        <Button
          size="300"
          variant="Secondary"
          fill="Soft"
          outlined
          radii="300"
          type="submit"
          disabled={adding}
          before={adding && <Spinner variant="Secondary" size="200" />}
        >
          <Text size="B300">{tr('notification_settings.add', 'Add')}</Text>
        </Button>
      </form>
      {addState.status === AsyncStatus.Error && (
        <Text role="alert" size="T200" style={{ color: color.Critical.Main }}>
          {tr('common.went_wrong', 'Something went wrong. Try again in a moment.')}
        </Text>
      )}
    </Box>
  );
}

function RemoveWord({ pushRule }: { pushRule: IPushRule }) {
  const mx = useMatrixClient();
  const [removeState, remove] = useAsyncCallback(
    useCallback(
      () => mx.deletePushRule('global', PushRuleKind.ContentSpecific, pushRule.rule_id),
      [mx, pushRule]
    )
  );
  const removing = removeState.status === AsyncStatus.Loading;

  return (
    <TipIconButton
      label={tr('notification_settings.remove_word', 'Remove “{{word}}”', {
        word: pushRule.pattern ?? '',
      })}
      onClick={() => remove().catch(() => undefined)}
      size="300"
      radii="300"
      variant="Surface"
      disabled={removing}
    >
      {removing ? <Spinner size="100" /> : <X size={16} aria-hidden />}
    </TipIconButton>
  );
}

export function Words() {
  const pushRules = usePushRules();
  const words = useMemo(
    () =>
      (pushRules.global.content ?? []).filter(
        (pushRule) => pushRule.default === false && typeof pushRule.pattern === 'string'
      ),
    [pushRules]
  );

  return (
    <SettingsSection title={tr('settings.section.keywords', 'Words')}>
      <SettingsRow>
        <SettingTile
          title={tr('notification_settings.select_keyword', 'Notify me about a word')}
          description={tr(
            'notification_settings.select_keyword_desc',
            'Any message with it alerts you.'
          )}
          after={<WordInput />}
        />
      </SettingsRow>
      {words.map((pushRule) => (
        <SettingsRow key={pushRule.rule_id}>
          <RuleChoice
            title={pushRule.pattern ?? ''}
            rules={[{ kind: PushRuleKind.ContentSpecific, pushRule }]}
            highlight
            action={<RemoveWord pushRule={pushRule} />}
          />
        </SettingsRow>
      ))}
    </SettingsSection>
  );
}
