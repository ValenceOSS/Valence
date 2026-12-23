import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { useQuery } from '@tanstack/react-query';
import { useHrefOf } from '@ValenceScreens/navigation/useHrefOf';
import { NOTHING_OPEN } from '@ValenceScreens/navigation/NOTHING_OPEN';
import {
  BookOpen as BookOpenIcon,
  Headphones as HeadphonesIcon,
  Broadcast as BroadcastIcon,
  Calendar as CalendarIcon,
  CircleUser as CircleUserIcon,
  Compass as CompassIcon,
  Film as FilmIcon,
  Flame as FlameIcon,
  Heart as HeartIcon,
  Home as HomeIcon,
  Search as SearchIcon,
  Tv as TvIcon,
} from '@keyline-icons/react/duotone';
import {
  BookOpen as BookOpenFilledIcon,
  Headphones as HeadphonesFilledIcon,
  Broadcast as BroadcastFilledIcon,
  Calendar as CalendarFilledIcon,
  CircleUser as CircleUserFilledIcon,
  Compass as CompassFilledIcon,
  Dice5 as Dice5FilledIcon,
  Fullscreen as FullscreenFilledIcon,
  Download as DownloadFilledIcon,
  Film as FilmFilledIcon,
  Flame as FlameFilledIcon,
  Heart as HeartFilledIcon,
  Home as HomeFilledIcon,
  Laptop as LaptopFilledIcon,
  LogOut as LogOutFilledIcon,
  Plus as PlusFilledIcon,
  UserCog as UserCogFilledIcon,
  CircleQuestion as CircleQuestionFilledIcon,
  Search as SearchFilledIcon,
  Settings as SettingsFilledIcon,
  Tv as TvFilledIcon,
} from '@keyline-icons/react/fill';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useMotionValue, useMotionValueEvent } from 'motion/react';
import { Button } from '@ValenceLabs/core/components/Button/Button';
import { ButtonMenu } from '@ValenceLabs/core/components/ButtonMenu/ButtonMenu';
import { DropdownGroup } from '@ValenceLabs/core/components/DropdownGroup/DropdownGroup';
import { DropdownItem } from '@ValenceLabs/core/components/DropdownItem/DropdownItem';
import { DropdownRadioGroup } from '@ValenceLabs/core/components/DropdownRadioGroup/DropdownRadioGroup';
import { DropdownRadioItem } from '@ValenceLabs/core/components/DropdownRadioItem/DropdownRadioItem';
import { MoodBackground } from '@ValenceLabs/core/components/MoodBackground/MoodBackground';
import { Separator } from '@ValenceLabs/core/components/Separator/Separator';
import type { Glyph } from '@ValenceLabs/core/components/Glyph/Glyph';
import type { TabNavItem } from '@ValenceLabs/core/components/Tabs/Tabs.types';
import { cn } from '@ValenceLabs/core/functions/cn';
import { thePageScroller } from '@ValenceLabs/core/functions/thePageScroller';
import { usePageScroll } from '@ValenceScreens/scrolling/usePageScroll';
import { ShellBar } from './components/ShellBar/ShellBar';
import { useTheme } from '@ValenceClient/shell/useTheme';
import { THEME_CHOICES } from '@ValenceScreens/theme/themeChoices';
import { useMotion } from '@ValenceClient/shell/useMotion';
import { MOTION_CHOICES } from '@ValenceScreens/motion/motionChoices';
import { BROWSE_SECTIONS } from './AppShell.types';
import { BrandMark } from '@ValenceScreens/components/BrandMark/BrandMark';
import { ShellHistory } from './components/ShellHistory/ShellHistory';
import { AccountFace } from '@ValenceScreens/components/AppShell/components/AccountFace/AccountFace';
import type { ReactNode } from 'react';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';
import type { AppShellProps, ShellSection } from './AppShell.types';
import { say } from '@ValenceI18n/say';
import { DESKTOP_APP_ADDRESS } from '@ValenceScreens/desktop/DESKTOP_APP_ADDRESS';
import { desktopAppOffer } from '@ValenceScreens/desktop/desktopAppOffer';

const HELP_ADDRESS = 'https://docs.getvalence.app/start/faq';

const SOLID_WITHIN = 64;

const SHEET_SOLID_BY = 0.5;

const MARKS_PLACE = 'valence-mark';

const TILES_AT_LEAST = 3;

