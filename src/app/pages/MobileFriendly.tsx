import { ReactNode } from 'react';
import { useMatch } from 'react-router-dom';
import { ScreenSize, useScreenSizeContext } from '../hooks/useScreenSize';
import { useShortScreen } from '../features/games/ui/shortScreen';
import {
  ABOUT_PATH,
  DIRECT_PATH,
  EXPLORE_PATH,
  FRIENDS_PATH,
  GAMES_PATH,
  HOME_PATH,
  INBOX_PATH,
  SPACE_PATH,
} from './paths';

type MobileFriendlyClientNavProps = {
  children: ReactNode;
};
export function MobileFriendlyClientNav({ children }: MobileFriendlyClientNavProps) {
  const screenSize = useScreenSizeContext();
  const homeMatch = useMatch({ path: HOME_PATH, caseSensitive: true, end: true });
  const directMatch = useMatch({ path: DIRECT_PATH, caseSensitive: true, end: true });
  const spaceMatch = useMatch({ path: SPACE_PATH, caseSensitive: true, end: true });
  const exploreMatch = useMatch({ path: EXPLORE_PATH, caseSensitive: true, end: true });
  const inboxMatch = useMatch({ path: INBOX_PATH, caseSensitive: true, end: true });
  // blazeroom's own full pages fit SPACE_PATH's pattern too; on a phone they replace the rail
  // and have their own back button.
  const friendsMatch = useMatch({ path: FRIENDS_PATH, caseSensitive: true, end: true });
  const gamesMatch = useMatch({ path: GAMES_PATH, caseSensitive: true, end: true });
  const aboutMatch = useMatch({ path: ABOUT_PATH, caseSensitive: true, end: true });
  // A phone held sideways is wider than the mobile breakpoint; a game needs all of it.
  const gameMatch = useMatch({ path: `${GAMES_PATH}:game/*`, caseSensitive: true });
  const shortScreen = useShortScreen();
  const ownPage = friendsMatch || gamesMatch || aboutMatch;

  if (gameMatch && shortScreen) return null;

  if (
    screenSize === ScreenSize.Mobile &&
    (ownPage || !(homeMatch || directMatch || spaceMatch || exploreMatch || inboxMatch))
  ) {
    return null;
  }

  return children;
}

type MobileFriendlyPageNavProps = {
  path: string;
  children: ReactNode;
};
export function MobileFriendlyPageNav({ path, children }: MobileFriendlyPageNavProps) {
  const screenSize = useScreenSizeContext();
  const exactPath = useMatch({
    path,
    caseSensitive: true,
    end: true,
  });

  if (screenSize === ScreenSize.Mobile && !exactPath) {
    return null;
  }

  return children;
}
