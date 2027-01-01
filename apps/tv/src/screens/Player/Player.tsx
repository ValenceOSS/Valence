import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useRemote } from "@ValenceTv/remote/useRemote";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useVideoPlayer, VideoView } from "expo-video";
import { moveTheVideoTo } from "@ValenceTv/playback/moveTheVideoTo";
import { playTheVideoAt } from "@ValenceTv/playback/playTheVideoAt";
import { SkipForward, Undo } from "@keyline-icons/react-native";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { playbackQueries } from "@ValenceClient/query/playbackQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { nextEpisode } from "@ValenceCore/functions/nextEpisode";
import { useShuffledNext } from "@ValenceClient/playback/useShuffledNext";
import { useTheProgrammeOfEpisode } from "@ValenceClient/library/useTheProgrammeOfEpisode";
import { summariseDetail } from "@ValenceClient/library/summariseDetail";
import { decideWhatFollows } from "@ValenceClient/playback/decideWhatFollows";
import { describeSkip, skippableAt } from "@ValenceClient/playback/fetchSegments";
import { useSkippingIntros } from "@ValenceClient/playback/useSkippingIntros";
import { nextEpisodeOfferAt } from "@ValenceClient/playback/nextEpisodeOfferAt";
import { hasReachedTheEnd } from "@ValenceClient/playback/hasReachedTheEnd";
import { isTimeToReadyAhead } from "@ValenceClient/playback/isTimeToReadyAhead";
import { theReadiedEpisode } from "@ValenceClient/playback/theReadiedEpisode";
import { startPlaybackSession } from "@ValenceClient/playback/startPlaybackSession";
import { qualityStepCostsFor } from "@ValenceClient/playback/qualityStepCostsFor";
import { qualityStepDetail } from "@ValenceClient/playback/qualityStepDetail";
import { stepsThatSaveNothing } from "@ValenceClient/playback/stepsThatSaveNothing";
import {
  defaultTrackId,
  SUBTITLES_OFF,
  trackForLanguage,
} from "@ValenceClient/playback/fetchSubtitles";
import { REPORT_EVERY_MILLISECONDS } from "@ValenceClient/playback/watchProgress";
import { createProgressReporter } from "@ValenceClient/playback/createProgressReporter";
import { useSavedPlaceToKeep } from "@ValenceClient/playback/useSavedPlaceToKeep";
import { useSubtitleCues } from "@ValenceClient/playback/useSubtitleCues";
import { soundtrackOnceKnown } from "@ValenceTv/playback/soundtrackOnceKnown";
import { soundtrackToAsk } from "@ValenceClient/playback/soundtrackToAsk";
import { readAudioLanguage, saveAudioLanguage } from "@ValenceClient/playback/languagePreference";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import {
  QualityPreferenceSchema,
  readQualityPreference,
  saveQualityPreference,
} from "@ValenceClient/playback/qualityPreference";
import { describeAudioTrack } from "@ValenceCore/functions/describeTrack";
import { originalLabel } from "@ValenceCore/functions/originalLabel";
import { sharpestStepOf } from "@ValenceCore/functions/sharpestStepOf";
import { QUALITY_STEPS } from "@ValenceContracts/schemas/QualityStep";
import { STILL_WATCHING_OFF } from "@ValenceContracts/schemas/StillWatching";
import { Button } from "@ValenceTv/components/Button/Button";
import { useMenuButton } from "@ValenceTv/navigation/useMenuButton";
import { useRemoteRing } from "@ValenceTv/remote/useRemoteRing";
import { usePlaybackSession } from "@ValenceTv/playback/usePlaybackSession";
import { theTvsProfile } from "@ValenceTv/playback/theTvsProfile";
import { useRemoteControlled } from "@ValenceTv/playback/useRemoteControlled";
import { useStreamReadings } from "@ValenceTv/playback/useStreamReadings";
import { useRemoteVolume } from "@ValenceTv/playback/useRemoteVolume";
import { onScreenAt } from "@ValenceClient/playback/onScreenAt";
import { useOnScreen } from "@ValenceClient/playback/useOnScreen";
import { OnScreenPanel } from "@ValenceTv/screens/Player/components/OnScreenPanel/OnScreenPanel";
import { PlayerControls } from "@ValenceTv/screens/Player/components/PlayerControls/PlayerControls";
import { SubtitleLine } from "@ValenceTv/screens/Player/components/SubtitleLine/SubtitleLine";
import { SettingsMenu } from "@ValenceTv/screens/Player/components/SettingsMenu/SettingsMenu";
import { ratingOf } from "@ValenceTv/library/ratingOf";
import { StartedFrom } from "@ValenceTv/screens/Player/components/StartedFrom/StartedFrom";
import { useScreenTimeNote } from "@ValenceClient/screenTime/useScreenTimeNote";
import { VolumeIndicator } from "@ValenceTv/screens/Player/components/VolumeIndicator/VolumeIndicator";
import { StreamStats } from "@ValenceTv/screens/Player/components/StreamStats/StreamStats";
import { TrackMenu } from "@ValenceTv/screens/Player/components/TrackMenu/TrackMenu";
import { SubtitleSearch } from "@ValenceTv/screens/Player/components/SubtitleSearch/SubtitleSearch";
import { useMayFindSubtitles } from "@ValenceClient/session/useMayFindSubtitles";
import { useIsWatchingKids } from "@ValenceClient/profiles/useIsWatchingKids";
import { useWatchingMay } from "@ValenceClient/profiles/useWatchingMay";
import { useQualityLimit } from "@ValenceClient/streams/useQualityLimit";
import { isAboveQuality } from "@ValenceContracts/functions/isAboveQuality";
import { UpNext } from "@ValenceTv/screens/Player/components/UpNext/UpNext";
import { PartyPanel } from "@ValenceTv/components/PartyPanel/PartyPanel";
import { roomPlayerOfExpo } from "@ValenceNative/party/roomPlayerOfExpo";
import { presenceHealthOfExpo } from "@ValenceNative/playback/presenceHealthOfExpo";
import { useFollowTheRoom } from "@ValenceClient/party/useFollowTheRoom";
import { usePartyPlayback } from "@ValenceClient/party/usePartyPlayback";
import { t } from "@ValenceI18n/t";
import { lineOnAndroid } from "@ValenceTv/theme/lineOnAndroid";
import { tokens } from "@ValenceTv/theme/tokens";
import { useAskableAlong } from "@ValenceClient/party/useAskableAlong";
import type { HWEvent } from "react-native";
import type { QualityPreference } from "@ValenceClient/playback/qualityPreference";
import type { SoundtrackAsked } from "@ValenceClient/playback/soundtrackAsked";
import type { PlayerProps, StoppedBy } from "@ValenceTv/screens/Player/Player.types";
import { PlaybackProblem } from "@ValenceTv/screens/Player/components/PlaybackProblem/PlaybackProblem";
import { describePlaybackProblem } from "@ValenceClient/playback/describePlaybackProblem";
import { reportWhatStopped } from "@ValenceClient/playback/reportWhatStopped";
import { isTheServerUp } from "@ValenceClient/session/isTheServerUp";
import { waitForTheServer } from "@ValenceClient/session/waitForTheServer";
import { signOutHere } from "@ValenceTv/session/signOutHere";
import { forgetWhatWasRead } from "@ValenceClient/session/forgetWhatWasRead";
import type { PlaybackProblem as APlaybackProblem } from "@ValenceContracts/schemas/PlaybackProblem";
import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import { describeEpisodeNumbers } from "@ValenceCore/functions/describeEpisodeNumbers";
import { placeOfEpisode } from "@ValenceTv/library/placeOfEpisode";
import { captionChoices } from "@ValenceClient/playback/captionChoices";
import type { CaptionChoiceSet } from "@ValenceClient/playback/captionChoices";
import { useCaptionStyle } from "@ValenceClient/playback/useCaptionStyle";
import { SUBTITLE_NUDGES } from "@ValenceClient/playback/SUBTITLE_NUDGES";
import { describeSubtitleOffset } from "@ValenceClient/playback/describeSubtitleOffset";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { whatToConvertNext } from "@ValenceClient/playback/whatToConvertNext";
import type { Converted } from "@ValenceContracts/schemas/Converted";
import { videoFill } from "@ValenceTv/theme/videoFill";
import { FONT_FAMILIES } from "@ValenceNative/theme/FONT_FAMILIES";

