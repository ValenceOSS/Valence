import { useIsWatchingKids } from '@ValenceClient/profiles/useIsWatchingKids';
import { switchProfile } from '@ValenceClient/profiles/switchProfile';
import { useWatchingMay } from '@ValenceClient/profiles/useWatchingMay';
import { useServerHas } from '@ValenceClient/about/useServerHas';
import { memo, useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { artworkUrl } from '@ValenceClient/library/artworkUrl';
import { viewingQueries } from '@ValenceClient/query/viewingQueries';
import { aboutQueries } from '@ValenceClient/query/aboutQueries';
import { profileQueries } from '@ValenceClient/query/profileQueries';
import { describeThisBuild } from '@ValenceTv/about/describeThisBuild';
import {
  CalendarDays,
  ClipboardList,
  LogOut,
  Monitor,
  Server,
  Users,
} from '@keyline-icons/react-native';
import { Button } from '@ValenceTv/components/Button/Button';
import { useMayRequest } from '@ValenceTv/requests/useMayRequest';
import { signOutHere } from '@ValenceTv/session/signOutHere';
import { forgetWhatWasRead } from '@ValenceClient/session/forgetWhatWasRead';
import { YourRequests } from '@ValenceTv/screens/Account/components/YourRequests/YourRequests';
import { YourHistory } from '@ValenceTv/screens/Account/components/YourHistory/YourHistory';
import { Preferences } from '@ValenceTv/screens/Account/components/Preferences/Preferences';
import type { PreferencesPanel } from '@ValenceTv/screens/Account/components/Preferences/Preferences.types';
import { AppearancePanel } from '@ValenceTv/screens/Account/components/AppearancePanel/AppearancePanel';
import { WhileWatchingPanel } from '@ValenceTv/screens/Account/components/WhileWatchingPanel/WhileWatchingPanel';
import { HomePagePanel } from '@ValenceTv/screens/Account/components/HomePagePanel/HomePagePanel';
import { changeLanguage } from '@ValenceClient/language/changeLanguage';
import { chosenLanguageHere } from '@ValenceClient/language/chosenLanguageHere';
import { SAME_AS_THE_DEVICE } from '@ValenceClient/language/SAME_AS_THE_DEVICE';
import { layOutFor } from '@ValenceNative/language/layOutFor';
import { EdgeFade } from '@ValenceTv/components/EdgeFade/EdgeFade';
import { Face } from '@ValenceTv/components/Face/Face';
import { useHandOff } from '@ValenceTv/navigation/useHandOff';
import { giveFocusTo } from '@ValenceTv/navigation/giveFocusTo';
import { theServersOrigin } from '@ValenceTv/platform/theServersOrigin';
import { tokens } from '@ValenceTv/theme/tokens';
import type { AccountProps } from './Account.types';
import { say } from '@ValenceI18n/say';
import { useWhatIMayDo } from '@ValenceClient/session/useWhatIMayDo';
import { FocusGuide } from '@ValenceTv/components/FocusGuide/FocusGuide';
import { canChangeServer } from '@ValenceTv/platform/canChangeServer';
import { toTheDesktopLayout } from '@ValenceTv/platform/toTheDesktopLayout';
import { FONT_FAMILIES } from '@ValenceNative/theme/FONT_FAMILIES';

type Part = 'you' | 'requests' | 'askedFor' | 'history' | 'preferences' | 'server';

/**
 * Who is watching on this television and which Valence it is, as one page the remote moves down a
 * section at a time — who they are with switching profile beside them, their requests with the
 * calendar and every request beneath, what they lately watched, their preferences each opening in
 * the panel down the right and handing the remote back to its button as it closes, and the ways out
 * with this build at the foot — lit by the request or viewing the remote rests on. A profile the
 * owner keeps from changing its own settings has no preferences here.
 *
 * @param user - Who is signed in.
 * @param onChangeServer - Told when somebody wants a different Valence.
 * @param onRequests - Told when somebody wants to see what has been asked for.
 * @param onCalendar - Told when somebody wants to see what comes out when.
 * @param onOpenRequest - Told which of their own requests somebody chose from the row of them.
 * @param onOpenNamed - Told which film or programme a chosen notification or viewing names.
 * @param upTo - The face in the bar this page belongs under, which pressing up from the top goes
 *   to.
 * @param onMood - Told the picture to light the page with, or nothing for the plain ground.
 */
const AccountPage = ({
  user,
  onChangeServer,
  onRequests,
  onCalendar,
  onOpenRequest,
  onOpenNamed,
  upTo,
  onMood,
}: AccountProps) => {
  const upToBar = useHandOff('up', upTo);
  const cache = useQueryClient();
  const watching = useQuery(profileQueries.watching());
  const profile = watching.data ?? null;
  const server = useQuery(aboutQueries.server());
  const mayRequest = useMayRequest();
  const isKids = useIsWatchingKids();
  const mayChangeSettings = useWatchingMay('mayChangeSettings');
  const { isDemo } = useWhatIMayDo();
  const origin = theServersOrigin();
  const toDesktop = toTheDesktopLayout();
  const household = useQuery(profileQueries.list());
  const canSwitch =
    useServerHas('profiles.chosenPerSession') === true &&
    (household.data?.profiles.length ?? 0) > 1;
  const lastWatched = useInfiniteQuery(viewingQueries.history()).data?.pages.flat()[0] ?? null;
  const [restingOn, setRestingOn] = useState<string | null>(null);
  const [language, setLanguage] = useState(() => chosenLanguageHere() ?? SAME_AS_THE_DEVICE);
  const [isTurningNextTime, setIsTurningNextTime] = useState(false);
  const [panel, setPanel] = useState<PreferencesPanel | null>(null);
  const [hasRequests, setHasRequests] = useState(false);
  const [hasHistory, setHasHistory] = useState(false);
  const appearanceRef = useRef<View>(null);
  const whileWatchingRef = useRef<View>(null);
  const homePageRef = useRef<View>(null);
  const wasOpen = useRef<PreferencesPanel | null>(null);
  const mood =
    restingOn ??
    (lastWatched === null
      ? null
      : artworkUrl(lastWatched.mediaItemId, 'backdrop', { isOfTitle: true, size: 'medium' }));

  const top: Part = canSwitch
    ? 'you'
    : mayRequest && hasRequests
      ? 'requests'
      : mayRequest
        ? 'askedFor'
        : hasHistory
          ? 'history'
          : mayChangeSettings
            ? 'preferences'
            : 'server';

  if (!mayChangeSettings && panel !== null) {
    setPanel(null);
  }

  const edgeFor = (part: Part) => (part === top ? upToBar.arrive : upToBar.leave);

  const closePanel = () => {
    setPanel(null);
  };

  useEffect(() => {
    onMood(mood);
  }, [mood, onMood]);

  useEffect(() => {
    if (panel === null && wasOpen.current !== null) {
      const openers = {
        appearance: appearanceRef,
        whileWatching: whileWatchingRef,
        homePage: homePageRef,
      };

      giveFocusTo(openers[wasOpen.current].current);
    }

    wasOpen.current = panel;
  }, [panel]);

  const who = (
    <>
      {profile === null ? null : <Face profile={profile} size={120} isRound />}

      <View style={styles.said}>
        <Text style={styles.name} numberOfLines={1}>
          {profile?.name ?? user.name}
        </Text>
        <Text style={styles.server} numberOfLines={1}>
          {origin === null
            ? say('tv.account.watchingOnThisValence')
            : say('common.watchingOnAddress', {
                address: origin.replace(/^https?:\/\//u, ''),
              })}
        </Text>
        {isDemo ? (
          <Text style={styles.server}>{say('common.thisIsASharedDemoAccount')}</Text>
        ) : null}
      </View>
    </>
  );

  return (
    <View style={styles.page}>
      <FocusGuide isRemembering style={styles.page}>
        <EdgeFade edge="top" reach={0.06} style={styles.page}>
          <EdgeFade edge="bottom" reach={0.08} style={styles.page}>
            <ScrollView style={styles.page} contentContainerStyle={styles.inside}>
              {canSwitch ? (
                <FocusGuide isRemembering style={styles.you}>
                  {who}

                  <Button
                    label={say('screens.appShell.switchProfile')}
                    icon={Users}
                    variant="secondary"
                    onFocus={edgeFor('you')}
                    onPress={() => {
                      void switchProfile(cache);
                    }}
                  />
                </FocusGuide>
              ) : (
                <View style={styles.you}>{who}</View>
              )}

              {mayRequest ? (
                <View
                  onLayout={(event) => {
                    setHasRequests(event.nativeEvent.layout.height > 0);
                  }}
                >
                  <YourRequests
                    onOpen={onOpenRequest}
                    onFocus={edgeFor('requests')}
                    onLight={setRestingOn}
                  />
                </View>
              ) : null}

              {mayRequest ? (
                <FocusGuide isRemembering style={styles.row}>
                  {isKids ? null : (
                    <Button
                      label={say('common.calendar')}
                      icon={CalendarDays}
                      variant="secondary"
                      onFocus={edgeFor('askedFor')}
                      onPress={onCalendar}
                    />
                  )}
                  <Button
                    label={say('tv.account.allRequests')}
                    icon={ClipboardList}
                    variant="secondary"
                    onFocus={edgeFor('askedFor')}
                    onPress={onRequests}
                  />
                </FocusGuide>
              ) : null}

              <View
                onLayout={(event) => {
                  setHasHistory(event.nativeEvent.layout.height > 0);
                }}
              >
                <YourHistory
                  onOpen={onOpenNamed}
                  onFocus={edgeFor('history')}
                  onLight={setRestingOn}
                />
              </View>

              {mayChangeSettings ? (
                <Preferences
                  language={language}
                  isTurningNextTime={isTurningNextTime}
                  onOpen={setPanel}
                  onFocus={edgeFor('preferences')}
                  openers={{
                    appearance: appearanceRef,
                    whileWatching: whileWatchingRef,
                    homePage: homePageRef,
                  }}
                />
              ) : null}

              <View style={styles.section}>
                <Text style={styles.heading}>{say('common.server')}</Text>

                <FocusGuide isRemembering style={styles.row}>
                  <Button
                    label={say('common.signOut')}
                    icon={LogOut}
                    variant="danger"
                    onFocus={edgeFor('server')}
                    onPress={() => {
                      void signOutHere().finally(() => {
                        void forgetWhatWasRead(cache);
                      });
                    }}
                  />
                  {canChangeServer() ? (
                    <Button
                      label={say('common.useADifferentServer')}
                      icon={Server}
                      variant="ghost"
                      onFocus={edgeFor('server')}
                      onPress={onChangeServer}
                    />
                  ) : null}
                  {toDesktop === null ? null : (
                    <Button
                      label={say('tv.account.useTheDesktopLayout')}
                      icon={Monitor}
                      variant="ghost"
                      onFocus={edgeFor('server')}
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
                </FocusGuide>

                <Text style={styles.build}>{describeThisBuild(server.data ?? null)}</Text>
              </View>
            </ScrollView>
          </EdgeFade>
        </EdgeFade>
      </FocusGuide>

      {panel === 'appearance' ? (
        <AppearancePanel
          language={language}
          onLanguage={(id) => {
            setLanguage(id);
            void changeLanguage(id).then((spoken) => {
              setIsTurningNextTime(layOutFor(spoken));
            });
          }}
          onClose={closePanel}
        />
      ) : null}

      {panel === 'whileWatching' ? <WhileWatchingPanel onClose={closePanel} /> : null}

      {panel === 'homePage' ? <HomePagePanel onClose={closePanel} /> : null}
    </View>
  );
};

const Account = memo(AccountPage);

Account.displayName = 'Account';

const ROOM_TO_GROW = tokens.space.md;

const styles = StyleSheet.create({
  page: { flex: 1 },
  inside: {
    paddingBottom: tokens.space.xl,
    paddingLeft: tokens.space.edge - ROOM_TO_GROW,
    paddingRight: tokens.space.edge - ROOM_TO_GROW,
    paddingTop: tokens.space.xl,
  },
  you: {
    alignItems: 'center',
    alignSelf: 'stretch',
    flexDirection: 'row',
    gap: tokens.space.md,
    padding: ROOM_TO_GROW,
  },
  said: { flex: 1, gap: tokens.space.xs },
  name: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.title,
    fontWeight: '700',
  },
  server: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small,
  },
  section: { alignSelf: 'stretch', gap: tokens.space.sm, marginTop: tokens.space.lg },
  heading: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    fontWeight: '600',
    paddingLeft: ROOM_TO_GROW,
  },
  row: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: tokens.space.md,
    padding: ROOM_TO_GROW,
  },
  build: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.muted,
    fontSize: tokens.type.small - 4,
    marginTop: tokens.space.md,
    paddingLeft: ROOM_TO_GROW,
  },
});

export { Account };
