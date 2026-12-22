import React, { PointerEvent, useRef, useState } from 'react';
import { Button, Icon, IconSrc, Icons, Text } from 'folds';
import classNames from 'classnames';
import CinnySVG from '../../../../public/res/svg/cinny.svg';
import { AuthSecondary, AuthSubmit } from '../auth-card';
import { Logo, LogoTile } from '../auth-card/authCard.css';
import { DESKTOP_DOWNLOAD_URL, isDesktopApp } from '../desktop-download/desktopDownload';
import { ANDROID_DOWNLOAD_URL, isAndroidApp } from '../android-app/androidApp';
import { useGuestEntryLabel } from '../guest/GuestEntryLink';
import { tr } from '../translation/tr';
import * as css from './authShowcase.css';

// Friends get a link to a login form they've never seen, which is what a phishing page looks
// like. This shows them the app working and says plainly what it never asks for.
// The pictures are staged with made-up people and messages: this folder is public.
type Slide = {
  id: string;
  label: string;
  src: string;
  alt: string;
  caption: string;
};

const slides = (): Slide[] => [
  {
    id: 'chat',
    label: tr('auth_showcase.tab_chat', 'Chat'),
    src: new URL('./shot-chat.webp', import.meta.url).href,
    alt: tr(
      'auth_showcase.alt_chat',
      'A server with text channels on the left and a conversation between friends'
    ),
    caption: tr(
      'auth_showcase.caption_chat',
      'Servers with channels, like Discord, and private chats with end-to-end encryption.'
    ),
  },
  {
    id: 'truco',
    label: tr('auth_showcase.tab_truco', 'Truco'),
    src: new URL('./shot-truco.webp', import.meta.url).href,
    alt: tr('auth_showcase.alt_truco', 'A game of Truco between four friends'),
    caption: tr(
      'auth_showcase.caption_truco',
      'Truco and Fodinha with friends, or against bots when someone is missing.'
    ),
  },
  {
    id: 'poker',
    label: tr('auth_showcase.tab_poker', 'Poker'),
    src: new URL('./shot-poker.webp', import.meta.url).href,
    alt: tr('auth_showcase.alt_poker', 'A poker table with five friends, after the flop'),
    caption: tr(
      'auth_showcase.caption_poker',
      'Poker with friends. Chips are play money: nothing is bought or cashed out.'
    ),
  },
  {
    id: 'chess',
    label: tr('auth_showcase.tab_chess', 'Chess'),
    src: new URL('./shot-chess.webp', import.meta.url).href,
    alt: tr('auth_showcase.alt_chess', 'A timed game of chess between two friends'),
    caption: tr(
      'auth_showcase.caption_chess',
      'Timed chess against a friend, or against the computer.'
    ),
  },
  {
    id: 'football',
    label: tr('auth_showcase.tab_football', 'Football'),
    src: new URL('./shot-football.webp', import.meta.url).href,
    alt: tr(
      'auth_showcase.alt_football',
      'A 3D football match in the app, seen from the TV camera'
    ),
    caption: tr(
      'auth_showcase.caption_football',
      'FIFUMA: a 3D match against the computer, or online up to four a side.'
    ),
  },
];

const SHOWCASE_ID = 'blazeroom-about';
const START_ID = `${SHOWCASE_ID}-start`;
const BACK_ID = `${SHOWCASE_ID}-back`;

// After the step changes, the button that was pressed is gone: focus goes to the one that
// leads back, once React has shown it.
const focusLater = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());

function Feature({ icon, children }: { icon: IconSrc; children: React.ReactNode }) {
  return (
    <li className={css.Feature}>
      <Icon size="100" src={icon} />
      <span>{children}</span>
    </li>
  );
}

// At the foot of the card, next to where the password is typed: one quiet line that opens.
// It starts open where the password is made. On wide screens the sign-up page shows it under
// the showcase instead, so the long sign-up card fits without scrolling.
export function AuthSafety({ open, place }: { open: boolean; place?: 'card' | 'showcase' }) {
  return (
    <details className={css.Safety} data-place={place} open={open}>
      <summary className={css.SafetySummary}>
        <Icon size="100" src={Icons.ShieldLock} />
        <span className={css.SafetyTitle}>
          {tr('auth_showcase.never_title', 'What we never ask for')}
        </span>
        <Icon className={css.SafetyChevron} size="100" src={Icons.ChevronBottom} />
      </summary>
      <ul className={css.SafetyList}>
        <li>
          {tr(
            'auth_showcase.never_discord',
            'This is not Discord. Make a password just for here: not the one you use for Discord, email or your bank.'
          )}
        </li>
        <li>
          {tr(
            'auth_showcase.never_data',
            'No phone number, ID, card or Pix. Signing up and using it is free.'
          )}
        </li>
        <li>
          {tr(
            'auth_showcase.never_code',
            'Nobody here will ever message you asking for your password or a code.'
          )}
        </li>
      </ul>
    </details>
  );
}

