import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Icon, Icons, Scroll, IconButton } from 'folds';
import { getHomePath } from '../../pathUtils';
import {
  Page,
  PageContent,
  PageContentCenter,
  PageHeader,
  PageHero,
  PageHeroSection,
} from '../../../components/page';
import { ScreenSize, useScreenSizeContext } from '../../../hooks/useScreenSize';
import { BackRouteHandler } from '../../../components/BackRouteHandler';
import { CreateRoomForm } from '../../../features/create-room';
import { CreateRoomType } from '../../../components/create-room/types';
import { newRoomTitle } from '../../../features/create-room/RoomFormActions';
import { useRoomNavigate } from '../../../hooks/useRoomNavigate';

export function HomeCreateRoom() {
  const screenSize = useScreenSizeContext();
  const [type, setType] = useState(CreateRoomType.TextRoom);
  const navigate = useNavigate();

  const { navigateRoom } = useRoomNavigate();

  return (
    <Page>
      {screenSize === ScreenSize.Mobile && (
        <PageHeader balance outlined={false}>
          <Box grow="Yes" alignItems="Center" gap="200">
            <BackRouteHandler>
              {(onBack) => (
                <IconButton onClick={onBack}>
                  <Icon src={Icons.ArrowLeft} />
                </IconButton>
              )}
            </BackRouteHandler>
          </Box>
        </PageHeader>
      )}
      <Box grow="Yes">
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <PageContentCenter>
              <PageHeroSection>
                <Box direction="Column" gap="700">
                  <PageHero
                    icon={<Icon size="600" src={Icons.Hash} />}
                    title={newRoomTitle(type)}
                    subTitle="Build a Room for Real-Time Conversations."
                  />
                  <CreateRoomForm
                    type={type}
                    onTypeChange={setType}
                    onCancel={() => navigate(getHomePath())}
                    onCreate={navigateRoom}
                  />
                </Box>
              </PageHeroSection>
            </PageContentCenter>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
