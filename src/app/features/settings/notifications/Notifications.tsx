import React from 'react';
import { SystemNotification } from './SystemNotification';
import { WhatNotifiesYou } from './WhatNotifiesYou';
import { Words } from './Words';
import { RoomOverrides } from './RoomOverrides';

export function Notifications() {
  return (
    <>
      <SystemNotification />
      <WhatNotifiesYou />
      <RoomOverrides />
      <Words />
    </>
  );
}
