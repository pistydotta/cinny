import React from 'react';
import { SystemNotification } from './SystemNotification';
import { WhatNotifiesYou } from './WhatNotifiesYou';
import { Words } from './Words';

export function Notifications() {
  return (
    <>
      <SystemNotification />
      <WhatNotifiesYou />
      <Words />
    </>
  );
}
