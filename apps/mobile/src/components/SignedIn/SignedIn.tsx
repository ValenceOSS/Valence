import { AWayInLights } from "@ValenceMobile/components/AWayInLights/AWayInLights";
import { AMarkAtTheTop } from "@ValenceMobile/components/AMarkAtTheTop/AMarkAtTheTop";
import { AWhoIsWatching } from "@ValenceMobile/components/AWhoIsWatching/AWhoIsWatching";
import { useProfileChoice } from "@ValenceClient/profiles/useProfileChoice";
import { useServerHas } from "@ValenceClient/about/useServerHas";
import { AnAnnouncement } from "@ValenceMobile/components/AnAnnouncement/AnAnnouncement";
import { householdQueries } from "@ValenceClient/query/householdQueries";
import { ASetUpTheHousehold } from "@ValenceMobile/components/ASetUpTheHousehold/ASetUpTheHousehold";
import { AVideoRemoteBar } from "@ValenceMobile/components/AVideoRemoteBar/AVideoRemoteBar";
import { Calendar, CircleUser, Home, Search } from "@keyline-icons/react-native";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import { MARK_TAG } from "@ValenceMobile/carrying/MARK_TAG";
import { THE_SPLASH_HOLDS_THE_MARK } from "@ValenceMobile/components/ASplash/THE_SPLASH_HOLDS_THE_MARK";
import { useTheColours } from "@ValenceMobile/theme/useTheColours";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Alert, BackHandler, StyleSheet, View } from "react-native";
import Reanimated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { profileInitial } from "@ValenceContracts/schemas/ViewerProfile";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { thePictureFor } from "@ValenceMobile/components/AFace/thePictureFor";
import { decideWhatFollows } from "@ValenceClient/playback/decideWhatFollows";
import { nextEpisode } from "@ValenceCore/functions/nextEpisode";
import { useShuffledNext } from "@ValenceClient/playback/useShuffledNext";
import {
  STILL_WATCHING_ANSWER_SECONDS,
  STILL_WATCHING_OFF,
} from "@ValenceContracts/schemas/StillWatching";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { notificationQueries } from "@ValenceClient/query/notificationQueries";
import { byMediaId } from "@ValenceClient/playback/watchProgress";
import { resumeFor } from "@ValenceClient/playback/resumeFor";
import { signOut } from "@ValenceClient/session/auth";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { stopWakingThisPhone } from "@ValenceMobile/push/stopWakingThisPhone";
import { useWakingThisPhone } from "@ValenceMobile/push/useWakingThisPhone";
import { forgetThePictures } from "@ValenceMobile/platform/forgetThePictures";
import { heldCookies } from "@ValenceMobile/platform/heldCookies";
import { watchPresence } from "@ValenceClient/presence/watchPresence";
import {
  allowRealtimeClientToStart,
  getRealtimeClient,
} from "@ValenceClient/realtime/getRealtimeClient";
import { useWatchParty } from "@ValenceClient/party/useWatchParty";
import { mayMoveTheParty } from "@ValenceClient/party/mayMoveTheParty";
import { useListenAlong } from "@ValenceClient/party/useListenAlong";
import { PARTY_NOTICE_LINGERS_MS } from "@ValenceClient/party/PARTY_NOTICE_LINGERS_MS";
import type { PartyInvitation } from "@ValenceClient/party/readPartyInvitation";
import { useFreshFromTheSocket } from "@ValenceClient/query/useFreshFromTheSocket";
import { StillWatching } from "@ValenceMobile/components/StillWatching/StillWatching";
import { TheMusicRemote } from "@ValenceMobile/components/TheMusicRemote/TheMusicRemote";
import { TheVideoFollower } from "@ValenceMobile/components/TheVideoFollower/TheVideoFollower";
import { TheAudiobookRemote } from "@ValenceMobile/components/TheAudiobookRemote/TheAudiobookRemote";
import { TheNowPlayingBar } from "@ValenceMobile/components/TheNowPlayingBar/TheNowPlayingBar";
import { forgetTheMusicPlayer, theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import {
  forgetTheAudiobookPlayer,
  listenAs,
  theAudiobookPlayer,
} from "@ValenceClient/books/theAudiobookPlayer";
import { startListening } from "@ValenceClient/books/startListening";
import { useListeningKeptFresh } from "@ValenceClient/books/useListeningKeptFresh";
import { bookQueries } from "@ValenceClient/query/bookQueries";
import { thePhonesAudiobookPlayer } from "@ValenceMobile/books/thePhonesAudiobookPlayer";
import { ATabPage } from "@ValenceMobile/components/SignedIn/components/ATabPage/ATabPage";
import { AGlassCircle } from "@ValenceMobile/components/AGlassCircle/AGlassCircle";
import { Inbox, InboxDot, ScanQrCode } from "@keyline-icons/react-native/fill";
import { theCodeInAScan } from "@ValenceClient/session/theCodeInAScan";
import { scanACode } from "@ValenceMobile/platform/scanACode";
import { TheLibrary } from "@ValenceMobile/components/TheLibrary/TheLibrary";
import { TheCalendar } from "@ValenceMobile/components/TheCalendar/TheCalendar";
import { TheSearch } from "@ValenceMobile/components/TheSearch/TheSearch";
import { TheTabs } from "@ValenceMobile/components/TheTabs/TheTabs";
import { TheVideoRemoteBeside } from "@ValenceMobile/components/SignedIn/components/TheVideoRemoteBeside/TheVideoRemoteBeside";
import { useBesideTheTabs } from "@ValenceMobile/hooks/useBesideTheTabs";
import { UnderThePlayer } from "@ValenceMobile/components/SignedIn/components/UnderThePlayer/UnderThePlayer";
import { CARDS_ARE_SHEETS } from "@ValenceMobile/components/APageStack/CARDS_ARE_SHEETS";
import { APageStack } from "@ValenceMobile/components/APageStack/APageStack";
import { pageToAskAbout } from "@ValenceMobile/components/SignedIn/pageToAskAbout";
import { useTheProgrammeOfEpisode } from "@ValenceClient/library/useTheProgrammeOfEpisode";
import { Watching } from "@ValenceMobile/components/Watching/Watching";
import { WatchingTogether } from "@ValenceMobile/components/SignedIn/components/WatchingTogether/WatchingTogether";
import { useTellTheServerWhatIsHeld } from "@ValenceClient/downloads/useTellTheServerWhatIsHeld";
import { useFetchWhatThisDeviceAsked } from "@ValenceClient/downloads/useFetchWhatThisDeviceAsked";
import { sendWatchedOffline } from "@ValenceClient/offline/watchedOffline";
import { sendListenedOffline } from "@ValenceClient/offline/listenedOffline";
import { TheFloatingPlayer } from "@ValenceMobile/components/TheFloatingPlayer/TheFloatingPlayer";
import { useLinksIntoTheApp } from "@ValenceMobile/hooks/useLinksIntoTheApp";
import { useNotificationTaps } from "@ValenceMobile/push/useNotificationTaps";
import { readPartyInvitation } from "@ValenceClient/party/readPartyInvitation";
import { whereANotificationLeads } from "@ValenceClient/notifications/whereANotificationLeads";
import { APageInTheStack } from "@ValenceMobile/components/SignedIn/components/APageInTheStack/APageInTheStack";
import { MUSIC_PAGES } from "@ValenceMobile/components/SignedIn/MUSIC_PAGES";
import type { TheWaysOut } from "@ValenceMobile/components/SignedIn/components/APageInTheStack/APageInTheStack.types";
import { useMayRequest } from "@ValenceClient/requests/useMayRequest";
import { useCarPlay } from "@ValenceMobile/carPlay/useCarPlay";
import type { ReactNode } from "react";
import type { Heard } from "@ValenceClient/books/heardLast";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import type { APage, SignedInProps } from "@ValenceMobile/components/SignedIn/SignedIn.types";
import type { AStackedPage } from "@ValenceMobile/components/APageStack/APageStack.types";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import { t } from "@ValenceI18n/t";
import { useWatchingProfile } from "@ValenceClient/profiles/useWatchingProfile";
import { switchProfile } from "@ValenceClient/profiles/switchProfile";
import { useScreenTime } from "@ValenceClient/screenTime/useScreenTime";
import { ScreenTimeIsUp } from "@ValenceMobile/components/ScreenTimeIsUp/ScreenTimeIsUp";
import { ScreenTimeRunningLow } from "@ValenceMobile/components/ScreenTimeRunningLow/ScreenTimeRunningLow";
import { IS_SHUT_AWAY } from "@ValenceMobile/components/SignedIn/IS_SHUT_AWAY";

const LEAVES_WITHIN_MS = 4000;

const COMES_OVER = 280;

const COVER_COMES = FadeIn.duration(COMES_OVER).easing(Easing.out(Easing.cubic));

const PICKER_GOES_OVER = 320;

const A_SERVER = /^[a-z][a-z0-9+.-]*:\/\/[^/?#\s]+/iu;

const styles = StyleSheet.create({
  over: { ...StyleSheet.absoluteFill },
  aside: { alignItems: "center", flexDirection: "row", gap: 10 },
  above: { gap: 8 },
  whole: { flex: 1 },
});

/**
 * Whether a page is drawn as a card — a film, a programme, somebody in them, something to ask for,
 * or the account and the pages it opens — which opening another card from replaces rather than
 * stacks over, remembering it so the way back steps back to it, while one drag down closes the
 * whole run of them. Opening one the run has already shown steps back to it. A book is a page, as
 * an album is, so the player it opens rises over it rather than over a card.
 *
 * @param page - The page.
 * @returns Whether it is a card.
 */
const isACard = (page: APage): boolean =>
  page.kind === "title" ||
  page.kind === "show" ||
  page.kind === "series" ||
  page.kind === "asking" ||
  page.kind === "person" ||
  page.kind === "me" ||
  page.kind === "inbox" ||
  page.kind === "account" ||
  page.kind === "downloads" ||
  page.kind === "requests";

/**
 * How many cards a card has taken the place of, one after another.
 *
 * @param page - The card.
 * @returns How deep it is.
 */
const depthOf = (page: APage): number => (page.from === undefined ? 0 : 1 + depthOf(page.from));

/**
 * The card in a run of them that shows the same thing as a page about to be opened, so opening it
 * again steps back to it rather than piling another copy on top.
 *
 * @param card - The card showing, the latest of its run.
 * @param page - The page about to be opened.
 * @returns That card, or nothing where the run has not shown it.
 */
const alreadyIn = (card: APage | undefined, page: APage): APage | undefined => {
  if (card === undefined) {
    return undefined;
  }

  const { from: _, ...shown } = card;
  const sameKeys = (one: object) => Object.keys(one).sort();

  return JSON.stringify(shown, sameKeys(shown)) === JSON.stringify(page, sameKeys(page))
    ? card
    : alreadyIn(card.from, page);
};

/**
 * What a phone shows once somebody is through: the library, a title or a programme out of it, or
 * something playing.
 *
 * Where they are is held here as a stack of pages rather than in an address, because a phone has no
 * address bar: a title, a programme, a person or something to ask for is laid over whatever opened
 * it, and going back takes the top one off.
 *
 * The library, search, the calendar and the account are tabs along the bottom, with no calendar for
 * a child's profile, the account opening as a card over whichever tab is showing; downloads,
 * requests and the inbox open from it, requests only for somebody this server lets ask. Anything
 * opened from a tab covers the tabs until they go back. Something asked for that has arrived opens
 * in the library from its page, and a programme is found by the series it became, since that is all
 * a request knows of it.
 *
 * The player is laid over everything else rather than drawn instead of it, so what was open
 * underneath — the library, its answers and how far down it somebody had scrolled — is still there
 * when they come out, however long the film was. Nothing beneath it can be touched, read aloud or
 * left playing while it is up.
 *
 * Coming out of the player throws away what was known about how far through everything is, because
 * the thing they just watched is the one entry that is now wrong.
 *
 * When an episode plays to its end the next one follows on its own, running on into the next season
 * at the end of one, as it does on the browser client, until as many have followed as this profile
 * allows — then it asks first, and asks instead of playing rather than over the top of something
 * already started. Choosing an episode by hand starts that count again.
 *
 * It joins presence as soon as somebody is through, which is what puts this phone in the list of
 * open sessions an operator watches and what carries an instruction to stop or pause back to it.
 * Presence is the socket rather than something kept beside one, so a phone that never opened one
 * was a phone the server could see asking for films and never see watching them. The same socket
 * says when anything this phone has asked for has changed, and it is closed once they sign out.
 *
 * The watch party this phone may be in is held here rather than in the player, since an invitation
 * arrives with the notifications and a party outlives any one film being opened. Following one
 * opens the film it is watching, joined, or the music player for a listening party, whose music is
 * kept in step with the host's from then on; somebody put out of a party is told so — over the
 * player where one is open, and otherwise in an alert, so it is not missed. A profile the owner
 * keeps from parties is offered none and follows no invitation into one.
 *
 * A kids’ profile is never moved on to the next episode by itself, and is never asked to set up the
 * household.
 *
 * Once the profile watching has used its screen time for the day, or it is bedtime, everything is
 * covered by a screen saying so, from the frame it happens in, from which somebody else can be
 * chosen or the account's owner can give more time: a film playing is closed, any watch or
 * listening party is left, music and books pause, and every sheet open beneath is put away, since a
 * sheet is a window no cover drawn in the app can lie over. Nothing beneath can be touched, read
 * aloud or reached with the back button while it is up, and nothing opens beneath it, from a
 * notification, a link or anywhere else, nor while the screen time is first being read. As the last
 * five minutes begin, a note says so over whatever is showing, once each time they begin.
 *
 * A child's profile has no calendar, so one switched to from the calendar is taken home.
 *
 * Waits for the session before drawing any of it, because every request they make depends on being
 * signed in and a library drawn first would ask a question it cannot have the answer to.
 *
 * @param onElsewhere - Told that somebody wants to point this phone at a different server, once
 *   they are signed out of this one, or a few seconds have passed where it is slow to answer.
 * @param litBy - Whose face they signed in with, whose colour lights the moment before who is
 *   watching is known, as it lit the way in; nobody, for a phone that opened signed in, leaves it
 *   unlit.
 * @param onOut - Told once they have signed out.
 */
const SignedIn = ({ litBy, onOut, onElsewhere }: SignedInProps) => {
  useEffect(() => {
    heldCookies.forget();
  }, []);

  const session = useQuery(sessionQueries.who());

  useEffect(() => {
    allowRealtimeClientToStart(true);

    const stopWatching = watchPresence();

    return () => {
      stopWatching();
      allowRealtimeClientToStart(false);
    };
  }, []);
  useFreshFromTheSocket();
  const watchingProfile = useWatchingProfile();

  useWakingThisPhone({ keepsUp: true, asProfile: watchingProfile });

  useEffect(() => {
    listenAs(watchingProfile);
    void sendWatchedOffline(watchingProfile);
    void sendListenedOffline(watchingProfile);
  }, [watchingProfile]);
  useTellTheServerWhatIsHeld();
  useFetchWhatThisDeviceAsked();
  useListeningKeptFresh();
  useCarPlay();
  const cache = useQueryClient();
  const [pages, setPages] = useState<readonly APage[]>([]);
  const [watching, setWatching] = useState<{
    mediaId: string;
    startSeconds: number;
    invitedTo?: string;
  } | null>(null);
  const watchParty = useWatchParty(getRealtimeClient());
  const [listenInvitation, setListenInvitation] = useState<string | null>(null);

  useListenAlong(watchParty, listenInvitation);
  const { notice: partyNotice, forgetNotice: forgetPartyNotice, leave: leaveTheParty } = watchParty;

  useEffect(() => {
    if (partyNotice === null) {
      return;
    }

    const goes = setTimeout(() => {
      forgetPartyNotice();
    }, PARTY_NOTICE_LINGERS_MS);

    return () => {
      clearTimeout(goes);
    };
  }, [partyNotice, forgetPartyNotice]);
  const [carriedOn, setCarriedOn] = useState(0);
  const inbox = useQuery(notificationQueries.inbox());
  const [tabsHigh, setTabsHigh] = useState(0);
  const beside = useBesideTheTabs();
  const settingUp = useQuery(householdQueries.onboarding());
  const asksWhoIsWatching = useServerHas("profiles.chosenPerSession") !== false;
  const choice = useProfileChoice(asksWhoIsWatching ? (session.data?.id ?? null) : null);
  const [isRunningLow, setIsRunningLow] = useState(false);

  const warnRunningLow = useCallback(() => {
    setIsRunningLow(true);
  }, []);

  const screenTime = useScreenTime(
    session.data !== undefined && session.data !== null && choice.state.kind === "chosen",
    warnRunningLow,
  );
  const lockedOut =
    screenTime.isLockedOut && screenTime.standing !== null ? screenTime.standing : null;
  const isLockedOut = lockedOut !== null;
  const isAppHidden =
    choice.state.kind !== "chosen" || screenTime.isSettling || screenTime.isLockedOut;
  const isShutAway = isLockedOut || screenTime.isSettling;
  const isShut = useRef(isShutAway);
  const seen = useSharedValue(isAppHidden ? 0 : 1);
  const hiding = useAnimatedStyle(() => ({ opacity: 1 - seen.get() }));
  const [leftFrom, setLeftFrom] = useState<readonly ViewerProfile[] | null>(null);
  const isWaitingToBeIn = session.isPending || choice.state.kind !== "chosen";
  const [wasWaitingToBeIn, setWasWaitingToBeIn] = useState(isWaitingToBeIn);
  const [isMarkLeaving, setIsMarkLeaving] = useState(false);

  if (wasWaitingToBeIn !== isWaitingToBeIn) {
    setWasWaitingToBeIn(isWaitingToBeIn);
    setIsMarkLeaving(!isWaitingToBeIn && leftFrom === null);
  }

  useLayoutEffect(() => {
    if (isMarkLeaving) {
      if (!THE_SPLASH_HOLDS_THE_MARK.isHeld) {
        THE_CARRIED.carry([MARK_TAG]);
      }

      setIsMarkLeaving(false);
    }
  }, [isMarkLeaving]);
  const pickerShows = useSharedValue(1);
  const pickerFading = useAnimatedStyle(() => ({ opacity: pickerShows.get() }));

  useEffect(() => {
    if (leftFrom === null) {
      pickerShows.set(1);

      return undefined;
    }

    pickerShows.set(
      withTiming(0, { duration: PICKER_GOES_OVER, easing: Easing.out(Easing.cubic) }),
    );

    const gone = setTimeout(() => {
      setLeftFrom(null);
    }, PICKER_GOES_OVER);

    return () => {
      clearTimeout(gone);
    };
  }, [leftFrom, pickerShows]);
  const colours = useTheColours();

  useLayoutEffect(() => {
    isShut.current = isShutAway;
  }, [isShutAway]);

  useLayoutEffect(() => {
    seen.set(
      isAppHidden ? 0 : withTiming(1, { duration: COMES_OVER, easing: Easing.out(Easing.cubic) }),
    );
  }, [isAppHidden, seen]);
  const [watchingHeld, setWatchingHeld] = useState<HeldFile | null>(null);
  const [askingAbout, setAskingAbout] = useState<MediaSummary | null>(null);
  const isPlayerUp = useRef(false);

  useEffect(() => {
    isPlayerUp.current = watching !== null || watchingHeld !== null;
  });

  useEffect(() => {
    if (partyNotice !== null && !isPlayerUp.current) {
      Alert.alert(t("common.partyMenu.watchParty"), partyNotice);
    }
  }, [partyNotice]);

  const isChoosing = choice.state.kind === "choosing";

  useEffect(() => {
    if (isChoosing) {
      setPages([]);
    }
  }, [isChoosing]);

  const [part, setPart] = useState("home");
  const [searchSide, setSearchSide] = useState("discover");
  const holding = useTheProgrammeOfEpisode(watching?.mediaId ?? null);
  const series = useQuery(libraryQueries.show(holding?.libraryId ?? null, holding?.id ?? null));
  const watcher = useQuery(profileQueries.watching());
  const watchingId = watcher.data?.id ?? null;
  const watched = useQuery(viewingQueries.progress());
  const episodes = useMemo(
    () => series.data?.seasons.flatMap((season) => season.episodes) ?? [],
    [series.data],
  );
  const [isShuffling, setIsShuffling] = useState(false);
  const shuffled = useShuffledNext({
    isOn: isShuffling,
    playingId: watching?.mediaId ?? null,
    episodes,
  });
  const mayRequest = useMayRequest();
  const isKids = watcher.data?.isKids === true;
  const side = part === "search" || (part === "calendar" && !isKids) ? part : "home";

  useEffect(() => {
    if (isKids && part === "calendar") {
      setPart("home");
    }
  }, [isKids, part]);
  const mayJoinParties = watcher.data?.mayJoinParties !== false;
  const tabs = [
    { id: "home", label: t("common.home"), icon: Home, symbol: "house" },
    { id: "search", label: t("common.search"), icon: Search, symbol: "magnifyingglass" },
    ...(isKids
      ? []
      : [{ id: "calendar", label: t("common.calendar"), icon: Calendar, symbol: "calendar" }]),
    {
      id: "account",
      label: t("common.account"),
      icon: CircleUser,
      symbol: "person.crop.circle",
      ...(watcher.data === null || watcher.data === undefined
        ? {}
        : {
            face: {
              id: watcher.data.id,
              picture: thePictureFor(watcher.data),
              backdrop: watcher.data.colour,
              initial: profileInitial(watcher.data.name),
            },
          }),
    },
  ];

  const open = useCallback((page: APage) => {
    if (isShut.current) {
      return;
    }

    setPages((was) => {
      const top = was.at(-1);

      return top !== undefined && isACard(top) && isACard(page)
        ? [...was.slice(0, -1), alreadyIn(top, page) ?? { ...page, from: top }]
        : [...was, page];
    });
  }, []);

  const swap = (page: APage) => {
    setPages((was) => [...was.slice(0, -1), page]);
  };

  const toAlbum = (albumId: string) => {
    open({ kind: "album", albumId });
  };

  const toArtist = (artistId: string) => {
    open({ kind: "artist", artistId });
  };

  const toPlaylist = (playlistId: string) => {
    open({ kind: "playlist", playlistId });
  };

  const scanATelevision = async () => {
    const scanned = await scanACode();

    if (scanned.kind === "closed") {
      return;
    }

    const said = scanned.kind === "read" ? scanned.text.trim() : "";

    open({
      kind: "television",
      code: theCodeInAScan(said) ?? "",
      askedFrom: A_SERVER.exec(said)?.[0] ?? null,
    });
  };

  useEffect(
    () => () => {
      forgetTheAudiobookPlayer();
      forgetTheMusicPlayer();
    },
    [watchingId],
  );

  const back = () => {
    setPages((was) => {
      const from = was.at(-1)?.from;

      return from === undefined ? was.slice(0, -1) : [...was.slice(0, -1), from];
    });
  };

  const close = () => {
    setPages((was) => was.slice(0, -1));
  };

  const toTheListeningPlayer = useCallback(() => {
    if (isShut.current) {
      return;
    }

    setPages((was) => (was.at(-1)?.kind === "listening" ? was : [...was, { kind: "listening" }]));
  }, []);

  const toTheVideoRemote = useCallback(() => {
    if (isShut.current) {
      return;
    }

    setPages((was) => (was.at(-1)?.kind === "remote" ? was : [...was, { kind: "remote" }]));
  }, []);

  const openWhatIsHeard = useCallback(
    (heard: Heard) => {
      if (heard === "book") {
        toTheListeningPlayer();
      } else {
        open({ kind: "playing" });
      }
    },
    [open, toTheListeningPlayer],
  );

  const carryOnListening = (bookId: string) => {
    void cache.fetchQuery(bookQueries.one(bookId)).then(async (detail) => {
      if (detail !== null && !isShut.current) {
        await startListening(detail, thePhonesAudiobookPlayer());
        toTheListeningPlayer();
      }
    });
  };

  const lookAt = (mediaId: string) => {
    open({ kind: "title", mediaId });
  };

  const lookAtShow = (libraryId: string, showId: string) => {
    open({ kind: "show", libraryId, showId });
  };

  const requestMore = (tmdbId: number, season?: number) => {
    open({
      kind: "asking",
      about: "series",
      id: tmdbId.toString(),
      isMore: true,
      ...(season === undefined ? {} : { season }),
    });
  };

  const choose = (mediaId: string, startSeconds: number) => {
    if (isShut.current) {
      return;
    }

    setCarriedOn(0);
    setWatching({ mediaId, startSeconds });
  };

  const join = (invitation: PartyInvitation) => {
    if (!mayJoinParties || isShut.current) {
      return;
    }

    if (invitation.kind === "listen") {
      setListenInvitation(invitation.partyId);
      open({ kind: "playing" });

      return;
    }

    setCarriedOn(0);
    setWatching({
      mediaId: invitation.mediaId,
      startSeconds: resumeFor(byMediaId(watched.data ?? []), invitation.mediaId) ?? 0,
      invitedTo: invitation.partyId,
    });
  };

  const stopWatchingIt = useCallback(
    ({ isStillShuffling = false } = {}) => {
      setIsShuffling(isStillShuffling);
      setWatching(null);
      void cache.invalidateQueries({ queryKey: viewingQueries.progress().queryKey });
    },
    [cache],
  );

  useEffect(() => {
    if (!isLockedOut) {
      return;
    }

    THE_CARRIED.letGo(MARK_TAG);
    setPages([]);
    leaveTheParty();
    setListenInvitation(null);
    theMusicPlayer().pause();
    theAudiobookPlayer().pause();
    setAskingAbout(null);
    setWatchingHeld(null);
    setIsRunningLow(false);
    stopWatchingIt();
  }, [isLockedOut, leaveTheParty, stopWatchingIt]);

  const goBack = useRef<() => boolean>(() => false);

  useEffect(() => {
    goBack.current = () => {
      if (isLockedOut) {
        return false;
      }

      if (askingAbout !== null) {
        setAskingAbout(null);
        setIsShuffling(false);
      } else if (watchingHeld !== null) {
        setWatchingHeld(null);
      } else if (watching !== null) {
        stopWatchingIt();
      } else if (pages.length > 0) {
        back();
      } else {
        return false;
      }

      return true;
    };
  });

  useEffect(() => {
    const answering = BackHandler.addEventListener("hardwareBackPress", () => goBack.current());

    return () => {
      answering.remove();
    };
  }, []);

  const whatFollows = () => {
    const playing = episodes.find((episode) => episode.id === watching?.mediaId) ?? null;

    return decideWhatFollows({
      following:
        playing === null ? null : isShuffling ? shuffled.next : nextEpisode(episodes, playing),
      carriedOn,
      askAfter: watcher.data?.askStillWatchingAfter ?? STILL_WATCHING_OFF,
      playsOnByItself: !isKids,
    });
  };

  const filmParty = watchParty.party?.kind === "watch" ? watchParty.party : null;
  const mayMove = mayMoveTheParty(filmParty, watchParty.meConnectionId);
  const mayChooseWhatPlays = filmParty === null || mayMove;

  const whenItEnds = () => {
    const decided = whatFollows();

    if (filmParty !== null) {
      if (decided.kind === "play" && mayMove) {
        setCarriedOn((was) => was + 1);
        watchParty.send({ kind: "changeWhatIsPlaying", mediaId: decided.episode.id });
      } else if (decided.kind === "ask" && mayMove) {
        setAskingAbout(decided.episode);
      }

      return;
    }

    if (decided.kind === "nothing") {
      stopWatchingIt();

      return;
    }

    if (decided.kind === "ask") {
      stopWatchingIt({ isStillShuffling: isShuffling });
      setAskingAbout(decided.episode);

      return;
    }

    setCarriedOn((was) => was + 1);
    setWatching({ mediaId: decided.episode.id, startSeconds: 0 });
  };

  const latest = useRef<(TheWaysOut & { onOut: () => void; onElsewhere: () => void }) | null>(null);

  const leave = useCallback(() => {
    void stopWakingThisPhone()
      .catch(() => undefined)
      .then(() => signOut())
      .then(() => {
        latest.current?.onOut();
      })
      .catch(() => undefined)
      .then(forgetThePictures);
  }, []);

  const isLeaving = useRef(false);

  const leaveForElsewhere = useCallback(() => {
    if (isLeaving.current) {
      return;
    }

    isLeaving.current = true;
    heldCookies.forget();

    const leaving = platformInUse().serverAddress();
    let hasMovedOn = false;
    const isStillWanted = () => !hasMovedOn && platformInUse().serverAddress() === leaving;
    let timer: ReturnType<typeof setTimeout> | undefined;

    void Promise.race([
      stopWakingThisPhone(isStillWanted)
        .catch(() => undefined)
        .then(() => (isStillWanted() ? signOut(isStillWanted) : false))
        .catch(() => undefined),
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, LEAVES_WITHIN_MS);
      }),
    ])
      .then(() => {
        hasMovedOn = true;
        clearTimeout(timer);

        return forgetThePictures();
      })
      .then(() => {
        latest.current?.onElsewhere();
      });
  }, []);

  useLayoutEffect(() => {
    latest.current = {
      open,
      swap,
      back,
      watch: choose,
      watchFromWhereLeft: (mediaId) => {
        choose(mediaId, resumeFor(byMediaId(watched.data ?? []), mediaId) ?? 0);
      },
      watchTogether: (mediaId, startSeconds) => {
        watchParty.open(mediaId);
        choose(mediaId, startSeconds);
      },
      shuffle: (mediaId) => {
        setIsShuffling(true);
        choose(mediaId, 0);
      },
      watchHeld: (file) => {
        if (!isShut.current) {
          setWatchingHeld(file);
        }
      },
      join,
      lookAt,
      lookAtShow,
      askAbout: (about, id) => {
        open(pageToAskAbout(cache, about, id));
      },
      requestMore,
      toAlbum,
      toArtist,
      toPlaylist,
      toTheVideoRemote,
      toTheListeningPlayer,
      openWhatIsHeard,
      signOut: leave,
      goElsewhere: leaveForElsewhere,
      onOut,
      onElsewhere,
    };
  });

  const ways = useMemo<TheWaysOut>(
    () => ({
      open: (page) => latest.current?.open(page),
      swap: (page) => latest.current?.swap(page),
      back: () => latest.current?.back(),
      watch: (mediaId, startSeconds) => latest.current?.watch(mediaId, startSeconds),
      watchFromWhereLeft: (mediaId) => latest.current?.watchFromWhereLeft(mediaId),
      watchTogether: (mediaId, startSeconds) =>
        latest.current?.watchTogether(mediaId, startSeconds),
      shuffle: (mediaId) => latest.current?.shuffle(mediaId),
      watchHeld: (file) => latest.current?.watchHeld(file),
      join: (invitation) => latest.current?.join(invitation),
      lookAt: (mediaId) => latest.current?.lookAt(mediaId),
      lookAtShow: (libraryId, showId) => latest.current?.lookAtShow(libraryId, showId),
      askAbout: (about, id) => latest.current?.askAbout(about, id),
      requestMore: (tmdbId) => latest.current?.requestMore(tmdbId),
      toAlbum: (albumId) => latest.current?.toAlbum(albumId),
      toArtist: (artistId) => latest.current?.toArtist(artistId),
      toPlaylist: (playlistId) => latest.current?.toPlaylist(playlistId),
      toTheVideoRemote: () => latest.current?.toTheVideoRemote(),
      toTheListeningPlayer: () => latest.current?.toTheListeningPlayer(),
      openWhatIsHeard: (heard) => latest.current?.openWhatIsHeard(heard),
      signOut: () => latest.current?.signOut(),
      goElsewhere: () => latest.current?.goElsewhere(),
    }),
    [],
  );

  useLinksIntoTheApp((link) => {
    if (link.kind === "device") {
      ways.open({ kind: "television", code: link.code, askedFrom: link.server });
    }
  });

  useNotificationTaps((link) => {
    const invitation = readPartyInvitation(link);
    const leads = whereANotificationLeads(link);

    if (invitation !== null) {
      ways.join(invitation);
    } else if (leads !== null) {
      ways.open(leads);
    }
  });

  const calendarPage = useCallback(
    (header: ReactNode, onScrolled: (isScrolled: boolean) => void) => (
      <TheCalendar header={header} onScrolled={onScrolled} onOpen={ways.open} />
    ),
    [ways],
  );

  const searchPage = useCallback(
    (
      header: ReactNode,
      searchingFor: string,
      onScrolled: (isScrolled: boolean) => void,
      onChooseSearch: (words: string) => void,
    ) => (
      <TheSearch
        onChooseSearch={onChooseSearch}
        header={header}
        searchingFor={searchingFor}
        onScrolled={onScrolled}
        onSeeAll={(browsing, title) => {
          ways.open({ kind: "browsing", browsing, title });
        }}
        side={searchSide}
        onSide={setSearchSide}
        onLookAt={ways.lookAt}
        onLookAtShow={ways.lookAtShow}
        onAlbum={ways.toAlbum}
        onArtist={ways.toArtist}
        onPlaylist={ways.toPlaylist}
        onBook={(bookId) => {
          ways.open({ kind: "book", bookId });
        }}
        onAsk={mayRequest ? ways.askAbout : null}
      />
    ),
    [ways, mayRequest, searchSide],
  );

  /**
   * Draws who is watching over everything, and goes on drawing it for a moment once somebody chose,
   * fading it away over the library as the library comes in, so the one becomes the other rather
   * than the picker vanishing. It is the same picker throughout, so the page it was on, a PIN as
   * often as not, is the page that fades.
   *
   * @param profiles - The profiles it shows.
   * @param isLeaving - Whether somebody has chosen and it is fading away.
   * @returns The picker, as the top layer.
   */
  const picker = (profiles: readonly ViewerProfile[], isLeaving: boolean) => (
    <Reanimated.View
      key="picker"
      style={[styles.over, pickerFading]}
      pointerEvents={isLeaving ? "none" : "auto"}
    >
      <AWhoIsWatching
        profiles={profiles}
        onChosen={() => {
          if (!isLeaving) {
            setLeftFrom(profiles);
            choice.chose();
          }
        }}
        onSignOut={leave}
      />
    </Reanimated.View>
  );

  if (session.isPending || choice.state.kind === "reading" || choice.state.kind === "choosing") {
    return (
      <View style={styles.whole}>
        {!session.isPending && choice.state.kind === "choosing" ? (
          picker(choice.state.profiles, false)
        ) : litBy === null ? null : (
          <AWayInLights profile={litBy} />
        )}
        <AMarkAtTheTop key="markAtTheTop" />
      </View>
    );
  }

  if (settingUp.data?.isOnboarded === false && watcher.data?.isOwner !== false && !isKids) {
    return (
      <ASetUpTheHousehold
        household={settingUp.data.household}
        onDone={() => {
          void cache.invalidateQueries({ queryKey: householdQueries.key });
        }}
      />
    );
  }

  /**
   * A page as the stack holds it, keyed by where it stands and what it is, so a card a later one
   * took the place of keeps its key — and is kept drawn, beneath, by the card that took its place.
   *
   * @param page - The page.
   * @param index - Where it stands in the stack.
   * @returns The page for the stack.
   */
  const stacked = (page: APage, index: number): AStackedPage => {
    const earlier = page.from === undefined ? null : stacked(page.from, index);

    return {
      key: `${index.toString()}:${JSON.stringify(page)}`,
      page: (
        <APageInTheStack
          page={page}
          ways={ways}
          isCovered={isCovered}
          mayRequest={mayRequest}
          mayJoinParties={mayJoinParties}
          watchParty={page.kind === "playing" ? watchParty : null}
        />
      ),
      rises: page.kind === "playing" || page.kind === "listening" || page.kind === "remote",
      isCard: isACard(page),
      goesBack: page.from !== undefined,
      depth: depthOf(page),
      holdsTheEdge: page.kind === "reading",
      trail: earlier === null ? [] : [...(earlier.trail ?? []), { ...earlier, trail: [] }],
    };
  };

  const showing = (
    <>
      <ATabPage isShowing>
        <TheLibrary
          side={side}
          isMarkWaiting={screenTime.isSettling || isLockedOut}
          calendarPage={calendarPage}
          {...(isKids
            ? {}
            : {
                corner: (
                  <View style={styles.aside}>
                    <AGlassCircle
                      of={ScanQrCode}
                      label={t("common.signInATelevision")}
                      onPress={() => {
                        void scanATelevision();
                      }}
                    />
                    <AGlassCircle
                      of={(inbox.data?.unread ?? 0) > 0 ? InboxDot : Inbox}
                      label={t("common.notifications")}
                      onPress={() => {
                        open({ kind: "inbox" });
                      }}
                    />
                  </View>
                ),
              })}
          searchPage={searchPage}
          onWatch={choose}
          onLookAt={lookAt}
          onLookAtShow={lookAtShow}
          onAlbum={toAlbum}
          onArtist={toArtist}
          onPlaylist={(playlistId) => {
            open({ kind: "playlist", playlistId });
          }}
          onCollection={(collectionId) => {
            open({ kind: "collection", collectionId });
          }}
          onLiked={() => {
            open({ kind: "liked" });
          }}
          onMix={(mixId) => {
            open({ kind: "mix", mixId });
          }}
          onAllAlbums={() => {
            open({ kind: "albums" });
          }}
          onAllArtists={() => {
            open({ kind: "artists" });
          }}
          onPodcast={(showKey) => {
            open({ kind: "podcast", showKey });
          }}
          onAsk={(about, id) => {
            open({ kind: "asking", about, id });
          }}
          onAllCompilations={() => {
            open({ kind: "compilations" });
          }}
          onBook={(bookId) => {
            open({ kind: "book", bookId });
          }}
          onRead={(bookId) => {
            open({ kind: "reading", bookId, chapterId: null, isFromTheStart: false });
          }}
          onListen={carryOnListening}
        />
      </ATabPage>
    </>
  );

  const covering =
    askingAbout !== null ? (
      <StillWatching
        upNext={askingAbout.title}
        secondsToAnswer={STILL_WATCHING_ANSWER_SECONDS}
        onCarryOn={() => {
          const next = askingAbout;

          setAskingAbout(null);

          if (filmParty === null) {
            choose(next.id, 0);
          } else if (filmParty.mediaId === watching?.mediaId) {
            setCarriedOn(0);
            watchParty.send({ kind: "changeWhatIsPlaying", mediaId: next.id });
          } else {
            setWatching({ mediaId: filmParty.mediaId, startSeconds: 0 });
          }
        }}
        onStop={() => {
          setAskingAbout(null);
          setIsShuffling(false);

          if (filmParty !== null) {
            watchParty.leave();
            stopWatchingIt();
          }
        }}
      />
    ) : watchingHeld !== null ? (
      <Watching
        key={watchingHeld.downloadId}
        mediaId={watchingHeld.mediaId}
        kept={watchingHeld}
        onDone={() => {
          setWatchingHeld(null);
        }}
      />
    ) : watching !== null ? (
      <WatchingTogether
        watchParty={watchParty}
        invitedTo={watching.invitedTo ?? null}
        mediaId={watching.mediaId}
        startSeconds={watching.startSeconds}
        onDone={() => {
          stopWatchingIt();
        }}
        onEnded={whenItEnds}
        onLookAtPerson={(personId) => {
          stopWatchingIt();
          open({ kind: "person", personId });
        }}
        onAlbum={(albumId) => {
          stopWatchingIt();
          toAlbum(albumId);
        }}
        onPartyMovesTo={(mediaId) => {
          setWatching({ mediaId, startSeconds: 0 });
        }}
        willCarryOn={whatFollows().kind === "play" && mayChooseWhatPlays}
        seasons={series.data?.seasons ?? []}
        {...(isShuffling ? { following: shuffled.next } : {})}
        {...(mayChooseWhatPlays && episodes.length > 1
          ? {
              shuffle: {
                isOn: isShuffling,
                onToggle: () => {
                  setIsShuffling((was) => !was);
                },
              },
            }
          : {})}
        {...(mayChooseWhatPlays
          ? {
              onChooseEpisode: (chosen: string) => {
                if (filmParty === null) {
                  choose(chosen, resumeFor(byMediaId(watched.data ?? []), chosen) ?? 0);
                } else {
                  watchParty.send({ kind: "changeWhatIsPlaying", mediaId: chosen });
                }
              },
            }
          : {})}
      />
    ) : null;
  const isCovered = covering !== null;
  const isOutOfReach = isCovered || isLockedOut || screenTime.isSettling;
  const isCoverOverASheet = CARDS_ARE_SHEETS && pages.some(isACard);

  const tabbed = (
    <>
      <TheTabs
        tabs={tabs}
        value={pages.some((page) => page.kind === "me") ? "account" : part}
        onSelect={(id) => {
          if (id === "account") {
            open({ kind: "me" });

            return;
          }

          setPart(id);
        }}
        onBarHeight={setTabsHigh}
        above={
          <View style={styles.above}>
            {beside === null ? <AVideoRemoteBar onOpen={toTheVideoRemote} /> : null}
            {beside === null ? <TheNowPlayingBar onOpen={openWhatIsHeard} isRoomOnly /> : null}
          </View>
        }
      >
        {showing}
      </TheTabs>
      {beside === null ? null : <TheVideoRemoteBeside beside={beside} onOpen={toTheVideoRemote} />}
    </>
  );

  return (
    <View style={styles.whole}>
      <View
        style={styles.whole}
        collapsable={false}
        pointerEvents={isOutOfReach ? "none" : "auto"}
        accessibilityElementsHidden={isOutOfReach}
        importantForAccessibility={isOutOfReach ? "no-hide-descendants" : "auto"}
      >
        <IS_SHUT_AWAY.Provider value={isShutAway}>
          <APageStack
            pages={[
              {
                key: "tabs",
                page: <UnderThePlayer isCovered={isCovered}>{tabbed}</UnderThePlayer>,
              },
              ...pages.map((page, index) => stacked(page, index)),
            ]}
            onBack={close}
            onStepBack={back}
            {...(isCoverOverASheet && covering !== null ? { cover: covering } : {})}
          />
          <TheMusicRemote />
          <TheVideoFollower isBusy={isCovered} />
          <TheAudiobookRemote />
          <TheFloatingPlayer
            isShown={pages.length === 0 || MUSIC_PAGES.has(pages.at(-1)?.kind ?? "playing")}
            liftedBy={pages.length === 0 ? tabsHigh : 0}
            beside={beside}
            onOpen={openWhatIsHeard}
          />
        </IS_SHUT_AWAY.Provider>
      </View>
      <Reanimated.View
        pointerEvents="none"
        style={[styles.over, { backgroundColor: colours.surface }, hiding]}
      />
      {isAppHidden ? (
        <View pointerEvents="none" style={[styles.over, { backgroundColor: colours.surface }]} />
      ) : null}
      {covering === null || isCoverOverASheet ? null : (
        <View style={styles.over} collapsable={false}>
          {covering}
        </View>
      )}
      {lockedOut === null ? null : (
        <Reanimated.View entering={COVER_COMES} style={styles.over} collapsable={false}>
          <ScreenTimeIsUp
            standing={lockedOut}
            watcher={watcher.data ?? null}
            onSwitchProfile={() => {
              void switchProfile(cache);
            }}
          />
        </Reanimated.View>
      )}
      {isRunningLow && !isLockedOut ? (
        <ScreenTimeRunningLow
          onGone={() => {
            setIsRunningLow(false);
          }}
        />
      ) : null}
      <AnAnnouncement />
      {leftFrom === null ? null : picker(leftFrom, true)}
      {isMarkLeaving ? <AMarkAtTheTop key="markAtTheTop" /> : null}
    </View>
  );
};

SignedIn.displayName = "SignedIn";

export { SignedIn };
