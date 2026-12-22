import { IPushRules, RuleId } from 'matrix-js-sdk';
import { getNotificationMode, NotificationMode } from '../../../hooks/useNotificationMode';
import { getPushRule, PushRuleData } from '../../../hooks/usePushRule';

// Matrix keeps a rule per kind of message (encrypted or not, by name, by ID...). One choice here
// covers the rules that mean the same thing to a person.
export const RULE_GROUPS = {
  direct: { ruleIds: [RuleId.DM, RuleId.EncryptedDM], highlight: false },
  rooms: { ruleIds: [RuleId.Message, RuleId.EncryptedMessage], highlight: false },
  mentions: {
    ruleIds: [RuleId.IsUserMention, RuleId.ContainsDisplayName, RuleId.ContainsUserName],
    highlight: true,
  },
  everyone: { ruleIds: [RuleId.IsRoomMention, RuleId.AtRoomNotification], highlight: true },
};

// The rules the server has; an older one may lack some, and those can't be changed.
export const presentRules = (pushRules: IPushRules, ruleIds: RuleId[]): PushRuleData[] =>
  ruleIds
    .map((ruleId) => getPushRule(pushRules, ruleId))
    .filter((rule): rule is PushRuleData => !!rule);

// What all of them do, or undefined when they differ: someone set them apart in another client or
// in the old settings, and showing one of the values would hide the rest.
export const sharedMode = (rules: PushRuleData[]): NotificationMode | undefined => {
  const modes = new Set(
    rules.map(({ pushRule }) =>
      pushRule.enabled === false ? NotificationMode.OFF : getNotificationMode(pushRule.actions)
    )
  );
  return modes.size === 1 ? Array.from(modes)[0] : undefined;
};
