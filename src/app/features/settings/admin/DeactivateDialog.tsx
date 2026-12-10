import React, { useState } from 'react';
import { Box, Button, Spinner, Text } from 'folds';
import { tr } from '../../translation/tr';
import { ManagedUser } from '../../admin/adminApi';
import { ForgeDialog } from '../../forge-theme/ForgeDialog';

type DeactivateDialogProps = {
  user: ManagedUser;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
};
export function DeactivateDialog({ user, onConfirm, onClose }: DeactivateDialogProps) {
  const [busy, setBusy] = useState(false);
  const values = { userId: user.userId };

  const handleConfirm = async () => {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    onClose();
  };

  return (
    <ForgeDialog
      title={tr('admin.deactivate.title', 'Deactivate {{userId}}?', values)}
      onClose={() => !busy && onClose()}
    >
      <Box direction="Column" gap="200">
        <Text size="T300">
          {tr(
            'admin.deactivate.body',
            "This can't be undone. The account is signed out everywhere and can't log in again, and its friendships and invite links are removed."
          )}
        </Text>
        <Text size="T300" priority="400">
          {tr(
            'admin.deactivate.username_taken',
            'The username {{userId}} stays reserved: it can’t be used for another account.',
            values
          )}
        </Text>
      </Box>
      <Box gap="200" justifyContent="End">
        <Button variant="Secondary" fill="Soft" outlined onClick={onClose} disabled={busy}>
          <Text size="B400">{tr('common.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          variant="Critical"
          onClick={handleConfirm}
          disabled={busy}
          before={busy ? <Spinner variant="Critical" fill="Solid" size="200" /> : undefined}
        >
          <Text size="B400">{tr('admin.deactivate.confirm', 'Deactivate')}</Text>
        </Button>
      </Box>
    </ForgeDialog>
  );
}
