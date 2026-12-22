import React, { ReactNode, useState } from 'react';
import { Box, Button, Spinner, Text, color } from 'folds';
import { ForgeDialog } from '../forge-theme/ForgeDialog';
import { tr } from '../translation/tr';
import { BreakWord } from '../../styles/Text.css';

type Props = {
  title: string;
  label: string;
  danger?: boolean;
  disabled?: boolean;
  children?: ReactNode;
  onCancel: () => void;
  onConfirm: () => Promise<unknown> | void;
  errorText?: (error: unknown) => string;
};

export function ConfirmAction({
  title,
  label,
  danger,
  disabled,
  children,
  onCancel,
  onConfirm,
  errorText,
}: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const submit = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await onConfirm();
      onCancel();
    } catch (e) {
      setError(
        errorText?.(e) ?? tr('common.went_wrong', 'Something went wrong. Please try again.')
      );
      setBusy(false);
    }
  };
  return (
    <ForgeDialog
      title={title}
      classNames={{ overlay: BreakWord }}
      onClose={() => !busy && onCancel()}
    >
      <Box direction="Column" gap="300" style={{ overflowWrap: 'anywhere' }} aria-busy={busy}>
        {children}
        {error && (
          <Text role="alert" size="T300" style={{ color: color.Critical.Main }}>
            {error}
          </Text>
        )}
      </Box>
      <Box gap="200" justifyContent="End" wrap="Wrap">
        <Button variant="Secondary" fill="Soft" outlined onClick={onCancel} disabled={busy}>
          <Text size="B300">{tr('common.cancel', 'Cancel')}</Text>
        </Button>
        <Button
          variant={danger ? 'Critical' : 'Primary'}
          fill={danger ? 'None' : 'Solid'}
          outlined={danger}
          onClick={submit}
          disabled={busy || disabled}
          before={busy ? <Spinner size="100" /> : undefined}
        >
          <Text size="B300">{label}</Text>
        </Button>
      </Box>
    </ForgeDialog>
  );
}
