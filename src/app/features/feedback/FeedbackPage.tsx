import React from 'react';
import { Box } from 'folds';
import { SimplePage } from '../forge-theme/SimplePage';
import { tr } from '../translation/tr';
import { FeedbackForm } from './FeedbackForm';
import { SectionTitle } from '../settings/SettingsPage';

const intro = () =>
  tr('feedback.intro', 'Report a bug, suggest an improvement or tell us anything else.');

export function FeedbackPage() {
  return (
    <SimplePage title={tr('feedback.title', 'Help & feedback')} lede={intro()}>
      <FeedbackForm />
    </SimplePage>
  );
}

// The feedback form as a settings section, on the Help & about tab.
export function FeedbackSection() {
  return (
    <Box direction="Column" gap="100">
      <SectionTitle title={tr('feedback.send_title', 'Send feedback')} description={intro()} />
      <FeedbackForm />
    </Box>
  );
}
