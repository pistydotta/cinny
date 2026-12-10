import React from 'react';
import { Button, Spinner, Text } from 'folds';
import { tr } from '../translation/tr';
import * as css from './settingsShell.css';

type SaveBarProps = {
  saving: boolean;
  failed: boolean;
  canSave: boolean;
  onSave: () => void;
  onUndo: () => void;
};

// The one way a tab saves what was typed into it: it shows at the foot of the tab while something
// differs from what is saved, instead of a Save beside each field.
export function SaveBar({ saving, failed, canSave, onSave, onUndo }: SaveBarProps) {
  return (
    <div
      className={css.SaveBar}
      role="region"
      aria-label={tr('settings.save_bar.label', 'Unsaved changes')}
    >
      <Text size="T300" className={css.SaveBarText} aria-live="polite">
        {failed
          ? tr('settings.save_bar.failed', 'Could not save. Try again.')
          : tr('settings.save_bar.changed', 'You have unsaved changes')}
      </Text>
      <div className={css.SaveBarActions}>
        <Button
          size="300"
          variant="Secondary"
          fill="Soft"
          radii="300"
          disabled={saving}
          onClick={onUndo}
        >
          <Text size="B300">{tr('settings.save_bar.undo', 'Undo')}</Text>
        </Button>
        <Button
          size="300"
          variant="Primary"
          fill="Solid"
          radii="300"
          disabled={saving || !canSave}
          onClick={onSave}
          before={saving && <Spinner variant="Primary" fill="Solid" size="100" />}
        >
          <Text size="B300">{tr('settings.save_bar.save', 'Save changes')}</Text>
        </Button>
      </div>
    </div>
  );
}