const HIDES_AFTER_MS = 5000;

const SKIPS_BY = 10;

const NOTHING_SHUFFLED: readonly string[] = [];

const SCRUBS_BY = 10;

const HELD_STEPS_EVERY_MS = 100;

const HELD_SPEEDS_UP_BY = 0.35;

const HELD_STEPS_AT_MOST = 90;

const A_TURN_SCRUBS = 60;

const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

const FIND_SUBTITLES = "findSubtitles";

const REFUSED_SIGN_IN = "-1013";

const SAID_FOR_MS = 4000;

const HAS_PLAYED_SECONDS = 1;

/**
 * Nothing, for a player that cannot refuse to start the way a browser can.
 */
const NEVER_REFUSES = () => undefined;

const NO_SEGMENTS: MediaSegment[] = [];

const NO_CHAPTERS: VideoChapter[] = [];

const BACK_RESTARTS_AFTER = 5;

/**
 * How a playing speed is said: normal at its own pace, and otherwise as a multiple.
 *
 * @param speed - How fast it plays, where one is its own pace.
 * @returns Its name.
 */
const speedLabelOf = (speed: number): string =>
  speed === 1 ? t("common.normal") : `${speed.toString()}×`;

/**
 * The quality a television asks for first: the one somebody chose, or the whole film where they
 * left it to choose for itself, since a television has no player that switches between them.
 *
 * @returns The quality to ask for.
 */
const qualityToBeginWith = (): QualityPreference => {
  const preferred = readQualityPreference();

  return preferred === "auto" ? "original" : preferred;
};

/**
 * What the settings say for a quality: the original as it is, or the step's own name.
 *
 * @param quality - The quality asked for.
 * @returns Its name.
 */
const qualityLabelOf = (quality: QualityPreference): string =>
  quality === "original"
    ? t("common.original")
    : (QUALITY_STEPS.find((step) => step.id === quality)?.label ?? quality);

/**
 * Plays a title across the whole screen, with Valence's own controls over it rather than the
 * system's, so that what only Valence knows about can sit beside pause and play: skipping an intro
 * or the credits, choosing subtitles and sound, and moving on to the next episode.
 *
 * The remote works as it does in the television's own player. Play/Pause always pauses or plays;
 * with the controls away, left and right go back and forward ten seconds and any other press brings
 * them up; they go away again after a few seconds of playing untouched, and Menu puts them away
 * before it leaves. The player holds Menu itself for as long as it is open, so leaving a film goes
 * back rather than out of the app, whatever is beneath it. As an episode's credits roll the next
 * one is offered, and starts on its own after a count unless enough have followed on untouched that
 * it asks instead.
 *
 * Where this viewer is gets reported as they go and once more on leaving, so every screen with this
 * title on it knows where they stopped. The position is kept from the player's own events rather
 * than asked of it, since the last report is made as the screen closes, after the player itself has
 * been let go. Choosing another sound track starts a new session from where the player was, since
 * the server converts the sound it was asked for.
 *
 * @param mediaId - What to play.
 * @param startSeconds - Where to start.
 * @param carriedOn - How many episodes have followed on their own before this one.
 * @param startedFrom - The device that started it here, such as a phone, said on a card in the top
 *   right as it starts so the room knows where it came from.
 * @param shuffled - The episodes already played in the shuffle this one carries on, where the
 *   programme is being shuffled; the controls turn shuffling on and off, and while it is on what
 *   follows is an episode not yet played in it, picked at random.
 * @param onLeave - Told when the title ends with nothing after it, or somebody gives up on it. In a
 *   watch party a title ending is not leaving it: the player stays on its last frame for the party
 *   to move on, or for them to leave.
 * @param onNext - Told to play the next episode, how many will then have followed on untouched, and
 *   the soundtrack language this one was heard in where it was sent one or a track was chosen, for
 *   the next to be heard in too, and the episodes played in the shuffle where it is shuffling.
 *   Without it nothing is offered to follow on, for a guest in a watch party, who waits for the
 *   party to move on.
 * @param onOpenPerson - Told whose page to open from who is on screen, and where the film had got to,
 *   to come back to; who is on screen is not offered without it.
 * @param onOpenAlbum - Told which album to open from the song playing, and where the film had got to.
 * @param watchParty - The watch party this television holds. Where it is watching this, the film is
 * kept in step with the room — Play/Pause, skipping and scrubbing go to the room rather than
 * straight to the player, and what the others did is said over the picture — and the party is
 * reached from the settings, to start one, see who is in it, or leave, by a profile the owner lets
 * join parties. A party wanting its password
 * asks for it over the film, as a menu would: the controls stay away and the remote stays on the
 * asking, rather than a press bringing the controls up to take the remote from it.
 */
