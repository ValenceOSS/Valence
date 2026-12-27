import { switchProfile } from '@ValenceClient/profiles/switchProfile';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLayoutEffect, useRef, useState } from 'react';
import { useHowLargeToDraw } from '@ValenceMobile/hooks/useHowLargeToDraw';
import type { ComponentRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  SlideInLeft,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { UserPen } from '@keyline-icons/react-native';
import {
  Download,
  EyeOff,
  History,
  Home,
  Inbox,
  InboxDot,
  LaptopSmartphone,
  Link,
  LogOut,
  MessageSquarePlus,
  Palette,
  Play as PlayIcon,
  Server,
  Settings,
  ShieldCheck,
  Users,
} from '@keyline-icons/react-native/fill';
import { platformInUse } from '@ValenceClient/platform/installPlatform';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { notificationQueries } from '@ValenceClient/query/notificationQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { useHeldFiles } from '@ValenceClient/downloads/useHeldFiles';
import { isAskedFor } from '@ValenceContracts/functions/isAskedFor';
import { describeTheBuild } from '@ValenceClient/about/describeTheBuild';
import { describeTheServer } from '@ValenceClient/about/describeTheServer';
import { theBuildInfo } from '@ValenceClient/about/theBuildInfo';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { AFace } from '@ValenceMobile/components/AFace/AFace';
import { AFaceMarks } from '@ValenceMobile/components/AFaceMarks/AFaceMarks';
import { AGroup } from '@ValenceMobile/components/AGroup/AGroup';
import { ARising } from '@ValenceMobile/components/ARising/ARising';
import { AnAccountRow } from '@ValenceMobile/components/AnAccountRow/AnAccountRow';
import { Screen } from '@ValenceMobile/components/Screen/Screen';
import { Words } from '@ValenceMobile/components/Words/Words';
import { useAccountPanels } from '@ValenceMobile/components/TheAccount/useAccountPanels';
import { ACCOUNT_PANELS } from '@ValenceMobile/components/TheAccount/ACCOUNT_PANELS';
import { parentPanelOf } from '@ValenceMobile/components/TheAccount/parentPanelOf';
import { slidesOut } from '@ValenceMobile/components/TheAccount/slidesOut';
import { arrivesInPlace } from '@ValenceMobile/components/TheAccount/arrivesInPlace';
import { useSwipeBack } from '@ValenceMobile/hooks/useSwipeBack';
import { useScrollMemory } from '@ValenceMobile/components/TheAccount/useScrollMemory';
import { AFaceChooser } from '@ValenceMobile/components/TheAccount/components/AFaceChooser/AFaceChooser';
import { ACardGlow } from '@ValenceMobile/components/ACardGlow/ACardGlow';
import { ACardHead } from '@ValenceMobile/components/ACardHead/ACardHead';
import { useIsShortScreen } from '@ValenceMobile/hooks/useIsShortScreen';
import { CARD_GOES_BACK } from '@ValenceMobile/components/APageStack/CARD_GOES_BACK';
import { GROUPS_SEE_THROUGH } from '@ValenceMobile/components/AGroup/GROUPS_SEE_THROUGH';
import { TheDownloads } from '@ValenceMobile/components/TheDownloads/TheDownloads';
import { DOWNLOAD_KINDS } from '@ValenceMobile/components/TheDownloads/DOWNLOAD_KINDS';
import { ARequestsList } from '@ValenceMobile/components/TheRequests/components/ARequestsList/ARequestsList';
import { ANotificationsList } from '@ValenceMobile/components/TheNotifications/components/ANotificationsList/ANotificationsList';
import { AnAccountPanel } from '@ValenceMobile/components/TheAccount/components/AnAccountPanel/AnAccountPanel';
import { useAccountPanelHead } from '@ValenceMobile/components/TheAccount/useAccountPanelHead';
import { usePrefersStillness } from '@ValenceNative/motion/usePrefersStillness';
import type { ARectOnScreen } from '@ValenceMobile/carrying/makeTheCarried.types';
import type { TheAccountProps } from './TheAccount.types';
import { say } from '@ValenceI18n/say';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { useWatchingMay } from '@ValenceClient/profiles/useWatchingMay';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';

const FACE = 132;

const SHORT_FACE = 100;

const LINES_FROM = 50;

const SWAPS_OVER = 260;

const FACE_GONE_AT = 140;

const SETTLES_AFTER = 80;

const styles = StyleSheet.create({
  about: { alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingTop: 4 },
  away: { opacity: 0 },
  content: { gap: 24 },
  overTheGlow: { zIndex: 1 },
  whole: { flex: 1 },
  beneath: { position: 'absolute' },
});

/**
 * The account, opened as a card from its tab: who is watching at the top, lit from behind in their
 * own colour, their picture in a ring of glass that opens the quick face chooser, their name large
 * and how long they have been watching; then the account in see-through grouped lists, one line a
 * row — their own things first, saying how each stands, then their preferences, then the rest, and
 * the server in use with the ways out. Each part rises into place a moment after the one above it,
 * and the light behind comes up as it opens and again as a new face lands.
 *
 * A part of the account opens in the same card rather than a new one: the face springs up into the
 * top right corner, the name gives way to the part's own, and the lists slide away to the left as
 * the part slides in from the right; going back, or pressing the face in its corner, runs it all
 * the other way. A part can also be swiped back from the left edge, as an iPhone's pages are: the
 * part it goes back to is kept drawn just off to the left, where it was left, and the two follow the
 * finger together.
 *
 * A profile the owner keeps from its settings is shown none of the parts that change them — its
 * face, name and PIN, its preferences and what it hides — nor the face chooser.
 *
 * @param onOut - Told to sign out.
 * @param onElsewhere - Told that somebody wants to point this phone at a different server.
 * @param onWatchHeld - Told to play something kept on this phone.
 * @param onPlaying - Told to open the player for music or a book kept on this phone.
 * @param onAsk - Told which request somebody wants to see, where this account may ask.
 * @param onOpenPage - Told to open the page a notification is about.
 * @param onJoin - Told to join the party a notification asks them into.
 * @param onBack - Told somebody is done with it.
 * @param onWatch - Told to play something from the history, and from where.
 * @param onRead - Told to open a book from the history.
 */
const TheAccount = ({
  onOut,
  onElsewhere,
  onWatchHeld,
  onPlaying,
  onAsk,
  onOpenPage,
  onJoin,
  onBack,
  onWatch,
  onRead,
}: TheAccountProps) => {
  const watching = useQuery(profileQueries.watching());
  const face = (useIsShortScreen() ? SHORT_FACE : FACE) * useHowLargeToDraw();
  const server = useQuery(aboutQueries.server());
  const inbox = useQuery(notificationQueries.inbox());
  const requests = useQuery({
    ...requestsQueries.mediaRequests(),
    enabled: onAsk !== undefined,
  });
  const held = useHeldFiles();
  const reportsFeatures = useServerHas('server.reportsFeatures');
  const canLeaveOffHome = useServerHas('home.leavesOut') === true;
  const hasSeasons = useServerHas('library.seasonalFilms') === true;
  const hasHomeChoices = canLeaveOffHome || hasSeasons;
  const { isDemo } = useWhatIMayDo();
  const mayChangeSettings = useWatchingMay('mayChangeSettings');
  const isKids = useIsWatchingKids();
  const panels = useAccountPanels();
  const pluginPanels = panels.filter((panel) =>
    ACCOUNT_PANELS.every((ours) => ours.id !== panel.id),
  );
  const address = platformInUse().serverAddress();
  const builds = describeTheBuild(theBuildInfo(), null);
  const serverRuns = describeTheServer(server.data ?? null);
  const profile = watching.data ?? null;
  const cache = useQueryClient();
  const household = useQuery(profileQueries.list());
  const canSwitch =
    useServerHas('profiles.chosenPerSession') === true &&
    (household.data?.profiles.length ?? 0) > 1;
  const unread = inbox.data?.unread ?? 0;
  const asked = (requests.data ?? []).filter(isAskedFor).length;
  const disc = useRef<ComponentRef<typeof View>>(null);
  const [from, setFrom] = useState<ARectOnScreen | null>(null);
  const [isChoosing, setIsChoosing] = useState(false);
  const [isFaceAway, setIsFaceAway] = useState(false);
  const [lit, setLit] = useState(0);
  const [panel, setPanel] = useState<string | null>(null);
  const [isForward, setIsForward] = useState(true);
  const [shownAt, setShownAt] = useState(0);
  const [heldBy, setHeldBy] = useState(0);
  const [isSwiped, setIsSwiped] = useState(false);
  const [beneathKept, setBeneathKept] = useState(0);
  const [pageBox, setPageBox] = useState({ x: 0, width: 0 });
  const [wide, setWide] = useState(0);
  const [headAt, setHeadAt] = useState(0);
  const [pageAt, setPageAt] = useState(0);
  const [hasMoved, setHasMoved] = useState(false);
  const memory = useScrollMemory();
  const scrolled = useSharedValue(0);
  const [isSwapping, setIsSwapping] = useState(false);
  const tucked = useSharedValue(0);
  const [tuck, setTuck] = useState({ to: 0, isAtOnce: true });
  const isStill = usePrefersStillness();

  useLayoutEffect(() => {
    tucked.set(tuck.isAtOnce ? tuck.to : withTiming(tuck.to, { duration: SWAPS_OVER }));
  }, [tuck, tucked]);

  const head = useAccountPanelHead(panel ?? 'profile');

  /**
   * Opens a part of the account in this card, or goes back to the account itself: which way it
   * goes is settled a frame before what is shown changes, so what leaves has already been told
   * which way to leave, and how far to hold itself against the screen jumping to where the next was
   * left, and the slide is only armed for the swap, so closing the card does not
   * send what is on it sliding away. Where the account was scrolled past its face, the face goes
   * to or from the corner at once, since its flight would only be seen as the page jumps.
   *
   * @param next - The part, or nothing for the account.
   * @param isAhead - Whether it lies further in than what is showing, which slides it in from the
   *   side a page further in comes from.
   * @param isSwiped - Whether what is showing was swiped away, so the part beneath it, already slid
   *   into place, takes its place where it stands.
   */
  const openHere = (next: string | null, isAhead: boolean = next !== null, isSwiped = false) => {
    const { at, moves } = memory.leave(panel ?? 'account', next ?? 'account', isAhead);
    const nextParent = next === null ? null : parentPanelOf(next);
    const nextBeneathKept = memory.keptAt(nextParent ?? 'account');

    const tuckedTo = next === null ? 0 : 1;
    const isAtOnce =
      isStill || ((panel === null) !== (next === null) && Math.max(at, at - moves) >= FACE_GONE_AT);

    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsForward(isAhead);
    setHeldBy(moves);
    setIsSwiped(isSwiped);
    setHasMoved(true);
    setIsSwapping(true);
    requestAnimationFrame(() => {
      setTuck({ to: tuckedTo, isAtOnce });
      setShownAt(at);
      setBeneathKept(nextBeneathKept);
      setPanel(next);
    });
    setTimeout(() => {
      setIsSwapping(false);
    }, SWAPS_OVER + SETTLES_AFTER);
  };

  const onOpen = (next: string) => {
    openHere(next);
  };

  const goBack = () => {
    openHere(panel === null ? null : parentPanelOf(panel), false);
  };

  const { swipe, pulled } = useSwipeBack(panel !== null && !isSwapping && !isChoosing, wide, () => {
    openHere(panel === null ? null : parentPanelOf(panel), false, true);
  });

  useLayoutEffect(() => {
    if (!isSwiped || !isSwapping) {
      pulled.set(0);
    }
  }, [isSwiped, isSwapping, pulled]);

  const followed = useAnimatedStyle(() => ({ transform: [{ translateX: pulled.get() }] }));
  const under = useAnimatedStyle(() => ({
    transform: [{ translateX: pulled.get() - wide }, { translateY: scrolled.get() - beneathKept }],
  }));
  const beneath = panel === null ? undefined : parentPanelOf(panel);

  /**
   * What a part of the account holds, or the account itself, as the card draws it.
   *
   * @param shown - The part, or nothing for the account.
   * @param isArrived - Whether it is drawn already in place, as one kept beneath or slid into place
   *   by a swipe is, rather than rising in.
   * @returns What it holds.
   */
  const pageOf = (shown: string | null, isArrived: boolean) => {
    const downloadKind = DOWNLOAD_KINDS.find((kind) => shown === `downloads:${kind}`);
    const downloadedShow =
      shown?.startsWith('downloads:shows:') === true
        ? shown.slice('downloads:shows:'.length)
        : undefined;

    return shown === 'downloads' ? (
      <TheDownloads
        isBare
        onWatch={onWatchHeld}
        onPlaying={onPlaying}
        onOpenKind={(kind) => {
          onOpen(`downloads:${kind}`);
        }}
      />
    ) : downloadKind !== undefined ? (
      <TheDownloads
        isBare
        kind={downloadKind}
        onWatch={onWatchHeld}
        onPlaying={onPlaying}
        {...(downloadKind === 'shows'
          ? {
              onOpenShow: (show: string) => {
                onOpen(`downloads:shows:${show}`);
              },
            }
          : {})}
      />
    ) : downloadedShow !== undefined ? (
      <TheDownloads
        isBare
        kind="shows"
        show={downloadedShow}
        onWatch={onWatchHeld}
        onPlaying={onPlaying}
      />
    ) : shown === 'requests' && onAsk !== undefined ? (
      <ARequestsList onAsk={onAsk} />
    ) : shown === 'inbox' ? (
      <ANotificationsList onOpen={onOpenPage} onJoin={onJoin} onBack={goBack} />
    ) : shown !== null ? (
      <AnAccountPanel
        panel={shown}
        onBack={goBack}
        onOpen={onOpen}
        onWatch={onWatch}
        onRead={onRead}
      />
    ) : (
      <>
        <ARising isArrived={isArrived} turn={1}>
          <AGroup isSeeThrough lineFrom={LINES_FROM}>
            {mayChangeSettings ? (
              <AnAccountRow
                icon={UserPen}
                says={say('phone.theAccount.editProfile')}
                onPress={() => {
                  onOpen('profile');
                }}
              />
            ) : null}
            {tiles.map((tile) => (
              <AnAccountRow
                key={tile.says}
                icon={tile.icon}
                says={tile.says}
                {...(tile.figure === null ? {} : { value: tile.figure.toString() })}
                onPress={tile.onPress}
              />
            ))}
            {canSwitch ? (
              <AnAccountRow
                icon={Users}
                says={say('screens.appShell.switchProfile')}
                onPress={() => {
                  void switchProfile(cache);
                }}
              />
            ) : null}
          </AGroup>
        </ARising>

        {mayChangeSettings ? (
          <ARising isArrived={isArrived} turn={2}>
            <AGroup title={say('common.preferences')} isSeeThrough lineFrom={LINES_FROM}>
              <AnAccountRow
                icon={Palette}
                says={say('common.appearance')}
                onPress={() => {
                  onOpen('appearance');
                }}
              />
              <AnAccountRow
                icon={PlayIcon}
                says={say('common.playback')}
                onPress={() => {
                  onOpen('playback');
                }}
              />
              {hasHomeChoices ? (
                <AnAccountRow
                  icon={Home}
                  says={say('common.homePage')}
                  onPress={() => {
                    onOpen('home');
                  }}
                />
              ) : null}
            </AGroup>
          </ARising>
        ) : null}

        {isDemo || profile?.isOwner === false ? null : (
          <ARising isArrived={isArrived} turn={3}>
            <AGroup title={say('common.signInAndDevices')} isSeeThrough lineFrom={LINES_FROM}>
              <AnAccountRow
                icon={Users}
                says={say('common.profiles')}
                onPress={() => {
                  onOpen('profiles');
                }}
              />
              <AnAccountRow
                icon={ShieldCheck}
                says={say('common.security')}
                onPress={() => {
                  onOpen('security');
                }}
              />
              <AnAccountRow
                icon={LaptopSmartphone}
                says={say('common.devices')}
                onPress={() => {
                  onOpen('devices');
                }}
              />
            </AGroup>
          </ARising>
        )}

        <ARising isArrived={isArrived} turn={4}>
          <AGroup title={say('common.watchingAndSharing')} isSeeThrough lineFrom={LINES_FROM}>
            <AnAccountRow
              icon={History}
              says={say('common.history')}
              onPress={() => {
                onOpen('history');
              }}
            />
            {mayChangeSettings ? (
              <AnAccountRow
                icon={EyeOff}
                says={say('common.hidden')}
                onPress={() => {
                  onOpen('hidden');
                }}
              />
            ) : null}
            {isKids ? null : (
              <AnAccountRow
                icon={Link}
                says={say('common.sharedLinks')}
                onPress={() => {
                  onOpen('shares');
                }}
              />
            )}
          </AGroup>
        </ARising>

        {pluginPanels.length === 0 || !mayChangeSettings ? null : (
          <ARising isArrived={isArrived} turn={5}>
            <AGroup title={say('common.plugins')} isSeeThrough lineFrom={LINES_FROM}>
              {pluginPanels.map((panel) => (
                <AnAccountRow
                  key={panel.id}
                  icon={panel.icon ?? Settings}
                  says={panel.label}
                  onPress={() => {
                    onOpen(panel.id);
                  }}
                />
              ))}
            </AGroup>
          </ARising>
        )}

        <ARising isArrived={isArrived} turn={6}>
          <AGroup title={say('common.server')} isSeeThrough lineFrom={LINES_FROM}>
            <AnAccountRow
              icon={Server}
              says={say('common.changeServerButton')}
              {...(address === null ? {} : { value: address })}
              onPress={onElsewhere}
            />
            <AnAccountRow
              icon={LogOut}
              says={say('common.signOut')}
              isDestructive
              onPress={onOut}
            />
          </AGroup>
        </ARising>

        <View style={styles.about}>
          {isDemo ? (
            <Words size="small" tone="muted" isCentred>
              {say('common.thisIsASharedDemoAccount')}
            </Words>
          ) : null}

          {builds === null ? null : (
            <Words size="small" tone="muted" isCentred>
              {builds}
            </Words>
          )}

          {serverRuns === null ? null : (
            <Words size="small" tone="muted" isCentred>
              {serverRuns}
            </Words>
          )}

          {reportsFeatures === false ? (
            <Words size="small" tone="muted" isCentred>
              {say('client.about.someFeaturesNeedANewerServer')}
            </Words>
          ) : null}
        </View>
      </>
    );
  };
  const since =
    profile === null
      ? null
      : new Date(profile.createdAt).toLocaleDateString(undefined, {
          month: 'long',
          year: 'numeric',
        });

  const choose = () => {
    const at = disc.current;

    if (at === null) {
      return;
    }

    at.measureInWindow((x, y, wide, high) => {
      setFrom({ x, y, width: wide, height: high });
      setIsFaceAway(true);
      setIsChoosing(true);
    });
  };

  const tiles = [
    ...(isKids
      ? []
      : [
          {
            icon: Download,
            says: say('common.downloads'),
            figure: held.length,
            onPress: () => {
              onOpen('downloads');
            },
          },
        ]),
    ...(onAsk === undefined
      ? []
      : [
          {
            icon: MessageSquarePlus,
            says: say('common.requests'),
            figure: requests.isPending ? null : asked,
            onPress: () => {
              onOpen('requests');
            },
          },
        ]),
    {
      icon: unread > 0 ? InboxDot : Inbox,
      says: say('common.notifications'),
      figure: inbox.isPending ? null : unread,
      onPress: () => {
        onOpen('inbox');
      },
    },
  ];

  return (
    <CARD_GOES_BACK.Provider value={panel !== null}>
      <GROUPS_SEE_THROUGH.Provider value>
        <GestureDetector gesture={swipe}>
          <View
            style={styles.whole}
            onLayout={(event) => {
              setWide(event.nativeEvent.layout.width);
            }}
          >
            <Screen
              scrolls
              onBack={panel === null ? onBack : goBack}
              showing={{ name: panel ?? 'account', at: shownAt }}
              onScrolledTo={(y) => {
                memory.onScrolledTo(y);
                scrolled.set(y);
              }}
            >
              <View
                style={styles.overTheGlow}
                onLayout={(event) => {
                  setHeadAt(event.nativeEvent.layout.y);
                }}
              >
                {profile === null ? (
                  <Words size="title">{say('common.account')}</Words>
                ) : (
                  <ACardHead
                    title={profile.name}
                    {...(since === null
                      ? {}
                      : { detail: say('common.watchingSince', { when: since }) })}
                    inRing={
                      <View style={isFaceAway ? styles.away : null}>
                        <AFace profile={profile} side={face} isUnmarked isBare />
                      </View>
                    }
                    ringMark={
                      profile.isKids && !isFaceAway ? (
                        <AFaceMarks profile={profile} side={face} />
                      ) : undefined
                    }
                    side={face}
                    discRef={disc}
                    {...(panel === null && !mayChangeSettings
                      ? {}
                      : {
                          onRing: panel === null ? choose : goBack,
                        })}
                    ringLabel={
                      panel === null ? say('phone.faceChooser.pickYourFace') : say('common.back')
                    }
                    lit={lit}
                    hasGlow={false}
                    tucked={tucked}
                    isTucked={panel !== null}
                    tuckedTitle={head.title}
                    {...(head.detail === null ? {} : { tuckedDetail: head.detail })}
                  />
                )}
              </View>

              {beneath === undefined ? null : (
                <Animated.View
                  key={`beneath:${beneath ?? 'account'}`}
                  style={[
                    styles.content,
                    styles.beneath,
                    { top: pageAt, left: pageBox.x, width: pageBox.width },
                    under,
                  ]}
                  pointerEvents="none"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  {profile === null ? null : (
                    <ACardGlow lit={lit} headAt={headAt - pageAt} startsLit />
                  )}
                  {pageOf(beneath, true)}
                </Animated.View>
              )}

              <Animated.View
                key={panel ?? 'account'}
                style={[styles.content, followed]}
                onLayout={(event) => {
                  setPageAt(event.nativeEvent.layout.y);
                  setPageBox({
                    x: event.nativeEvent.layout.x,
                    width: event.nativeEvent.layout.width,
                  });
                }}
                {...(isSwiped
                  ? { entering: arrivesInPlace(pulled) }
                  : isStill || !isSwapping
                    ? {}
                    : {
                        entering: (isForward ? SlideInRight : SlideInLeft).duration(SWAPS_OVER),
                        exiting: slidesOut(isForward, heldBy, SWAPS_OVER),
                      })}
              >
                {profile === null ? null : (
                  <ACardGlow lit={lit} headAt={headAt - pageAt} startsLit={hasMoved} />
                )}
                {pageOf(panel, isSwiped)}
              </Animated.View>
              {isChoosing && profile !== null ? (
                <AFaceChooser
                  profile={profile}
                  from={from}
                  onLand={() => {
                    setIsFaceAway(false);
                    setLit((was) => was + 1);
                  }}
                  onClose={() => {
                    setIsChoosing(false);
                    setIsFaceAway(false);
                  }}
                  onMore={() => {
                    onOpen('profile');
                  }}
                />
              ) : null}
            </Screen>
          </View>
        </GestureDetector>
      </GROUPS_SEE_THROUGH.Provider>
    </CARD_GOES_BACK.Provider>
  );
};

TheAccount.displayName = 'TheAccount';

export { TheAccount };
