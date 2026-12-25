import React from 'react';
import { SequenceCard } from '../../components/sequence-card';
import { SequenceCardStyle } from '../settings/styles.css';
import { SimplePage } from '../forge-theme/SimplePage';
import { tr } from '../translation/tr';
import { FeedbackForm } from './FeedbackForm';
import { SettingsRow, SettingsSection } from '../settings/SettingsSection';

const intro = () =>
  tr('feedback.intro', 'Report a bug, suggest an improvement or tell us anything else.');

export function FeedbackPage() {
  return (
    <SimplePage title={tr('feedback.title', 'Help & feedback')} lede={intro()}>
      <SequenceCard className={SequenceCardStyle} variant="SurfaceVariant" direction="Column">
        <FeedbackForm />
      </SequenceCard>
    </SimplePage>
  );
}

// The feedback form as a settings section, in Help & about.
export function FeedbackSection({ title }: { title?: string }) {
  return (
    <SettingsSection title={title ?? tr('feedback.send_title', 'Send feedback')}>
      <SettingsRow>
        <FeedbackForm />
      </SettingsRow>
    </SettingsSection>
  );
}
