import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { FaceFlight } from "@ValenceScreens/components/FaceFlight/FaceFlight";
import { linkingQueries } from "@ValenceClient/query/linkingQueries";
import type { FaceLeaving } from "@ValenceScreens/components/FaceFlight/FaceFlight.types";
import { LayoutGroup } from "motion/react";
import { Outlet } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FinishOnAnotherDevice } from "@ValenceScreens/components/FinishOnAnotherDevice/FinishOnAnotherDevice";
import { HouseholdOnboarding } from "@ValenceScreens/components/HouseholdOnboarding/HouseholdOnboarding";
import { AnnouncementBanner } from "@ValenceScreens/components/AnnouncementBanner/AnnouncementBanner";
import { GetStartedHost } from "@ValenceScreens/components/GetStartedHost/GetStartedHost";
import { ProfileGate } from "@ValenceScreens/components/ProfileGate/ProfileGate";
import { WhoIsWatching } from "@ValenceScreens/components/WhoIsWatching/WhoIsWatching";
import { useProfileChoice } from "@ValenceClient/profiles/useProfileChoice";
import { SetupWizard } from "@ValenceScreens/components/SetupWizard/SetupWizard";
import { SplashScreenWithBrand } from "@ValenceScreens/components/SplashScreenWithBrand/SplashScreenWithBrand";
import { shellContext } from "@ValenceClient/shell/shellContext";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { useWatchParty } from "@ValenceClient/party/useWatchParty";
import { setHomeLights } from "@ValenceScreens/library/homeLights";
import { PARTY_NOTICE_LINGERS_MS } from "@ValenceClient/party/PARTY_NOTICE_LINGERS_MS";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { useEndListeningWithTheProfile } from "@ValenceClient/profiles/useEndListeningWithTheProfile";
import { householdQueries } from "@ValenceClient/query/householdQueries";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import {
  allowRealtimeClientToStart,
  getRealtimeClient,
} from "@ValenceClient/realtime/getRealtimeClient";
import { aDormantRealtimeClient } from "@ValenceClient/realtime/aDormantRealtimeClient";
import { useFreshFromTheSocket } from "@ValenceClient/query/useFreshFromTheSocket";
import { watchPresence } from "@ValenceClient/presence/watchPresence";
import { byMediaId } from "@ValenceClient/playback/watchProgress";
import { summariseDetail } from "@ValenceClient/library/summariseDetail";
import { usePlace } from "@ValenceScreens/navigation/usePlace";
import { useHomeForAnotherProfile } from "@ValenceScreens/profiles/useHomeForAnotherProfile";
import { useBrowsingPresence } from "@ValenceScreens/playback/useBrowsingPresence";
import { useTellTheServerWhatIsHeld } from "@ValenceClient/downloads/useTellTheServerWhatIsHeld";
import { useFetchWhatThisDeviceAsked } from "@ValenceClient/downloads/useFetchWhatThisDeviceAsked";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { WatchProgress } from "@ValenceContracts/schemas/WatchProgress";
import type { StartOverride } from "@ValenceClient/shell/shell.types";
import { useMusicRemote } from "@ValenceClient/music/useMusicRemote";
import { useAudiobookRemote } from "@ValenceClient/books/useAudiobookRemote";
import { useListenAlong } from "@ValenceClient/party/useListenAlong";
import { whereThePartyTakes } from "@ValenceClient/party/whereThePartyTakes";
import { signedInOnThisPage } from "@ValenceScreens/phone/signedInOnThisPage";
import type { SignedInProps } from "@ValenceScreens/components/SignedIn/SignedIn.types";
import { t } from "@ValenceI18n/t";
import { say as labsSay } from "@ValenceLabs/core/components/Toast/say";
import { useScreenTime } from "@ValenceClient/screenTime/useScreenTime";
import { theMusicPlayer } from "@ValenceClient/music/theMusicPlayer";
import { theAudiobookPlayer } from "@ValenceClient/books/theAudiobookPlayer";
import { switchProfile } from "@ValenceClient/profiles/switchProfile";
import { ScreenTimeIsUp } from "@ValenceScreens/components/ScreenTimeIsUp/ScreenTimeIsUp";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import { useFramesHaveSettled } from "@ValenceScreens/motion/useFramesHaveSettled";
import { useSignOut } from "@ValenceScreens/session/useSignOut";
import { isNewerThanTheServer } from "@ValenceClient/playback/isNewerThanTheServer";

const SPLASH_LEAVES_AT_MOST_MS = 1500;

const MARKS_PLACE = "valence-mark";

const ASKS_AGAIN_MS = 4000;

const NOBODY: readonly ViewerProfile[] = [];

const PHONE_SIGN_IN = "/phone-sign-in";