/**
 * How far the bar should be painted in, given how far the page has scrolled.
 *
 * Solid by the time the page's content reaches the bar, and not before — so on a page that opens on
 * a hero, which is a long scroll before anything passes underneath, the bar arrives gradually over
 * all of it. Where the content begins is read from the element that says it meets the bar; a page
 * without one begins its content just below the bar, and fills over the first few pixels instead.
 *
 * The same answer is put on the shell as `--content-reach`, so the sheet the rows ride up on can fade
 * in by it too — clear over the hero at the top of the page, solid by the time it reaches the bar.
 *
 * @param travelled - How far the page has scrolled.
 * @returns How solid, from nothing to one.
 */
const howSolid = (travelled: number): number => {
  const meets = document.querySelector<HTMLElement>('[data-meets-bar]');
  const bar = document.querySelector<HTMLElement>('.valence-navbar')?.offsetHeight ?? SOLID_WITHIN;

  const reach =
    meets === null
      ? SOLID_WITHIN
      : Math.max(meets.getBoundingClientRect().top + travelled - bar, SOLID_WITHIN);

  return Math.min(Math.max(travelled / reach, 0), 1);
};

const STOCKED_ONLY: ReadonlySet<ShellSection> = new Set([
  'shows',
  'films',
  'live',
  'read',
  'music',
]);

const SURPRISE_LABELS: Record<LibraryKind, string> = {
  movies: say('common.aFilm2'),
  shows: say('common.aSeries2'),
  anime: say('screens.appShell.someAnime'),
  music: say('screens.appShell.somethingToListenTo'),
  books: say('screens.appShell.somethingToRead'),
  audiobooks: say('screens.appShell.somethingToListenTo'),
};

const SECTION_ICONS: Record<ShellSection, Glyph> = {
  home: HomeIcon,
  shows: TvIcon,
  films: FilmIcon,
  live: BroadcastIcon,
  new: FlameIcon,
  favourites: HeartIcon,
  read: BookOpenIcon,
  music: HeadphonesIcon,
  requests: CompassIcon,
  calendar: CalendarIcon,
  search: SearchIcon,
  account: CircleUserIcon,
};

const ACTIVE_SECTION_ICONS: Record<ShellSection, Glyph> = {
  home: HomeFilledIcon,
  shows: TvFilledIcon,
  films: FilmFilledIcon,
  live: BroadcastFilledIcon,
  new: FlameFilledIcon,
  favourites: HeartFilledIcon,
  read: BookOpenFilledIcon,
  music: HeadphonesFilledIcon,
  requests: CompassFilledIcon,
  calendar: CalendarFilledIcon,
  search: SearchFilledIcon,
  account: CircleUserFilledIcon,
};

const SECTION_LABELS: Record<ShellSection, string> = {
  home: say('common.home'),
  shows: say('common.shows'),
  films: say('common.films'),
  live: say('common.liveTv'),
  new: say('common.newPopular'),
  favourites: say('common.favourites'),
  read: say('common.books'),
  music: say('common.audio'),
  requests: say('common.explore'),
  calendar: say('common.calendar'),
  search: say('common.search'),
  account: say('common.account'),
};

