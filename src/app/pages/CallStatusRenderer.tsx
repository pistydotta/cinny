import React from 'react';
import { useCallEmbed } from '../hooks/useCallEmbed';
import { CallStatus } from '../features/call-status';
import { useSelectedRoom } from '../hooks/router/useSelectedRoom';
import { ScreenSize, useScreenSizeContext } from '../hooks/useScreenSize';
import { ShareAutoWatch } from '../features/screen-share/ShareAutoWatch';
import { ShareIssueNotice } from '../features/screen-share/ShareIssueNotice';
import { CallCardDock } from '../features/screen-share/CallCardDock';

export function CallStatusRenderer() {
  const callEmbed = useCallEmbed();
  const selectedRoom = useSelectedRoom();

  const screenSize = useScreenSizeContext();

  if (!callEmbed) return null;

  const hidden = screenSize === ScreenSize.Mobile && callEmbed.roomId === selectedRoom;
  const status = !hidden && <CallStatus callEmbed={callEmbed} />;

  return (
    <>
      <ShareAutoWatch callEmbed={callEmbed} />
      <ShareIssueNotice callEmbed={callEmbed} />
      {screenSize === ScreenSize.Mobile ? <CallCardDock>{status}</CallCardDock> : status}
    </>
  );
}
