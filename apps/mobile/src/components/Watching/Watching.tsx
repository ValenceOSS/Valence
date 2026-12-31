import { useQualityLimit } from "@ValenceClient/streams/useQualityLimit";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Alert, Animated, StyleSheet, View } from "react-native";
import { useBackCloses } from "@ValenceMobile/hooks/useBackCloses";
import { useEvent, useEventListener } from "expo";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useVideoPlayer, VideoView } from "expo-video";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { artworkUrl } from "@ValenceClient/library/artworkUrl";
import {
  fetchSubtitleTracks,
  SUBTITLES_OFF,
  trackForLanguage,
} from "@ValenceClient/playback/fetchSubtitles";
import {
  readAudioLanguage,
  readSubtitleLanguage,
  saveAudioLanguage,
  saveSubtitleLanguage,
} from "@ValenceClient/playback/languagePreference";
import { fetchSegments } from "@ValenceClient/playback/fetchSegments";
import { playbackQueries } from "@ValenceClient/query/playbackQueries";
import { namePlaying } from "@ValenceClient/playback/namePlaying";
import {
  posterForAFile,
  sourceForAFile,
  trickplayForAFile,
} from "@ValenceClient/downloads/keepingFiles";
import { rememberWatchedOffline, watchedOffline } from "@ValenceClient/offline/watchedOffline";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { holdWatching } from "@ValenceClient/playback/holdWatching";
import { onPresenceEvent } from "@ValenceClient/presence/presenceEvents";
import { fetchTrickplay } from "@ValenceClient/playback/fetchTrickplay";
import { setThePace } from "@ValenceMobile/playback/setThePace";
import {
  heartbeatPlaybackSession,
  sendPresenceHeartbeat,
  startPlaybackSession,
  stopPlaybackSession,
} from "@ValenceClient/playback/startPlaybackSession";
import { REPORT_EVERY_MILLISECONDS } from "@ValenceClient/playback/watchProgress";
import { createProgressReporter } from "@ValenceClient/playback/createProgressReporter";
import { useSavedPlaceToKeep } from "@ValenceClient/playback/useSavedPlaceToKeep";
import { soundtrackToAsk } from "@ValenceClient/playback/soundtrackToAsk";
import { thePhonesProfile } from "@ValenceMobile/playback/thePhonesProfile";
import { spatialiseEvenStereo } from "@ValenceMobile/playback/spatialiseEvenStereo";
import { onThisServer } from "@ValenceMobile/platform/onThisServer";
import { nextEpisode } from "@ValenceCore/functions/nextEpisode";
import { hasReachedTheEnd } from "@ValenceClient/playback/hasReachedTheEnd";
import { theReadiedEpisode } from "@ValenceClient/playback/theReadiedEpisode";
import { beginReadiedSession } from "@ValenceClient/playback/beginReadiedSession";
import { isTimeToReadyAhead } from "@ValenceClient/playback/isTimeToReadyAhead";
import { theCookiesThisPhoneHolds } from "@ValenceMobile/platform/theCookiesThisPhoneHolds";
import { turnThisPhoneSideways } from "@ValenceMobile/platform/turnThisPhoneSideways";
import { Button } from "@ValenceMobile/components/Button/Button";
import { Words } from "@ValenceMobile/components/Words/Words";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { TheLeap } from "@ValenceMobile/components/Watching/components/TheLeap/TheLeap";
import { useTapsOnThePicture } from "@ValenceMobile/components/Watching/useTapsOnThePicture";
import { TheChoices } from "@ValenceMobile/components/Watching/components/TheChoices/TheChoices";
import { describePlaybackRate } from "@ValenceClient/playback/describePlaybackRate";
import { useChromecast } from "@ValenceMobile/components/Watching/useChromecast";
import { CARD_RUN } from "@ValenceMobile/components/Watching/components/APlayerPanel/CARD_RUN";
import { TheSettings } from "@ValenceMobile/components/Watching/components/TheSettings/TheSettings";
import {
  AudioLines,
  Captions,
  Gauge,
  MessageSquareLines,
  SlidersHorizontal,
} from "@keyline-icons/react-native/fill";
import { TheNotice } from "@ValenceMobile/components/TheNotice/TheNotice";
import { TheMovingParts } from "@ValenceMobile/components/Watching/components/TheMovingParts/TheMovingParts";
import { useSubtitleCues } from "@ValenceClient/playback/useSubtitleCues";
import { useCaptionStyle } from "@ValenceClient/playback/useCaptionStyle";
import { howBigToDrawIt } from "@ValenceMobile/components/Watching/howBigToDrawIt";
import type { ABox } from "@ValenceMobile/components/Watching/howBigToDrawIt";
import { fittedTo, pictureIn } from "@ValenceMobile/components/Watching/fittedTo";
import { zoomedBy } from "@ValenceMobile/components/Watching/zoomedBy";
import { shownShapeOf } from "@ValenceMobile/components/Watching/shownShapeOf";
import { readPictureArea } from "@ValenceClient/playback/readPictureArea";
import type { PictureArea } from "@ValenceClient/playback/readPictureArea";
import { usePinchToFill } from "@ValenceMobile/components/Watching/usePinchToFill";
import { theChoicesOn } from "@ValenceMobile/components/Watching/theChoicesOn";
import { PLAYER_LOOK } from "@ValenceMobile/components/Watching/PLAYER_LOOK";
import { useTheWait } from "@ValenceMobile/components/Watching/useTheWait";
import { TheAudioAndSubtitles } from "@ValenceMobile/components/Watching/components/TheAudioAndSubtitles/TheAudioAndSubtitles";
import { TheSubtitleSearch } from "@ValenceMobile/components/Watching/components/TheSubtitleSearch/TheSubtitleSearch";
import { useMayFindSubtitles } from "@ValenceClient/session/useMayFindSubtitles";
import { TheSpeed } from "@ValenceMobile/components/Watching/components/TheSpeed/TheSpeed";
import { useOnScreen } from "@ValenceClient/playback/useOnScreen";
import { TheOnScreen } from "@ValenceMobile/components/Watching/components/TheOnScreen/TheOnScreen";
import { TheEpisodes } from "@ValenceMobile/components/Watching/components/TheEpisodes/TheEpisodes";
import { TheStats } from "@ValenceMobile/components/Watching/components/TheStats/TheStats";
import { TheUnlock } from "@ValenceMobile/components/Watching/components/TheUnlock/TheUnlock";
import { APlayerPanel } from "@ValenceMobile/components/Watching/components/APlayerPanel/APlayerPanel";
import { APlayerList } from "@ValenceMobile/components/Watching/components/APlayerList/APlayerList";
import { describeStreamStats } from "@ValenceClient/playback/describeStreamStats";
import {
  readQualityPreference,
  saveQualityPreference,
} from "@ValenceClient/playback/qualityPreference";
import { originalLabel } from "@ValenceCore/functions/originalLabel";
import { QUALITY_STEPS } from "@ValenceContracts/schemas/QualityStep";
import { APartyPanel } from "@ValenceMobile/components/APartyPanel/APartyPanel";
import { roomPlayerOfExpo } from "@ValenceNative/party/roomPlayerOfExpo";
import { presenceHealthOfExpo } from "@ValenceNative/playback/presenceHealthOfExpo";
import { useFollowTheRoom } from "@ValenceClient/party/useFollowTheRoom";
import { usePartyPlayback } from "@ValenceClient/party/usePartyPlayback";
import { useAskableAlong } from "@ValenceClient/party/useAskableAlong";
import type { StoppedBy, WatchingProps } from "@ValenceMobile/components/Watching/Watching.types";
import type { VideoPlayer, VideoSource, VideoView as VideoViewRef } from "expo-video";
import type { QualityPreference } from "@ValenceClient/playback/qualityPreference";
import type { MediaSegment } from "@ValenceClient/playback/fetchSegments";
import type { SubtitleTrack } from "@ValenceClient/playback/fetchSubtitles";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import type { StartedSession } from "@ValenceClient/playback/startPlaybackSession";
import type { StreamReading } from "@ValenceClient/playback/describeStreamStats";
import { t } from "@ValenceI18n/t";
import { ThePlaybackProblem } from "@ValenceMobile/components/Watching/components/ThePlaybackProblem/ThePlaybackProblem";
import { describePlaybackProblem } from "@ValenceClient/playback/describePlaybackProblem";
import { describeProblemDetails } from "@ValenceClient/playback/describeProblemDetails";
import { reportWhatStopped } from "@ValenceClient/playback/reportWhatStopped";
import { isTheServerUp } from "@ValenceClient/session/isTheServerUp";
import { waitForTheServer } from "@ValenceClient/session/waitForTheServer";
import { theBuildInfo } from "@ValenceClient/about/theBuildInfo";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import type { PlaybackProblem } from "@ValenceContracts/schemas/PlaybackProblem";
import { whatToConvertNext } from "@ValenceClient/playback/whatToConvertNext";
import type { PlaybackStartReason } from "@ValenceContracts/schemas/PlaybackStartReason";
import type { Converted } from "@ValenceContracts/schemas/Converted";
import { ASpinner } from "@ValenceMobile/components/ASpinner/ASpinner";
import { useWatchingProfile } from "@ValenceClient/profiles/useWatchingProfile";
import { useScreenTimeNote } from "@ValenceClient/screenTime/useScreenTimeNote";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import { placeToCarryOnFrom } from "@ValenceClient/offline/placeToCarryOnFrom";

