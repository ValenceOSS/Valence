import { memo, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  CalendarDays,
  ChartBar,
  ClipboardList,
  History,
  Home,
  LogOut,
  Monitor,
  Palette,
  Play,
  Server,
  Users,
} from '@keyline-icons/react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSettled } from '@ValenceClient/timing/useSettled';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { changeLanguage } from '@ValenceClient/language/changeLanguage';
import { chosenLanguageHere } from '@ValenceClient/language/chosenLanguageHere';
import { SAME_AS_THE_DEVICE } from '@ValenceClient/language/SAME_AS_THE_DEVICE';
import { useHomePageChoices } from '@ValenceClient/home/useHomePageChoices';
import { usePluginThemeChoice } from '@ValenceClient/plugins/usePluginThemeChoice';
import { switchProfile } from '@ValenceClient/profiles/switchProfile';
import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { useWatchingMay } from '@ValenceClient/profiles/useWatchingMay';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { requestsOfMine } from '@ValenceClient/requests/requestsOfMine';
import { useMe } from '@ValenceClient/requests/useMe';
import { forgetWhatWasRead } from '@ValenceClient/session/forgetWhatWasRead';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { describeThisBuild } from '@ValenceTv/about/describeThisBuild';
import { EdgeFade } from '@ValenceTv/components/EdgeFade/EdgeFade';
import { Face } from '@ValenceTv/components/Face/Face';
import { FocusGuide } from '@ValenceTv/components/FocusGuide/FocusGuide';
import { SettingGroup } from '@ValenceTv/components/SettingGroup/SettingGroup';
import { SettingRow } from '@ValenceTv/components/SettingRow/SettingRow';
import { WayInBackdrop } from '@ValenceTv/components/WayInBackdrop/WayInBackdrop';
import { giveFocusTo } from '@ValenceTv/navigation/giveFocusTo';
import { useHandOff } from '@ValenceTv/navigation/useHandOff';
import { canChangeServer } from '@ValenceTv/platform/canChangeServer';
import { toTheDesktopLayout } from '@ValenceTv/platform/toTheDesktopLayout';
import { useMayRequest } from '@ValenceTv/requests/useMayRequest';
import { CoversTheBar } from '@ValenceTv/screens/Account/CoversTheBar';
import { HoldsThePane } from '@ValenceTv/screens/Account/HoldsThePane';
import { ShowsThePane } from '@ValenceTv/screens/Account/ShowsThePane';
import { ActionPreview } from '@ValenceTv/screens/Account/components/ActionPreview/ActionPreview';
import type { ActionPreviewProps } from '@ValenceTv/screens/Account/components/ActionPreview/ActionPreview.types';
import { ACCOUNT_LAYOUT } from '@ValenceTv/screens/Account/ACCOUNT_LAYOUT';
import type { AccountPageId } from '@ValenceTv/screens/Account/AccountPageId';
import { CalendarPage } from '@ValenceTv/screens/Account/components/CalendarPage/CalendarPage';
import { AppearancePage } from '@ValenceTv/screens/Account/components/AppearancePage/AppearancePage';
import { ClosesOnMenu } from '@ValenceTv/screens/Account/components/ClosesOnMenu/ClosesOnMenu';
import { HistoryPage } from '@ValenceTv/screens/Account/components/HistoryPage/HistoryPage';
import { HomeChoicesPage } from '@ValenceTv/screens/Account/components/HomeChoicesPage/HomeChoicesPage';
import { PlaybackPage } from '@ValenceTv/screens/Account/components/PlaybackPage/PlaybackPage';
import { RequestsPage } from '@ValenceTv/screens/Account/components/RequestsPage/RequestsPage';
import { StatisticsPage } from '@ValenceTv/screens/Account/components/StatisticsPage/StatisticsPage';
import { signOutHere } from '@ValenceTv/session/signOutHere';
import { lineFor } from '@ValenceTv/theme/lineFor';
import { OVER_THE_LIGHTS } from '@ValenceTv/theme/OVER_THE_LIGHTS';
import { tokens } from '@ValenceTv/theme/tokens';
import { UNDER_THE_BAR } from '@ValenceTv/theme/UNDER_THE_BAR';
import { layOutFor } from '@ValenceNative/language/layOutFor';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';
import type { AccountProps } from './Account.types';
import { say } from '@ValenceI18n/say';

