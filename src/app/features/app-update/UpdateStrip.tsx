import React, { ReactNode } from 'react';
import { Box, Icon, IconButton, Icons, Text } from 'folds';
import { tr } from '../translation/tr';
import * as css from './appUpdate.css';

type UpdateStripProps = {
  text: string;
  inCall: boolean;
  action: ReactNode;
  onClose: () => void;
};

/** One line across the top of the app: what's new, the button for it, and a way to close it. */
export function UpdateStrip({ text, inCall, action, onClose }: UpdateStripProps) {
  return (
    <Box className={css.Strip} shrink="No" alignItems="Center" role="status">
      <Icon className={css.Icon} size="100" src={Icons.Reload} />
      <Text className={css.Text} size="T300">
        {text}
        {inCall && (
          <span className={css.Hint}> {tr('app_update.after_call', 'Update after the call.')}</span>
        )}
      </Text>
      {action}
      <IconButton
        className={css.Close}
        onClick={onClose}
        size="300"
        radii="300"
        variant="Surface"
        fill="None"
        aria-label={tr('common.close', 'Close')}
      >
        <Icon size="100" src={Icons.Cross} />
      </IconButton>
    </Box>
  );
}