/**
 * The frame every page is drawn inside: the bar along the top, the light behind, and the footer at
 * the end of the scroll. The bar is clear until the page has been scrolled and painted in after, so
 * the top of a page is the page rather than chrome laid over it. Sections arrive rather than appear.
 * Where a page is scrolled to is left to the router: a page opened afresh starts at the top, and going
 * back to one puts it where it was left. A child's profile is offered neither help nor the desktop
 * app, which are for the grown-ups.
 *
 * @param section - Which section is showing.
 * @param onSectionChange - Told which section was chosen.
 * @param children - The page itself.
 * @param isFitted - Whether the section fills the window exactly and scrolls inside itself, as the
 *   music section's cards do, so the page around it has nothing to scroll.
 * @param dock - What stays along the foot of every section, such as the music playing. It is kept
 *   apart from the page, which arrives afresh with each section, so it is there throughout rather
 *   than arriving again with every page.
 * @param background - What lights the page from behind, which is the house's own lights where
 *   nothing is given.
 * @param isAdministrator - Whether to offer the admin section at all.
 * @param isDownloadsOpen - Whether the downloads dialog is raised.
 * @param onOpenDownloads - Told to raise the downloads dialog, where the bar offers it at all.
 * @param isSearchOpen - Whether the search drawer is raised.
 * @param onOpenSearch - Told to raise the search drawer.
 * @param onOpenAdmin - Told to leave for the server page, from the account menu.
 * @param isAccountOpen - Whether the account dialog is raised, which lights the bar's face.
 * @param onOpenAccount - Told to raise the account dialog.
 * @param isOwnersProfile - Whether the profile watching owns the account, which the menu calls the
 *   account rather than the profile.
 * @param avatar - The face to draw on the account control.
 * @param accountName - The name of whoever is watching, drawn beside their face.
 * @param onSignOut - Told to end the session.
 * @param profiles - The account's profiles, listed at the top of the account menu to move between,
 *   where it has more than one. The owner sees at least three faces there, the room left filled
 *   with blank faces with a plus that open the way to add one.
 * @param onChooseProfile - Told which of them to move to.
 * @param onManageProfiles - Told to open the account's profiles, offered to the account's owner.
 * @param onAddProfile - Told to open the account's profiles on the way to add one, offered to the
 *   owner beside their faces.
 * @param isWallOpen - Whether the wall of every poster is showing.
 * @param onOpenWall - Told to show the wall of every poster, where there is one.
 * @param onSurprise - Told to choose something at random, optionally from one kind of library.
 * @param libraryKinds - Which kinds of library there are, which decides whether the dice offer a
 *   menu or simply act.
 * @param libraryChoices - For films, programmes and books, a choice between the libraries that hold
 *   them, given only where there are several to choose from.
 * @param requestsChoices - For Discover, the choice between its views, offered from the bar.
 * @param stocked - Which of films, programmes and books have anything in them, once known. A place
 *   in the bar is offered only where there is something to find there — an empty library is not a
 *   place to go — and every place is offered until the answer arrives, rather than places
 *   appearing one by one as it does.
 * @param mayRequest - Whether this viewer may ask for things, which is when Discover and — where an
 *   administrator has turned it on, and it is not a child's profile watching — the release calendar
 *   are offered at all.
 * @param onOpenFavourites - Told to show what this viewer has kept, from the account menu.
 * @param onOpenMyRequests - Told to show what this viewer has asked for, from the account menu.
 * @param notifications - The bell and what is behind it.
 * @param hasMark - Whether the bar draws the mark itself. It does not while a screen held over the
 *   page is still showing it: the mark is one thing moving from there to here, and two of them on
 *   screen at once is two marks rather than one arriving.
 */