const Player = ({
  mediaId,
  startSeconds,
  carriedOn,
  subtitleLanguage,
  audioLanguage,
  startedFrom,
  shuffled,
  onLeave,
  onNext,
  watchParty,
  onOpenPerson,
  onOpenAlbum,
}: PlayerProps) => {
  const cache = useQueryClient();
  const mayFindSubtitles = useMayFindSubtitles();
  const { maxQuality: qualityLimit } = useQualityLimit();
  const screenTimeNote = useScreenTimeNote();
  const detail = useQuery(libraryQueries.detail(mediaId));
  const watching = useQuery(profileQueries.watching());
  const isKids = useIsWatchingKids();
  const mayJoinParties = useWatchingMay("mayJoinParties");
  const segments = useQuery(playbackQueries.segments(mediaId));
  const chapters = useQuery(playbackQueries.chapters(mediaId));
  const tracks = useQuery(playbackQueries.subtitleTracks(mediaId));

  const summary = useMemo(
    () => (detail.data === undefined || detail.data === null ? null : summariseDetail(detail.data)),
    [detail.data],
  );
  const programme = useTheProgrammeOfEpisode(mediaId);
  const stepCosts = useMemo(
    () =>
      detail.data === undefined || detail.data === null
        ? {}
        : qualityStepCostsFor({ media: detail.data, profile: theTvsProfile() }),
    [detail.data],
  );
  const stepsSavingNothing = useMemo(
    () =>
      detail.data === undefined || detail.data === null
        ? []
        : stepsThatSaveNothing({ media: detail.data, profile: theTvsProfile() }),
    [detail.data],
  );
  const show = useQuery(libraryQueries.show(programme?.libraryId ?? null, programme?.id ?? null));

  const episodes = useMemo(
    () =>
      show.data === undefined || show.data === null || onNext === undefined
        ? []
        : show.data.seasons.flatMap((season) => season.episodes),
    [show.data, onNext],
  );

  const [isShuffling, setIsShuffling] = useState(shuffled !== undefined);
  const shuffle = useShuffledNext({
    isOn: isShuffling,
    playingId: mediaId,
    episodes,
    playedBefore: shuffled ?? NOTHING_SHUFFLED,
  });
  const shuffledNext = shuffle.next;
  const shuffledSoFar = isShuffling ? shuffle.played : undefined;

  const following = useMemo(
    () =>
      isShuffling
        ? shuffledNext
        : summary === null || episodes.length === 0
          ? null
          : nextEpisode(episodes, summary),
    [isShuffling, shuffledNext, summary, episodes],
  );

  const decided = decideWhatFollows({
    following,
    carriedOn,
    askAfter: watching.data?.askStillWatchingAfter ?? STILL_WATCHING_OFF,
    playsOnByItself: !isKids,
  });

  const about = useQuery(aboutQueries.server());
  const hearsLanguages =
    about.data === undefined
      ? about.isError
        ? false
        : null
      : about.data.features.includes("playback.audioLanguage");
  const streamsOfTheTitle =
    detail.data === undefined
      ? detail.isError
        ? null
        : undefined
      : (detail.data?.audioStreams ?? null);
  const [rememberedAudio] = useState(() => audioLanguage ?? readAudioLanguage());
  const [heardIn, setHeardIn] = useState(audioLanguage);
  const [audio, setAudio] = useState<number | undefined>(undefined);
  const [soundtrack, setSoundtrack] = useState<SoundtrackAsked | null>(() =>
    soundtrackOnceKnown(rememberedAudio, streamsOfTheTitle, hearsLanguages),
  );

  useEffect(() => {
    if (soundtrack !== null) {
      return;
    }

    const known = soundtrackOnceKnown(rememberedAudio, streamsOfTheTitle, hearsLanguages);

    if (known !== null) {
      setSoundtrack(known);
    }
  }, [soundtrack, rememberedAudio, streamsOfTheTitle, hearsLanguages]);
  const [startFrom, setStartFrom] = useState(startSeconds);
  const [converted, setConverted] = useState<Converted | undefined>(undefined);
  const [chosenSubtitles, setChosenSubtitles] = useState<string | null>(null);
  const [cameFrom, setCameFrom] = useState<string | null>(null);
  const [menu, setMenu] = useState<
    | "settings"
    | "subtitles"
    | "findSubtitles"
    | "audio"
    | "quality"
    | "speed"
    | "episodes"
    | "onScreen"
    | "timing"
    | "captions"
    | "party"
    | `caption:${CaptionChoiceSet["id"]}`
    | null
  >(null);
  const isAskedForAPassword = watchParty !== undefined && watchParty.passwordWanted !== null;
  const isAnythingOpen = menu !== null || isAskedForAPassword;
  const [subtitleOffset, setSubtitleOffset] = useState(0);
  const captions = useCaptionStyle();
  const [speed, setSpeed] = useState(1);
  const [isShowingStats, setIsShowingStats] = useState(false);
  const [quality, setQuality] = useState<QualityPreference>(qualityToBeginWith);
  const [scrubAt, setScrubAt] = useState<number | null>(null);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isShowing, setIsShowing] = useState(true);
  const [touchedAt, setTouchedAt] = useState(0);
  const [position, setPosition] = useState(startSeconds);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isUpNextAway, setIsUpNextAway] = useState(false);
  const [hasEnded, setHasEnded] = useState(false);
  const [isHeldAtTheEnd, setIsHeldAtTheEnd] = useState(false);
  const seekedToTheEnd = useRef(false);
  const [stoppedBy, setStoppedBy] = useState<StoppedBy | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const hasPlayed = useRef(false);
  const firstSeenAt = useRef<number | null>(null);
  const stopWaiting = useRef<(() => void) | null>(null);
  const stopAtRef = useRef<(problem: APlaybackProblem, cause: string | null) => void>(() => {});
  const reconnectRef = useRef<() => void>(() => {});
  const [status, setStatus] = useState("idle");
  const [heard, setHeard] = useState<string | null>(null);

  const player = useVideoPlayer(null, (made) => {
    made.timeUpdateEventInterval = 0.5;
  });
  const volume = useRemoteVolume(player);
  const at = useRef({ position: startSeconds, duration: 0, isPlaying: false });
  const isSwitching = useRef(true);
  const session = usePlaybackSession(
    mediaId,
    startFrom,
    () => at.current.isPlaying,
    audio ?? soundtrack?.audioStreamIndex,
    quality,
    converted,
    attempt,
    () => presenceHealthOfExpo(player, detail.data?.durationSeconds ?? 0),
    audio === undefined ? soundtrack?.audioLanguage : undefined,
    soundtrack === null,
  );
  const tryingNext = useRef({ session, converted });

  useEffect(() => {
    tryingNext.current = { session, converted };
  });
  const trickplay = useQuery(playbackQueries.trickplay(mediaId));

  useEffect(() => {
    const listening = [
      player.addListener("timeUpdate", ({ currentTime }) => {
        at.current.position = currentTime;
        setPosition(currentTime);
        firstSeenAt.current ??= currentTime;

        if (Math.abs(currentTime - firstSeenAt.current) > HAS_PLAYED_SECONDS) {
          hasPlayed.current = true;
        }
      }),
      player.addListener("sourceLoad", ({ duration: length }) => {
        at.current.duration = length;
        setDuration(length);
      }),
      player.addListener("playingChange", ({ isPlaying: isOn }) => {
        at.current.isPlaying = isOn;
        setIsPlaying(isOn);
      }),
      player.addListener("playToEnd", () => {
        setHasEnded(true);

        if (seekedToTheEnd.current) {
          setIsHeldAtTheEnd(true);
          setIsUpNextAway(false);
        }
      }),
      player.addListener("statusChange", ({ status: now, error }) => {
        setStatus(now);

        if (now === "error" && !isSwitching.current) {
          const { session: playing, converted: already } = tryingNext.current;
          const message = error?.message ?? null;
          const where = at.current.position;

          isSwitching.current = true;

          void isTheServerUp().then((isUp) => {
            if (!isUp) {
              reconnectRef.current();

              return;
            }

            if (message?.includes(REFUSED_SIGN_IN) === true) {
              stopAtRef.current("signedOut", message);

              return;
            }

            const next =
              playing.kind === "ready"
                ? whatToConvertNext({ plan: playing.started.plan, converted: already, fault: null })
                : null;

            if (next !== null) {
              setStartFrom(where);
              setConverted(next);

              return;
            }

            stopAtRef.current(hasPlayed.current ? "damaged" : "unsupported", message);
          });
        }
      }),
    ];

    return () => {
      for (const listener of listening) {
        listener.remove();
      }
    };
  }, [player]);

  const partyPlayback = usePartyPlayback(watchParty, mediaId);
  const party = partyPlayback ?? undefined;
  const playerOf = useCallback(() => roomPlayerOfExpo(player), [player]);
  const inStep = useFollowTheRoom({
    party,
    playerOf,
    isSessionPlaying: session.kind === "ready" && status === "readyToPlay",
    onSaid: setHeard,
    onCannotStart: NEVER_REFUSES,
  });
  const household = useAskableAlong((watchParty?.party ?? null) !== null);
  const { rememberWhere } = inStep;
  const isInAParty = party !== undefined;

  useEffect(() => {
    if (heard === null) {
      return;
    }

    const gone = setTimeout(() => {
      setHeard(null);
    }, SAID_FOR_MS);

    return () => {
      clearTimeout(gone);
    };
  }, [heard]);

  const moveTo = useCallback(
    (seconds: number) => {
      seekedToTheEnd.current = following !== null && hasReachedTheEnd(seconds, at.current.duration);

      if (!seekedToTheEnd.current) {
        setHasEnded(false);

        if (isHeldAtTheEnd) {
          setIsHeldAtTheEnd(false);

          if (party === undefined) {
            player.play();
          }
        }
      }

      if (party !== undefined) {
        party.onCommand({ kind: "seek", atSeconds: Math.max(0, seconds) });

        return;
      }

      moveTheVideoTo(player, seconds);
    },
    [party, player, following, isHeldAtTheEnd],
  );

  const title = detail.data?.metadata.seriesTitle ?? detail.data?.title ?? "";
  const episodeLine =
    summary === null || typeof summary.seriesTitle !== "string"
      ? null
      : t("tv.player.sValueEValue2Title", {
          value: (summary.seasonNumber ?? 1).toString(),
          value2: describeEpisodeNumbers(summary.episodeNumber ?? 1, summary.episodeNumberEnd),
          title: summary.title,
        });

  const isDescribed = !detail.isPending;

  const stopAt = useCallback(
    (problem: APlaybackProblem, cause: string | null) => {
      player.pause();
      stopWaiting.current?.();
      stopWaiting.current = null;
      setIsReconnecting(false);
      setStoppedBy({ problem, cause });
      reportWhatStopped({
        problem,
        cause,
        title: episodeLine === null ? title : `${title} ${episodeLine}`,
        positionSeconds: at.current.position,
        how: session.kind === "ready" ? session.started.mode : null,
        sessionId: session.kind === "ready" ? session.started.sessionId : null,
        mediaId,
        clientId: platformInUse().thisClientId(),
      });
    },
    [player, session, title, episodeLine, mediaId],
  );

  const reconnect = useCallback(() => {
    if (stopWaiting.current !== null) {
      return;
    }

    const resumeAt = at.current.position > 0 ? Math.floor(at.current.position) : null;

    isSwitching.current = true;
    setIsReconnecting(true);
    stopWaiting.current = waitForTheServer({
      onBack: () => {
        stopWaiting.current = null;
        setIsReconnecting(false);
        setStartFrom((from) => resumeAt ?? from);
        setAttempt((tried) => tried + 1);
      },
      onGaveUp: () => {
        stopWaiting.current = null;
        stopAtRef.current("unreachable", null);
      },
    });
  }, []);

  useEffect(() => {
    stopAtRef.current = stopAt;
    reconnectRef.current = reconnect;
  });

  useEffect(
    () => () => {
      stopWaiting.current?.();
    },
    [],
  );

  useEffect(() => {
    if (session.kind === "lost") {
      reconnectRef.current();

      return;
    }

    if (session.kind !== "failed") {
      return;
    }

    if (session.problem === "unreachable") {
      reconnectRef.current();

      return;
    }

    stopAtRef.current(session.problem, session.reason);
  }, [session]);

  const retry = useCallback(() => {
    isSwitching.current = true;
    setStoppedBy(null);
    setStartFrom((from) => (at.current.position > 0 ? Math.floor(at.current.position) : from));
    setAttempt((tried) => tried + 1);
  }, []);

  const signInAgain = useCallback(() => {
    void signOutHere()
      .then(async () => forgetWhatWasRead(cache))
      .then(onLeave);
  }, [cache, onLeave]);

  const loading = useRef({ startFrom, title, episodeLine, rememberWhere, isInAParty });

  useEffect(() => {
    loading.current = { startFrom, title, episodeLine, rememberWhere, isInAParty };
  });

  useEffect(() => {
    if (session.kind === "starting") {
      isSwitching.current = true;
      player.pause();

      return;
    }

    if (session.kind !== "ready" || !isDescribed) {
      return;
    }

    const asked = loading.current;

    isSwitching.current = true;

    void player
      .replaceAsync({
        ...session.source,
        metadata: {
          title: asked.title,
          ...(asked.episodeLine === null ? {} : { artist: asked.episodeLine }),
        },
      })
      .then(() => {
        isSwitching.current = false;
        setStoppedBy(null);
        asked.rememberWhere(asked.startFrom);

        if (asked.startFrom > 0) {
          player.currentTime = asked.startFrom;
        }

        if (!loading.current.isInAParty) {
          player.play();
        }
      });
  }, [session, isDescribed, player]);

  const keepsAbove = useSavedPlaceToKeep(mediaId, startSeconds);
  const reporter = useMemo(
    () => createProgressReporter(mediaId, keepsAbove),
    [mediaId, keepsAbove],
  );

  useEffect(() => {
    if (session.kind !== "ready") {
      return;
    }

    const report = () => {
      const known = detail.data?.durationSeconds ?? 0;

      void reporter
        .report({
          positionSeconds: at.current.position,
          durationSeconds: known > 0 ? known : at.current.duration,
          segments: segments.data ?? NO_SEGMENTS,
        })
        .then((sent) =>
          sent ? cache.invalidateQueries({ queryKey: viewingQueries.progress().queryKey }) : null,
        );
    };

    const timer = setInterval(report, REPORT_EVERY_MILLISECONDS);
    const pausing = player.addListener("playingChange", ({ isPlaying: isOn }) => {
      if (!isOn) {
        report();
      }
    });

    return () => {
      clearInterval(timer);
      pausing.remove();
      report();
    };
  }, [session.kind, reporter, detail.data?.durationSeconds, segments.data, player, cache]);

  const textTracks = useMemo(
    () => (tracks.data ?? []).filter((track) => track.delivery === "text"),
    [tracks.data],
  );
  const sentAudio = session.kind === "ready" ? session.started.plan.audio.streamIndex : null;
  const chosenAudio =
    detail.data?.audioStreams.find(
      (stream) => stream.index === (audio ?? soundtrack?.audioStreamIndex ?? sentAudio),
    ) ??
    detail.data?.audioStreams.find((stream) => stream.isDefault) ??
    detail.data?.audioStreams[0];
  const sentSubtitles =
    subtitleLanguage === undefined
      ? null
      : subtitleLanguage === SUBTITLES_OFF
        ? SUBTITLES_OFF
        : (trackForLanguage(textTracks, subtitleLanguage)?.id ?? null);
  const subtitles =
    chosenSubtitles ?? sentSubtitles ?? defaultTrackId(textTracks, chosenAudio?.language ?? null);
  const cues = useSubtitleCues(
    mediaId,
    subtitles === SUBTITLES_OFF
      ? null
      : (textTracks.find((track) => track.id === subtitles) ?? null),
  );

  const touch = useCallback(() => {
    setIsShowing(true);
    setTouchedAt(Date.now());
  }, []);

  const toggle = useCallback(() => {
    if (party !== undefined) {
      party.onCommand({
        kind: party.isPlaying ? "pause" : "play",
        atSeconds: at.current.position,
      });

      return;
    }

    if (at.current.isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  }, [party, player]);

  const seekBy = useCallback(
    (seconds: number) => {
      const length = at.current.duration > 0 ? at.current.duration : Number.MAX_SAFE_INTEGER;

      moveTo(Math.min(Math.max(0, at.current.position + seconds), length));
    },
    [moveTo],
  );

  useEffect(() => {
    if (!isShowing || !isPlaying || isAnythingOpen) {
      return;
    }

    const timer = setTimeout(() => {
      setIsShowing(false);
    }, HIDES_AFTER_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [isShowing, isPlaying, isAnythingOpen, touchedAt]);

  const held = useRef<ReturnType<typeof setInterval> | null>(null);

  const scrubBy = useCallback(
    (seconds: number) => {
      const length = at.current.duration;

      setScrubAt((was) =>
        Math.min(Math.max(0, (was ?? at.current.position) + seconds), length > 0 ? length : 0),
      );
      touch();
    },
    [touch],
  );

  const letGo = useCallback(() => {
    if (held.current !== null) {
      clearInterval(held.current);
      held.current = null;
    }
  }, []);

  const holdScrubbing = useCallback(
    (heading: -1 | 1) => {
      letGo();

      let steps = 0;

      held.current = setInterval(() => {
        steps += 1;
        scrubBy(
          heading * Math.min(SCRUBS_BY * (1 + steps * HELD_SPEEDS_UP_BY), HELD_STEPS_AT_MOST),
        );
      }, HELD_STEPS_EVERY_MS);
    },
    [letGo, scrubBy],
  );

  useEffect(() => {
    if (!isScrubbing || isAnythingOpen) {
      letGo();
    }
  }, [isScrubbing, isAnythingOpen, letGo]);

  useEffect(() => letGo, [letGo]);

  useRemoteRing(isScrubbing && !isAnythingOpen, (degrees) => {
    scrubBy((degrees / 360) * A_TURN_SCRUBS);
  });

  const introSkipping = useSkippingIntros({
    mediaId,
    opensAt: startFrom,
    segments: segments.data ?? NO_SEGMENTS,
    positionSeconds: position,
    isPlaying,
    isOn: watching.data?.skipsIntros === true,
    party,
    onMoveTo: moveTo,
  });
  const skippedIntro = introSkipping.skipped;
  const skippable =
    skippedIntro === null ? skippableAt(segments.data ?? NO_SEGMENTS, position) : null;
  const runsFor = detail.data?.durationSeconds ?? 0;
  const length = runsFor > 0 ? runsFor : duration;
  const foundOnScreen = useOnScreen(mediaId, onOpenPerson !== undefined);
  const onScreenNow = foundOnScreen === null ? null : onScreenAt(foundOnScreen, position);
  const isPausedOnAScene =
    onScreenNow !== null &&
    (onScreenNow.people.length > 0 || onScreenNow.song !== null) &&
    session.kind === "ready" &&
    status === "readyToPlay" &&
    !isPlaying &&
    !isReconnecting &&
    !hasEnded;
  const nextOffer =
    following === null
      ? null
      : nextEpisodeOfferAt({
          segments: segments.data ?? [],
          positionSeconds: position,
          durationSeconds: length,
        });
  const isOfferingNext =
    following !== null &&
    decided.kind !== "nothing" &&
    !isUpNextAway &&
    (nextOffer !== null || hasEnded);
  const isUpNextUp = isOfferingNext && !isAnythingOpen;
  const isInTheEnd = nextOffer !== null;

  useEffect(() => {
    if (!isInTheEnd) {
      setIsUpNextAway(false);
    }
  }, [isInTheEnd]);

  const stayForTheCredits = useCallback(() => {
    setIsUpNextAway(true);

    if (hasEnded && !isHeldAtTheEnd && party === undefined) {
      onLeave();
    }
  }, [hasEnded, isHeldAtTheEnd, party, onLeave]);

  const hearRemote = useCallback(
    (event: HWEvent) => {
      if (isAnythingOpen || event.eventType === "menu" || event.eventType === "back") {
        return;
      }

      if (event.eventType === "playPause") {
        toggle();

        if (!isUpNextUp) {
          touch();
        }

        return;
      }

      if (isUpNextUp) {
        return;
      }

      if (isScrubbing && (event.eventType === "longLeft" || event.eventType === "longRight")) {
        if (event.eventKeyAction === 1) {
          letGo();
        } else {
          holdScrubbing(event.eventType === "longLeft" ? -1 : 1);
        }

        return;
      }

      if (isScrubbing && (event.eventType === "left" || event.eventType === "right")) {
        scrubBy(event.eventType === "left" ? -SCRUBS_BY : SCRUBS_BY);

        return;
      }

      if (event.eventType === "rewind" || (!isShowing && event.eventType === "left")) {
        seekBy(-SKIPS_BY);
      }

      if (event.eventType === "fastForward" || (!isShowing && event.eventType === "right")) {
        seekBy(SKIPS_BY);
      }

      touch();
    },
    [
      isAnythingOpen,
      isShowing,
      isScrubbing,
      isUpNextUp,
      toggle,
      touch,
      seekBy,
      scrubBy,
      letGo,
      holdScrubbing,
    ],
  );

  useRemote(hearRemote);

  useEffect(() => {
    playTheVideoAt(player, speed);
  }, [player, speed]);

  const { reading, history } = useStreamReadings(player, isShowingStats);

  const backToSettings = useCallback(() => {
    setMenu("settings");
    touch();
  }, [touch]);

  const backToSubtitles = useCallback(() => {
    setMenu("subtitles");
    touch();
  }, [touch]);

  const closeMenu = useCallback(() => {
    setMenu(null);
    touch();
  }, [touch]);

  const putControlsAway = useCallback(() => {
    setIsShowing(false);
  }, []);

  useMenuButton(
    isAskedForAPassword
      ? () => {
          watchParty.stopAsking();
        }
      : menu === "settings" || menu === "onScreen"
        ? closeMenu
        : menu?.startsWith("caption:") === true
          ? () => {
              setMenu("captions");
            }
          : menu === "findSubtitles"
            ? backToSubtitles
            : menu !== null
              ? backToSettings
              : isUpNextUp
                ? stayForTheCredits
                : isShowing && isPlaying
                  ? putControlsAway
                  : onLeave,
  );

  const isFollowingOn = useRef(false);

  const goNext = useCallback(
    (followedOn: boolean) => {
      if (following !== null) {
        isFollowingOn.current = followedOn;
        onNext?.(following, followedOn ? carriedOn + 1 : 0, heardIn, shuffledSoFar);
      }
    },
    [following, onNext, carriedOn, heardIn, shuffledSoFar],
  );

  const subtitleChoices = [
    { id: SUBTITLES_OFF, label: t("common.off") },
    ...textTracks.map((track) => ({ id: track.id, label: track.label })),
  ];
  const audioChoices = (detail.data?.audioStreams ?? []).map((stream, place) => ({
    id: String(stream.index),
    label: describeAudioTrack(stream, place + 1),
  }));
  const sharpest =
    detail.data === undefined || detail.data === null ? null : sharpestStepOf(detail.data);
  const qualityChoices = [
    {
      id: "original",
      label:
        detail.data === undefined || detail.data === null
          ? t("common.original")
          : originalLabel(detail.data),
      ...(sharpest === null ? {} : { short: sharpest.label }),
      ...(sharpest !== null && isAboveQuality(sharpest.id, qualityLimit)
        ? { detail: t("common.aboveYourLimit"), isDisabled: true }
        : {}),
    },
    ...QUALITY_STEPS.filter(
      (step) => step.maxHeight <= (detail.data?.height ?? Number.MAX_SAFE_INTEGER),
    ).map((step) => {
      const isNoSmaller = stepsSavingNothing.includes(step.id);
      const isAbove = isAboveQuality(step.id, qualityLimit);
      const said = isAbove
        ? t("common.aboveYourLimit")
        : qualityStepDetail({ cost: stepCosts[step.id], isNoSmaller });

      return {
        id: step.id,
        label: step.label,
        ...(said === undefined ? {} : { detail: said }),
        ...(isNoSmaller || isAbove ? { isDisabled: true } : {}),
      };
    }),
  ];
  const speedChoices = SPEEDS.map((one) => ({ id: one.toString(), label: speedLabelOf(one) }));

  const chooseQuality = (id: string) => {
    const chosen = QualityPreferenceSchema.safeParse(id);

    if (chosen.success && chosen.data !== quality) {
      saveQualityPreference(chosen.data);
      setStartFrom(at.current.position);
      setQuality(chosen.data);
    }
  };

  const chooseAudio = (id: string) => {
    const index = Number(id);

    if (audioChoices.some((choice) => choice.id === id) && index !== chosenAudio?.index) {
      const heard = detail.data?.audioStreams.find((stream) => stream.index === index);

      if (heard?.language !== undefined && heard.language !== null) {
        saveAudioLanguage(heard.language);
        setHeardIn(heard.language);
      }

      setStartFrom(at.current.position);
      setAudio(index);
    }
  };

  const chooseSpeed = (id: string) => {
    const chosen = SPEEDS.find((one) => one.toString() === id);

    if (chosen !== undefined) {
      setSpeed(chosen);
    }
  };

  const chooseSubtitles = (id: string) => {
    if (subtitleChoices.some((choice) => choice.id === id)) {
      setChosenSubtitles(id);
    }
  };

  const chapterList = chapters.data ?? NO_CHAPTERS;
  const stepsBy =
    programme !== null && episodes.some((episode) => episode.id === mediaId)
      ? ("episode" as const)
      : chapterList.length > 1
        ? ("chapter" as const)
        : null;
  const canStepOn =
    stepsBy === "episode"
      ? following !== null
      : stepsBy === "chapter" && chapterList.some((chapter) => chapter.startSeconds > position + 1);
  const before = episodes[episodes.findIndex((episode) => episode.id === mediaId) - 1];
  const canStepBack = stepsBy === "chapter" || (stepsBy === "episode" && before !== undefined);

  const step = (toward: "back" | "on") => {
    const now = at.current.position;

    if (toward === "on") {
      if (stepsBy === "episode") {
        goNext(false);

        return;
      }

      const ahead = chapterList.find((chapter) => chapter.startSeconds > now + 1);

      if (stepsBy === "chapter" && ahead !== undefined) {
        moveTo(ahead.startSeconds);
      }

      return;
    }

    if (stepsBy === "chapter") {
      const begun = chapterList.filter((chapter) => chapter.startSeconds <= now);
      const current = begun.at(-1);

      moveTo(
        current !== undefined && now - current.startSeconds > BACK_RESTARTS_AFTER
          ? current.startSeconds
          : (begun.at(-2)?.startSeconds ?? 0),
      );

      return;
    }

    if (stepsBy === "episode") {
      if (before !== undefined) {
        onNext?.(before, 0, heardIn, shuffledSoFar);
      }

      return;
    }

    moveTo(0);
  };

  useRemoteControlled({
    mediaId,
    title,
    subtitle: episodeLine,
    hasBackdrop: summary?.hasBackdrop ?? false,
    isPlaying,
    hasNext: following !== null,
    stepsBy,
    canStepOn,
    canStepBack,
    settings: [
      { setting: "subtitles", chosen: subtitles, choices: subtitleChoices },
      ...(chosenAudio === undefined
        ? []
        : [
            { setting: "audio" as const, chosen: String(chosenAudio.index), choices: audioChoices },
          ]),
      { setting: "quality", chosen: quality, choices: qualityChoices },
      { setting: "speed", chosen: speed.toString(), choices: speedChoices },
    ],
    skip:
      skippable === null
        ? null
        : { label: describeSkip(skippable), toSeconds: skippable.endSeconds },
    read: () => ({ position: at.current.position, duration: at.current.duration }),
    onPause: () => {
      if (party === undefined) {
        player.pause();
      } else {
        party.onCommand({ kind: "pause", atSeconds: at.current.position });
      }
    },
    onResume: () => {
      if (party === undefined) {
        player.play();
      } else {
        party.onCommand({ kind: "play", atSeconds: at.current.position });
      }
    },
    onSeek: moveTo,
    onNext: () => {
      goNext(false);
    },
    onStep: step,
    onChoose: (setting, choiceId) => {
      if (setting === "subtitles") {
        chooseSubtitles(choiceId);
      } else if (setting === "audio") {
        chooseAudio(choiceId);
      } else if (setting === "quality") {
        chooseQuality(choiceId);
      } else {
        chooseSpeed(choiceId);
      }
    },
    volume: volume.level,
    onVolume: volume.turnTo,
    onStop: onLeave,
  });

  const followsGapless =
    session.kind === "ready" &&
    session.started.playsEpisodesGapless === true &&
    decided.kind === "play" &&
    party === undefined;
  const nextId = following?.id ?? null;

  useEffect(() => {
    if (!followsGapless || nextId === null) {
      return;
    }

    const readied = theReadiedEpisode();

    if (!isTimeToReadyAhead(position, duration)) {
      if (readied.isReadyingFor(nextId) && !hasReachedTheEnd(position, duration)) {
        readied.drop();
      }

      return;
    }

    if (readied.isReadyingFor(nextId)) {
      return;
    }

    readied.readyAhead(nextId, async () => {
      const heard = await soundtrackToAsk(cache, nextId, heardIn ?? readAudioLanguage());
      const quality = qualityToBeginWith();

      return {
        choices: {
          mediaId: nextId,
          startSeconds: 0,
          audioStreamIndex: heard.audioStreamIndex,
          audioLanguage: heard.audioLanguage,
          subtitleStreamIndex: undefined,
          quality,
        },
        outcome: await startPlaybackSession(
          nextId,
          theTvsProfile(),
          platformInUse().thisClientId(),
          0,
          heard.audioStreamIndex,
          quality,
          undefined,
          undefined,
          undefined,
          false,
          true,
          false,
          "next",
          [],
          heard.audioLanguage,
        ),
      };
    });
  }, [followsGapless, nextId, position, duration, heardIn, cache]);

  useEffect(
    () => () => {
      if (!isFollowingOn.current) {
        theReadiedEpisode().drop();
      }
    },
    [],
  );

  useEffect(() => {
    if (!hasEnded || isHeldAtTheEnd) {
      return;
    }

    if (decided.kind === "nothing") {
      if (party === undefined) {
        onLeave();
      }
    } else if (decided.kind === "play") {
      goNext(true);
    }
  }, [hasEnded, isHeldAtTheEnd, decided.kind, party, onLeave, goNext]);

  if (stoppedBy !== null) {
    return (
      <View style={styles.screen}>
        <VideoView
          player={player}
          pointerEvents="none"
          nativeControls={false}
          contentFit="contain"
          style={videoFill}
        />
        <PlaybackProblem
          problem={describePlaybackProblem(stoppedBy.problem)}
          onLeave={onLeave}
          onRetry={retry}
          onSignIn={signInAgain}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <VideoView
        player={player}
        pointerEvents="none"
        nativeControls={false}
        contentFit="contain"
        style={videoFill}
      />

      {subtitles === SUBTITLES_OFF ? null : (
        <SubtitleLine
          cues={cues}
          position={position - subtitleOffset}
          isPlaying={isPlaying}
          isLifted={isShowing}
          isOverCast={isShowing && isPausedOnAScene}
          captionStyle={captions.style}
        />
      )}

      {session.kind === "starting" ? (
        <View style={[StyleSheet.absoluteFill, styles.waiting]}>
          <ActivityIndicator size="large" color={tokens.colours.text} />
        </View>
      ) : null}

      {isReconnecting ? (
        <View style={styles.said} pointerEvents="none" accessibilityLiveRegion="polite">
          <Text style={styles.saying}>{t("client.playback.playbackProblems.reconnecting")}</Text>
        </View>
      ) : null}

      {isShowing && !isAnythingOpen && !isUpNextUp ? (
        <PlayerControls
          title={title}
          screenTimeNote={screenTimeNote}
          year={detail.data?.year ?? null}
          rating={
            detail.data === undefined || detail.data === null
              ? null
              : ratingOf(detail.data.metadata)
          }
          subtitle={episodeLine}
          scrubAt={scrubAt}
          trickplay={trickplay.data ?? null}
          segments={segments.data ?? NO_SEGMENTS}
          chapters={chapters.data ?? NO_CHAPTERS}
          onScrubFocus={() => {
            setIsScrubbing(true);
          }}
          onScrubBlur={() => {
            setIsScrubbing(false);
            setScrubAt(null);
          }}
          onScrubPress={() => {
            if (scrubAt !== null) {
              moveTo(scrubAt);
              setScrubAt(null);
            }

            touch();
          }}
          onSettings={() => {
            setMenu("settings");
          }}
          onScreen={
            onScreenNow === null
              ? null
              : {
                  now: onScreenNow,
                  isPausedOnIt: isPausedOnAScene,
                  onOpen: () => {
                    setMenu("onScreen");
                  },
                }
          }
          position={position}
          duration={length}
          isPlaying={isPlaying}
          onToggle={toggle}
          onSeekBy={seekBy}
          onTouched={touch}
          onNext={
            following === null
              ? null
              : () => {
                  goNext(false);
                }
          }
          shuffle={
            episodes.length < 2
              ? null
              : {
                  isOn: isShuffling,
                  onToggle: () => {
                    setIsShuffling((was) => !was);
                  },
                }
          }
        />
      ) : null}

      {skippedIntro === null || isAnythingOpen || isOfferingNext ? null : (
        <View style={styles.skip}>
          <Text style={styles.skipped}>{t("common.introSkipped")}</Text>
          <Button
            label={t("common.watchTheIntro")}
            icon={Undo}
            variant="secondary"
            size="md"
            hasPreferredFocus={!isShowing}
            onPress={() => {
              introSkipping.onWatchIt();
              touch();
            }}
          />
        </View>
      )}

      {skippable === null || isAnythingOpen || isOfferingNext ? null : (
        <View style={styles.skip}>
          <Button
            label={describeSkip(skippable)}
            icon={SkipForward}
            variant="confirm"
            size="md"
            hasPreferredFocus={!isShowing}
            onPress={() => {
              moveTo(skippable.endSeconds);
              touch();
            }}
          />
        </View>
      )}

      {isOfferingNext && !isAnythingOpen ? (
        <UpNext
          episode={following}
          isAsking={decided.kind === "ask"}
          offer={hasEnded ? null : nextOffer}
          onPlay={() => {
            if (length > 0) {
              at.current.position = length;
            }

            goNext(false);
          }}
          onStay={stayForTheCredits}
        />
      ) : null}

      {isShowingStats ? (
        <StreamStats
          title={title}
          mediaId={mediaId}
          detail={detail.data ?? null}
          session={session.kind === "ready" ? session.started : null}
          sessionStartSeconds={startFrom}
          quality={qualityLabelOf(quality)}
          reading={reading}
          history={history}
        />
      ) : null}

      {menu === "settings" ? (
        <SettingsMenu
          settings={[
            { id: "quality", label: t("common.quality"), value: qualityLabelOf(quality) },
            ...(chosenAudio === undefined
              ? []
              : [
                  {
                    id: "audio",
                    label: t("common.audio"),
                    value: describeAudioTrack(
                      chosenAudio,
                      (detail.data?.audioStreams.indexOf(chosenAudio) ?? 0) + 1,
                    ),
                  },
                ]),
            {
              id: "subtitles",
              label: t("common.subtitles"),
              value: textTracks.find((track) => track.id === subtitles)?.label ?? t("common.off"),
            },
            ...(subtitles === SUBTITLES_OFF
              ? []
              : [
                  {
                    id: "timing",
                    label: t("common.subtitleTiming"),
                    value: describeSubtitleOffset(subtitleOffset),
                  },
                  {
                    id: "captions",
                    label: t("common.captionSettings"),
                    value: t("common.percent", { value: captions.style.fontScale.toString() }),
                  },
                ]),
            { id: "speed", label: t("common.speed"), value: speedLabelOf(speed) },
            ...(episodes.length < 2 || summary === null
              ? []
              : [
                  {
                    id: "episodes",
                    label: t("common.episodes"),
                    value: placeOfEpisode(summary),
                  },
                ]),
            ...(watchParty === undefined || !mayJoinParties
              ? []
              : [
                  {
                    id: "party",
                    label: t("common.partyMenu.watchParty"),
                    value:
                      watchParty.party?.kind === "watch"
                        ? t("common.partyPanel.countInTheParty", {
                            count: watchParty.party.members.length,
                          })
                        : t("common.off"),
                  },
                ]),
            {
              id: "stats",
              label: t("common.statsForNerds"),
              value: isShowingStats ? t("common.on") : t("common.off"),
            },
          ]}
          cameFrom={cameFrom}
          onOpen={(id) => {
            setCameFrom(id);

            if (id === "stats") {
              setIsShowingStats((was) => !was);
              closeMenu();

              return;
            }

            if (
              id === "quality" ||
              id === "audio" ||
              id === "subtitles" ||
              id === "speed" ||
              id === "episodes" ||
              id === "timing" ||
              id === "captions" ||
              id === "party"
            ) {
              setMenu(id);
            }
          }}
        />
      ) : null}

      {watchParty !== undefined && (menu === "party" || isAskedForAPassword) ? (
        <PartyPanel
          kind="watch"
          watchParty={watchParty}
          mediaId={mediaId}
          isPlaying={isPlaying}
          people={household}
          onLeave={closeMenu}
        />
      ) : null}

      {menu === "onScreen" && onScreenNow !== null ? (
        <OnScreenPanel
          now={onScreenNow}
          onOpenPerson={(personId) => {
            onOpenPerson?.(personId, position);
          }}
          onOpenAlbum={(albumId) => {
            onOpenAlbum?.(albumId, position);
          }}
          onClose={closeMenu}
        />
      ) : null}

      {startedFrom === undefined ? null : <StartedFrom label={startedFrom} />}

      <VolumeIndicator level={volume.level} isShown={volume.isShown} />

      {heard === null && (watchParty?.notice ?? null) === null ? null : (
        <View style={styles.said} pointerEvents="none">
          <Text style={styles.saying}>{heard ?? watchParty?.notice}</Text>
        </View>
      )}

      {menu === "timing" ? (
        <TrackMenu
          title={t("common.subtitleTiming")}
          chosen={subtitleOffset.toString()}
          choices={SUBTITLE_NUDGES.map((nudge) => ({
            id: nudge.toString(),
            label: describeSubtitleOffset(nudge),
          }))}
          onChoose={(id) => {
            setSubtitleOffset(Number(id));
            backToSettings();
          }}
        />
      ) : null}

      {menu === "captions" ? (
        <SettingsMenu
          title={t("common.captionSettings")}
          settings={captionChoices(captions.style).map((set) => ({
            id: set.id,
            label: set.heading,
            value: set.choices.find((choice) => choice.id === set.chosen)?.label ?? set.chosen,
          }))}
          cameFrom={cameFrom}
          onOpen={(id) => {
            const set = captionChoices(captions.style).find((one) => one.id === id);

            setCameFrom(id);

            if (set !== undefined) {
              setMenu(`caption:${set.id}`);
            }
          }}
        />
      ) : null}

      {captionChoices(captions.style)
        .filter((set) => menu === `caption:${set.id}`)
        .map((set) => (
          <TrackMenu
            key={set.id}
            title={set.heading}
            chosen={set.chosen}
            choices={set.choices}
            onChoose={(id) => {
              captions.change(set.choose(id));
              setMenu("captions");
            }}
          />
        ))}

      {menu === "episodes" ? (
        <TrackMenu
          title={t("common.episodes")}
          chosen={mediaId}
          choices={episodes.map((episode) => ({
            id: episode.id,
            label: placeOfEpisode(episode),
            detail: episode.title,
          }))}
          onChoose={(id) => {
            const chosen = episodes.find((episode) => episode.id === id);

            if (chosen === undefined || chosen.id === mediaId) {
              closeMenu();

              return;
            }

            onNext?.(chosen, 0, heardIn, shuffledSoFar);
          }}
        />
      ) : null}

      {menu === "speed" ? (
        <TrackMenu
          title={t("common.speed")}
          chosen={speed.toString()}
          choices={speedChoices}
          onChoose={(id) => {
            chooseSpeed(id);
            closeMenu();
          }}
        />
      ) : null}

      {menu === "subtitles" ? (
        <TrackMenu
          title={t("common.subtitles")}
          chosen={subtitles}
          choices={
            mayFindSubtitles
              ? [
                  ...subtitleChoices,
                  {
                    id: FIND_SUBTITLES,
                    label: t("screens.videoPlayer.playerControls.findSubtitles"),
                  },
                ]
              : subtitleChoices
          }
          onChoose={(id) => {
            if (id === FIND_SUBTITLES) {
              setMenu("findSubtitles");

              return;
            }

            chooseSubtitles(id);
            closeMenu();
          }}
        />
      ) : null}

      {menu === "findSubtitles" ? (
        <SubtitleSearch
          mediaId={mediaId}
          tracks={tracks.data ?? null}
          onFound={(found, fresh) => {
            void cache.cancelQueries({
              queryKey: playbackQueries.subtitleTracks(mediaId).queryKey,
            });
            cache.setQueryData(playbackQueries.subtitleTracks(mediaId).queryKey, found);

            if (fresh !== null) {
              setChosenSubtitles(fresh.id);
            }

            closeMenu();
          }}
        />
      ) : null}

      {menu === "quality" ? (
        <TrackMenu
          title={t("common.quality")}
          chosen={quality}
          choices={qualityChoices}
          onChoose={(id) => {
            chooseQuality(id);
            closeMenu();
          }}
        />
      ) : null}

      {menu === "audio" && detail.data !== undefined && detail.data !== null ? (
        <TrackMenu
          title={t("common.audio")}
          chosen={String(chosenAudio?.index ?? "")}
          choices={audioChoices}
          onChoose={(id) => {
            chooseAudio(id);
            closeMenu();
          }}
        />
      ) : null}
    </View>
  );
};

Player.displayName = "Player";

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "black" },
  waiting: { alignItems: "center", justifyContent: "center" },
  skip: { position: "absolute", right: tokens.space.edge, bottom: tokens.space.xl * 3 },
  skipped: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
    marginBottom: tokens.space.sm,
    textAlign: "right",
  },
  said: {
    position: "absolute",
    top: tokens.space.xl,
    alignSelf: "center",
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.sm,
    borderRadius: tokens.radii.lg,
    backgroundColor: "rgba(12,12,12,0.88)",
  },
  saying: {
    fontFamily: FONT_FAMILIES.sans,
    color: tokens.colours.text,
    fontSize: tokens.type.body,
    ...lineOnAndroid(tokens.type.body),
    fontWeight: "600",
  },
});

export { Player };