const HANDED_ON = ["/device", PHONE_SIGN_IN];

/**
 * Everything behind the way in: who is watching, what they have seen, how far through it they are,
 * and the watch party they may be in. Held here rather than in each page, because the player, the
 * dialogs and the grids all read the same answers and must agree about them.
 *
 * An administrator who made their account in first-run setup and left before finishing it is shown
 * the rest of it first, rather than an empty home.
 *
 * Signing in lands on the home page, but for the pages another device opened to be signed in
 * through — a television's code, the phone app's sheet — which stay where they are, since what they
 * are for happens after. The phone's sheet is noted as signed in here, leads with a passkey, and
 * starts on whichever profile the app was signing in as.
 *
 * A profile whose screen time is up, or whose bedtime it is, sees only that until somebody switches
 * profile or its account's owner gives more time, and whatever was playing here is paused, as an
 * episode played straight from its publisher is beyond the server to stop; its last five minutes
 * are announced once.
 *
 * The pages are first drawn a slice at a time, in the gaps between frames, so the splash screen over
 * them keeps moving while they are made, and it opens its name only once that work is done.
 *
 * @param title - What this instance is called.
 */
const SignedIn = ({ title }: SignedInProps) => {
  const cache = useQueryClient();
  const { place, go, replace } = usePlace();

  const session = useQuery(sessionQueries.who());
  const user = session.data ?? null;

  allowRealtimeClientToStart(user !== null);

  useFreshFromTheSocket(user === null ? null : getRealtimeClient());

  const [known, setKnown] = useState(new Map<string, MediaSummary>());
  const [reported, setReported] = useState(new Map<string, WatchProgress>());
  const [startOverride, setStartOverride] = useState<StartOverride>(null);

  useEffect(
    () => () => {
      setHomeLights([]);
    },
    [],
  );

  const watchParty = useWatchParty(user === null ? aDormantRealtimeClient() : getRealtimeClient());

  const [isPageReading, setIsPageReading] = useState(false);

  const holdTheScreen = useCallback((isHolding: boolean) => {
    setIsPageReading(isHolding);
  }, []);

  const isTelevision = platformInUse().thisClientKind() === "tv";

  const settingUp = useQuery({
    ...householdQueries.onboarding(),
    enabled: user !== null,
    refetchInterval: (query) =>
      isTelevision && query.state.data?.isOnboarded === false ? ASKS_AGAIN_MS : false,
  });

  const setUp = settingUp.data ?? null;

  const unfinished = setUp === null || setUp.isOnboarded ? null : setUp.household;

  const serverSetup = useQuery({ ...sessionQueries.setup(), enabled: user !== null });

  const mine = useQuery({
    ...sessionQueries.permissions(),
    enabled: user !== null && serverSetup.data?.isFlowOpen === true,
  });

  const isFinishingSetup =
    serverSetup.data?.isFlowOpen === true && mine.data?.isAdministrator === true;

  const choice = useProfileChoice(user?.id ?? null);
  const signOut = useSignOut();

  const watched = useQuery({
    ...viewingQueries.progress(),
    enabled: user !== null && choice.state.kind === "chosen",
  });

  const warnTimeRunsLow = useCallback(() => {
    labsSay(t("screens.screenTime.fiveMinutesOfScreenTimeLeft"));
  }, []);

  const screenTime = useScreenTime(
    user !== null && choice.state.kind === "chosen",
    warnTimeRunsLow,
  );

  const isSettling = useDeferredValue(screenTime.isSettling) || screenTime.isSettling;

  const isWaiting =
    session.isPending ||
    isPageReading ||
    isSettling ||
    (user !== null &&
      (choice.state.kind === "reading" ||
        settingUp.isPending ||
        serverSetup.isPending ||
        (serverSetup.data?.isFlowOpen === true && mine.isPending)));

  const isReady = useFramesHaveSettled(!isWaiting);

  const [phase, setPhase] = useState<"holding" | "fading" | "gone">("holding");
  const [hasIntroPlayed, setHasIntroPlayed] = useState(false);
  const introPlayed = useCallback(() => {
    setHasIntroPlayed(true);
  }, []);
  const splashLeft = useCallback(() => {
    setPhase("gone");
  }, []);

  const isHoldingTheScreen = phase === "holding";

  useEffect(() => {
    if (phase === "gone" || !isReady || !hasIntroPlayed) {
      return;
    }

    setPhase("fading");

    const goes = setTimeout(() => {
      setPhase("gone");
    }, SPLASH_LEAVES_AT_MOST_MS);

    return () => {
      clearTimeout(goes);
    };
  }, [isReady, phase, hasIntroPlayed]);

  useBrowsingPresence(user !== null);
  useTellTheServerWhatIsHeld();
  useFetchWhatThisDeviceAsked();

  const progress = useMemo(() => {
    const held = byMediaId(watched.data ?? []);

    for (const [mediaId, mine] of reported) {
      if (!held.has(mediaId) || isNewerThanTheServer(mine, watched.dataUpdatedAt)) {
        held.set(mediaId, mine);
      }
    }

    return held;
  }, [watched.data, watched.dataUpdatedAt, reported]);

  useEffect(() => {
    const held = byMediaId(watched.data ?? []);

    setReported((current) => {
      const next = new Map(current);

      for (const [mediaId, mine] of current) {
        const theirs = held.get(mediaId);

        if (
          theirs !== undefined &&
          (!isNewerThanTheServer(mine, watched.dataUpdatedAt) ||
            Math.abs(theirs.positionSeconds - mine.positionSeconds) <= 1)
        ) {
          next.delete(mediaId);
        }
      }

      return next.size === current.size ? current : next;
    });
  }, [watched.data, watched.dataUpdatedAt]);

  const watching = useQuery({ ...profileQueries.watching(), enabled: user !== null });

  const watcher = watching.data ?? null;

  useEffect(() => {
    setReported(new Map());
  }, [watcher?.id]);

  useHomeForAnotherProfile(choice.state.kind === "chosen" ? (watcher?.id ?? null) : null, replace);

  useEffect(() => {
    if (screenTime.isLockedOut) {
      theMusicPlayer().pause();
      theAudiobookPlayer().pause();
    }
  }, [screenTime.isLockedOut]);

  useEndListeningWithTheProfile(user?.id ?? null, watcher?.id ?? null);

  const everyone = useQuery({
    ...sessionQueries.everyone(),
    enabled: watchParty.party !== null,
  });

  const elsewhere = useQuery({
    ...linkingQueries.askableElsewhere(),
    enabled: watchParty.party !== null,
  });
  const household = useMemo(
    () => [...(everyone.data ?? NOBODY), ...(elsewhere.data ?? [])],
    [everyone.data, elsewhere.data],
  );

  const rememberItems = useCallback((items: MediaSummary[]) => {
    setKnown((current) => {
      const next = new Map(current);

      for (const item of items) {
        next.set(item.id, item);
      }

      return next;
    });
  }, []);

  const reportProgress = useCallback((entry: WatchProgress) => {
    setReported((current) => new Map(current).set(entry.mediaId, entry));
  }, []);

  const forgetReported = useCallback((mediaIds: readonly string[]) => {
    setReported((current) => {
      const next = new Map(current);

      mediaIds.forEach((mediaId) => next.delete(mediaId));

      return next.size === current.size ? current : next;
    });
  }, []);

  const readProgress = useCallback(
    async () => cache.invalidateQueries({ queryKey: viewingQueries.progress().queryKey }),
    [cache],
  );

  const refresh = useCallback(
    async () => cache.invalidateQueries({ queryKey: sessionQueries.key }),
    [cache],
  );

  useEffect(() => {
    if (user === null) {
      return;
    }

    return watchPresence();
  }, [user]);

  useMusicRemote();
  useAudiobookRemote();
  useListenAlong(watchParty, place.playing === null ? place.party : null);

  useEffect(() => {
    if (place.playing === null) {
      setStartOverride(null);
    }
  }, [place.playing]);

  useEffect(() => {
    const wanted = [place.playing, place.inspecting]
      .filter((id) => id !== null)
      .filter((id) => !known.has(id));

    if (wanted.length === 0) {
      return;
    }

    let abandoned = false;

    void Promise.all(
      wanted.map(async (id) => ({
        id,
        detail: await cache.ensureQueryData(libraryQueries.detail(id)).catch(() => null),
      })),
    ).then((answers) => {
      if (abandoned) {
        return;
      }

      const summaries = answers
        .map((answer) => answer.detail)
        .filter((detail) => detail !== null)
        .map(summariseDetail);

      if (summaries.length > 0) {
        rememberItems(summaries);
      }

      const missing = answers.filter((answer) => answer.detail === null).map((answer) => answer.id);

      if (missing.includes(place.playing ?? "")) {
        replace({ playing: null });
      }

      if (missing.includes(place.inspecting ?? "")) {
        replace({ inspecting: null });
      }
    });

    return () => {
      abandoned = true;
    };
  }, [place.playing, place.inspecting, known, rememberItems, replace, cache]);

  useEffect(() => {
    const taken = whereThePartyTakes(watchParty.party, place);

    if (taken === null) {
      return;
    }

    if (taken.isFromTheStart) {
      setStartOverride({ mediaId: taken.mediaId, seconds: 0 });
    }

    replace({ playing: taken.mediaId, party: taken.partyId });
  }, [watchParty.party, place, replace]);

  const { notice: partyNotice, forgetNotice: forgetPartyNotice } = watchParty;

  useEffect(() => {
    if (partyNotice === null) {
      return;
    }

    if (place.party !== null) {
      replace({ party: null });
    }

    const goes = setTimeout(() => {
      forgetPartyNotice();
    }, PARTY_NOTICE_LINGERS_MS);

    return () => {
      clearTimeout(goes);
    };
  }, [partyNotice, forgetPartyNotice, place.party, replace]);

  const shell = useMemo(
    () =>
      user === null
        ? null
        : {
            title,
            user,
            watcher,
            household,
            known,
            rememberItems,
            progress,
            isProgressReady: !watched.isPending,
            reportProgress,
            readProgress,
            forgetReported,
            startOverride,
            setStartOverride,
            watchParty,
            refresh,
            holdTheScreen,
            isHoldingTheScreen,
          },
    [
      title,
      user,
      watcher,
      household,
      known,
      rememberItems,
      progress,
      watched.isPending,
      reportProgress,
      readProgress,
      forgetReported,
      startOverride,
      watchParty,
      refresh,
      holdTheScreen,
      isHoldingTheScreen,
    ],
  );

  const [faceLeaving, setFaceLeaving] = useState<FaceLeaving | null>(null);
  const faceLanded = useCallback(() => {
    setFaceLeaving(null);
  }, []);

  if (session.isError) {
    return (
      <main className="mx-auto flex max-w-lg flex-col gap-2 p-8">
        <h1 className="text-2xl font-semibold text-text">{t("common.valenceIsNotReachable")}</h1>
        <p className="text-text-muted">{t("common.theServerDidNotRespondCheck")}</p>
      </main>
    );
  }

  return (
    <LayoutGroup>
      {shell !== null ? (
        <shellContext.Provider value={shell}>
          {isFinishingSetup && serverSetup.data !== undefined ? (
            <SetupWizard
              status={serverSetup.data}
              startsAt="profile"
              onComplete={() => {
                void refresh();
              }}
            />
          ) : choice.state.kind === "reading" ? null : choice.state.kind === "choosing" ? (
            <WhoIsWatching
              name={title}
              profiles={choice.state.profiles}
              askingFor={choice.state.askingFor}
              arriving={faceLeaving?.profile.id ?? null}
              onChosen={choice.chose}
              onSignOut={() => {
                void signOut();
              }}
            />
          ) : isSettling ? null : screenTime.isLockedOut && screenTime.standing !== null ? (
            <ScreenTimeIsUp
              standing={screenTime.standing}
              watcher={watcher}
              onSwitchProfile={() => {
                void switchProfile(cache);
              }}
            />
          ) : unfinished === null || watcher?.isOwner === false ? (
            <>
              <Outlet />

              <AnnouncementBanner />

              {isTelevision ? null : <GetStartedHost accountId={shell.user.id} name={title} />}
            </>
          ) : isTelevision ? (
            <FinishOnAnotherDevice name={title} address={window.location.origin} />
          ) : (
            <HouseholdOnboarding
              accountId={shell.user.id}
              name={title}
              household={unfinished}
              onDone={() => {
                void cache.invalidateQueries({ queryKey: householdQueries.key });
              }}
            />
          )}
        </shellContext.Provider>
      ) : phase !== "gone" ? null : (
        <ProfileGate
          name={title}
          isTelevision={isTelevision}
          leadsWithPasskey={window.location.pathname.startsWith(PHONE_SIGN_IN)}
          startsAs={
            window.location.pathname.startsWith(PHONE_SIGN_IN)
              ? new URLSearchParams(window.location.search).get("profile")
              : null
          }
          onSignedIn={(face) => {
            setFaceLeaving(face ?? null);

            const path = window.location.pathname;
            const challenge = new URLSearchParams(window.location.search).get("challenge") ?? "";

            if (path.startsWith(PHONE_SIGN_IN) && challenge !== "") {
              signedInOnThisPage.mark();
            }

            if (!HANDED_ON.some((page) => path.startsWith(page))) {
              go({ section: "home", search: "", inspecting: null, playing: null });
            }

            void refresh();
          }}
        />
      )}

      {faceLeaving === null ? null : (
        <FaceFlight profile={faceLeaving.profile} at={faceLeaving.at} onLanded={faceLanded} />
      )}

      {phase === "gone" ? null : (
        <SplashScreenWithBrand
          isReady={isReady}
          marksPlace={MARKS_PLACE}
          hasMark={phase === "holding"}
          isLeaving={phase === "fading"}
          onIntroDone={introPlayed}
          onLeft={splashLeft}
        />
      )}
    </LayoutGroup>
  );
};

SignedIn.displayName = "SignedIn";

export { SignedIn };
