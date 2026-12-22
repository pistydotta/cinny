import { useMemo } from 'react';
import { IPushRules } from 'matrix-js-sdk';
import { useAccountData } from '../../../hooks/useAccountData';
import { AccountDataEvent } from '../../../../types/matrix/accountData';

export const usePushRules = (): IPushRules => {
  const event = useAccountData(AccountDataEvent.PushRules);
  return useMemo(() => event?.getContent<IPushRules>() ?? { global: {} }, [event]);
};