const FACE = 200;

const SETTLES_AFTER_MS = 200;

const ONE_MOVE_MS = 50;

/**
 * Who is watching on this television and which Valence it is, drawn as the phone draws its account
 * and laid out as the television's own Settings is: down the left, their face and name over the
 * glow of their own colour and its field of dots, and beneath them groups of rows on see-through
 * cards — their requests, calendar, history and statistics, their preferences, and the server —
 * and beside them the page of the row the remote is on, shown at once and kept once built, so going
 * back to it does not build it again. A page of shelves shows its shape until the remote rests on
 * its row, so passing down the list does not build every page it passes. A page that is not
 * showing, or an account that is not, reads nothing again and stands still. Pressing a row, or
 * pressing right, goes into its page, and Menu comes back out to its row while the remote is in the
 * page, and only then. Switching profile, changing server and signing out act straight from their
 * rows, and while the remote is on one the page beside the list gives way to that row's icon, drawn
 * large, and its name. A page a profile cannot use is not listed, and one already built is let go:
 * no requests or calendar for a profile that may not ask, and no calendar for a child, no
 * preferences for one its owner keeps from changing them, and no home page where there is nothing
 * on it to choose.
 *
 * @param user - Who is signed in.
 * @param onChangeServer - Told when somebody wants a different Valence.
 * @param onOpenCalendarEntry - Told which entry on the calendar somebody chose.
 * @param onHistory - Told when somebody wants their whole watch history.
 * @param onOpenRequest - Told which of their own requests somebody chose.
 * @param onOpenNamed - Told which film or programme a chosen viewing names.
 * @param upTo - The face in the bar this page belongs under, which pressing up from the top goes
 *   to.
 * @param onLanding - Handed the row whose page is showing, for pressing down from the bar to land
 *   on.
 * @param onCoverTheBar - Told when a list opens over the account, and when it goes, to dim the bar.
 * @param isShown - Whether the account is on the screen, rather than kept behind another tab or a
 *   page open over it.
 */
