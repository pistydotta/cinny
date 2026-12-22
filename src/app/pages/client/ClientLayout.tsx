import React, { ReactNode } from 'react';
import { Box } from 'folds';
import { Toaster } from '../../components/toast';
import { WordSwapEffect } from '../../features/word-swap/WordSwapEffect';
import { EncryptionSetup } from '../../features/encryption-setup/EncryptionSetup';
import { GuestBanner } from '../../features/guest/GuestBanner';
import { AppUpdateBanner } from '../../features/app-update/AppUpdateBanner';

type ClientLayoutProps = {
  nav: ReactNode;
  children: ReactNode;
};
export function ClientLayout({ nav, children }: ClientLayoutProps) {
  return (
    <Box grow="Yes" direction="Column">
      <AppUpdateBanner />
      <EncryptionSetup />
      <GuestBanner />
      <Box grow="Yes">
        <Box shrink="No">{nav}</Box>
        <Box grow="Yes">{children}</Box>
        <Toaster />
        <WordSwapEffect />
      </Box>
    </Box>
  );
}