const SAY_IT_IS_ALIVE_EVERY = 30_000;

const REPORT_PRESENCE_EVERY = 1000;

const LOOK_EVERY = 1000;

const HAS_PLAYED_SECONDS = 1;

const ASK_FOR_FRAMES_AGAIN_EVERY = 10_000;

const LEAVE_THEM_UP_FOR = 3500;

const FADING_IN = 160;

const FADING_OUT = 240;

const ZOOMING = 220;

const HOW_OFTEN_IT_SAYS_WHERE_IT_IS = 0.25;

const NO_SEASONS: NonNullable<WatchingProps["seasons"]> = [];

const NO_SEGMENTS: MediaSegment[] = [];

const NO_CHAPTERS: VideoChapter[] = [];

const SAID_FOR = 4000;

const READ_THE_STATS_EVERY = 1000;

const NOTHING_READ: StreamReading = {
  positionSeconds: 0,
  bufferedSeconds: 0,
  width: null,
  height: null,
  mimeType: null,
  bitrate: null,
  frameRate: null,
  range: null,
};

type APanel =
  | "settings"
  | "audio"
  | "subtitles"
  | "findSubtitles"
  | "speed"
  | "quality"
  | "style"
  | "episodes"
  | "onScreen"
  | "stats"
  | "party";

const CARD_PANELS: ReadonlySet<APanel | null> = new Set([
  "settings",
  "quality",
  "speed",
  "audio",
  "subtitles",
  "findSubtitles",
  "style",
]);

const SETTINGS_WITHIN: ReadonlySet<APanel | null> = new Set([
  "quality",
  "speed",
  "audio",
  "subtitles",
  "findSubtitles",
  "style",
]);

/**
 * Nothing, for a player that cannot refuse to start the way a browser can.
 */
const NEVER_REFUSES = () => undefined;

/**
 * Says how long the thing playing runs: as the library knows it, where it does, since a stream still
 * being made knows only the part made so far; otherwise as the file says, as a downloaded one does.
 *
 * @param known - How long the library says it runs, or nothing where it has not said.
 * @param playerSays - How long the player says it runs.
 * @returns How long it runs.
 */
const lengthOf = (known: number, playerSays: number): number => (known > 0 ? known : playerSays);

const PICTURE_AREA_ASKS = 10;

const PICTURE_AREA_EVERY = 3000;

