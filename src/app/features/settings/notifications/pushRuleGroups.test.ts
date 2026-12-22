import { IPushRules, PushRuleKind, RuleId } from 'matrix-js-sdk';
import { describe, expect, it } from 'vitest';
import { getNotificationModeActions, NotificationMode } from '../../../hooks/useNotificationMode';
import { presentRules, sharedMode } from './pushRuleGroups';

const rule = (ruleId: string, mode: NotificationMode, enabled = true) => ({
  rule_id: ruleId,
  default: true,
  enabled,
  actions: getNotificationModeActions(mode, { highlight: true }),
});

const rules = (override: ReturnType<typeof rule>[], content: ReturnType<typeof rule>[] = []) =>
  ({ global: { override, content } } as unknown as IPushRules);

const MENTIONS = [RuleId.IsUserMention, RuleId.ContainsDisplayName, RuleId.ContainsUserName];

describe('one choice for several push rules', () => {
  it('shows the value they share, whatever their kind', () => {
    const found = presentRules(
      rules(
        [
          rule(RuleId.IsUserMention, NotificationMode.NotifyLoud),
          rule(RuleId.ContainsDisplayName, NotificationMode.NotifyLoud),
        ],
        [rule(RuleId.ContainsUserName, NotificationMode.NotifyLoud)]
      ),
      MENTIONS
    );
    expect(found.map(({ kind }) => kind)).toEqual([
      PushRuleKind.Override,
      PushRuleKind.Override,
      PushRuleKind.ContentSpecific,
    ]);
    expect(sharedMode(found)).toBe(NotificationMode.NotifyLoud);
  });

  it('shows none when they differ', () => {
    const found = presentRules(
      rules([
        rule(RuleId.IsUserMention, NotificationMode.NotifyLoud),
        rule(RuleId.ContainsDisplayName, NotificationMode.Notify),
      ]),
      MENTIONS
    );
    expect(sharedMode(found)).toBeUndefined();
  });

  it('leaves out rules the server does not have', () => {
    const found = presentRules(
      rules([rule(RuleId.IsUserMention, NotificationMode.Notify)]),
      MENTIONS
    );
    expect(found).toHaveLength(1);
    expect(sharedMode(found)).toBe(NotificationMode.Notify);
  });

  it('counts a disabled rule as off', () => {
    const found = presentRules(
      rules([rule(RuleId.IsUserMention, NotificationMode.NotifyLoud, false)]),
      MENTIONS
    );
    expect(sharedMode(found)).toBe(NotificationMode.OFF);
  });
});