export function AuthShowcase({ safety }: { safety?: boolean }) {
  const list = slides();
  const [index, setIndex] = useState(0);
  // Turns itself until the person picks a picture; then it's theirs to move.
  const [auto, setAuto] = useState(true);
  const swipeFrom = useRef<number>();
  const slide = list[index];
  const inApp = isDesktopApp(navigator.userAgent) || isAndroidApp(navigator.userAgent);

  const pick = (next: number) => {
    setAuto(false);
    setIndex((next + list.length) % list.length);
  };

  const swipeEnd = (event: PointerEvent) => {
    const from = swipeFrom.current;
    swipeFrom.current = undefined;
    if (from === undefined) return;
    const dx = event.clientX - from;
    if (Math.abs(dx) > 40) pick(index + (dx < 0 ? 1 : -1));
  };

  return (
    <section className={css.Showcase} aria-labelledby={`${SHOWCASE_ID}-title`}>
      <div className={css.Intro}>
        <div className={css.Brand}>
          <span className={LogoTile}>
            <img className={Logo} src={CinnySVG} alt="" />
          </span>
          blazeroom
        </div>
        <h2 id={`${SHOWCASE_ID}-title`} className={css.Title}>
          {tr('auth_showcase.title', "Our group's chat, with calls and games")}
        </h2>
        <p className={css.Body}>
          {tr(
            'auth_showcase.body',
            'A private, free server for people who got an invite from a friend.'
          )}
        </p>
      </div>

      <div className={css.Carousel}>
        <div
          id={`${SHOWCASE_ID}-shot`}
          role="tabpanel"
          aria-labelledby={`${SHOWCASE_ID}-tab-${slide.id}`}
          className={css.Frame}
          onPointerDown={(event) => {
            swipeFrom.current = event.clientX;
          }}
          onPointerUp={swipeEnd}
          onPointerCancel={() => {
            swipeFrom.current = undefined;
          }}
        >
          {list.map((item, i) => (
            <img
              key={item.id}
              className={css.Picture}
              data-active={i === index}
              src={item.src}
              alt={i === index ? item.alt : ''}
              aria-hidden={i !== index}
              draggable={false}
            />
          ))}
        </div>

        <div className={css.Tabs} role="tablist" aria-label={tr('auth_showcase.tabs', 'Pictures')}>
          {list.map((item, i) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${SHOWCASE_ID}-tab-${item.id}`}
              aria-selected={i === index}
              aria-controls={`${SHOWCASE_ID}-shot`}
              tabIndex={i === index ? 0 : -1}
              className={css.Tab}
              onClick={() => pick(i)}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                const next =
                  (index + (event.key === 'ArrowRight' ? 1 : -1) + list.length) % list.length;
                pick(next);
                document.getElementById(`${SHOWCASE_ID}-tab-${list[next].id}`)?.focus();
              }}
            >
              <span className={css.Track}>
                {i === index && (
                  <span
                    key={`${item.id}-${auto}`}
                    className={css.Fill}
                    data-auto={auto}
                    onAnimationEnd={() => setIndex((index + 1) % list.length)}
                  />
                )}
              </span>
              {item.label}
            </button>
          ))}
        </div>
        <p className={css.Caption}>{slide.caption}</p>
      </div>

      <ul className={css.Features} aria-label={tr('auth_showcase.also', 'Also')}>
        <Feature icon={Icons.Phone}>
          {tr('auth_showcase.feature_calls', 'Voice and video calls')}
        </Feature>
        <Feature icon={Icons.ScreenShare}>
          {tr('auth_showcase.feature_screen', 'Screen sharing')}
        </Feature>
        <Feature icon={Icons.Headphone}>
          {tr('auth_showcase.feature_music', 'Music in the call')}
        </Feature>
        {!inApp && (
          <Feature icon={Icons.Download}>
            <a href={DESKTOP_DOWNLOAD_URL}>{tr('auth_showcase.windows', 'Windows')}</a>
            {' · '}
            <a href={ANDROID_DOWNLOAD_URL}>{tr('auth_showcase.android', 'Android')}</a>
          </Feature>
        )}
      </ul>
      {safety && <AuthSafety open place="showcase" />}
    </section>
  );
}

// The phone's first screen ends with these, kept at the bottom while the showcase scrolls.
// Whoever came by a sign-up link gets that as the main button.
export function AuthWelcome({
  register,
  onLogin,
  onRegister,
  onGuest,
}: {
  register: boolean;
  onLogin: () => void;
  onRegister: () => void;
  onGuest: () => void;
}) {
  const guestLabel = useGuestEntryLabel();
  const start = (go: () => void) => () => {
    go();
    focusLater(BACK_ID);
  };
  const login = start(onLogin);
  const signUp = start(onRegister);
  return (
    <div className={css.Welcome}>
      <Button
        id={START_ID}
        type="button"
        variant="Primary"
        size="400"
        className={classNames(AuthSubmit, css.WelcomeButton)}
        onClick={register ? signUp : login}
      >
        <Text as="span" size="B400">
          {register
            ? tr('auth_showcase.start_register', 'Create account')
            : tr('auth_showcase.start_login', 'Log in')}
        </Text>
      </Button>
      <button
        type="button"
        className={classNames(AuthSecondary, css.WelcomeButton)}
        onClick={register ? login : signUp}
      >
        {register
          ? tr('auth_showcase.have_account', 'I already have an account')
          : tr('auth_showcase.start_register', 'Create account')}
      </button>
      {!register && (
        <button
          type="button"
          className={classNames(AuthSecondary, css.WelcomeButton)}
          onClick={start(onGuest)}
        >
          {guestLabel}
        </button>
      )}
    </div>
  );
}

export function AuthBack({ onBack }: { onBack: () => void }) {
  return (
    <button
      id={BACK_ID}
      type="button"
      className={css.Back}
      onClick={() => {
        onBack();
        focusLater(START_ID);
      }}
    >
      <Icon size="100" src={Icons.ArrowLeft} />
      {tr('auth_showcase.back', 'Back')}
    </button>
  );
}