const AccountPage = ({
  user,
  onChangeServer,
  onOpenCalendarEntry,
  onHistory,
  onOpenRequest,
  onOpenNamed,
  upTo,
  onLanding,
  onCoverTheBar,
  isShown,
}: AccountProps) => {
  const upToBar = useHandOff('up', upTo);
  const cache = useQueryClient();
  const profile = useQuery(profileQueries.watching()).data ?? null;
  const server = useQuery(aboutQueries.server());
  const mayRequest = useMayRequest();
  const mayChangeSettings = useWatchingMay('mayChangeSettings');
  const isKids = useIsWatchingKids();
  const { isDemo } = useWhatIMayDo();
  const toDesktop = toTheDesktopLayout();
  const household = useQuery(profileQueries.list());
  const canSwitch =
    useServerHas('profiles.chosenPerSession') === true &&
    (household.data?.profiles.length ?? 0) > 1;
  const me = useMe();
  const requests = useQuery({ ...requestsQueries.mediaRequests(), enabled: mayRequest && isShown });
  const coming = mayRequest ? requestsOfMine(requests.data ?? [], me).coming.length : 0;
  const { choice } = usePluginThemeChoice();
  const [themeOpenedIn] = useState(choice);
  const [language, setLanguage] = useState(() => chosenLanguageHere() ?? SAME_AS_THE_DEVICE);
  const [isTurningNextTime, setIsTurningNextTime] = useState(false);
  const [chosen, setChosen] = useState<AccountPageId | 'nothing' | null>(null);
  const [isInPage, setIsInPage] = useState(false);
  const [built, setBuilt] = useState<AccountPageId[]>([]);
  const [action, setAction] = useState<ActionPreviewProps | null>(null);
  const [ready, setReady] = useState<AccountPageId[]>([]);
  const rows = useRef(new Map<AccountPageId, View>());
  const panes = useRef(new Map<AccountPageId, View>());
  const focusedAt = useRef(0);
  const home = useHomePageChoices();
  const hasSeasonalRows = useServerHas('library.seasonalFilms') === true;
  const hasHomePage =
    home.isUnreadable ||
    (home.preferences !== null && (home.libraries.length > 0 || home.genres.length > 0)) ||
    (hasSeasonalRows && profile !== null);

  const listed: AccountPageId[] = [
    ...(mayRequest ? ['requests' as const] : []),
    ...(mayRequest && !isKids ? ['calendar' as const] : []),
    'history',
    'statistics',
    ...(mayChangeSettings ? (['appearance', 'playback'] as const) : []),
    ...(mayChangeSettings && hasHomePage ? ['homePage' as const] : []),
  ];
  const first = listed[0] ?? 'history';
  const showing =
    chosen === 'nothing' ? null : chosen !== null && listed.includes(chosen) ? chosen : first;
  const landsOn = showing ?? first;

  useEffect(() => {
    onLanding(rows.current.get(landsOn) ?? null);
  }, [landsOn, onLanding]);

  const leaveThePages = (to: ActionPreviewProps) => {
    setChosen('nothing');
    setAction(to);
    upToBar.leave();
  };

  const backToTheList = () => {
    giveFocusTo(rows.current.get(landsOn));
  };

  const pageRow = (id: AccountPageId) => ({
    ref: (view: View | null) => {
      if (view === null) {
        rows.current.delete(id);
      } else {
        rows.current.set(id, view);

        if (id === landsOn) {
          onLanding(view);
        }
      }
    },
    isMarked: id === showing,
    opensAList: true,
    onFocus: () => {
      setChosen(id);

      if (id === listed[0]) {
        upToBar.arrive();
      } else {
        upToBar.leave();
      }
    },
    onPress: () => {
      setChosen(id);

      if (!ready.includes(id)) {
        setReady([...ready, id]);
      }

      requestAnimationFrame(() => {
        giveFocusTo(panes.current.get(id));
      });
    },
  });

  const settled = useSettled(showing, SETTLES_AFTER_MS);

  if (chosen !== null && chosen !== 'nothing' && !listed.includes(chosen)) {
    setChosen(null);
    setIsInPage(false);
  }

  if (built.some((id) => !listed.includes(id))) {
    setBuilt(built.filter((id) => listed.includes(id)));
  } else if (showing !== null && !built.includes(showing)) {
    setBuilt([...built, showing]);
  }

  if (ready.some((id) => !listed.includes(id))) {
    setReady(ready.filter((id) => listed.includes(id)));
  } else if (settled !== null && settled === showing && !ready.includes(settled)) {
    setReady([...ready, settled]);
  }

  const pageOf = (id: AccountPageId) =>
    id === 'requests' ? (
      <RequestsPage
        onOpen={onOpenRequest}
        onTop={upToBar.arrive}
        onBelow={upToBar.leave}
        isReady={ready.includes(id)}
      />
    ) : id === 'calendar' ? (
      <CalendarPage
        onOpen={onOpenCalendarEntry}
        onTop={upToBar.arrive}
        onBelow={upToBar.leave}
        isReady={ready.includes(id)}
      />
    ) : id === 'history' ? (
      <HistoryPage
        onOpen={onOpenNamed}
        onHistory={onHistory}
        onTop={upToBar.arrive}
        onBelow={upToBar.leave}
        isReady={ready.includes(id)}
      />
    ) : id === 'statistics' ? (
      <StatisticsPage onTop={upToBar.arrive} />
    ) : id === 'appearance' ? (
      <AppearancePage
        language={language}
        onLanguage={(id) => {
          setLanguage(id);
          void changeLanguage(id).then((spoken) => {
            setIsTurningNextTime(layOutFor(spoken));
          });
        }}
        isTurningNextTime={isTurningNextTime}
        isThemeNextTime={choice !== themeOpenedIn}
        onTop={upToBar.arrive}
        onBelow={upToBar.leave}
      />
    ) : id === 'playback' ? (
      <PlaybackPage onTop={upToBar.arrive} onBelow={upToBar.leave} />
    ) : (
      <HomeChoicesPage onTop={upToBar.arrive} onBelow={upToBar.leave} />
    );

  return (
    <CoversTheBar value={onCoverTheBar}>
      <View style={styles.page}>
        <View pointerEvents="none" style={styles.lights}>
          <WayInBackdrop tint={profile?.colour ?? null} />
        </View>

        <FocusGuide
          isRemembering
          style={styles.side}
          onFocusInside={() => {
            setIsInPage(false);
          }}
        >
          <EdgeFade edge="top" reach={0.06} style={styles.fill}>
            <EdgeFade edge="bottom" reach={0.08} style={styles.fill}>
              <ScrollView
                style={styles.fill}
                contentContainerStyle={styles.sideInside}
                showsVerticalScrollIndicator={false}
              >
                <View style={styles.you}>
                  {profile === null ? null : <Face profile={profile} size={FACE} />}

                  <Text style={styles.name} numberOfLines={1}>
                    {profile?.name ?? user.name}
                  </Text>
                </View>

                <SettingGroup>
                  {mayRequest ? (
                    <SettingRow
                      label={say('common.requests')}
                      icon={ClipboardList}
                      count={coming}
                      {...pageRow('requests')}
                    />
                  ) : null}
                  {mayRequest && !isKids ? (
                    <SettingRow
                      label={say('common.calendar')}
                      icon={CalendarDays}
                      {...pageRow('calendar')}
                    />
                  ) : null}
                  <SettingRow
                    label={say('common.history')}
                    icon={History}
                    {...pageRow('history')}
                  />
                  <SettingRow
                    label={say('common.statistics')}
                    icon={ChartBar}
                    {...pageRow('statistics')}
                  />
                  {canSwitch ? (
                    <SettingRow
                      label={say('screens.appShell.switchProfile')}
                      icon={Users}
                      onFocus={() => {
                        leaveThePages({
                          icon: Users,
                          label: say('screens.appShell.switchProfile'),
                        });
                      }}
                      onPress={() => {
                        void switchProfile(cache);
                      }}
                    />
                  ) : null}
                </SettingGroup>

                {mayChangeSettings ? (
                  <SettingGroup title={say('common.preferences')}>
                    <SettingRow
                      label={say('common.appearance')}
                      icon={Palette}
                      {...pageRow('appearance')}
                    />
                    <SettingRow
                      label={say('common.playback')}
                      icon={Play}
                      {...pageRow('playback')}
                    />
                    {hasHomePage ? (
                      <SettingRow
                        label={say('common.homePage')}
                        icon={Home}
                        {...pageRow('homePage')}
                      />
                    ) : null}
                  </SettingGroup>
                ) : null}

                <SettingGroup title={say('common.server')}>
                  {canChangeServer() ? (
                    <SettingRow
                      label={say('common.changeServerButton')}
                      icon={Server}
                      opensAList
                      onFocus={() => {
                        leaveThePages({ icon: Server, label: say('common.changeServerButton') });
                      }}
                      onPress={onChangeServer}
                    />
                  ) : null}
                  {toDesktop === null ? null : (
                    <SettingRow
                      label={say('tv.account.useTheDesktopLayout')}
                      icon={Monitor}
                      onFocus={() => {
                        leaveThePages({
                          icon: Monitor,
                          label: say('tv.account.useTheDesktopLayout'),
                        });
                      }}
                      onPress={() => {
                        Alert.alert(
                          say('tv.account.switchToTheDesktopLayout'),
                          say('tv.account.madeForComputersSomeTvs'),
                          [
                            { text: say('tv.account.stayOnTheTvLayout'), style: 'cancel' },
                            { text: say('tv.account.useTheDesktopLayout'), onPress: toDesktop },
                          ],
                        );
                      }}
                    />
                  )}
                  <SettingRow
                    label={say('common.signOut')}
                    icon={LogOut}
                    isDanger
                    onFocus={() => {
                      leaveThePages({ icon: LogOut, label: say('common.signOut'), isDanger: true });
                    }}
                    onPress={() => {
                      void signOutHere().finally(() => {
                        void forgetWhatWasRead(cache);
                      });
                    }}
                  />
                </SettingGroup>

                <View style={styles.about}>
                  {isDemo ? (
                    <Text style={styles.build}>{say('common.thisIsASharedDemoAccount')}</Text>
                  ) : null}
                  <Text style={styles.build}>{describeThisBuild(server.data ?? null)}</Text>
                </View>
              </ScrollView>
            </EdgeFade>
          </EdgeFade>
        </FocusGuide>

        <View
          style={StyleSheet.absoluteFill}
          pointerEvents="box-none"
          onFocusCapture={() => {
            focusedAt.current = Date.now();
            setIsInPage(true);
          }}
          onBlurCapture={() => {
            const blurredAt = Date.now();

            requestAnimationFrame(() => {
              if (focusedAt.current < blurredAt - ONE_MOVE_MS) {
                setIsInPage(false);
              }
            });
          }}
        >
          {built.map((id) => (
            <HoldsThePane
              key={id}
              value={(pane) => {
                if (pane === null) {
                  panes.current.delete(id);
                } else {
                  panes.current.set(id, pane);
                }
              }}
            >
              <ShowsThePane value={isShown && id === showing}>
                <View
                  style={[StyleSheet.absoluteFill, id !== showing && styles.put]}
                  pointerEvents="box-none"
                >
                  {pageOf(id)}
                </View>
              </ShowsThePane>
            </HoldsThePane>
          ))}
          {showing === null && action !== null ? <ActionPreview {...action} /> : null}
        </View>

        {isInPage ? <ClosesOnMenu onClose={backToTheList} /> : null}
      </View>
    </CoversTheBar>
  );
};