const styles = StyleSheet.create({
  picture: { backgroundColor: "#000000", flex: 1 },
  placed: { position: "absolute" },
  cropped: { overflow: "hidden" },
  reconnecting: { alignItems: "center", left: 0, position: "absolute", right: 0 },
  reconnectingPill: {
    backgroundColor: "rgba(20, 20, 20, 0.82)",
    borderColor: "rgba(255, 255, 255, 0.25)",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  waiting: {
    alignItems: "center",
    bottom: 0,
    justifyContent: "center",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
});

/**
 * Watching one title.
 *
 * The stream is negotiated before anything is drawn, because what the server sends back is the
 * answer to what this phone said it could take — and the address to play is not known until it has.
 *
 * Where a film has its intro or its credits marked, going past them is offered while they are
 * playing and at no other time. That offer is drawn whether the controls are up or not, because it
 * is the one thing here somebody is waiting for rather than looking for.
 *
 * iOS is told it may place a two channel soundtrack around somebody wearing headphones, which it
 * will not do unless asked and which no React Native package asks for it. Said once the film has
 * loaded, because it is said about the film rather than about the application.
 *
 * Whatever comes back is handed to the system's own player rather than driven from here. It is the
 * thing on this platform that knows about picture-in-picture, the lock screen and the route the
 * sound is going out by, and reimplementing any of that in JavaScript would be worse at all three.
 *
 * The player is made once, before there is anything to play, and handed each stream as it is
 * negotiated, so what it is told about itself — to keep playing out of sight, to show on the lock
 * screen, how often to say where it is — is told at once, and it starts, from wherever it was left,
 * each time a stream has loaded rather than when it is made.
 *
 * Leaving the app carries the film on in a picture floating over everything else, and the lock
 * screen shows it by its name and poster — as they were known when the stream began, since telling
 * the player anything new about its source starts the film again.
 *
 * The floating picture cannot show the lines this screen draws, so the subtitles being read are
 * drawn into a stream of their own while it floats, and out of it again when it comes back. That
 * stream is handed over while the one before it carries on playing: emptying the player in between,
 * as every other change of stream does, closes the floating picture on an iPhone and stops the
 * film. The stream it replaces is let go once the new one has loaded, and a stream with the lines
 * drawn in that cannot be started leaves the film playing without them.
 *
 * This is the one screen a phone is turned for, and it turns itself: almost everything a household
 * watches was shot wide, and a phone held upright shows it as a strip across the middle.
 *
 * Whether the controls are wanted and whether they are still drawn are two questions: they are let
 * go of once the fade has had time to finish, rather than when it says it has. The fade is run off
 * the main thread so it does not stutter against a playing film, and a thing running over there
 * cannot be waited on over here.
 *
 * It opens with the whole picture fitted to the screen, edge to edge, and two fingers pushed apart
 * zoom it until the bands have gone, as a pinch does in Netflix, Disney+ and Apple's own player;
 * drawn together they fit it again. It is the picture that is fitted rather than its frame: a
 * widescreen film kept with black bars in a sixteen-by-nine frame, as a UHD Blu-ray keeps it, is
 * drawn by the picture inside the bars once the server has said where that is, and the bars fall
 * off the screen. The frame is drawn into a box worked out here rather than left for the player to
 * fit, since Apple's player fits it inside the safe area instead.
 *
 * The gesture is taken before the picture sees it, so a second finger never also counts as a tap
 * and brings the controls up.
 *
 * It fills the screen from the moment it opens, and its controls are Valence's own rather than the
 * system's. The system's are good but they are a closed box: nothing can be drawn over them and
 * nothing added to them, and a subtitle track or a quality this server can send is a thing they
 * have never heard of. They also show nothing to pick between, because what this server sends is
 * one rendition with one sound on it.
 *
 * It is handed this phone's cookies with it. Everything else on here is asked for through the
 * system's own networking, which attaches them; the player builds its own requests and is not told
 * to consult the jar, so without this a film is asked for by somebody the server does not know.
 *
 * Where somebody is picking up part way, the server is asked to start there and the player is
 * seeked to the same moment, whatever it was sent: a transcode's playlist lays out the whole film,
 * as a file sent untouched does, and only starts its work at the segment asked for. So the player's
 * clock is always the film's own, which is what the subtitles and every saved position are timed
 * against.
 *
 * Something watched to within its credits is written down as finished, which is what takes it off
 * the list of things to carry on with and counts it as seen.
 *
 * Where they have got to is sampled every second and written down every ten, and the last sample
 * is what goes down on the way out rather than a fresh reading: the player is released before this
 * screen's own tidying runs, so asking it anything then is asking a thing that is already gone.
 *
 * The session is ended on the way out, including where they left before the server had finished
 * answering. A session left open is a transcode still running on somebody's server for a film
 * nobody is watching.
 *
 * Thumbnails for the scrubber are asked for again every few seconds until they exist, since the
 * first time a film is asked about the server only starts making them.
 *
 * Two quick taps on either half of the picture move ten seconds that way, as YouTube does, and one
 * tap shows or hides the controls.
 *
 * Whoever runs the server is obeyed as on the web: stopped, the film stops and says why; paused, it
 * pauses and holds the reason over the picture; a message of theirs is held there too until it is
 * dismissed; and resumed, it plays on.
 *
 * @param mediaId - What to watch.
 * @param startSeconds - Where to begin.
 * @param onDone - Told they have stopped watching.
 * @param onEnded - Told the film has played to its end, so whoever opened it can decide what follows.
 * @param seasons - The programme's seasons, where this is an episode of one, to offer the others.
 * @param onChooseEpisode - Told which other episode somebody picked, or the next one, taken from the
 *   offer of it as this one ends.
 * @param following - The episode that plays after this one, where whoever opened it knows better than
 *   the order of the seasons, as it does while shuffling.
 * @param shuffle - Whether the episodes that follow are picked at random, and who to tell when
 *   shuffle is pressed in the controls, where somebody may choose what plays.
 * @param willCarryOn - Whether the next episode starts on its own when this one ends, rather than
 *   asking first, so the offer of it counts down only when it will.
 * @param kept - A copy this phone keeps, played straight from the file with nothing asked of the
 * server: named from what was kept, scrubbed with the thumbnails kept beside it, resumed from where
 * it was left on this phone, and remembered there until the server can be told.
 * @param watchParty - The watch party this phone holds. Where it is watching this, the film is kept
 * in step with the room — playing, pausing and moving go to the room rather than straight to the
 * player, and what the others did is said over the picture — and the party is opened from the
 * controls, to start one, see who is in it or leave. A copy kept on the phone is never in one, and
 * a profile the owner keeps from parties is offered none.
 */
const Watching = ({
  mediaId,
  startSeconds = 0,
  onDone,
  onEnded,
  seasons = NO_SEASONS,
  onChooseEpisode,
  following: givenFollowing,
  shuffle,
  willCarryOn = false,
  kept,
  watchParty,
  onLookAtPerson,
  onAlbum,
}: WatchingProps) => {
  const cache = useQueryClient();
  const watcher = useWatchingProfile();
  const watchingProfile = useQuery(profileQueries.watching()).data;
  const skipsIntros = watchingProfile?.skipsIntros === true;
  const mayJoinParties = watchingProfile?.mayJoinParties !== false;
  const screenTimeNote = useScreenTimeNote();
  const watcherNow = useRef(watcher);

  useEffect(() => {
    watcherNow.current = watcher;
  }, [watcher]);
  const [source, setSource] = useState<VideoSource | null>(null);
  const [seekTo, setSeekTo] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [sentAudio, setSentAudio] = useState<number | null>(null);
  const [stoppedBy, setStoppedBy] = useState<StoppedBy | null>(null);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const hasPlayed = useRef(false);
  const firstSeenAt = useRef<number | null>(null);
  const stopAtRef = useRef<(problem: PlaybackProblem, cause: string | null) => void>(() => {});
  const reconnectRef = useRef<() => void>(() => {});
  const stopWaiting = useRef<(() => void) | null>(null);
  const whereTheyGotTo = useRef<{ positionSeconds: number; durationSeconds: number } | null>(null);
  const knownLength = useRef(0);
  const picture = useRef<VideoViewRef | null>(null);
  const handingOver = useRef(false);
  const retiring = useRef<string[]>([]);
  const showing = useRef<string | null>(null);
  const playerNow = useRef<VideoPlayer | null>(null);
  const [isPoppedOut, setIsPoppedOut] = useState(false);
  const staysPaused = useRef(false);
  const [areControlsUp, setAreControlsUp] = useState(true);
  const [areControlsDrawn, setAreControlsDrawn] = useState(true);
  const [fade] = useState(() => new Animated.Value(1));
  const { howClose, pinching } = usePinchToFill();
  const room = useSafeAreaInsets();
  const [screen, setScreen] = useState({ width: 0, height: 0 });
  const [pictureSize, setPictureSize] = useState<ABox | null>(null);
  const [pictureArea, setPictureArea] = useState<PictureArea | null>(null);
  const [howBig] = useState(() => new Animated.Value(1));
  const [lastTouched, setLastTouched] = useState(0);
  const [panel, setPanel] = useState<APanel | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [session, setSession] = useState<StartedSession | null>(null);
  const [streamReading, setStreamReading] = useState<StreamReading>(NOTHING_READ);
  const isChoosing = panel !== null && panel !== "party";
  const isPartying = panel === "party";
  const [heard, setHeard] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const isKept = kept !== undefined;
  const mayFindSubtitles = useMayFindSubtitles() && !isKept;
  const { maxQuality: qualityLimit } = useQualityLimit();
  const frames = useQuery({
    queryKey: ["playback", "trickplay", mediaId],
    queryFn: () => fetchTrickplay(mediaId),
    staleTime: Infinity,
    enabled: !isKept,
    refetchInterval: (query) => (query.state.data === null ? ASK_FOR_FRAMES_AGAIN_EVERY : false),
  });
  const keptFrames = useQuery({
    queryKey: ["held", "trickplay", kept?.downloadId],
    queryFn: () => (kept === undefined ? null : trickplayForAFile(kept.downloadId)),
    staleTime: Infinity,
    enabled: isKept,
    networkMode: "always",
  });
  const [rate, setRate] = useState(1);
  const [subtitleOffset, setSubtitleOffset] = useState(0);
  const captions = useCaptionStyle();
  const [asking, setAsking] = useState<{
    from: number;
    audioStreamIndex?: number;
    requestedQuality?: QualityPreference;
    subtitleStreamIndex?: number | undefined;
    burnInSubtitleId?: string | undefined;
    converted?: Converted;
    startedBecause?: PlaybackStartReason;
  }>(() => ({
    from:
      kept === undefined
        ? startSeconds
        : (placeToCarryOnFrom(
            watchedOffline(watcher).find((one) => one.mediaId === mediaId),
            cache
              .getQueryData(viewingQueries.progress().queryKey)
              ?.find((one) => one.mediaId === mediaId),
          ) ?? startSeconds),
    requestedQuality: kept === undefined ? readQualityPreference() : "original",
  }));
  const [askingFor, setAskingFor] = useState(mediaId);
  const [reading, setReading] = useState(SUBTITLES_OFF);

  if (askingFor !== mediaId) {
    setAskingFor(mediaId);
    setAsking((asked) =>
      asked.requestedQuality === undefined
        ? { from: startSeconds, startedBecause: "opened" }
        : {
            from: startSeconds,
            requestedQuality: asked.requestedQuality,
            startedBecause: "opened",
          },
    );
    setStoppedBy(null);
    setIsReconnecting(false);
    setPanel(null);
    setSession(null);
    setSessionId(null);
    setStreamReading(NOTHING_READ);
    setSubtitleOffset(0);
    setReading(SUBTITLES_OFF);
  }

  useEffect(() => {
    stopWaiting.current?.();
    stopWaiting.current = null;
    hasPlayed.current = false;
    firstSeenAt.current = null;
  }, [mediaId]);

  const clientId = platformInUse().thisClientId();
  const title = useQuery({ ...libraryQueries.detail(mediaId), enabled: !isKept });
  const listed = title.data ?? null;
  const shape = useMemo(() => shownShapeOf(listed, pictureSize), [listed, pictureSize]);
  const fitted = fittedTo(screen, shape, pictureArea);
  const drawn = useMemo(() => pictureIn(shape, pictureArea), [shape, pictureArea]);

  useEffect(() => {
    knownLength.current = title.data?.durationSeconds ?? 0;
  }, [title.data?.durationSeconds]);
  const called =
    kept !== undefined
      ? namePlaying({ title: kept.title, seriesTitle: kept.seriesTitle })
      : title.data === undefined || title.data === null
        ? null
        : namePlaying({ ...title.data.metadata, title: title.data.title, year: title.data.year });
  const named = useRef<string | undefined>(undefined);

  useEffect(() => {
    named.current = called?.name;
  }, [called?.name]);
  const tracks = useQuery({
    queryKey: ["subtitles", mediaId],
    queryFn: () => fetchSubtitleTracks(mediaId),
    enabled: !isKept,
  });
  const marked = useQuery({
    queryKey: ["segments", mediaId],
    queryFn: () => fetchSegments(mediaId),
    enabled: !isKept,
  });
  const chaptered = useQuery({ ...playbackQueries.chapters(mediaId), enabled: !isKept });
  const foundOnScreen = useOnScreen(mediaId, !isKept && onLookAtPerson !== undefined);
  const onScreen =
    foundOnScreen === null || onLookAtPerson === undefined || onAlbum === undefined
      ? undefined
      : { onScreen: foundOnScreen, onLookAtPerson, onAlbum };
  const markedNow = useRef(NO_SEGMENTS);

  useEffect(() => {
    markedNow.current = marked.data ?? NO_SEGMENTS;
  }, [marked.data]);

  const keepsAbove = useSavedPlaceToKeep(mediaId, startSeconds);
  const reporter = useMemo(
    () => createProgressReporter(mediaId, keepsAbove),
    [mediaId, keepsAbove],
  );
  const carriedOver = useRef<string | null>(null);

  useEffect(() => {
    if (carriedOver.current === mediaId || tracks.data === undefined) {
      return;
    }

    carriedOver.current = mediaId;

    const remembered = readSubtitleLanguage();

    if (remembered === null || remembered === SUBTITLES_OFF) {
      return;
    }

    const continuing = trackForLanguage(tracks.data, remembered);

    if (continuing !== null) {
      setReading(continuing.id);
    }
  }, [tracks.data, mediaId]);
  const beingRead = (tracks.data ?? []).find((track) => track.id === reading) ?? null;
  const cues = useSubtitleCues(
    mediaId,
    isKept || beingRead?.delivery === "burnIn" || asking.burnInSubtitleId !== undefined
      ? null
      : beingRead,
  );

  useEffect(() => {
    if (kept === undefined) {
      return undefined;
    }

    setSeekTo(asking.from);
    setSource({
      uri: sourceForAFile(kept.downloadId),
      metadata: {
        ...(named.current === undefined ? {} : { title: named.current }),
        ...(kept.hasPoster ? { artwork: posterForAFile(kept.downloadId) } : {}),
      },
    });

    return undefined;
  }, [kept, asking]);

  useEffect(() => {
    if (isKept) {
      return undefined;
    }

    let started: string | null = null;
    let leftAlready = false;
    const letGo = holdWatching(clientId);
    const isHandedOver = handingOver.current;

    handingOver.current = false;

    if (!isHandedOver) {
      setSource(null);
    }

    const rememberedAudio = asking.audioStreamIndex === undefined ? readAudioLanguage() : null;

    void soundtrackToAsk(cache, mediaId, rememberedAudio)
      .then((remembered) => {
        const audioStreamIndex = asking.audioStreamIndex ?? remembered.audioStreamIndex;
        const { audioLanguage } = remembered;
        const readied =
          asking.converted === undefined && asking.burnInSubtitleId === undefined
            ? theReadiedEpisode().take({
                mediaId,
                startSeconds: Math.floor(asking.from),
                audioStreamIndex,
                audioLanguage,
                subtitleStreamIndex: asking.subtitleStreamIndex,
                quality: asking.requestedQuality,
              })
            : null;

        if (readied !== null) {
          void beginReadiedSession(readied.sessionId, clientId);

          return { kind: "started" as const, session: readied };
        }

        return startPlaybackSession(
          mediaId,
          thePhonesProfile(),
          clientId,
          Math.floor(asking.from),
          audioStreamIndex,
          asking.requestedQuality,
          asking.subtitleStreamIndex,
          asking.converted,
          asking.burnInSubtitleId,
          undefined,
          undefined,
          undefined,
          asking.startedBecause ?? "opened",
          [],
          audioLanguage,
        );
      })
      .then((outcome) => {
        if (outcome.kind === "failed") {
          if (leftAlready || isHandedOver) {
            return;
          }

          if (outcome.problem === "unreachable") {
            reconnectRef.current();

            return;
          }

          stopAtRef.current(outcome.problem, outcome.reason);

          return;
        }

        started = outcome.session.sessionId;
        setSession(outcome.session);
        setSentAudio(outcome.session.plan.audio.streamIndex);

        if (leftAlready) {
          void stopPlaybackSession(started, clientId);

          return;
        }

        const uri = onThisServer(
          outcome.session.delivery.kind === "direct"
            ? outcome.session.delivery.url
            : outcome.session.delivery.manifestUrl,
        );
        const wasStarted = started;

        void theCookiesThisPhoneHolds(uri).then((cookie) => {
          if (leftAlready) {
            return;
          }

          if (isHandedOver && playerNow.current !== null) {
            staysPaused.current = !playerNow.current.playing;
          }

          setSeekTo(isHandedOver ? (playerNow.current?.currentTime ?? asking.from) : asking.from);
          setSessionId(wasStarted);
          showing.current = wasStarted;
          const artwork = onThisServer(artworkUrl(mediaId, "poster", { size: "medium" }));
          const told = {
            uri,
            metadata: named.current === undefined ? { artwork } : { title: named.current, artwork },
          };

          setSource(cookie === null ? told : { ...told, headers: { Cookie: cookie } });
        });
      });

    return () => {
      leftAlready = true;

      if (started !== null && handingOver.current) {
        retiring.current.push(started);
      } else if (started !== null) {
        void stopPlaybackSession(started, clientId);
      }

      letGo();
    };
  }, [mediaId, asking, clientId, isKept, cache]);

  useEffect(
    () => () => {
      for (const gone of retiring.current.splice(0)) {
        void stopPlaybackSession(gone, clientId);
      }
    },
    [clientId],
  );

  const player = useVideoPlayer(source, (ready) => {
    ready.timeUpdateEventInterval = HOW_OFTEN_IT_SAYS_WHERE_IT_IS;
    ready.showNowPlayingNotification = true;
    ready.staysActiveInBackground = true;
  });

  useEffect(() => {
    playerNow.current = player;
  }, [player]);

  const status = useEvent(player, "statusChange", { status: player.status });
  const refusedSession = useRef<string | null>(null);
  const tryingNext = useRef({ session, converted: asking.converted, isKept });

  useEffect(() => {
    tryingNext.current = { session, converted: asking.converted, isKept };
  });

  const stopAt = useCallback(
    (problem: PlaybackProblem, cause: string | null) => {
      player.pause();
      stopWaiting.current?.();
      stopWaiting.current = null;
      setIsReconnecting(false);
      setStoppedBy({ problem, cause });
      reportWhatStopped({
        problem,
        cause,
        title: named.current ?? mediaId,
        positionSeconds: player.currentTime,
        how: session?.mode ?? null,
        sessionId: session?.sessionId ?? null,
        mediaId,
        clientId,
      });
    },
    [player, session, mediaId, clientId],
  );

  const reconnect = useCallback(() => {
    if (stopWaiting.current !== null) {
      return;
    }

    const resumeAt = Math.floor(player.currentTime);

    setIsReconnecting(true);
    stopWaiting.current = waitForTheServer({
      onBack: () => {
        stopWaiting.current = null;
        refusedSession.current = null;
        setIsReconnecting(false);
        setAsking((asked) => ({
          ...asked,
          from: Math.max(resumeAt, asked.from),
          startedBecause: "reconnected",
        }));
      },
      onGaveUp: () => {
        stopWaiting.current = null;
        stopAtRef.current("unreachable", null);
      },
    });
  }, [player]);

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

  useEventListener(player, "timeUpdate", ({ currentTime }) => {
    firstSeenAt.current ??= currentTime;

    if (Math.abs(currentTime - firstSeenAt.current) > HAS_PLAYED_SECONDS) {
      hasPlayed.current = true;
    }
  });

  useEventListener(player, "statusChange", ({ status: now, error }) => {
    const { session: playing, converted: already, isKept: isHeld } = tryingNext.current;

    if (now !== "error") {
      return;
    }

    if (isHeld) {
      stopAt("downloadMissing", error?.message ?? null);

      return;
    }

    if (playing === null) {
      return;
    }

    const refused = `${playing.sessionId} ${already ?? "copied"}`;

    if (refusedSession.current === refused) {
      return;
    }

    refusedSession.current = refused;

    const at = player.currentTime;

    void isTheServerUp().then((isUp) => {
      if (!isUp) {
        reconnect();

        return;
      }

      const next = whatToConvertNext({ plan: playing.plan, converted: already, fault: null });

      if (next !== null) {
        setAsking((asked) => ({
          ...asked,
          converted: next,
          from: at,
          startedBecause: "converting",
        }));

        return;
      }

      stopAt(hasPlayed.current ? "damaged" : "unsupported", error?.message ?? null);
    });
  });
  const wait = useTheWait(source === null || status.status === "loading");
  const partyPlayback = usePartyPlayback(watchParty, mediaId);
  const party = isKept || partyPlayback === null ? undefined : partyPlayback;
  const playerOf = useCallback(() => roomPlayerOfExpo(player), [player]);
  const inStep = useFollowTheRoom({
    party,
    playerOf,
    isSessionPlaying: source !== null && status.status === "readyToPlay",
    onSaid: setHeard,
    onCannotStart: NEVER_REFUSES,
  });
  const household = useAskableAlong((watchParty?.party ?? null) !== null);

  useEventListener(player, "sourceLoad", () => {
    inStep.rememberWhere(seekTo);

    if (seekTo > 0) {
      player.seekBy(seekTo - player.currentTime);
    }

    if (party === undefined && !staysPaused.current) {
      player.play();
    }

    staysPaused.current = false;

    const stillShown = retiring.current.filter((one) => one === showing.current);

    for (const gone of retiring.current.filter((one) => one !== showing.current)) {
      void stopPlaybackSession(gone, clientId);
    }

    retiring.current = stillShown;
  });

  useEffect(() => {
    if (heard === null) {
      return;
    }

    const gone = setTimeout(() => {
      setHeard(null);
    }, SAID_FOR);

    return () => {
      clearTimeout(gone);
    };
  }, [heard]);

  const following = useMemo(() => {
    const all = seasons.flatMap((season) => season.episodes);
    const playing = all.find((episode) => episode.id === mediaId);

    return playing === undefined || onChooseEpisode === undefined
      ? null
      : givenFollowing === undefined
        ? nextEpisode(all, playing)
        : givenFollowing;
  }, [seasons, mediaId, onChooseEpisode, givenFollowing]);

  const followsGapless =
    session?.playsEpisodesGapless === true &&
    willCarryOn &&
    following !== null &&
    party === undefined &&
    !isKept;

  useEventListener(player, "timeUpdate", ({ currentTime }) => {
    if (!followsGapless) {
      return;
    }

    const readied = theReadiedEpisode();

    if (!isTimeToReadyAhead(currentTime, player.duration)) {
      if (readied.isReadyingFor(following.id) && !hasReachedTheEnd(currentTime, player.duration)) {
        readied.drop();
      }

      return;
    }

    if (readied.isReadyingFor(following.id)) {
      return;
    }

    const next = following.id;
    const quality = asking.requestedQuality;
    const rememberedAudio = readAudioLanguage();

    readied.readyAhead(next, async () => {
      const { audioStreamIndex, audioLanguage } = await soundtrackToAsk(
        cache,
        next,
        rememberedAudio,
      );

      return {
        choices: {
          mediaId: next,
          startSeconds: 0,
          audioStreamIndex,
          audioLanguage,
          subtitleStreamIndex: undefined,
          quality,
        },
        outcome: await startPlaybackSession(
          next,
          thePhonesProfile(),
          clientId,
          0,
          audioStreamIndex,
          quality,
          undefined,
          undefined,
          undefined,
          false,
          true,
          false,
          "next",
          [],
          audioLanguage,
        ),
      };
    });
  });

  useEffect(
    () => () => {
      theReadiedEpisode().drop();
    },
    [],
  );

  const seekedToTheEnd = useRef(false);
  const [isHeldAtTheEnd, setIsHeldAtTheEnd] = useState(false);

  useEffect(() => {
    seekedToTheEnd.current = false;
    setIsHeldAtTheEnd(false);
  }, [mediaId]);

  const moveTo = useCallback(
    (seconds: number) => {
      seekedToTheEnd.current = following !== null && hasReachedTheEnd(seconds, player.duration);

      if (isHeldAtTheEnd && !seekedToTheEnd.current) {
        setIsHeldAtTheEnd(false);

        if (party === undefined) {
          player.play();
        }
      }

      if (party !== undefined) {
        party.onCommand({ kind: "seek", atSeconds: Math.max(0, seconds) });

        return;
      }

      player.seekBy(seconds - player.currentTime);
    },
    [party, player, following, isHeldAtTheEnd],
  );

  const moving = useEvent(player, "playingChange", { isPlaying: player.playing });
  const loaded = useEvent(player, "sourceLoad");
  const casting = useEvent(player, "isExternalPlaybackActiveChange", {
    isExternalPlaybackActive: player.isExternalPlaybackActive,
  });
  const toBurnIn =
    (casting.isExternalPlaybackActive === true || isPoppedOut) &&
    !isKept &&
    beingRead?.delivery === "text"
      ? beingRead.id
      : undefined;

  useEffect(() => {
    if (toBurnIn === asking.burnInSubtitleId) {
      return;
    }

    if (source === null) {
      setAsking((asked) => ({ ...asked, burnInSubtitleId: toBurnIn, startedBecause: "subtitles" }));

      return;
    }

    staysPaused.current = !player.playing;
    handingOver.current = true;
    setAsking((asked) => ({
      ...asked,
      burnInSubtitleId: toBurnIn,
      from: player.currentTime,
      startedBecause: "subtitles",
    }));
  }, [toBurnIn, asking.burnInSubtitleId, player, source]);

  useEventListener(player, "playToEnd", () => {
    if (source === null || !(player.duration > 0)) {
      return;
    }

    if (seekedToTheEnd.current) {
      whereTheyGotTo.current = {
        positionSeconds: player.currentTime,
        durationSeconds: lengthOf(knownLength.current, player.duration),
      };
      setIsHeldAtTheEnd(true);

      return;
    }

    onEnded?.();
  });

  const keepThemUp = useCallback(() => {
    setAreControlsUp(true);
    setLastTouched(Date.now());
  }, []);

  const toggleTheControls = useCallback(() => {
    setAreControlsUp((up) => !up);
  }, []);

  const leapBy = useCallback(
    (by: number) => {
      moveTo(player.currentTime + by);
    },
    [moveTo, player],
  );

  const playOrPause = useCallback(() => {
    keepThemUp();

    if (party !== undefined) {
      party.onCommand({
        kind: party.isPlaying ? "pause" : "play",
        atSeconds: player.currentTime,
      });

      return;
    }

    if (moving.isPlaying) {
      player.pause();
    } else {
      player.play();
    }
  }, [keepThemUp, party, player, moving.isPlaying]);

  const chromecast = useChromecast({
    mediaId,
    title: called?.name ?? "",
    artwork: isKept ? null : onThisServer(artworkUrl(mediaId, "poster", { size: "medium" })),
    clientId,
    audioStreamIndex: asking.audioStreamIndex,
    quality: asking.requestedQuality,
    burnInSubtitleId: beingRead?.delivery === "text" ? beingRead.id : undefined,
    isKept,
    startsAt: () => player.currentTime,
    onTaken: () => {
      player.pause();
    },
    onGivenBack: (atSeconds) => {
      moveTo(atSeconds);
      player.play();
    },
    onRefused: () => {
      Alert.alert(t("screens.videoPlayer.thatDeviceWouldNotTakeThis"));
    },
  });

  const castAt = useRef<number | null>(null);

  useLayoutEffect(() => {
    castAt.current = chromecast.isCasting ? chromecast.at : null;
  });

  const { tapped, leap } = useTapsOnThePicture(screen.width, toggleTheControls, leapBy);

  const readInstead = useCallback(
    (trackId: string, among: readonly SubtitleTrack[] = tracks.data ?? []) => {
      const wanted = among.find((track) => track.id === trackId) ?? null;

      setReading(trackId);

      if (trackId === SUBTITLES_OFF) {
        saveSubtitleLanguage(SUBTITLES_OFF);
      } else if (wanted?.language !== undefined && wanted.language !== null) {
        saveSubtitleLanguage(wanted.language);
      }

      const burning = wanted?.delivery === "burnIn" ? (wanted.streamIndex ?? undefined) : undefined;

      if (burning === asking.subtitleStreamIndex) {
        return;
      }

      setAsking((asked) => ({
        ...asked,
        subtitleStreamIndex: burning,
        from: player.currentTime,
        startedBecause: "subtitles",
      }));
    },
    [tracks.data, asking.subtitleStreamIndex, player],
  );

  const askAgain = useCallback(
    (changed: { audioStreamIndex?: number; requestedQuality?: QualityPreference }) => {
      setPanel(null);
      setAsking((asked) => ({
        ...asked,
        ...changed,
        from: player.currentTime,
        startedBecause: changed.audioStreamIndex === undefined ? "quality" : "audio",
      }));
    },
    [player],
  );

  useEffect(() => {
    if (sessionId === null) {
      return;
    }

    const beat = setInterval(() => {
      void heartbeatPlaybackSession(sessionId, player.playing, clientId).then((answer) => {
        if (answer === "gone") {
          reconnectRef.current();
        }
      });
    }, SAY_IT_IS_ALIVE_EVERY);
    const report = setInterval(() => {
      void sendPresenceHeartbeat(
        clientId,
        player.playing,
        castAt.current === null ? presenceHealthOfExpo(player, knownLength.current) : undefined,
      );
    }, REPORT_PRESENCE_EVERY);

    return () => {
      clearInterval(beat);
      clearInterval(report);
    };
  }, [sessionId, clientId, player]);

  useEffect(() => turnThisPhoneSideways(), []);

  useEffect(() => {
    spatialiseEvenStereo(player);
  }, [player, loaded]);

  const zoom = howBigToDrawIt(howClose, screen, drawn);

  useEffect(() => {
    Animated.timing(howBig, {
      toValue: zoom,
      duration: ZOOMING,
      useNativeDriver: true,
    }).start();
  }, [zoom, howBig]);

  const streamed = session?.delivery.kind === "hls" ? session.sessionId : null;

  useEffect(() => {
    setPictureArea(null);

    if (streamed === null) {
      return undefined;
    }

    let asked = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let isOver = false;

    const ask = () => {
      asked += 1;
      void readPictureArea(streamed).then((area) => {
        if (isOver) {
          return;
        }

        if (area !== null) {
          setPictureArea(area);

          return;
        }

        if (asked < PICTURE_AREA_ASKS) {
          timer = setTimeout(ask, PICTURE_AREA_EVERY);
        }
      });
    };

    ask();

    return () => {
      isOver = true;

      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [streamed]);

  useEffect(() => {
    const measure = () => {
      const size = player.videoTrack?.size ?? null;

      setPictureSize(size === null || size.width <= 0 || size.height <= 0 ? null : size);
    };
    const changing = player.addListener("videoTrackChange", measure);
    const loading = player.addListener("sourceLoad", measure);

    measure();

    return () => {
      changing.remove();
      loading.remove();
    };
  }, [player]);

  useEffect(() => {
    if (areControlsUp) {
      setAreControlsDrawn(true);
    }

    Animated.timing(fade, {
      toValue: areControlsUp ? 1 : 0,
      duration: areControlsUp ? FADING_IN : FADING_OUT,
      useNativeDriver: true,
    }).start();

    if (areControlsUp) {
      return;
    }

    const gone = setTimeout(() => {
      setAreControlsDrawn(false);
    }, FADING_OUT);

    return () => {
      clearTimeout(gone);
    };
  }, [areControlsUp, fade]);

  useEffect(() => {
    if (!areControlsUp || !moving.isPlaying || isChoosing || isPartying) {
      return;
    }

    const going = setTimeout(() => {
      setAreControlsUp(false);
    }, LEAVE_THEM_UP_FOR);

    return () => {
      clearTimeout(going);
    };
  }, [areControlsUp, moving.isPlaying, isChoosing, isPartying, lastTouched]);

  useEffect(() => {
    if (sessionId === null && !isKept) {
      return;
    }

    whereTheyGotTo.current = null;

    const look = () => {
      if (player.duration > 0) {
        whereTheyGotTo.current = {
          positionSeconds: castAt.current ?? player.currentTime,
          durationSeconds: lengthOf(knownLength.current, player.duration),
        };
      }
    };

    const looking = setInterval(look, LOOK_EVERY);

    const bookmark = (isLeaving: boolean, isShownAfter: boolean) => {
      const seen = whereTheyGotTo.current;

      if (seen !== null && isKept) {
        rememberWatchedOffline(
          mediaId,
          seen.positionSeconds,
          seen.durationSeconds,
          watcherNow.current,
        );

        return;
      }

      if (seen !== null) {
        void reporter
          .report({ ...seen, segments: markedNow.current }, { isLeaving })
          .then(async () => {
            if (isShownAfter) {
              await cache.invalidateQueries({ queryKey: viewingQueries.progress().queryKey });
            }
          });
      }
    };

    const saving = setInterval(() => {
      bookmark(false, false);
    }, REPORT_EVERY_MILLISECONDS);
    const pausing = player.addListener("playingChange", ({ isPlaying }) => {
      if (!isPlaying) {
        look();
        bookmark(false, true);
      }
    });

    return () => {
      clearInterval(looking);
      clearInterval(saving);
      pausing.remove();
      bookmark(true, true);
    };
  }, [sessionId, mediaId, player, isKept, reporter, cache]);

  useEffect(() => {
    setThePace(player, rate);
  }, [player, rate]);

  useEffect(
    () =>
      onPresenceEvent((event) => {
        if (event.kind === "stopped") {
          player.pause();
          Alert.alert(t("phone.watching.playbackWasStopped"), event.reason);
          onDone();

          return;
        }

        if (event.kind === "paused") {
          player.pause();
          setNotice(event.reason);

          return;
        }

        if (event.kind === "message") {
          setNotice(event.text);

          return;
        }

        if (event.kind === "resumed") {
          setNotice(null);
          player.play();
        }
      }),
    [player, onDone],
  );

  useEffect(() => {
    if (panel !== "stats") {
      return undefined;
    }

    const read = () => {
      const track = player.videoTrack;

      setStreamReading({
        positionSeconds: player.currentTime,
        bufferedSeconds: player.bufferedPosition,
        width: track?.size.width ?? null,
        height: track?.size.height ?? null,
        mimeType: track?.mimeType ?? null,
        bitrate: track?.bitrate ?? track?.averageBitrate ?? null,
        frameRate: track?.frameRate ?? null,
        range: track?.videoRange ?? null,
      });
    };

    read();
    const again = setInterval(read, READ_THE_STATS_EVERY);

    return () => {
      clearInterval(again);
    };
  }, [panel, player]);

  const settings = useMemo(
    () =>
      theChoicesOn({
        streams: isKept ? [] : (title.data?.audioStreams ?? []),
        subtitles: isKept ? [] : (tracks.data ?? []),
        chosenSubtitle: reading,
        onSubtitle: readInstead,
        media: isKept ? null : (title.data ?? null),
        profile: thePhonesProfile(),
        chosenAudio: asking.audioStreamIndex ?? sentAudio,
        chosenQuality: asking.requestedQuality ?? "auto",
        qualityLimit,
        onAudio: (audioStreamIndex) => {
          const heard = title.data?.audioStreams.find(
            (stream) => stream.index === audioStreamIndex,
          );

          if (heard?.language !== undefined && heard.language !== null) {
            saveAudioLanguage(heard.language);
          }

          askAgain({ audioStreamIndex });
        },
        onQuality: (requestedQuality) => {
          saveQualityPreference(requestedQuality);
          askAgain({ requestedQuality });
        },
        captionStyle: captions.style,
        onCaptionStyle: captions.change,
      }),
    [
      isKept,
      title.data,
      tracks.data,
      reading,
      readInstead,
      asking.audioStreamIndex,
      sentAudio,
      asking.requestedQuality,
      qualityLimit,
      askAgain,
      captions.style,
      captions.change,
    ],
  );

  const stopChoosing = useCallback(() => {
    setPanel(null);
    keepThemUp();
  }, [keepThemUp]);

  const [panelsSeen, setPanelsSeen] = useState<{ now: APanel | null; before: APanel | null }>({
    now: panel,
    before: null,
  });

  if (panelsSeen.now !== panel) {
    setPanelsSeen({ now: panel, before: panelsSeen.now });
  }

  const backToSettings = useCallback(() => {
    setPanel("settings");
  }, []);

  const backToSubtitles = useCallback(() => {
    setPanel("subtitles");
  }, []);

  const findSubtitles = useCallback(() => {
    setPanel("findSubtitles");
  }, []);

  useBackCloses(
    panel !== null,
    panel === "findSubtitles"
      ? backToSubtitles
      : SETTINGS_WITHIN.has(panel)
        ? backToSettings
        : stopChoosing,
  );

  const chosenQuality = asking.requestedQuality ?? "auto";
  const qualityLabel =
    chosenQuality === "auto"
      ? t("common.auto")
      : chosenQuality === "original"
        ? title.data === undefined || title.data === null
          ? t("common.original")
          : originalLabel(title.data)
        : (QUALITY_STEPS.find((step) => step.id === chosenQuality)?.label ?? chosenQuality);

  const cardRun = {
    isAlreadyUp: CARD_PANELS.has(panelsSeen.before) && CARD_PANELS.has(panel),
    goesBackToACard: SETTINGS_WITHIN.has(panel),
  };

  return (
    <CARD_RUN.Provider value={cardRun}>
      <View
        style={[styles.picture, styles.cropped]}
        onLayout={({ nativeEvent }) => {
          setScreen(nativeEvent.layout);
        }}
        {...pinching.panHandlers}
      >
        <Animated.View style={[styles.picture, { transform: [{ scale: howBig }] }]}>
          <VideoView
            allowsVideoFrameAnalysis={false}
            ref={picture}
            style={fitted === null ? styles.picture : [styles.placed, fitted]}
            player={player}
            allowsPictureInPicture
            startsPictureInPictureAutomatically
            onPictureInPictureStart={() => {
              setIsPoppedOut(true);
            }}
            onPictureInPictureStop={() => {
              setIsPoppedOut(false);
            }}
            nativeControls={false}
            contentFit={fitted === null ? "contain" : "cover"}
          />
        </Animated.View>

        <Button
          tone="bare"
          fills
          label={areControlsUp ? t("common.hideTheControls") : t("common.showTheControls")}
          onPress={isLocked ? toggleTheControls : tapped}
        />

        {notice === null ? null : (
          <TheNotice
            says={notice}
            onDismiss={() => {
              setNotice(null);
            }}
          />
        )}

        {notice !== null || (heard ?? watchParty?.notice ?? null) === null ? null : (
          <TheNotice
            says={heard ?? watchParty?.notice ?? ""}
            onDismiss={() => {
              setHeard(null);
              watchParty?.forgetNotice();
            }}
          />
        )}

        <TheMovingParts
          player={player}
          segments={marked.data ?? NO_SEGMENTS}
          cues={cues}
          subtitleOffset={subtitleOffset}
          captionStyle={captions.style}
          frame={fitted === null ? null : zoomedBy(fitted, screen, zoom)}
          screen={screen}
          areControlsDrawn={areControlsDrawn && !isLocked && panel === null}
          castAt={chromecast.at}
          intros={{ mediaId, opensAt: seekTo, isOn: skipsIntros, party }}
          onMoveTo={(seconds) => {
            keepThemUp();

            if (chromecast.isCasting) {
              chromecast.seekTo(seconds);

              return;
            }

            moveTo(seconds);
          }}
          next={
            following === null || onChooseEpisode === undefined || panel !== null
              ? null
              : {
                  isCounting: willCarryOn && !isHeldAtTheEnd,
                  isHeldAtTheEnd,
                  runsFor: lengthOf(title.data?.durationSeconds ?? 0, player.duration),
                  onPlay: () => {
                    if (player.duration > 0) {
                      whereTheyGotTo.current = {
                        positionSeconds: lengthOf(knownLength.current, player.duration),
                        durationSeconds: lengthOf(knownLength.current, player.duration),
                      };
                    }

                    onChooseEpisode(following.id);
                  },
                }
          }
          controls={{
            fade,
            title: called?.name ?? "",
            year: called?.year ?? null,
            rating:
              typeof title.data?.metadata.certification === "string" &&
              title.data.metadata.certification !== "" &&
              typeof title.data.metadata.certificationRegion === "string"
                ? {
                    certification: title.data.metadata.certification,
                    region: title.data.metadata.certificationRegion,
                  }
                : null,
            isPlaying: chromecast.isCasting ? chromecast.isPlaying : moving.isPlaying,
            wait,
            trickplay: (isKept ? keptFrames.data : frames.data) ?? null,
            chapters: chaptered.data ?? NO_CHAPTERS,
            onPlayPause: chromecast.isCasting
              ? () => {
                  keepThemUp();
                  chromecast.playOrPause();
                }
              : playOrPause,
            onSkip: (by) => {
              keepThemUp();

              if (chromecast.isCasting) {
                chromecast.seekTo((chromecast.at ?? 0) + by);

                return;
              }

              moveTo(player.currentTime + by);
            },
            ...(chromecast.isOffered ? { onCast: chromecast.choose } : {}),
            castingTo: chromecast.deviceName,
            screenTimeNote,
            onTouched: keepThemUp,
            onClose: onDone,
            onLock: () => {
              setIsLocked(true);
              setAreControlsUp(false);
            },
            onPictureInPicture: () => {
              void picture.current?.startPictureInPicture().catch(() => undefined);
            },
            onSettings: () => {
              setPanel("settings");
            },
            onStats: () => {
              setPanel("stats");
            },
            ...(shuffle === undefined || onChooseEpisode === undefined ? {} : { shuffle }),
            onScreen,
            onOnScreen:
              onScreen === undefined
                ? undefined
                : () => {
                    setPanel("onScreen");
                  },
            onEpisodes:
              onChooseEpisode === undefined || seasons.length === 0
                ? undefined
                : () => {
                    setPanel("episodes");
                  },
            onNext:
              following === null || onChooseEpisode === undefined
                ? undefined
                : () => {
                    if (player.duration > 0) {
                      whereTheyGotTo.current = {
                        positionSeconds: player.currentTime,
                        durationSeconds: lengthOf(knownLength.current, player.duration),
                      };
                    }

                    onChooseEpisode(following.id);
                  },
            onParty:
              isKept || watchParty === undefined || !mayJoinParties
                ? undefined
                : () => {
                    setPanel("party");
                  },
          }}
        />

        {wait.isShown && !areControlsDrawn && panel === null ? (
          <View style={styles.waiting} pointerEvents="none">
            <ASpinner
              colour="#ffffff"
              size={PLAYER_LOOK.middle}
              isFinishing={wait.isFinishing}
              onFilled={wait.onFilled}
            />
          </View>
        ) : null}

        {isLocked && areControlsDrawn ? (
          <TheUnlock
            onUnlock={() => {
              setIsLocked(false);
              keepThemUp();
            }}
          />
        ) : null}

        {leap === null ? null : <TheLeap leap={leap} />}

        {panel === "episodes" && onChooseEpisode !== undefined ? (
          <TheEpisodes
            seasons={seasons}
            playing={mediaId}
            onChoose={(id) => {
              setPanel(null);

              if (id !== mediaId) {
                onChooseEpisode(id);
              }
            }}
            onClose={stopChoosing}
          />
        ) : null}

        {panel === "onScreen" && onScreen !== undefined ? (
          <TheOnScreen
            {...onScreen}
            player={player}
            castAt={chromecast.at}
            onClose={stopChoosing}
          />
        ) : null}

        {panel === "audio" || panel === "subtitles" ? (
          <TheAudioAndSubtitles
            only={panel}
            audio={settings.audio}
            subtitles={settings.subtitles}
            timing={
              reading === SUBTITLES_OFF
                ? null
                : { offset: subtitleOffset, onChange: setSubtitleOffset }
            }
            onClose={backToSettings}
            {...(mayFindSubtitles && panel === "subtitles" ? { onFind: findSubtitles } : {})}
          />
        ) : null}

        {panel === "findSubtitles" ? (
          <TheSubtitleSearch
            mediaId={mediaId}
            tracks={tracks.data ?? null}
            onFound={(found, fresh) => {
              void cache.cancelQueries({ queryKey: ["subtitles", mediaId] });
              cache.setQueryData(["subtitles", mediaId], found);

              if (fresh !== null) {
                readInstead(fresh.id, found);
              }

              stopChoosing();
            }}
            onClose={backToSubtitles}
          />
        ) : null}

        {panel === "style" ? (
          <TheChoices sets={settings.captions} onClose={backToSettings} isACard />
        ) : null}

        {panel === "settings" ? (
          <TheSettings
            settings={[
              ...(settings.quality === null
                ? []
                : [
                    {
                      icon: SlidersHorizontal,
                      label: t("common.quality"),
                      value: qualityLabel,
                      onPress: () => {
                        setPanel("quality");
                      },
                    },
                  ]),
              {
                icon: Gauge,
                label: t("screens.videoPlayer.playerControls.playbackSpeed"),
                value: describePlaybackRate(rate),
                onPress: () => {
                  setPanel("speed");
                },
              },
              ...(settings.audio === null
                ? []
                : [
                    {
                      icon: AudioLines,
                      label: t("common.audio"),
                      value:
                        settings.audio.choices.find(
                          (choice) => choice.id === settings.audio?.chosen,
                        )?.label ?? "",
                      onPress: () => {
                        setPanel("audio");
                      },
                    },
                  ]),
              ...(settings.subtitles === null && !mayFindSubtitles
                ? []
                : [
                    {
                      icon: MessageSquareLines,
                      label: t("common.subtitles"),
                      value:
                        settings.subtitles?.choices.find(
                          (choice) => choice.id === settings.subtitles?.chosen,
                        )?.label ?? t("common.off"),
                      onPress: () => {
                        setPanel("subtitles");
                      },
                    },
                  ]),
              ...(settings.captions.length === 0
                ? []
                : [
                    {
                      icon: Captions,
                      label: t("common.captionSettings"),
                      onPress: () => {
                        setPanel("style");
                      },
                    },
                  ]),
            ]}
            onClose={stopChoosing}
          />
        ) : null}

        {panel === "speed" ? (
          <TheSpeed rate={rate} onRate={setRate} onClose={backToSettings} />
        ) : null}

        {panel === "quality" && settings.quality !== null ? (
          <APlayerPanel
            label={t("phone.watching.closeTheQuality")}
            onClose={backToSettings}
            isACard
          >
            <APlayerList set={settings.quality} />
          </APlayerPanel>
        ) : null}

        {panel === "stats" ? (
          <TheStats
            groups={describeStreamStats({
              title: called?.name ?? "",
              mediaId,
              detail: isKept ? null : (title.data ?? null),
              session,
              sessionStartSeconds: asking.from,
              quality: chosenQuality,
              reading: streamReading,
            })}
            onClose={stopChoosing}
          />
        ) : null}

        {watchParty !== undefined &&
        !isKept &&
        (isPartying || watchParty.passwordWanted !== null) ? (
          <APartyPanel
            kind="watch"
            watchParty={watchParty}
            mediaId={mediaId}
            isPlaying={moving.isPlaying}
            people={household}
            onClose={() => {
              if (watchParty.passwordWanted !== null) {
                watchParty.stopAsking();
              }

              setPanel(null);
              keepThemUp();
            }}
          />
        ) : null}

        {isReconnecting && stoppedBy === null ? (
          <View
            style={[styles.reconnecting, { top: Math.max(room.top, 16) + 8 }]}
            pointerEvents="none"
            accessibilityLiveRegion="polite"
          >
            <View style={styles.reconnectingPill}>
              <Words size="small" colour="#ffffff" isStrong>
                {t("client.playback.playbackProblems.reconnecting")}
              </Words>
            </View>
          </View>
        ) : null}

        {stoppedBy === null ? null : (
          <ThePlaybackProblem
            problem={describePlaybackProblem(stoppedBy.problem)}
            details={describeProblemDetails({
              problem: stoppedBy.problem,
              cause: stoppedBy.cause,
              title: called?.name ?? mediaId,
              positionSeconds: player.currentTime,
              how: session?.mode ?? null,
              sessionId: session?.sessionId ?? null,
              build: theBuildInfo(),
            })}
            onClose={onDone}
            onRetry={() => {
              refusedSession.current = null;
              setStoppedBy(null);
              setAsking((asked) => ({
                ...asked,
                from: Math.max(Math.floor(player.currentTime), asked.from),
                startedBecause: "retried",
              }));
            }}
            onSignIn={() => {
              onDone();
              void cache.invalidateQueries({ queryKey: sessionQueries.who().queryKey });
            }}
          />
        )}
      </View>
    </CARD_RUN.Provider>
  );
};

Watching.displayName = "Watching";

export { Watching };