const AppShell = ({
  section,
  onSectionChange,
  children,
  dock,
  isFitted = false,
  hasMark = true,
  background = <MoodBackground />,
  isAdministrator = false,
  isAccountOpen,
  onOpenAccount,
  isOwnersProfile = true,
  onOpenAdmin,
  isDownloadsOpen,
  onOpenDownloads,
  isSearchOpen,
  onOpenSearch,
  avatar,
  accountName,
  onSignOut,
  profiles = [],
  onChooseProfile,
  onManageProfiles,
  onAddProfile,
  onSurprise,
  isWallOpen = false,
  onOpenWall,
  libraryKinds,
  libraryChoices = {},
  requestsChoices,
  stocked,
  mayRequest = false,
  onOpenFavourites,
  onOpenMyRequests,
  notifications,
  history,
}: AppShellProps) => {
  const { scrollY } = usePageScroll();
  const solidity = useMotionValue(0);
  const { theme, choose } = useTheme();
  const { motion: movement, choose: chooseMovement } = useMotion();

  const shellRef = useRef<HTMLDivElement>(null);

  const reach = useCallback(
    (travelled: number) => {
      const reached = howSolid(travelled);
      const covered = Math.min(reached / SHEET_SOLID_BY, 1);

      solidity.set(reached);
      shellRef.current?.style.setProperty('--content-reach', covered.toString());
    },
    [solidity],
  );

  useMotionValueEvent(scrollY, 'change', reach);

  useEffect(() => {
    reach(thePageScroller()?.scrollTop ?? window.scrollY);
  }, [reach, section]);

  const [desktopApp] = useState(desktopAppOffer);

  const kinds = libraryKinds ?? [];
  const isKids = useIsWatchingKids();
  const showsCalendar = useQuery(aboutQueries.server()).data?.showsCalendar === true && !isKids;

  const shown = BROWSE_SECTIONS.filter(
    (id) =>
      (stocked === undefined || !STOCKED_ONLY.has(id) || stocked.includes(id)) &&
      ((id !== 'requests' && id !== 'calendar') || mayRequest) &&
      (id !== 'calendar' || showsCalendar),
  );

  const hrefOf = useHrefOf();
  const places: TabNavItem[] = shown.map((id) => {
    const choices =
      id === 'films' || id === 'shows' || id === 'read'
        ? libraryChoices[id]
        : id === 'requests'
          ? requestsChoices
          : undefined;

    return {
      value: id,
      label: SECTION_LABELS[id],
      icon: SECTION_ICONS[id],
      activeIcon: ACTIVE_SECTION_ICONS[id],
      href: hrefOf === null ? `#${id}` : hrefOf({ ...NOTHING_OPEN, section: id }),
      ...(choices === undefined ? {} : { choices }),
    };
  });

  const face =
    avatar === undefined ? null : (
      <AccountFace avatar={avatar} {...(accountName === undefined ? {} : { name: accountName })} />
    );

  const hasProfiles = profiles.length >= 2 || (profiles.length > 0 && onAddProfile !== undefined);

  const goings = [
    ...(onOpenFavourites === undefined
      ? []
      : [
          <DropdownItem key="favourites" icon={HeartFilledIcon} onClick={onOpenFavourites}>
            {say('common.favourites')}
          </DropdownItem>,
        ]),
    ...(mayRequest && onOpenMyRequests !== undefined
      ? [
          <DropdownItem key="my-requests" icon={CompassFilledIcon} onClick={onOpenMyRequests}>
            {say('screens.appShell.myRequests')}
          </DropdownItem>,
        ]
      : []),
  ];

  const accountGroups: { key: string; items: ReactNode }[] = [
    ...(hasProfiles
      ? [
          {
            key: 'profiles',
            items: (
              <>
                {profiles.map((profile) => (
                  <DropdownItem
                    key={profile.id}
                    current={profile.isCurrent}
                    onClick={() => {
                      if (!profile.isCurrent) {
                        onChooseProfile?.(profile.id);
                      }
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <span className="flex size-6 shrink-0">{profile.face}</span>
                      {profile.name}
                    </span>
                  </DropdownItem>
                ))}

                {onAddProfile === undefined || profiles.length >= TILES_AT_LEAST ? null : (
                  <DropdownItem icon={PlusFilledIcon} onClick={onAddProfile}>
                    {say('screens.appShell.newProfile')}
                  </DropdownItem>
                )}
              </>
            ),
          },
        ]
      : []),
    ...(onManageProfiles === undefined
      ? []
      : [
          {
            key: 'manage-profiles',
            items: (
              <DropdownItem icon={UserCogFilledIcon} onClick={onManageProfiles}>
                {say('screens.appShell.manageProfiles')}
              </DropdownItem>
            ),
          },
        ]),
    ...(goings.length === 0 ? [] : [{ key: 'goings', items: goings }]),
    {
      key: 'account',
      items: (
        <DropdownGroup>
          <DropdownItem icon={CircleUserFilledIcon} onClick={onOpenAccount}>
            {isOwnersProfile
              ? say('screens.appShell.myAccount')
              : say('screens.appShell.myProfile')}
          </DropdownItem>

          {isAdministrator ? (
            <DropdownItem icon={SettingsFilledIcon} onClick={onOpenAdmin}>
              {say('screens.accountDialog.admin')}
            </DropdownItem>
          ) : null}

          {isKids ? null : (
            <DropdownItem
              icon={CircleQuestionFilledIcon}
              onClick={() => {
                window.open(HELP_ADDRESS, '_blank', 'noopener,noreferrer');
              }}
            >
              {say('common.help')}
            </DropdownItem>
          )}

          {desktopApp === null || isKids ? null : (
            <DropdownItem
              icon={LaptopFilledIcon}
              onClick={() => {
                window.open(DESKTOP_APP_ADDRESS, '_blank', 'noopener,noreferrer');
              }}
            >
              {say('screens.appShell.getValenceForSystem', { system: desktopApp })}
            </DropdownItem>
          )}
        </DropdownGroup>
      ),
    },
    {
      key: 'theme',
      items: (
        <DropdownGroup label={say('common.theme')}>
          <DropdownRadioGroup
            value={theme}
            onValueChange={(id) => {
              const chosen = THEME_CHOICES.find((choice) => choice.id === id);

              if (chosen !== undefined) {
                choose(chosen.id);
              }
            }}
          >
            {THEME_CHOICES.map((choice) => (
              <DropdownRadioItem key={choice.id} value={choice.id}>
                {choice.label}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownGroup>
      ),
    },
    {
      key: 'movement',
      items: (
        <DropdownGroup label={say('common.movement')}>
          <DropdownRadioGroup
            value={movement}
            onValueChange={(id) => {
              const chosen = MOTION_CHOICES.find((choice) => choice.id === id);

              if (chosen !== undefined) {
                chooseMovement(chosen.id);
              }
            }}
          >
            {MOTION_CHOICES.map((choice) => (
              <DropdownRadioItem key={choice.id} value={choice.id}>
                {choice.label}
              </DropdownRadioItem>
            ))}
          </DropdownRadioGroup>
        </DropdownGroup>
      ),
    },
    ...(onSignOut === undefined
      ? []
      : [
          {
            key: 'sign-out',
            items: (
              <DropdownItem icon={LogOutFilledIcon} tone="error" onClick={onSignOut}>
                {say('common.signOut')}
              </DropdownItem>
            ),
          },
        ]),
  ];

  const accountMenu = (
    <ButtonMenu align="end">
      {accountGroups.map((group, at) => (
        <Fragment key={group.key}>
          {at === 0 ? null : <Separator inset="menu" />}
          {group.items}
        </Fragment>
      ))}
    </ButtonMenu>
  );

  const tools = (
    <>
      {onOpenDownloads === undefined ? null : (
        <Button
          variant="ghost"
          icon={DownloadFilledIcon}
          label={say('common.downloads')}
          aria-current={isDownloadsOpen === true ? 'page' : undefined}
          onClick={onOpenDownloads}
        />
      )}

      <Button
        variant="ghost"
        icon={isSearchOpen === true ? SearchIcon : SearchFilledIcon}
        label={say('common.search')}
        aria-current={isSearchOpen === true ? 'page' : undefined}
        onClick={onOpenSearch}
      />

      {onSurprise === undefined ? null : kinds.length > 1 ? (
        <Button
          variant="ghost"
          icon={Dice5FilledIcon}
          label={say('screens.appShell.chooseSomethingAtRandom')}
        >
          <ButtonMenu align="center">
            <DropdownGroup>
              <DropdownItem
                onClick={() => {
                  onSurprise();
                }}
              >
                {say('common.anything')}
              </DropdownItem>

              {kinds.map((kind) => (
                <DropdownItem
                  key={kind}
                  onClick={() => {
                    onSurprise(kind);
                  }}
                >
                  {SURPRISE_LABELS[kind]}
                </DropdownItem>
              ))}
            </DropdownGroup>
          </ButtonMenu>
        </Button>
      ) : (
        <Button
          variant="ghost"
          icon={Dice5FilledIcon}
          label={say('screens.appShell.randomiser')}
          onClick={() => {
            onSurprise();
          }}
        />
      )}

      {onOpenWall === undefined ? null : (
        <Button
          variant="ghost"
          icon={FullscreenFilledIcon}
          label={say('screens.posterWall.label')}
          aria-current={isWallOpen ? 'page' : undefined}
          onClick={onOpenWall}
        />
      )}

      {notifications}

      {face === null ? (
        <Button
          variant="ghost"
          icon={CircleUserIcon}
          label={say('common.account')}
          aria-current={isAccountOpen === true ? 'page' : undefined}
        >
          {accountMenu}
        </Button>
      ) : (
        <Button
          variant="ghost"
          shape="pill"
          aria-label={say('common.account')}
          tooltip={false}
          aria-current={isAccountOpen === true ? 'page' : undefined}
          className="ms-1 px-1"
        >
          {face}
          {accountMenu}
        </Button>
      )}
    </>
  );

  return (
    <div
      ref={shellRef}
      className={cn(
        'valence-shell relative min-h-[calc(100*var(--app-svh,1svh)-var(--valence-window-bar))] text-text',
        isFitted ? 'h-[calc(100*var(--app-svh,1svh)-var(--valence-window-bar))] overflow-clip' : '',
      )}
    >
      {background}

      <div>
        <ShellBar
          brand={
            <span className="flex items-center gap-3">
              <Button
                variant="plain"
                aria-label={say('screens.appShell.valenceBackToTheStart')}
                tooltip={false}
                onClick={() => {
                  onSectionChange('home');
                }}
                className="h-auto px-0 coarse:min-h-11"
              >
                <BrandMark hasMark={hasMark} marksPlace={MARKS_PLACE} />
              </Button>
              {history === undefined ? null : <ShellHistory history={history} />}
            </span>
          }
          solidity={solidity}
          places={places}
          section={section}
          tools={tools}
          onSelect={(id) => {
            const chosen = BROWSE_SECTIONS.find((candidate) => candidate === id);

            if (chosen !== undefined) {
              onSectionChange(chosen);
            }
          }}
        />

        <main
          key={section}
          className={
            isFitted
              ? 'h-[calc(100*var(--app-svh,1svh)-var(--valence-window-bar))] overflow-clip pt-[var(--nav-clearance)]'
              : 'min-h-[calc(100*var(--app-svh,1svh)-var(--valence-window-bar))] pb-[calc(4rem+var(--floor-clearance,0px))] pt-[var(--nav-clearance)]'
          }
        >
          {children}
        </main>

        {isFitted ? <div className="h-0 overflow-hidden">{dock}</div> : dock}
      </div>
    </div>
  );
};

AppShell.displayName = 'AppShell';

export { AppShell };