const Account = memo(AccountPage);

Account.displayName = 'Account';

const styles = StyleSheet.create({
  put: { display: 'none' },
  page: { flex: 1 },
  fill: { flex: 1 },
  lights: {
    position: 'absolute',
    top: -UNDER_THE_BAR,
    right: 0,
    bottom: 0,
    left: 0,
  },
  side: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: tokens.space.edge - tokens.space.md,
    width: ACCOUNT_LAYOUT.listWidth + tokens.space.md * 2,
  },
  sideInside: {
    gap: tokens.space.md,
    paddingTop: ACCOUNT_LAYOUT.top,
    paddingBottom: tokens.space.xl,
    paddingHorizontal: tokens.space.md,
  },
  you: { alignItems: 'center', gap: tokens.space.xs, marginBottom: tokens.space.sm },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.heading,
    lineHeight: lineFor(tokens.type.heading),
    fontWeight: '700',
    marginTop: tokens.space.xs,
  },
  about: { alignItems: 'center', gap: tokens.space.xs },
  build: {
    ...OVER_THE_LIGHTS,
    fontFamily: FONT_FAMILIES.sans,
    fontSize: tokens.type.small - 4,
    lineHeight: lineFor(tokens.type.small - 4),
    textAlign: 'center',
  },
});

export { Account };
