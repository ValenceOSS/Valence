import { useQualityLimit } from "@ValenceClient/streams/useQualityLimit";
import { manifestToLoad } from "@ValenceScreens/playback/manifestToLoad";
import { useMayFindSubtitles } from "@ValenceClient/session/useMayFindSubtitles";
import { useWhatIMayDo } from "@ValenceClient/session/useWhatIMayDo";
import { Icon } from "@ValenceLabs/core/components/Icon/Icon";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { gainFor } from "@ValenceCore/functions/gainFor";
import { Cast as CastIcon, PictureInPicture as PictureInPictureIcon } from "@keyline-icons/react";
import { SkipForward as SkipForwardFilledIcon } from "@keyline-icons/react/fill";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Button } from "@ValenceLabs/core/components/Button/Button";
import { Spinner } from "@ValenceLabs/core/components/Spinner/Spinner";
import { useNowPlaying } from "@ValenceScreens/playback/useNowPlaying";
import { useDiscordPresence } from "@ValenceScreens/playback/useDiscordPresence";
import { useAutoQuality } from "@ValenceScreens/playback/useAutoQuality";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { VideoSurface } from "@ValenceLabs/core/components/VideoSurface/VideoSurface";
import { SubtitleCues } from "@ValenceScreens/components/SubtitleCues/SubtitleCues";
import { useSubtitleFetching } from "@ValenceScreens/playback/useSubtitleFetching";
import { isTheDesktopClient } from "@ValenceScreens/desktop/theDesktopShell";
import { detectFromBrowser } from "@ValenceClient/playback/detectFromBrowser";
import { castDeviceProfile } from "@ValenceClient/playback/castDeviceProfile";
import { useSavedPlaceToKeep } from "@ValenceClient/playback/useSavedPlaceToKeep";
import { castAddressOf } from "@ValenceClient/playback/castAddressOf";
import { qualityStepCostsFor } from "@ValenceClient/playback/qualityStepCostsFor";
import { bufferFor } from "@ValenceClient/playback/bufferFor";
import { rungOfHeight } from "@ValenceClient/playback/rungOfHeight";
import { stepsThatSaveNothing } from "@ValenceClient/playback/stepsThatSaveNothing";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { onPresenceEvent } from "@ValenceClient/presence/presenceEvents";
import {
  startPlaybackSession,
  stopPlaybackSession,
  stopWatching,
  heartbeatPlaybackSession,
  sendPresenceHeartbeat,
} from "@ValenceClient/playback/startPlaybackSession";
import { attachShaka, CRITICAL } from "@ValenceScreens/playback/attachShaka";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import type { DeliveredFormat } from "@ValenceScreens/playback/attachShaka";
import { PlaybackEngineErrorSchema } from "@ValenceClient/playback/PlaybackEngineErrorSchema";
import {
  watchCastState,
  isReachableOrigin,
  promptForDevice,
  absoluteStreamUrl,
} from "@ValenceScreens/playback/castPlayback";
import { handOverToDevice } from "@ValenceScreens/playback/handOverToDevice";
import { loadCastSender, castStateOf, castStream } from "@ValenceScreens/playback/castSender";
import { followCastPosition } from "@ValenceScreens/playback/followCastPosition";
import { hasFinePointer } from "@ValenceLabs/core/functions/hasFinePointer";
import { aLeaveWorthHiding } from "@ValenceScreens/playback/aLeaveWorthHiding";
import { hasReachedTheEnd } from "@ValenceClient/playback/hasReachedTheEnd";
import { theReadiedEpisode } from "@ValenceClient/playback/theReadiedEpisode";
import { beginReadiedSession } from "@ValenceClient/playback/beginReadiedSession";
import { isTimeToReadyAhead } from "@ValenceClient/playback/isTimeToReadyAhead";
import { soundtrackToAsk } from "@ValenceClient/playback/soundtrackToAsk";
import { tapZoneOf } from "@ValenceClient/playback/tapZoneOf";
import type { TapZone } from "@ValenceClient/playback/tapZoneOf";
import { fadeBeforeTheEnd } from "@ValenceClient/playback/fadeBeforeTheEnd";
import { fadeAfterTheStart } from "@ValenceClient/playback/fadeAfterTheStart";
import { whatIsPlaying } from "@ValenceScreens/playback/whatIsPlaying";
import { SKIP_SECONDS } from "@ValenceScreens/components/VideoPlayer/components/PlayerControls/PlayerControls.types";
import { fetchTrickplay } from "@ValenceClient/playback/fetchTrickplay";
import { popOutWithCaptions } from "@ValenceScreens/playback/popOutWithCaptions";
import { captureFrame } from "@ValenceScreens/playback/captureFrame";
import { readPlaybackHealth, bufferedAhead } from "@ValenceScreens/playback/readPlaybackHealth";
import {
  fetchSubtitleTracks,
  subtitleTrackUrl,
  defaultTrackId,
  trackForLanguage,
  SUBTITLES_OFF,
} from "@ValenceClient/playback/fetchSubtitles";
import {
  readCaptionStyle,
  saveCaptionStyle,
  DEFAULT_CAPTION_STYLE,
} from "@ValenceClient/playback/captionStyle";
import {
  readQualityPreference,
  saveQualityPreference,
} from "@ValenceClient/playback/qualityPreference";
import { fetchSegments, skippableAt, describeSkip } from "@ValenceClient/playback/fetchSegments";
import { useSkippingIntros } from "@ValenceClient/playback/useSkippingIntros";
import { fetchChapters } from "@ValenceClient/playback/fetchChapters";
import { ContentAdvisory } from "@ValenceScreens/components/VideoPlayer/components/ContentAdvisory/ContentAdvisory";
import type { VideoChapter } from "@ValenceContracts/schemas/VideoChapter";
import { nextEpisodeOfferAt } from "@ValenceClient/playback/nextEpisodeOfferAt";
import { segmentAt } from "@ValenceClient/playback/segmentAt";
import { nextEpisode } from "@ValenceCore/functions/nextEpisode";
import { REPORT_EVERY_MILLISECONDS } from "@ValenceClient/playback/watchProgress";
import { createProgressReporter } from "@ValenceClient/playback/createProgressReporter";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import {
  readPlaybackPreferences,
  writePlaybackPreferences,
} from "@ValenceScreens/playback/playbackPreferences";
import { describeAudioTrack, selectAudioStream } from "@ValenceCore/functions/describeTrack";
import { listAvailableQualitySteps } from "@ValenceCore/functions/listAvailableQualitySteps";
import { originalLabel } from "@ValenceCore/functions/originalLabel";
import { sharpestStepOf } from "@ValenceCore/functions/sharpestStepOf";
import { qualityToAsk } from "@ValenceClient/playback/qualityToAsk";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ScreenTimeLeft } from "@ValenceScreens/components/ScreenTimeLeft/ScreenTimeLeft";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { TrickplayPreview } from "@ValenceScreens/components/VideoPlayer/components/TrickplayPreview/TrickplayPreview";
import { PlayerControls } from "@ValenceScreens/components/VideoPlayer/components/PlayerControls/PlayerControls";
import { StreamStats } from "@ValenceScreens/components/VideoPlayer/components/StreamStats/StreamStats";
import { cn } from "@ValenceLabs/core/functions/cn";
import { dismiss } from "@ValenceLabs/core/components/Toast/dismiss";
import { failed } from "@ValenceLabs/core/components/Toast/failed";
import { say as toast } from "@ValenceLabs/core/components/Toast/say";
import { MediaPlayerHeading } from "@ValenceLabs/core/components/MediaPlayerHeading/MediaPlayerHeading";
import { Toaster } from "@ValenceLabs/core/components/Toaster/Toaster";
import { useFollowTheRoom } from "@ValenceClient/party/useFollowTheRoom";
import type { RoomPlayer } from "@ValenceClient/party/RoomPlayer";
import type { Trickplay } from "@ValenceClient/playback/fetchTrickplay";
import type { DrawnPicture, PoppedOut } from "@ValenceScreens/playback/popOutWithCaptions";
import type { CastState } from "@ValenceScreens/playback/castPlayback.types";
import { describePlaying } from "@ValenceScreens/components/VideoPlayer/describePlaying";
import { PausedScreen } from "@ValenceScreens/components/VideoPlayer/components/PausedScreen/PausedScreen";
import { OnScreenMenu } from "@ValenceScreens/components/VideoPlayer/components/OnScreenMenu/OnScreenMenu";
import { OnScreenStrip } from "@ValenceScreens/components/VideoPlayer/components/OnScreenStrip/OnScreenStrip";
import { PLAYER_TOASTS } from "@ValenceScreens/components/VideoPlayer/PLAYER_TOASTS";
import { onScreenAt } from "@ValenceClient/playback/onScreenAt";
import { useOnScreen } from "@ValenceClient/playback/useOnScreen";
import { StageCue } from "@ValenceScreens/components/VideoPlayer/components/StageCue/StageCue";
import { TrickplayFrame } from "@ValenceScreens/components/VideoPlayer/components/TrickplayFrame/TrickplayFrame";
import type { StageCueProps } from "@ValenceScreens/components/VideoPlayer/components/StageCue/StageCue.types";
import { NextEpisodeCard } from "@ValenceScreens/components/VideoPlayer/components/NextEpisodeCard/NextEpisodeCard";
import type { CastContext } from "@ValenceScreens/playback/castSender.types";
import { aKeptSession } from "@ValenceClient/downloads/aKeptSession";
import { sourceForAFile, trickplayForAFile } from "@ValenceClient/downloads/keepingFiles";
import { useOfflineMode } from "@ValenceClient/offline/useOfflineMode";
import { isOfflineNow } from "@ValenceClient/offline/isOfflineNow";
import { holdWatching } from "@ValenceClient/playback/holdWatching";
import type { StartedSession } from "@ValenceClient/playback/startPlaybackSession";
import { whatToConvertNext } from "@ValenceClient/playback/whatToConvertNext";
import type { Converted } from "@ValenceContracts/schemas/Converted";
import type { MediaDetail } from "@ValenceContracts/schemas/Library";
import type { SubtitleTrack } from "@ValenceClient/playback/fetchSubtitles";
import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";
import type {
  PlaybackHealth,
  StatsReading,
} from "@ValenceScreens/components/VideoPlayer/components/StreamStats/StreamStats.types";
import { keepRecent } from "@ValenceCore/functions/keepRecent";
import { probeThroughput } from "@ValenceScreens/playback/probeThroughput";
import type { QualityPreference } from "@ValenceClient/playback/qualityPreference";
import type { AutoRung } from "@ValenceClient/playback/decideAutoQuality";
import type { QualityStepId } from "@ValenceContracts/schemas/QualityStep";
import type {
  PlayerState,
  VideoPlayerProps,
} from "@ValenceScreens/components/VideoPlayer/VideoPlayer.types";
import { ProblemScreen } from "@ValenceScreens/components/VideoPlayer/components/ProblemScreen/ProblemScreen";
import { describePlaybackProblem } from "@ValenceClient/playback/describePlaybackProblem";
import { describeProblemDetails } from "@ValenceClient/playback/describeProblemDetails";
import { problemOfAFault } from "@ValenceClient/playback/problemOfAFault";
import { recoverOrGiveUp } from "@ValenceClient/playback/recoverOrGiveUp";
import type { Recoveries } from "@ValenceClient/playback/recoverOrGiveUp";
import { followPlace } from "@ValenceScreens/playback/followPlace";
import type { FollowedPlace } from "@ValenceScreens/playback/followPlace";
import { reportWhatStopped } from "@ValenceClient/playback/reportWhatStopped";
import { reportPlaybackNote } from "@ValenceClient/playback/reportPlaybackNote";
import { reconnectOrGiveUp } from "@ValenceClient/playback/reconnectOrGiveUp";
import { theRefusedOrigins } from "@ValenceClient/playback/theRefusedOrigins";
import { originElsewhere } from "@ValenceClient/playback/originElsewhere";
import { useOriginOf } from "@ValenceClient/linking/useOriginOf";
import { refusedByPolicy } from "@ValenceScreens/playback/refusedByPolicy";
import type { PlaybackStartReason } from "@ValenceContracts/schemas/PlaybackStartReason";
import { useKeepsTheScreenOn } from "@ValenceScreens/playback/useKeepsTheScreenOn";
import { useVolumeBoost } from "@ValenceScreens/playback/useVolumeBoost";
import { canBoostVolume } from "@ValenceClient/playback/canBoostVolume";
import { waitForTheServer } from "@ValenceClient/session/waitForTheServer";
import { theBuildInfo } from "@ValenceClient/about/theBuildInfo";
import type { PlaybackProblem } from "@ValenceContracts/schemas/PlaybackProblem";
import { FindSubtitlesDialog } from "@ValenceScreens/components/FindSubtitlesDialog/FindSubtitlesDialog";
import { PlayOnDialog } from "@ValenceScreens/components/PlayOnDialog/PlayOnDialog";
import { useVideoDevices } from "@ValenceClient/video/useVideoDevices";
import { PictureCanvas } from "@ValenceLabs/core/components/PictureCanvas/PictureCanvas";
import { attachEngine } from "@ValenceScreens/playback/engine/attachEngine";
import { attachRemux } from "@ValenceScreens/playback/engine/attachRemux";
import { faultOf } from "@ValenceScreens/playback/engine/faultOf";
import { chooseBrowserRoute } from "@ValenceClient/playback/chooseBrowserRoute";
import { readEngineSupport } from "@ValenceScreens/playback/readEngineSupport";
import { withTheEngine } from "@ValenceClient/playback/withTheEngine";
import { isPlayedNatively } from "@ValenceClient/playback/isPlayedNatively";
import { isStreamedNatively } from "@ValenceClient/playback/isStreamedNatively";
import { naturalAudioStreamIndex } from "@ValenceCore/functions/naturalAudioStreamIndex";
import type { EngineStats } from "@ValenceScreens/playback/engine/EngineStats";
import type { EngineFault } from "@ValenceContracts/schemas/EngineFault";
import { t } from "@ValenceI18n/t";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
type FullscreenTarget = {
  requestFullscreen?: () => Promise<void>;
};
type FullscreenOwner = {
  exitFullscreen?: () => Promise<void>;
};
type FullscreenVideo = {
  requestFullscreen?: () => Promise<void>;
  webkitEnterFullscreen?: () => void;
  webkitExitFullscreen?: () => void;
};

const ADVISORY_SHOWS_MS = 7000;

const IDLE_MILLISECONDS = 2500;

const PAUSED_SCREEN_MILLISECONDS = 10_000;

const DOUBLE_TAP_MILLISECONDS = 300;

const TAP_EDGE = 0.33;

const SKIPS_SETTLE_MILLISECONDS = 300;

const LADDER_READ_EVERY_MILLISECONDS = 2000;

const STALL_BEFORE_SAYING_SO_MS = 400;

const ASK_FOR_FRAMES_AGAIN_EVERY_MS = 10_000;

const ADMIN_NOTICE = "admin-notice";

const PICTURE_WATCH_MS = 2000;

const STILL_PICTURE_CHECKS = 2;

const STILL_PICTURE_MOVES_SECONDS = 1.5;

const ELEMENT_COULD_NOT_DECODE = 3;

const MEDIA = 3;

const NETWORK = 1;

const MANIFEST = 4;

const ELEMENT_LOST_THE_NETWORK = 2;

const ELEMENT_HAS_NOTHING = 0;

const POLICY_REPORTED_WITHIN_MS = 100;

const BACK_WHERE_IT_WAS_WITHIN_SECONDS = 1;

const ELEMENT_COULD_NOT_READ = 4;

const PARTY_NOTICE = "party-notice";

const INTRO_NOTICE = "intro-notice";

const CAST_NOTICE = "cast-notice";

const JUMP_SECONDS = 30;

const CLEAR_OF_THE_CONTROLS = 12;

const CLEAR_OF_THE_EDGE = 24;

const CONTROLS_TALL_AT_LEAST = 72;

const HEALTH_INTERVAL_MILLISECONDS = 500;

const READINGS_KEPT = 120;

const MOST_FRAME_SKEW_SECONDS = 30;

/**
 * What to say while the room is waiting, which is the difference between a picture that has stopped
 * and a picture that is broken.
 *
 * @param names - Whoever the room is waiting for.
 * @returns The line to show.
 */
const waitingWord = (names: readonly string[]): string => {
  if (names.length === 0) {
    return t("screens.videoPlayer.gettingTheRoomInStep");
  }

  return names.length === 1
    ? t("screens.videoPlayer.waitingForName", { name: names[0] ?? "" })
    : t("screens.videoPlayer.waitingForPeople", { count: names.length });
};

const WAITING_FOR_MORE = {
  extra: "screens.videoPlayer.waitingForMoreOfThis",
  episode: "screens.videoPlayer.waitingForMoreOfTheEpisode",
  film: "screens.videoPlayer.waitingForMoreOfTheFilm",
} as const;

const HEARTBEAT_INTERVAL_MILLISECONDS = 30_000;

const PRESENCE_HEALTH_INTERVAL_MILLISECONDS = 1000;

const DEFAULT_FRAME_SECONDS = 1 / 25;

const START_RETRY_MILLISECONDS = 1500;

const START_ATTEMPTS = 4;

/**
 * Stops a transcode session nobody is waiting for any more, which happens when a start was retried
 * and an earlier attempt arrives late, or when the viewer left mid-start. Fire and forget: there is
 * nothing useful to do about a failure to tidy up, and nobody left to tell.
 *
 * @param sessionId - The session to stop.
 * @param clientId - Which device is letting go of it.
 */
const abandonStartedSession = (sessionId: string, clientId: string) => {
  void stopPlaybackSession(sessionId, clientId);
};

const EMPTY_HEALTH: PlaybackHealth = {
  positionSeconds: 0,
  bufferedAheadSeconds: 0,
  frameSeconds: 0,
  streamFromSeconds: 0,
  encodedSeconds: 0,
  droppedFrames: null,
  decodedFrames: null,
  presentedWidth: 0,
  presentedHeight: 0,
};

/**
 * Plays a library item: asks the server for a session, attaches the player to whatever the server
 * decided to send — a direct file or an adaptive stream — and stays out of the way from then on.
 * Owns everything about a viewing that outlives a single control: where the viewer has got to and
 * reporting it back, which tracks are chosen, what the captions look like, whether an administrator
 * has intervened, and what happens when an episode ends and the next one is waiting.
 *
 * @param media - What is being played, and how long it runs.
 * @param isImmersive - Whether the player fills the screen or sits within the page.
 * @param startSeconds - Where to begin, for somebody picking up where they left off.
 * @param onClose - Called when the viewer leaves the player.
 * @param onProgress - Called as the viewer moves through it, with where they are and how long it is.
 * @param onEnded - Called when it reaches the end of its own accord.
 * @param episodes - Every episode of the programme, where this is one episode of one.
 * @param following - The episode that plays after this one, where the caller knows better than the
 *   episodes given do; worked out from them where not given.
 * @param onSelectEpisode - Called with an episode the viewer chose instead of this one, and with the
 *   next one when they take up the offer of it as this one ends.
 * @param willCarryOn - Whether the next episode starts on its own when this one ends, rather than
 *   asking first, so the offer of it counts down only when it will.
 * @param stillWatching - The episode up next and who to tell the answer, while the paused screen
 *   asks whether anybody is still watching in place of playing it. Its own shortcuts are off while
 *   it asks, so a key can only answer the question.
 * @param watchedFractionFor - How to ask how far through a given episode the viewer already is.
 * @param shuffle - Whether the episodes that follow are picked at random, and who to tell when the
 *   shuffle button is pressed, where the viewer may choose.
 * @param party - The watch party this viewing is part of, where it is part of one.
 * @param partyNotice - Something the party has to say, which may outlive the party itself.
 * @param renderPartyMenu - How to draw the watch party control in the bar, told when the bar has gone
 *   and whether the film is playing, which a party started from it begins as.
 * @param keptDownloadId - The download of a copy kept on this device, which is played, and scrubbed
 * through with its own thumbnails, instead of asking the server for a session.
 */
const VideoPlayer = ({
  media,
  isImmersive = false,
  startSeconds = 0,
  onClose,
  onProgress,
  onEnded,
  episodes = [],
  following: givenFollowing,
  onSelectEpisode,
  willCarryOn = false,
  stillWatching,
  watchedFractionFor,
  shuffle,
  party,
  partyNotice = null,
  renderPartyMenu,
  keptDownloadId,
  onScreen,
}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const pictureRef = useRef<HTMLCanvasElement>(null);
  const [isDrawnByTheEngine, setIsDrawnByTheEngine] = useState(false);
  const [isPlayingTheFile, setIsPlayingTheFile] = useState(false);
  const engineRefusedRef = useRef(false);
  const enginePictureRef = useRef<DrawnPicture | null>(null);
  const engineStatsRef = useRef<(() => EngineStats) | null>(null);
  const brightenRef = useRef<((brightness: number) => void) | null>(null);
  const switchCopyRef = useRef<((rung: AutoRung) => Promise<void>) | null>(null);
  const [browserRung, setBrowserRung] = useState<AutoRung | null>(null);
  const [keptSteps, setKeptSteps] = useState<QualityStepId[]>([]);
  const [canSwitchCopies, setCanSwitchCopies] = useState(false);
  const [engineStats, setEngineStats] = useState<EngineStats | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const statsDrag = useDragControls();
  const startTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isSilencedByPolicyRef = useRef(false);
  const frameSecondsRef = useRef(DEFAULT_FRAME_SECONDS);
  const cache = useQueryClient();
  const { isOffline } = useOfflineMode();
  const isOfflineRef = useRef(isOffline);
  const keptSource = keptDownloadId === undefined ? undefined : sourceForAFile(keptDownloadId);

  useEffect(() => {
    isOfflineRef.current = isOffline;
  });
  const [session, setSession] = useState<StartedSession | null>(null);
  const [sessionMadeFor, setSessionMadeFor] = useState<{
    isCast: boolean;
    burnInSubtitleId: string | undefined;
  }>({ isCast: false, burnInSubtitleId: undefined });
  const [state, setState] = useState<PlayerState>("starting");
  const [stoppedBy, setStoppedBy] = useState<{
    problem: PlaybackProblem;
    cause: string | null;
    reason: string | null;
  } | null>(null);
  const hasPlayedRef = useRef(false);
  const placeRef = useRef<FollowedPlace | null>(null);
  const recoveriesRef = useRef<Recoveries>({});
  const comebacksRef = useRef<number[]>([]);
  const originOf = useOriginOf();
  const originOfRef = useRef(originOf);
  const playingRef = useRef(describePlaying(media));

  useEffect(() => {
    playingRef.current = describePlaying(media);
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const whoIsWatching = useQuery(profileQueries.watching());
  const libraries = useQuery(libraryQueries.all());
  const [position, setPosition] = useState(0);
  const [isArriving, setIsArriving] = useState(false);
  const [arrivedAt, setArrivedAt] = useState<number | null>(null);
  const fadedOutRef = useRef(false);
  const [reportedDuration, setReportedDuration] = useState(0);
  const reachedRef = useRef({ mediaId: media.id, seconds: 0 });
  const reportReachedRef = useRef<(isLeaving?: boolean) => Promise<boolean>>(() =>
    Promise.resolve(false),
  );
  const [trickplay, setTrickplay] = useState<Trickplay | null>(null);
  const [detail, setDetail] = useState<MediaDetail | null>(null);
  const [advisedFor, setAdvisedFor] = useState<string | null>(null);
  const [isAdvising, setIsAdvising] = useState(false);
  const deviceProfile = useMemo(
    () =>
      detectFromBrowser(
        window,
        document.createElement("video"),
        platformInUse().describeThisClient(),
      ),
    [],
  );
  const [volume, setVolume] = useState(() => readPlaybackPreferences().volume);
  const [boost, setBoost] = useState(() => readPlaybackPreferences().boost);
  const canBoost = canBoostVolume(navigator.userAgent, window.isSecureContext);
  const [hdrBrightness, setHdrBrightness] = useState(() => readPlaybackPreferences().hdrBrightness);
  const hdrBrightnessRef = useRef(hdrBrightness);
  const isToneMappedHere =
    detail !== null &&
    detail.videoRange !== "SDR" &&
    !window.matchMedia("(dynamic-range: high)").matches;
  const [isMuted, setIsMuted] = useState(() => readPlaybackPreferences().isMuted);
  const loudestRef = useRef(volume > 0 ? volume : 1);
  const [isShowingRemaining, setIsShowingRemaining] = useState(
    () => readPlaybackPreferences().showsRemaining,
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isShowingStats, setIsShowingStats] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [nextHiddenFor, setNextHiddenFor] = useState<string | null>(null);
  const [heldAtTheEndOf, setHeldAtTheEndOf] = useState<string | null>(null);
  const seekedToTheEndRef = useRef(false);
  const playsOnFromTheEndRef = useRef(false);
  const [health, setHealth] = useState<PlaybackHealth>(EMPTY_HEALTH);
  const [statsHistory, setStatsHistory] = useState<readonly StatsReading[]>([]);
  const [delivered, setDelivered] = useState<DeliveredFormat | null>(null);
  const [isIdle, setIsIdle] = useState(false);
  const [isResting, setIsResting] = useState(false);
  const [cue, setCue] = useState<StageCueProps["cue"]>(null);
  const pointRef = useRef<{ x: number; y: number } | null>(null);
  const hasFinishedRef = useRef(false);
  const hasMovedOnRef = useRef(false);
  const attachedForRef = useRef(media.id);
  const [activity, setActivity] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [subtitleTracks, setSubtitleTracks] = useState<SubtitleTrack[]>([]);
  const [isFindingSubtitles, setIsFindingSubtitles] = useState(false);
  const { mayAdminister } = useWhatIMayDo();
  const { maxQuality: qualityLimit } = useQualityLimit();
  const mayFindSubtitles = useMayFindSubtitles();
  const [selectedSubtitleId, setSelectedSubtitleId] = useState(SUBTITLES_OFF);
  const defaultedForRef = useRef<string | null>(null);
  const [captionStyle, setCaptionStyle] = useState(readCaptionStyle);
  const [subtitleOffset, setSubtitleOffset] = useState(0);

  const [segments, setSegments] = useState<MediaSegment[]>([]);
  const [chapters, setChapters] = useState<VideoChapter[]>([]);
  const [selectedAudioIndex, setSelectedAudioIndex] = useState<number | null>(null);
  const [request, setRequest] = useState<{
    mediaId: string;
    startSeconds: number;
    audioStreamIndex?: number;
    subtitleStreamIndex?: number;
    burnInSubtitleId?: string | undefined;
    requestedQuality: QualityPreference;
    autoRung: AutoRung;
    converted?: Converted;
    isCast?: boolean;
    hasPlayed?: true;
    startedBecause: PlaybackStartReason;
  }>({
    mediaId: media.id,
    startSeconds: Math.floor(startSeconds),
    requestedQuality: readQualityPreference(),
    autoRung: "original",
    startedBecause: "opened",
  });
  const [heldFrame, setHeldFrame] = useState<{ url: string; isItemChange: boolean } | null>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const [controlsElement, setControlsElement] = useState<HTMLDivElement | null>(null);
  const holdControls = useCallback((element: HTMLDivElement | null) => {
    controlsRef.current = element;
    setControlsElement(element);
  }, []);
  const [controlsTall, setControlsTall] = useState(0);

  const isAWindowOfOurOwn = isTheDesktopClient();

  const canPopOut =
    !isAWindowOfOurOwn &&
    typeof document !== "undefined" &&
    document.pictureInPictureEnabled === true;

  const poppedRef = useRef<PoppedOut | null>(null);
  const [isPoppedOut, setIsPoppedOut] = useState(false);
  const [castState, setCastState] = useState<CastState>("unavailable");
  const [isOnAChromecast, setIsOnAChromecast] = useState(false);
  const [sendingAt, setSendingAt] = useState<number | null>(null);
  const hasTelevision = useVideoDevices().some((device) => device.kind === "tv");

  const [isBuffering, setIsBuffering] = useState(false);
  const [isSayingSo, setIsSayingSo] = useState(false);

  const frameSkewRef = useRef(0);

  const sayWhatTheRoomDid = useCallback((said: string) => {
    toast(said, {
      where: PLAYER_TOASTS,
      compact: true,
      id: PARTY_NOTICE,
      dismissLabel: t("common.dismiss"),
    });
  }, []);

  const sayItWillNotStart = useCallback(() => {
    toast(t("screens.videoPlayer.yourBrowserWillNotStartThis"), {
      where: PLAYER_TOASTS,
      compact: true,
      id: PARTY_NOTICE,
      dismissLabel: t("common.dismiss"),
    });
  }, []);

  const theElement = useCallback((): RoomPlayer | null => {
    const element = videoRef.current;

    return element === null
      ? null
      : {
          readyState: () => element.readyState,
          currentSeconds: () => element.currentTime,
          frameSkewSeconds: () => frameSkewRef.current,
          bufferedAheadSeconds: () => bufferedAhead(element),
          isPaused: () => element.paused,
          isEnded: () => element.ended,
          isSeeking: () => element.seeking,
          seekTo: (seconds) => {
            placeRef.current?.seek(seconds);
            element.currentTime = seconds;
          },
          play: () => element.play(),
          pause: () => {
            element.pause();
          },
          setRate: (rate) => {
            element.preservesPitch = true;
            element.playbackRate = rate;
          },
        };
  }, []);

  const { rememberWhere } = useFollowTheRoom({
    party,
    playerOf: theElement,
    isSessionPlaying: state === "playing",
    onSaid: sayWhatTheRoomDid,
    onCannotStart: sayItWillNotStart,
  });

  const hasStalled = state === "playing" && (isBuffering || party?.isHeld === true);

  useKeepsTheScreenOn(state === "playing" && isPlaying);
  useVolumeBoost(videoRef, canBoost ? boost : 1);

  if (state === "playing" && advisedFor !== media.id) {
    setAdvisedFor(media.id);
    setIsAdvising(true);
  }

  useEffect(() => {
    if (!isAdvising) {
      return undefined;
    }

    const timer = setTimeout(() => {
      setIsAdvising(false);
    }, ADVISORY_SHOWS_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [isAdvising, advisedFor]);

  useEffect(() => {
    if (!hasStalled) {
      setIsSayingSo(false);

      return;
    }

    const says = setTimeout(() => {
      setIsSayingSo(true);
    }, STALL_BEFORE_SAYING_SO_MS);

    return () => {
      clearTimeout(says);
    };
  }, [hasStalled]);

  useEffect(() => {
    if (partyNotice !== null) {
      toast(partyNotice, {
        where: PLAYER_TOASTS,
        compact: true,
        dismissLabel: t("common.dismiss"),
      });
    }
  }, [partyNotice]);
  const releaseRef = useRef<(() => Promise<void>) | null>(null);
  const deliveredRef = useRef<(() => DeliveredFormat | null) | null>(null);
  const estimatedRef = useRef<(() => number | null) | null>(null);
  const probedRef = useRef<(() => number | null) | null>(null);
  const ladderRef = useRef<(() => { variants: number; activeHeight: number | null }) | null>(null);
  const [ladder, setLadder] = useState<{ variants: number; activeHeight: number | null } | null>(
    null,
  );
  const settledRef = useRef<Promise<void>>(Promise.resolve());
  const castContextRef = useRef<CastContext | null>(null);

  const popOut = useCallback(() => {
    const element = videoRef.current;

    if (element === null) {
      return;
    }

    if (document.pictureInPictureElement !== null) {
      poppedRef.current?.stop();
      poppedRef.current = null;
      setIsPoppedOut(false);

      void document.exitPictureInPicture().catch(() => {});

      return;
    }

    void (async () => {
      const drawn = enginePictureRef.current;
      const withCaptions =
        drawn !== null || Array.from(element.textTracks).some((track) => track.mode !== "disabled")
          ? await popOutWithCaptions(element, drawn)
          : null;

      if (withCaptions !== null) {
        poppedRef.current = withCaptions;
        setIsPoppedOut(true);

        return;
      }

      await element.requestPictureInPicture().catch(() => {});
    })();
  }, []);

  useEffect(
    () => () => {
      poppedRef.current?.stop();
      poppedRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (isAWindowOfOurOwn) {
      return;
    }

    let isAbandoned = false;

    void loadCastSender().then((context) => {
      if (isAbandoned || context === null) {
        return;
      }

      castContextRef.current = context;

      const said = () => {
        const state = castStateOf(context);

        setCastState(
          state === "CONNECTED" ? "connected" : state === "CONNECTING" ? "connecting" : "available",
        );
        setIsOnAChromecast(state === "CONNECTED");
      };

      const framework = window.cast?.framework;

      if (framework !== undefined) {
        context.addEventListener(framework.CastContextEventType.CAST_STATE_CHANGED, said);
      }

      said();
    });

    return () => {
      isAbandoned = true;
    };
  }, [isAWindowOfOurOwn]);

  useEffect(() => {
    const element = videoRef.current;

    if (element === null || isAWindowOfOurOwn) {
      return;
    }

    return watchCastState(element, setCastState);
  }, [isAWindowOfOurOwn]);

  const castSubtitles = subtitleTracks.find((track) => track.id === selectedSubtitleId);
  const toBurnIn =
    castState === "connected" && keptSource === undefined && castSubtitles?.delivery === "text"
      ? castSubtitles.id
      : undefined;

  useEffect(() => {
    if (toBurnIn === request.burnInSubtitleId) {
      return;
    }

    const at = placeRef.current?.read();

    setRequest((asked) => ({
      ...asked,
      burnInSubtitleId: toBurnIn,
      startSeconds: Math.floor(at ?? asked.startSeconds),
      startedBecause: "subtitles",
    }));
  }, [toBurnIn, request.burnInSubtitleId]);

  const castAtRef = useRef<number | null>(null);
  const castTimeRef = useRef<(seconds: number) => void>(() => undefined);
  const toCast = isOnAChromecast && keptSource === undefined;

  useEffect(() => {
    if (toCast === (request.isCast === true)) {
      return;
    }

    const castAt = castAtRef.current;

    castAtRef.current = null;

    const at = castAt ?? placeRef.current?.read();

    setRequest((asked) => ({
      ...asked,
      isCast: toCast,
      startSeconds: Math.floor(at ?? asked.startSeconds),
      startedBecause: "cast",
    }));
  }, [toCast, request.isCast]);

  useEffect(() => {
    if (
      castState !== "connected" ||
      toBurnIn !== request.burnInSubtitleId ||
      toCast !== (request.isCast === true)
    ) {
      return;
    }

    const element = videoRef.current;
    if (
      element === null ||
      session === null ||
      sessionMadeFor.isCast !== toCast ||
      sessionMadeFor.burnInSubtitleId !== toBurnIn
    ) {
      return;
    }

    const handing: { isOver: boolean; stopFollowing: (() => void) | null } = {
      isOver: false,
      stopFollowing: null,
    };

    const handOver = (address: string) => {
      const context = castContextRef.current;

      if (context === null) {
        void handOverToDevice({
          element,
          url: address,
          origin: window.location.origin,
          ...(releaseRef.current === null
            ? {}
            : {
                release: async () => {
                  await releaseRef.current?.();
                  releaseRef.current = null;
                },
              }),
        });

        return;
      }

      const whole = absoluteStreamUrl(address, window.location.origin);

      if (whole === null) {
        return;
      }

      void castStream(context, {
        url: whole,
        title: media.title,
        startSeconds: placeRef.current?.read() ?? element.currentTime,
      }).then((accepted) => {
        if (!accepted) {
          failed(t("screens.videoPlayer.thatDeviceWouldNotTakeThis"), {
            where: PLAYER_TOASTS,
            compact: true,
          });

          return;
        }

        element.pause();

        if (!handing.isOver) {
          handing.stopFollowing = followCastPosition((seconds) => {
            castAtRef.current = seconds;
            castTimeRef.current(seconds);
          });
        }
      });
    };

    if (session.delivery.kind === "direct") {
      handOver(session.delivery.url);
    } else {
      const own = session.delivery.manifestUrl;

      void castAddressOf(session.sessionId).then((ticketed) => {
        if (!handing.isOver) {
          handOver(ticketed ?? own);
        }
      });
    }

    return () => {
      handing.isOver = true;
      handing.stopFollowing?.();
    };
  }, [
    castState,
    session,
    sessionMadeFor,
    media.title,
    toBurnIn,
    request.burnInSubtitleId,
    toCast,
    request.isCast,
  ]);

  const wasCastingRef = useRef(false);

  const start = useCallback((element: HTMLVideoElement, mayReload = true) => {
    let attempts = 0;

    const attempt = () => {
      void element.play().catch((refusal) => {
        if (!(refusal instanceof DOMException) || refusal.name !== "NotAllowedError") {
          return;
        }

        isSilencedByPolicyRef.current = true;
        element.muted = true;
        setIsMuted(true);

        void element.play().catch(() => {});
      });
    };

    attempt();

    clearInterval(startTimerRef.current ?? undefined);

    startTimerRef.current = setInterval(() => {
      attempts += 1;

      if (!mayReload || attempts > START_ATTEMPTS || element.readyState > 0 || !element.paused) {
        clearInterval(startTimerRef.current ?? undefined);
        startTimerRef.current = null;

        return;
      }

      const at = element.currentTime;

      element.load();
      element.currentTime = at;
      attempt();
    }, START_RETRY_MILLISECONDS);
  }, []);

  useEffect(() => {
    if (castState === "connected") {
      wasCastingRef.current = true;

      return;
    }

    if (!wasCastingRef.current || castState === "connecting") {
      return;
    }

    wasCastingRef.current = false;

    if (request.isCast === true || session?.delivery.kind !== "hls") {
      return;
    }

    const at = placeRef.current?.read();

    setRequest((asked) => ({
      ...asked,
      startSeconds: Math.floor(at ?? asked.startSeconds),
      startedBecause: "cast",
    }));
  }, [castState, session, request.isCast]);

  useEffect(
    () => () => {
      void releaseRef.current?.();
      releaseRef.current = null;
    },
    [],
  );

  useEffect(() => {
    const onLeave = () => {
      poppedRef.current?.stop();
      poppedRef.current = null;
      setIsPoppedOut(false);
    };

    const onEnter = () => {
      setIsPoppedOut(true);
    };

    const element = videoRef.current;

    element?.addEventListener("enterpictureinpicture", onEnter);
    element?.addEventListener("leavepictureinpicture", onLeave);
    document.addEventListener("leavepictureinpicture", onLeave);

    return () => {
      element?.removeEventListener("enterpictureinpicture", onEnter);
      element?.removeEventListener("leavepictureinpicture", onLeave);
      document.removeEventListener("leavepictureinpicture", onLeave);

      poppedRef.current?.stop();
      poppedRef.current = null;

      if (document.pictureInPictureEnabled === true && document.pictureInPictureElement !== null) {
        void document.exitPictureInPicture().catch(() => {});
      }
    };
  }, []);

  const hold = useCallback((element: HTMLVideoElement | null, isItemChange = false) => {
    const url = element === null ? null : captureFrame(element, document.createElement("canvas"));

    if (url !== null) {
      setHeldFrame({ url, isItemChange });
    }
  }, []);

  useLayoutEffect(() => {
    const element = videoRef.current;

    if (element !== null && element.readyState > 1) {
      hold(element, true);
    }
  }, [media.id, hold]);

  useEffect(() => {
    recoveriesRef.current = {};
    comebacksRef.current = [];
    engineRefusedRef.current = false;
  }, [media.id]);

  useEffect(() => {
    originOfRef.current = originOf;
  }, [originOf]);

  if (request.mediaId !== media.id) {
    setRequest({
      mediaId: media.id,
      startSeconds: Math.floor(startSeconds),
      requestedQuality: request.requestedQuality,
      autoRung: request.autoRung,
      ...(request.isCast === true ? { isCast: true } : {}),
      startedBecause: "opened",
    });
  }

  const reportPresenceHeartbeat = useCallback(
    (clientId: string) => {
      if (isOfflineRef.current) {
        return;
      }

      const current = videoRef.current;
      const playing = current !== null && !current.paused;

      if (current === null) {
        void sendPresenceHeartbeat(clientId, playing);

        return;
      }

      const measured = readPlaybackHealth(current);
      const totalDuration =
        media.durationSeconds > 0
          ? media.durationSeconds
          : Number.isFinite(current.duration)
            ? current.duration
            : 0;

      void sendPresenceHeartbeat(clientId, playing, {
        positionSeconds: measured.positionSeconds,
        durationSeconds: totalDuration,
        bufferedAheadSeconds: measured.bufferedAheadSeconds,
        presentedWidth: measured.presentedWidth,
        presentedHeight: measured.presentedHeight,
      });
    },
    [media.durationSeconds],
  );

  useEffect(() => {
    setSession(null);
    setIsDrawnByTheEngine(false);
    setIsPlayingTheFile(false);
    enginePictureRef.current = null;
    engineStatsRef.current = null;
    estimatedRef.current = null;
    brightenRef.current = null;
    switchCopyRef.current = null;
    setBrowserRung(null);
    setKeptSteps([]);
    setCanSwitchCopies(false);
    setState("starting");
    setStoppedBy(null);
    hasPlayedRef.current = request.hasPlayed === true;
    setIsPlaying(false);
    setPosition(request.startSeconds);
    setReportedDuration(0);
    rememberWhere(request.startSeconds);

    const controller = new AbortController();
    const isAbandoned = () => controller.signal.aborted;
    let teardown: (() => Promise<void>) | null = null;
    let startedId: string | null = null;
    let heartbeatInterval: ReturnType<typeof setInterval> | null = null;
    let presenceHealthInterval: ReturnType<typeof setInterval> | null = null;
    let stopWaiting: (() => void) | null = null;
    let pictureWatch: ReturnType<typeof setInterval> | null = null;
    let noteProgress: (() => void) | null = null;
    let progressOn: HTMLVideoElement | null = null;
    let place: FollowedPlace | null = null;
    let hasStopped = false;
    const stopAt = (problem: PlaybackProblem, cause: string | null) => {
      if (isAbandoned()) {
        return;
      }

      hasStopped = true;
      videoRef.current?.pause();
      setStoppedBy({ problem, cause, reason: null });
      setState("failed");
      reportWhatStopped({
        problem,
        cause,
        title: playingRef.current,
        positionSeconds: placeRef.current?.read() ?? videoRef.current?.currentTime ?? null,
        how: null,
        sessionId: startedId,
        mediaId: request.mediaId,
        clientId,
      });
    };
    const reconnect = (atSeconds = placeRef.current?.read()) => {
      if (isAbandoned() || stopWaiting !== null) {
        return;
      }

      const resumeAt =
        hasPlayedRef.current && atSeconds !== undefined ? Math.floor(atSeconds) : null;

      setState("reconnecting");
      stopWaiting = waitForTheServer({
        onBack: () => {
          if (isAbandoned()) {
            return;
          }

          const next = reconnectOrGiveUp(comebacksRef.current, Date.now());

          if (!next.shouldReconnect) {
            stopWaiting = null;
            stopAt("streamLost", null);

            return;
          }

          comebacksRef.current = next.comebacks;
          setRequest((asked) => ({
            ...asked,
            startSeconds: resumeAt ?? asked.startSeconds,
            startedBecause: "reconnected",
          }));
        },
        onGaveUp: () => {
          stopWaiting = null;
          stopAt("unreachable", null);
        },
      });
    };
    const clientId = platformInUse().thisClientId();

    const onPageHide = () => {
      if (isOfflineNow()) {
        return;
      }

      void reportReachedRef.current(true);

      if (startedId !== null) {
        void stopPlaybackSession(startedId, clientId, true);
      }

      void stopWatching(clientId, true);
    };

    window.addEventListener("pagehide", onPageHide);

    const run = async () => {
      refusedByPolicy();

      const rememberedAudio =
        request.audioStreamIndex === undefined && keptSource === undefined
          ? readPlaybackPreferences().audioLanguage
          : null;
      const remembered = await soundtrackToAsk(cache, request.mediaId, rememberedAudio);
      const audioStreamIndex = request.audioStreamIndex ?? remembered.audioStreamIndex;
      const { audioLanguage } = remembered;
      const film =
        keptSource === undefined &&
        request.isCast !== true &&
        !engineRefusedRef.current &&
        readPlaybackPreferences().directPlaysMore
          ? await cache.ensureQueryData(libraryQueries.detail(request.mediaId)).catch(() => null)
          : null;
      const engine = film === null ? null : await readEngineSupport();
      const asked =
        audioStreamIndex === undefined
          ? audioLanguage === undefined || film === null
            ? null
            : (selectAudioStream(film.audioStreams, audioLanguage) ?? null)
          : (film?.audioStreams.find((stream) => stream.index === audioStreamIndex) ?? null);
      const pinned =
        request.requestedQuality === "auto" || request.requestedQuality === "original"
          ? null
          : request.requestedQuality;
      const sized =
        pinned === null
          ? null
          : (film ??
            (await cache
              .ensureQueryData(libraryQueries.detail(request.mediaId))
              .catch(() => null)));
      const quality = qualityToAsk(
        request.requestedQuality,
        request.autoRung,
        sized === null ? null : (sharpestStepOf(sized)?.id ?? null),
      );
      const isWhole = quality === "original";
      const mayPickSound =
        isWhole && engine !== null && (asked === null || engine.audioCodecs.includes(asked.codec));
      const ask = (heardIndex: number | undefined, picksSound: boolean) =>
        startPlaybackSession(
          request.mediaId,
          request.isCast === true
            ? castDeviceProfile(
                castContextRef.current?.getCurrentSession()?.getCastDevice()?.friendlyName ??
                  deviceProfile.name,
              )
            : engine === null || film === null
              ? deviceProfile
              : withTheEngine(deviceProfile, engine, {
                  isHdr: film.videoRange !== "SDR",
                  height: film.height,
                }),
          clientId,
          request.startSeconds,
          heardIndex,
          quality,
          request.subtitleStreamIndex,
          request.converted,
          request.burnInSubtitleId,
          request.isCast,
          undefined,
          picksSound,
          request.startedBecause,
          theRefusedOrigins().list(),
          audioLanguage,
        );
      const readied =
        keptSource === undefined &&
        request.isCast !== true &&
        film === null &&
        request.converted === undefined &&
        request.burnInSubtitleId === undefined
          ? theReadiedEpisode().take({
              mediaId: request.mediaId,
              startSeconds: request.startSeconds,
              audioStreamIndex,
              audioLanguage,
              subtitleStreamIndex: request.subtitleStreamIndex,
              quality: quality,
            })
          : null;

      if (readied !== null) {
        void beginReadiedSession(readied.sessionId, clientId);
      }

      const outcome =
        keptSource !== undefined
          ? ({ kind: "started", session: aKeptSession(request.mediaId, keptSource) } as const)
          : readied !== null
            ? ({ kind: "started", session: readied } as const)
            : await ask(audioStreamIndex, mayPickSound);
      const picksItsOwnSound =
        mayPickSound &&
        outcome.kind === "started" &&
        outcome.session.delivery.kind === "direct" &&
        (audioStreamIndex !== undefined ||
          outcome.session.plan.audio.streamIndex !==
            naturalAudioStreamIndex(film?.audioStreams ?? []));

      if (outcome.kind === "failed") {
        if (outcome.problem === "unreachable") {
          reconnect();
        } else {
          stopAt(outcome.problem, outcome.reason);
        }

        return;
      }

      startedId =
        keptSource === undefined && outcome.session.delivery.kind !== "direct"
          ? outcome.session.sessionId
          : null;

      if (isAbandoned()) {
        if (startedId !== null) {
          abandonStartedSession(startedId, clientId);
        }

        return;
      }

      if (
        startedId !== null &&
        engine !== null &&
        film !== null &&
        !isStreamedNatively(deviceProfile, outcome.session.plan, film, audioStreamIndex)
      ) {
        abandonStartedSession(startedId, clientId);
        engineRefusedRef.current = true;
        setRequest((asked) => ({ ...asked, startedBecause: "engine" }));

        return;
      }

      setSessionMadeFor({
        isCast: request.isCast === true,
        burnInSubtitleId: request.burnInSubtitleId,
      });
      setSession(
        picksItsOwnSound && audioStreamIndex !== undefined
          ? {
              ...outcome.session,
              plan: {
                ...outcome.session.plan,
                audio: { ...outcome.session.plan.audio, streamIndex: audioStreamIndex },
              },
            }
          : outcome.session,
      );

      const { sessionId } = outcome.session;
      const isHls = outcome.session.delivery.kind !== "direct";
      const directOrigin = originElsewhere(
        outcome.session.delivery.kind === "direct"
          ? outcome.session.delivery.url
          : outcome.session.delivery.manifestUrl,
        window.location.origin,
      );
      const goesThroughThisServer = (): boolean => {
        if (directOrigin === null || theRefusedOrigins().has(directOrigin) || isAbandoned()) {
          return false;
        }

        theRefusedOrigins().add(directOrigin);

        const at = placeRef.current?.read();

        void (async () => {
          const found = await cache
            .ensureQueryData(libraryQueries.detail(request.mediaId))
            .catch(() => null);
          const server =
            (found === null ? null : originOfRef.current(found.libraryId)?.name) ??
            new URL(directOrigin).host;

          toast(t("screens.videoPlayer.couldNotReachNameDirectly", { name: server }), {
            where: PLAYER_TOASTS,
            compact: true,
          });
          await new Promise((settle) => {
            setTimeout(settle, POLICY_REPORTED_WITHIN_MS);
          });
          await reportPlaybackNote(
            {
              kind: "directRefused",
              mediaId: request.mediaId,
              sessionId: outcome.session.sessionId,
              server,
              origin: directOrigin,
              why: refusedByPolicy().has(directOrigin) ? "policy" : "network",
            },
            clientId,
          );
        })();
        setRequest((asked) => ({
          ...asked,
          startSeconds: Math.floor(at ?? asked.startSeconds),
          startedBecause: "recovering",
        }));

        return true;
      };
      const startAgainAt = (atSeconds: number): boolean => {
        const recovering = recoverOrGiveUp(recoveriesRef.current, Date.now());

        if (!recovering.shouldRecover) {
          return false;
        }

        recoveriesRef.current = recovering.recoveries;
        setRequest((asked) => ({
          ...asked,
          startSeconds: Math.floor(atSeconds),
          hasPlayed: true,
          startedBecause: "recovering",
        }));

        return true;
      };
      const convertInstead = (
        fault: { category: number; code?: number } | null,
        atSeconds = placeRef.current?.read(),
      ): boolean => {
        const next =
          keptSource === undefined
            ? whatToConvertNext({ plan: outcome.session.plan, converted: request.converted, fault })
            : null;

        if (next === null) {
          return false;
        }

        setRequest((asked) => ({
          ...asked,
          converted: next,
          startSeconds: Math.floor(atSeconds ?? asked.startSeconds),
          startedBecause: "converting",
        }));

        return true;
      };

      heartbeatInterval = setInterval(() => {
        if (isHls) {
          const current = videoRef.current;
          const playing = current !== null && !current.paused;

          void heartbeatPlaybackSession(sessionId, playing, clientId).then((answer) => {
            if (answer === "gone") {
              reconnect();
            }
          });
        }
      }, HEARTBEAT_INTERVAL_MILLISECONDS);

      presenceHealthInterval = setInterval(() => {
        reportPresenceHeartbeat(clientId);
      }, PRESENCE_HEALTH_INTERVAL_MILLISECONDS);

      const element = videoRef.current;

      if (element === null) {
        return;
      }

      noteProgress = () => {
        if (element.currentTime - request.startSeconds > 1) {
          hasPlayedRef.current = true;
          comebacksRef.current = [];
        }
      };
      element.addEventListener("timeupdate", noteProgress);
      progressOn = element;
      place = followPlace(element, request.startSeconds);
      placeRef.current = place;

      await settledRef.current;

      if (isAbandoned()) {
        return;
      }

      try {
        const heard =
          film?.audioStreams.findIndex(
            (stream) =>
              stream.index ===
              ((picksItsOwnSound ? audioStreamIndex : undefined) ??
                outcome.session.plan.audio.streamIndex),
          ) ?? -1;
        const isTheEngines =
          outcome.session.delivery.kind === "direct" &&
          engine !== null &&
          film !== null &&
          pictureRef.current !== null &&
          (picksItsOwnSound ||
            !isPlayedNatively(deviceProfile, {
              container: film.container,
              videoCodec: film.videoCodec,
              audioCodec: film.audioStreams[Math.max(heard, 0)]?.codec ?? "",
            }));
        const route =
          engine === null || film === null
            ? null
            : chooseBrowserRoute(film, engine, window.matchMedia("(dynamic-range: high)").matches);

        if (
          isTheEngines &&
          route !== null &&
          outcome.session.delivery.kind === "direct" &&
          pictureRef.current !== null
        ) {
          const sayWhyTheEngineHandedOver = (fault: EngineFault, atSeconds: number) => {
            void reportPlaybackNote(
              {
                kind: "engineHandedOver",
                mediaId: request.mediaId,
                sessionId: outcome.session.sessionId,
                atSeconds: Math.max(0, atSeconds),
                ...fault,
              },
              clientId,
            );
          };
          const handOver = (fault: EngineFault) => {
            if (isAbandoned()) {
              return;
            }

            engineRefusedRef.current = true;

            const at = placeRef.current?.read();

            sayWhyTheEngineHandedOver(fault, at ?? request.startSeconds);

            setRequest((asked) => ({
              ...asked,
              startSeconds: Math.floor(at ?? asked.startSeconds),
              startedBecause: "engine",
            }));
          };
          const toPlay = {
            element,
            url: outcome.session.delivery.url,
            startSeconds: request.startSeconds,
            audioTrackAt: Math.max(heard, 0),
            onFault: handOver,
          };

          setIsDrawnByTheEngine(route === "webgpu");

          const attached = await (
            route === "webgpu"
              ? attachEngine({
                  ...toPlay,
                  canvas: pictureRef.current,
                  brightness: hdrBrightnessRef.current,
                })
              : attachRemux(toPlay)
          ).catch((error: Error | null) =>
            faultOf("opening", error instanceof Error ? error : null),
          );

          if (!("detach" in attached)) {
            if (attached.stage === "opening" && goesThroughThisServer()) {
              return;
            }

            if (!isAbandoned()) {
              engineRefusedRef.current = true;
              sayWhyTheEngineHandedOver(attached, request.startSeconds);
              setRequest((asked) => ({ ...asked, startedBecause: "engine" }));
            }

            return;
          }

          if (isAbandoned()) {
            void attached.detach();

            return;
          }

          const original = outcome.session.delivery.url;
          const copies = outcome.session.keptCopies;
          const isHdrScreen = window.matchMedia("(dynamic-range: high)").matches;
          const take = (playing: typeof attached) => {
            const shown = playing.readDelivered();
            const isDrawn = playing.readEngine().route === "webgpu";

            enginePictureRef.current =
              isDrawn &&
              pictureRef.current !== null &&
              shown.width !== null &&
              shown.height !== null
                ? { canvas: pictureRef.current, width: shown.width, height: shown.height }
                : null;
            teardown = playing.detach;
            releaseRef.current = playing.detach;
            deliveredRef.current = playing.readDelivered;
            engineStatsRef.current = playing.readEngine;
            brightenRef.current = playing.setBrightness;
            estimatedRef.current = playing.readEstimatedKbps;
          };

          take(attached);
          setKeptSteps(copies.map((copy) => copy.quality));
          setCanSwitchCopies(true);
          switchCopyRef.current = async (rung) => {
            const copy = copies.find((one) => one.quality === rung) ?? null;
            const url = rung === "original" ? original : copy?.url;
            const canvas = pictureRef.current;

            if (url === undefined || canvas === null || isAbandoned()) {
              return;
            }

            const at = placeRef.current?.read() ?? element.currentTime;
            const wasPlaying = !element.paused;
            const copyRoute = copy === null ? route : chooseBrowserRoute(copy, engine, isHdrScreen);

            await teardown?.();

            const next = await (
              copyRoute === "webgpu"
                ? attachEngine({
                    ...toPlay,
                    url,
                    startSeconds: at,
                    canvas,
                    brightness: hdrBrightnessRef.current,
                  })
                : attachRemux({ ...toPlay, url, startSeconds: at })
            ).catch((error: Error | null) =>
              faultOf("opening", error instanceof Error ? error : null),
            );

            if (!("detach" in next)) {
              handOver(next);

              return;
            }

            if (isAbandoned()) {
              void next.detach();

              return;
            }

            take(next);
            setIsDrawnByTheEngine(copyRoute === "webgpu");
            setBrowserRung(rung);

            if (wasPlaying) {
              void element.play().catch(() => undefined);
            }
          };
        } else if (outcome.session.delivery.kind === "direct") {
          const onRefused = () => {
            const code = element.error?.code;
            const isUnreadable =
              code === ELEMENT_COULD_NOT_DECODE || code === ELEMENT_COULD_NOT_READ;

            if (
              element.readyState === ELEMENT_HAS_NOTHING &&
              (code === ELEMENT_LOST_THE_NETWORK || code === ELEMENT_COULD_NOT_READ) &&
              goesThroughThisServer()
            ) {
              return;
            }

            if (isAbandoned() || (isUnreadable && convertInstead(null))) {
              return;
            }

            if (keptSource !== undefined) {
              stopAt("downloadMissing", element.error?.message ?? null);

              return;
            }

            const decided = problemOfAFault(
              { from: "element", code: code ?? null },
              hasPlayedRef.current,
            );

            if (decided === "reconnect") {
              reconnect();
            } else {
              stopAt(decided, element.error?.message ?? null);
            }
          };

          element.addEventListener("error", onRefused, { once: true });
          teardown = () => {
            element.removeEventListener("error", onRefused);

            return Promise.resolve();
          };
          element.crossOrigin = directOrigin === null ? null : "anonymous";
          element.src = outcome.session.delivery.url;
          setIsPlayingTheFile(true);
        } else {
          const { plan } = outcome.session;
          const source = await cache
            .ensureQueryData(libraryQueries.detail(request.mediaId))
            .catch(() => null);
          const attached = await attachShaka({
            element,
            manifestUrl: manifestToLoad(outcome.session.delivery).url,
            startSeconds: request.startSeconds,
            buffer: bufferFor(
              plan.video.kind === "transcode"
                ? plan.video.maxBitrateKbps
                : (source?.bitrateKbps ?? null),
            ),
            connections: readPlaybackPreferences().connections,
            place,
            onFault: (fault, atSeconds) => {
              if (
                fault.severity >= CRITICAL &&
                (fault.category === NETWORK || fault.category === MANIFEST) &&
                goesThroughThisServer()
              ) {
                return;
              }

              if (fault.severity < CRITICAL || isAbandoned() || convertInstead(fault, atSeconds)) {
                return;
              }

              const decided = problemOfAFault(
                { from: "engine", category: fault.category, code: fault.code },
                hasPlayedRef.current,
              );

              if (fault.category === MEDIA && decided === "damaged" && startAgainAt(atSeconds)) {
                return;
              }

              if (decided === "reconnect") {
                reconnect(atSeconds);
              } else {
                stopAt(decided, `${fault.category.toString()}/${fault.code.toString()}`);
              }
            },
            onRecovered: (refusedAtSeconds) => {
              if (isAbandoned() || convertInstead(null, refusedAtSeconds)) {
                return;
              }

              const recovering = recoverOrGiveUp(recoveriesRef.current, Date.now());

              if (!recovering.shouldRecover) {
                const decided = problemOfAFault(
                  { from: "element", code: ELEMENT_COULD_NOT_DECODE },
                  hasPlayedRef.current,
                );

                if (decided === "reconnect") {
                  reconnect(refusedAtSeconds);
                } else {
                  stopAt(decided, null);
                }

                return;
              }

              recoveriesRef.current = recovering.recoveries;

              void reportPlaybackNote(
                {
                  kind: "recovered",
                  mediaId: request.mediaId,
                  sessionId: startedId,
                  atSeconds: Math.max(0, refusedAtSeconds),
                },
                clientId,
              );

              if (
                Math.abs(element.currentTime - refusedAtSeconds) > BACK_WHERE_IT_WAS_WITHIN_SECONDS
              ) {
                element.currentTime = refusedAtSeconds;
              }
            },
          });

          if (isAbandoned()) {
            void attached.detach();

            return;
          }

          teardown = attached.detach;
          releaseRef.current = attached.detach;
          deliveredRef.current = attached.readDelivered;
          estimatedRef.current = attached.readEstimatedKbps;
          ladderRef.current = attached.readLadder;
        }

        if (
          request.startSeconds > 0 &&
          outcome.session.delivery.kind === "direct" &&
          !isTheEngines
        ) {
          element.currentTime = request.startSeconds;
        }

        if (!isAbandoned() && !hasStopped) {
          attachedForRef.current = request.mediaId;
          hasMovedOnRef.current = false;
          setState("playing");
          setPosition(element.currentTime);

          if (request.isCast !== true) {
            start(element, !isTheEngines);
          }

          const still = { frames: -1, at: 0, checks: 0 };

          pictureWatch = setInterval(() => {
            const quality =
              element.paused ||
              element.videoWidth === 0 ||
              document.visibilityState !== "visible" ||
              !("getVideoPlaybackQuality" in element)
                ? null
                : element.getVideoPlaybackQuality();

            if (quality === null) {
              still.frames = -1;
              still.checks = 0;

              return;
            }

            const hasMoved = element.currentTime - still.at > STILL_PICTURE_MOVES_SECONDS;

            still.checks =
              quality.totalVideoFrames === still.frames && hasMoved ? still.checks + 1 : 0;
            still.frames = quality.totalVideoFrames;
            still.at = element.currentTime;

            if (still.checks < STILL_PICTURE_CHECKS) {
              return;
            }

            clearInterval(pictureWatch ?? undefined);

            if (!convertInstead(null, element.currentTime)) {
              stopAt(
                "damaged",
                t("client.playback.playbackProblems.thePictureStoppedWhileTheSound"),
              );
            }
          }, PICTURE_WATCH_MS);
        }
      } catch (error) {
        const engine = PlaybackEngineErrorSchema.safeParse(error);

        if (!engine.success) {
          stopAt("playerBroke", error instanceof Error ? error.message : null);

          return;
        }

        const fault = {
          category: engine.data.category,
          ...(engine.data.code === undefined ? {} : { code: engine.data.code }),
        };

        if (
          (fault.category === NETWORK || fault.category === MANIFEST) &&
          goesThroughThisServer()
        ) {
          return;
        }

        if (isAbandoned() || convertInstead(fault, request.startSeconds)) {
          return;
        }

        const decided = problemOfAFault({ from: "engine", ...fault }, hasPlayedRef.current);

        if (decided === "reconnect") {
          reconnect();
        } else {
          stopAt(
            decided,
            `${engine.data.category.toString()}/${(engine.data.code ?? 0).toString()}`,
          );
        }
      }
    };

    void run();

    return () => {
      controller.abort();
      window.removeEventListener("pagehide", onPageHide);
      clearInterval(startTimerRef.current ?? undefined);
      startTimerRef.current = null;
      clearInterval(heartbeatInterval ?? undefined);
      clearInterval(presenceHealthInterval ?? undefined);
      clearInterval(pictureWatch ?? undefined);
      stopWaiting?.();

      if (noteProgress !== null) {
        progressOn?.removeEventListener("timeupdate", noteProgress);
      }

      place?.stop();

      if (placeRef.current === place) {
        placeRef.current = null;
      }

      settledRef.current = Promise.resolve(teardown?.()).catch(() => undefined);
      releaseRef.current = null;

      if (startedId !== null) {
        void stopPlaybackSession(startedId, clientId);
      }
    };
  }, [
    request,
    start,
    reportPresenceHeartbeat,
    deviceProfile,
    media.id,
    media.durationSeconds,
    keptSource,
    rememberWhere,
    cache,
  ]);

  useEffect(
    () =>
      onPresenceEvent((event) => {
        const element = videoRef.current;

        if (event.kind === "stopped") {
          element?.pause();
          setStoppedBy({ problem: "stopped", cause: null, reason: event.reason });
          setState("failed");

          return;
        }

        if (event.kind === "paused") {
          element?.pause();

          toast(event.reason, {
            id: ADMIN_NOTICE,
            where: PLAYER_TOASTS,
            staysUntilDismissed: true,
          });

          return;
        }

        if (event.kind === "message") {
          toast(event.text, {
            where: PLAYER_TOASTS,
            staysUntilDismissed: true,
          });

          return;
        }

        if (event.kind !== "resumed") {
          return;
        }

        dismiss(ADMIN_NOTICE, PLAYER_TOASTS);
        void element?.play();
      }),
    [],
  );

  useEffect(() => {
    if (session === null || isOfflineRef.current) {
      return;
    }

    void sendPresenceHeartbeat(platformInUse().thisClientId(), isPlaying);
  }, [isPlaying, session]);

  useEffect(() => holdWatching(platformInUse().thisClientId(), () => !isOfflineNow()), []);

  useEffect(() => {
    let abandoned = false;

    setTrickplay(null);
    setDetail(null);
    setSubtitleTracks([]);
    setSelectedSubtitleId(SUBTITLES_OFF);
    setSegments([]);
    setChapters([]);
    setSelectedAudioIndex(null);

    let askingAgain: ReturnType<typeof setTimeout> | null = null;

    const askForFrames = () => {
      void fetchTrickplay(media.id).then((found) => {
        if (abandoned) {
          return;
        }

        setTrickplay(found);

        if (found === null) {
          askingAgain = setTimeout(askForFrames, ASK_FOR_FRAMES_AGAIN_EVERY_MS);
        }
      });
    };

    if (keptDownloadId !== undefined) {
      void trickplayForAFile(keptDownloadId).then((kept) => {
        if (abandoned) {
          return;
        }

        if (kept !== null || isOffline) {
          setTrickplay(kept);
        } else {
          askForFrames();
        }
      });
    }

    if (isOffline) {
      return () => {
        abandoned = true;
      };
    }

    if (keptDownloadId === undefined) {
      askForFrames();
    }

    void cache
      .ensureQueryData(libraryQueries.detail(media.id))
      .catch(() => null)
      .then((found) => {
        if (!abandoned) {
          setDetail(found);
        }
      });

    void fetchSegments(media.id)
      .catch(() => [])
      .then((found) => {
        if (!abandoned) {
          setSegments(found);
        }
      });

    void fetchChapters(media.id)
      .catch(() => [])
      .then((found) => {
        if (!abandoned) {
          setChapters(found);
        }
      });

    void fetchSubtitleTracks(media.id)
      .catch(() => [])
      .then((found) => {
        if (abandoned) {
          return;
        }

        setSubtitleTracks(found);

        const remembered = readPlaybackPreferences().subtitleLanguage;

        if (remembered === SUBTITLES_OFF) {
          setSelectedSubtitleId(SUBTITLES_OFF);

          return;
        }

        const continuing = trackForLanguage(found, remembered);

        if (continuing !== null) {
          setSelectedSubtitleId(continuing.id);
        }
      });

    return () => {
      abandoned = true;

      if (askingAgain !== null) {
        clearTimeout(askingAgain);
      }
    };
  }, [media.id, cache, isOffline, keptDownloadId]);

  useEffect(() => {
    if (detail === null || session === null || subtitleTracks.length === 0) {
      return;
    }

    const alreadyDecided = defaultedForRef.current;

    if (alreadyDecided === session.sessionId) {
      return;
    }

    defaultedForRef.current = session.sessionId;

    if (readPlaybackPreferences().subtitleLanguage === SUBTITLES_OFF) {
      return;
    }

    const heard = detail.audioStreams.find(
      (stream) => stream.index === session.plan.audio.streamIndex,
    );
    const forced = defaultTrackId(subtitleTracks, heard?.language ?? null);

    setSelectedSubtitleId((current) => (current === SUBTITLES_OFF ? forced : current));
  }, [detail, session, subtitleTracks]);

  useEffect(() => {
    const chosen = session?.plan.audio.streamIndex;

    if (chosen === undefined || chosen === null) {
      return;
    }

    setSelectedAudioIndex(chosen);
  }, [session]);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", onChange);

    return () => {
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, []);

  useEffect(() => {
    const element = videoRef.current;

    if (element !== null) {
      element.volume = gainFor(volume);
      element.muted = isMuted;
    }

    if (isSilencedByPolicyRef.current) {
      return;
    }

    writePlaybackPreferences({ volume, isMuted, boost });
  }, [volume, isMuted, boost]);

  useEffect(() => {
    hdrBrightnessRef.current = hdrBrightness;
    brightenRef.current?.(hdrBrightness);

    const element = videoRef.current;

    if (element !== null) {
      element.style.filter =
        isToneMappedHere && !isDrawnByTheEngine && hdrBrightness !== 1
          ? `brightness(${hdrBrightness.toString()})`
          : "";
    }

    writePlaybackPreferences({ hdrBrightness });
  }, [hdrBrightness, isToneMappedHere, isDrawnByTheEngine]);

  useEffect(() => {
    const element = videoRef.current;

    if (element !== null) {
      element.playbackRate = playbackRate;
    }
  }, [playbackRate, session]);

  useEffect(() => {
    if (!isShowingStats) {
      return;
    }

    const sample = () => {
      const element = videoRef.current;

      if (element !== null) {
        const nowHealth = readPlaybackHealth(element, frameSkewRef.current);
        const nowDelivered = deliveredRef.current?.() ?? null;

        setHealth(nowHealth);
        setDelivered(nowDelivered);
        setEngineStats(engineStatsRef.current?.() ?? null);
        setStatsHistory((history) =>
          keepRecent(
            history,
            {
              connectionKbps: estimatedRef.current?.() ?? probedRef.current?.() ?? null,
              bitrateKbps: nowDelivered?.bitrateKbps ?? null,
              bufferedAheadSeconds: nowHealth.bufferedAheadSeconds,
            },
            READINGS_KEPT,
          ),
        );
      }
    };

    setStatsHistory([]);
    sample();

    const timer = setInterval(sample, HEALTH_INTERVAL_MILLISECONDS);

    return () => {
      clearInterval(timer);
    };
  }, [isShowingStats]);

  const directUrl =
    isPlayingTheFile && session?.delivery.kind === "direct" ? session.delivery.url : null;

  useEffect(() => {
    if (!isShowingStats || directUrl === null || !/^(?:https?:)?\//u.test(directUrl)) {
      return;
    }

    const probe = probeThroughput(directUrl);

    probedRef.current = probe.readKbps;

    return () => {
      probe.stop();
      probedRef.current = null;
    };
  }, [isShowingStats, directUrl]);

  useEffect(() => {
    if (!isPlaying) {
      setIsIdle(false);

      return;
    }

    const timer = setTimeout(() => {
      setIsIdle(true);
    }, IDLE_MILLISECONDS);

    return () => {
      clearTimeout(timer);
    };
  }, [isPlaying, activity]);

  useEffect(() => {
    setIsResting(false);

    if (!isImmersive || isPlaying || state !== "playing" || isMenuOpen || isShowingStats) {
      return;
    }

    const timer = setTimeout(() => {
      setIsResting(true);
    }, PAUSED_SCREEN_MILLISECONDS);

    return () => {
      clearTimeout(timer);
    };
  }, [isImmersive, isPlaying, activity, state, isMenuOpen, isShowingStats]);

  const duration = media.durationSeconds > 0 ? media.durationSeconds : reportedDuration;
  const keepsAbove = useSavedPlaceToKeep(media.id, startSeconds);
  const reporter = useMemo(
    () => createProgressReporter(media.id, keepsAbove),
    [media.id, keepsAbove],
  );
  const reportReached = useCallback(
    (isLeaving = false) => {
      const reached = reachedRef.current;

      if (isOfflineRef.current || reached.mediaId !== media.id) {
        return Promise.resolve(false);
      }

      return reporter.report(
        { positionSeconds: reached.seconds, durationSeconds: duration, segments },
        { isLeaving },
      );
    },
    [reporter, media.id, duration, segments],
  );

  useEffect(() => {
    reportReachedRef.current = reportReached;
  }, [reportReached]);

  useEffect(
    () => () => {
      theReadiedEpisode().drop();
    },
    [],
  );
  const playingEpisode = episodes.find((episode) => episode.id === media.id);
  const following =
    onSelectEpisode === undefined
      ? null
      : givenFollowing !== undefined
        ? givenFollowing
        : playingEpisode === undefined
          ? null
          : nextEpisode(episodes, playingEpisode);
  const isHeldAtTheEnd = heldAtTheEndOf === media.id;
  const isAsking = stillWatching !== undefined;
  const followsGapless =
    session?.playsEpisodesGapless === true &&
    willCarryOn &&
    following !== null &&
    party === undefined &&
    keptDownloadId === undefined &&
    request.isCast !== true;
  const isFadingOut =
    willCarryOn && following !== null && onSelectEpisode !== undefined && !followsGapless;
  const leaving = isFadingOut ? fadeBeforeTheEnd(position, duration) : 1;
  const arriving = !isArriving
    ? 1
    : arrivedAt === null
      ? 0
      : fadeAfterTheStart(position - arrivedAt);
  const fade = Math.min(leaving, arriving);

  useEffect(() => {
    const element = videoRef.current;

    if (element !== null) {
      element.volume = gainFor(volume) * fade;
    }

    if (!isArriving) {
      fadedOutRef.current = fade < 1;
    }
  }, [fade, volume, isArriving]);

  useEffect(() => {
    if (!fadedOutRef.current) {
      return;
    }

    fadedOutRef.current = false;
    setArrivedAt(null);
    setIsArriving(true);
  }, [media.id]);

  useEffect(() => {
    if (isArriving && arrivedAt === null && isPlaying) {
      setArrivedAt(position);
    }

    if (isArriving && arrivedAt !== null && position - arrivedAt >= 1) {
      setIsArriving(false);
      setArrivedAt(null);
    }
  }, [isArriving, arrivedAt, isPlaying, position]);

  const togglePlay = useCallback(() => {
    const element = videoRef.current;

    if (element === null || state === "failed") {
      return;
    }

    if (party !== undefined) {
      party.onCommand({
        kind: party.isPlaying ? "pause" : "play",
        atSeconds: element.currentTime,
      });

      return;
    }

    if (element.paused) {
      void element.play();

      return;
    }

    element.pause();
  }, [party, state]);

  const seek = useCallback(
    (seconds: number) => {
      const element = videoRef.current;

      if (element === null) {
        return;
      }

      seekedToTheEndRef.current = following !== null && hasReachedTheEnd(seconds, duration);

      if (isHeldAtTheEnd && !seekedToTheEndRef.current) {
        setHeldAtTheEndOf(null);

        if (playsOnFromTheEndRef.current && party === undefined) {
          void element.play().catch(() => {});
        }
      }

      if (party !== undefined) {
        party.onCommand({ kind: "seek", atSeconds: seconds });

        return;
      }

      setPosition(seconds);
      placeRef.current?.seek(seconds);

      element.currentTime = seconds;
    },
    [party, following, duration, isHeldAtTheEnd],
  );

  useNowPlaying({
    media,
    isPlaying,
    positionSeconds: position,
    durationSeconds: duration,
    onTogglePlay: togglePlay,
    onSeek: seek,
  });

  useDiscordPresence({
    media: { ...media, durationSeconds: duration },
    libraryKind: libraries.data?.find((library) => library.id === media.libraryId)?.kind ?? null,
    isPlaying,
    positionSeconds: position,
    isAllowed: whoIsWatching.data?.showsWhatIamWatching ?? false,
    settings: whoIsWatching.data?.discordPresence ?? DEFAULT_DISCORD_PRESENCE,
    party: party === undefined ? null : { id: party.id, size: party.members },
  });

  useEffect(() => {
    saveCaptionStyle(captionStyle);
  }, [captionStyle]);

  const selectedTrack = subtitleTracks.find((track) => track.id === selectedSubtitleId) ?? null;

  const fetchableTrack = selectedTrack?.delivery === "burnIn" ? null : selectedTrack;

  const subtitleFetching = useSubtitleFetching(
    media.id,
    subtitleTracks,
    mayAdminister,
    (tracks, fetched) => {
      setSubtitleTracks(tracks);
      setSelectedSubtitleId(fetched.id);
      writePlaybackPreferences({ subtitleLanguage: fetched.language });
    },
  );

  const chooseSubtitle = useCallback(
    (trackId: string) => {
      setSelectedSubtitleId(trackId);

      const chosen = subtitleTracks.find((track) => track.id === trackId) ?? null;

      writePlaybackPreferences({
        subtitleLanguage: trackId === SUBTITLES_OFF ? SUBTITLES_OFF : (chosen?.language ?? null),
      });

      const wanted =
        chosen?.delivery === "burnIn" && chosen.streamIndex !== null
          ? chosen.streamIndex
          : undefined;

      if (wanted === request.subtitleStreamIndex) {
        return;
      }

      hold(videoRef.current);

      setRequest({
        mediaId: request.mediaId,
        startSeconds: Math.floor(position),
        requestedQuality: request.requestedQuality,
        autoRung: request.autoRung,
        ...(request.audioStreamIndex === undefined
          ? {}
          : { audioStreamIndex: request.audioStreamIndex }),
        ...(wanted === undefined ? {} : { subtitleStreamIndex: wanted }),
        ...(request.converted === undefined ? {} : { converted: request.converted }),
        ...(request.isCast === true ? { isCast: true } : {}),
        startedBecause: "subtitles",
      });
    },
    [
      subtitleTracks,
      request.mediaId,
      request.requestedQuality,
      request.autoRung,
      request.audioStreamIndex,
      request.subtitleStreamIndex,
      request.converted,
      request.isCast,
      position,
      hold,
    ],
  );

  const availableQualitySteps = useMemo(
    () => (detail === null || keptSource !== undefined ? [] : listAvailableQualitySteps(detail)),
    [detail, keptSource],
  );
  const qualityStepsSavingNothing = useMemo(
    () => (detail === null ? [] : stepsThatSaveNothing({ media: detail, profile: deviceProfile })),
    [detail, deviceProfile],
  );

  const qualityStepCosts = useMemo(
    () => (detail === null ? {} : qualityStepCostsFor({ media: detail, profile: deviceProfile })),
    [detail, deviceProfile],
  );

  const autoSteps = useMemo(
    () => availableQualitySteps.filter((step) => !qualityStepsSavingNothing.includes(step)),
    [availableQualitySteps, qualityStepsSavingNothing],
  );

  const moveAutoRung = useCallback(
    (rung: AutoRung) => {
      const element = videoRef.current;

      hold(element);

      if (switchCopyRef.current !== null) {
        void switchCopyRef.current(rung);

        return;
      }

      const at = placeRef.current?.read();

      setRequest((asked) => ({
        ...asked,
        startSeconds: Math.floor(at ?? asked.startSeconds),
        autoRung: rung,
        startedBecause: "quality",
      }));
    },
    [hold],
  );

  useEffect(() => {
    if (state !== "playing") {
      return;
    }

    const read = () => {
      setLadder(ladderRef.current?.() ?? null);
    };

    read();

    const timer = setInterval(read, LADDER_READ_EVERY_MILLISECONDS);

    return () => {
      clearInterval(timer);
    };
  }, [state, session]);

  const isOnALadder = (ladder?.variants ?? 1) > 1;

  useAutoQuality({
    isOn:
      request.requestedQuality === "auto" &&
      state === "playing" &&
      keptSource === undefined &&
      !isOnALadder,
    videoRef,
    readEstimatedKbps: () => estimatedRef.current?.() ?? null,
    current: canSwitchCopies ? (browserRung ?? "original") : request.autoRung,
    steps: canSwitchCopies ? keptSteps : autoSteps,
    sourceBitrateKbps: detail?.bitrateKbps ?? null,
    onChange: moveAutoRung,
  });

  const offerHere =
    following === null
      ? null
      : nextEpisodeOfferAt({ segments, positionSeconds: position, durationSeconds: duration });
  const isInTheEnd = offerHere !== null;
  const nextOffer =
    state === "playing" && (nextHiddenFor !== media.id || isHeldAtTheEnd) ? offerHere : null;

  useEffect(() => {
    if (!isInTheEnd) {
      setNextHiddenFor(null);
    }
  }, [isInTheEnd]);
  const introSkipping = useSkippingIntros({
    mediaId: media.id,
    opensAt: request.startSeconds,
    segments,
    positionSeconds: position,
    isPlaying: state === "playing" && isPlaying,
    isOn: whoIsWatching.data?.skipsIntros === true,
    party,
    onMoveTo: seek,
  });
  const skippedIntro = introSkipping.skipped;
  const watchTheIntro = introSkipping.onWatchIt;

  useEffect(() => {
    if (skippedIntro === null) {
      return;
    }

    toast(t("common.introSkipped"), {
      where: PLAYER_TOASTS,
      compact: true,
      id: INTRO_NOTICE,
      action: { label: t("common.watchTheIntro"), onPress: watchTheIntro },
    });
  }, [skippedIntro, watchTheIntro]);

  const skippable =
    state === "playing" && nextOffer === null && skippedIntro === null
      ? skippableAt(segments, position)
      : null;

  const audioTracks = (keptSource === undefined ? (detail?.audioStreams ?? []) : []).map(
    (stream, position) => ({
      index: stream.index,
      label: describeAudioTrack(
        {
          index: stream.index,
          codec: stream.codec,
          channels: stream.channels,
          language: stream.language,
          title: stream.title,
          isAtmos: stream.isAtmos,
          isDefault: stream.isDefault,
        },
        position + 1,
      ),
    }),
  );

  const changeAudio = useCallback(
    (streamIndex: number) => {
      const element = videoRef.current;

      hold(element);

      const heard = detail?.audioStreams.find((stream) => stream.index === streamIndex);

      if (heard?.language !== undefined && heard.language !== null) {
        writePlaybackPreferences({ audioLanguage: heard.language });
      }

      setSelectedAudioIndex(streamIndex);
      setRequest({
        mediaId: request.mediaId,
        startSeconds: Math.floor(position),
        audioStreamIndex: streamIndex,
        requestedQuality: request.requestedQuality,
        autoRung: request.autoRung,
        ...(request.subtitleStreamIndex === undefined
          ? {}
          : { subtitleStreamIndex: request.subtitleStreamIndex }),
        ...(request.burnInSubtitleId === undefined
          ? {}
          : { burnInSubtitleId: request.burnInSubtitleId }),
        ...(request.converted === undefined ? {} : { converted: request.converted }),
        ...(request.isCast === true ? { isCast: true } : {}),
        startedBecause: "audio",
      });
    },
    [
      request.burnInSubtitleId,
      request.mediaId,
      request.requestedQuality,
      request.autoRung,
      request.subtitleStreamIndex,
      request.converted,
      request.isCast,
      position,
      hold,
      detail,
    ],
  );

  const changeQuality = useCallback(
    (quality: QualityPreference) => {
      const element = videoRef.current;

      hold(element);

      saveQualityPreference(quality);
      setRequest({
        mediaId: request.mediaId,
        startSeconds: Math.floor(position),
        requestedQuality: quality,
        autoRung: "original",
        ...(request.audioStreamIndex === undefined
          ? {}
          : { audioStreamIndex: request.audioStreamIndex }),
        ...(request.subtitleStreamIndex === undefined
          ? {}
          : { subtitleStreamIndex: request.subtitleStreamIndex }),
        ...(request.burnInSubtitleId === undefined
          ? {}
          : { burnInSubtitleId: request.burnInSubtitleId }),
        ...(request.converted === undefined ? {} : { converted: request.converted }),
        ...(request.isCast === true ? { isCast: true } : {}),
        startedBecause: "quality",
      });
    },
    [
      request.burnInSubtitleId,
      request.mediaId,
      request.audioStreamIndex,
      request.subtitleStreamIndex,
      request.converted,
      request.isCast,
      position,
      hold,
    ],
  );

  useEffect(() => {
    if (state !== "playing" || duration <= 0) {
      return;
    }

    const timer = setInterval(() => {
      void reportReached();
    }, REPORT_EVERY_MILLISECONDS);

    return () => {
      clearInterval(timer);
      void reportReached().then(() =>
        cache.invalidateQueries({ queryKey: viewingQueries.progress().queryKey }),
      );
    };
  }, [state, duration, reportReached, cache]);

  const stepFrame = useCallback((direction: number) => {
    const element = videoRef.current;

    if (element === null) {
      return;
    }

    element.pause();

    const at = element.currentTime + direction * frameSecondsRef.current;
    const last = Number.isFinite(element.duration) ? element.duration : at;

    element.currentTime = Math.min(Math.max(at, 0), last);
  }, []);

  const pendingSkipRef = useRef<{ target: number; timer: ReturnType<typeof setTimeout> } | null>(
    null,
  );

  const skip = useCallback(
    (delta: number) => {
      const pending = pendingSkipRef.current;
      const target = Math.min(Math.max((pending?.target ?? position) + delta, 0), duration);

      if (pending !== null) {
        clearTimeout(pending.timer);
      }

      setPosition(target);

      pendingSkipRef.current = {
        target,
        timer: setTimeout(() => {
          pendingSkipRef.current = null;
          seek(target);
        }, SKIPS_SETTLE_MILLISECONDS),
      };
    },
    [seek, position, duration],
  );

  useEffect(
    () => () => {
      if (pendingSkipRef.current !== null) {
        clearTimeout(pendingSkipRef.current.timer);
      }
    },
    [],
  );

  const skipRef = useRef(skip);

  useEffect(() => {
    skipRef.current = skip;
  });

  const toggleMute = () => {
    isSilencedByPolicyRef.current = false;

    if (isMuted || volume === 0) {
      if (volume === 0) {
        setVolume(loudestRef.current);
      }

      setIsMuted(false);

      return;
    }

    setIsMuted(true);
  };

  const toggleMuteRef = useRef(toggleMute);

  useEffect(() => {
    toggleMuteRef.current = toggleMute;
  });

  const lastTapRef = useRef<{ at: number; zone: TapZone } | null>(null);
  const pendingTapRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressClosesAMenuRef = useRef(false);
  const togglePlayRef = useRef(togglePlay);

  useEffect(() => {
    togglePlayRef.current = togglePlay;
  });

  useEffect(
    () => () => {
      if (pendingTapRef.current !== null) {
        clearTimeout(pendingTapRef.current);
      }
    },
    [],
  );

  const forgetPendingTap = () => {
    if (pendingTapRef.current !== null) {
      clearTimeout(pendingTapRef.current);
      pendingTapRef.current = null;
    }
  };

  const onTapStage = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" || hasFinePointer()) {
        return;
      }

      const stage = stageRef.current;
      const now = Date.now();
      const last = lastTapRef.current;

      setIsIdle(false);
      setActivity((count) => count + 1);

      if (pressClosesAMenuRef.current) {
        pressClosesAMenuRef.current = false;
        lastTapRef.current = null;

        return;
      }

      if (
        stage === null ||
        (event.target instanceof Node && controlsRef.current?.contains(event.target) === true)
      ) {
        lastTapRef.current = null;

        return;
      }

      const { left, width } = stage.getBoundingClientRect();
      const zone = tapZoneOf((event.clientX - left) / width, TAP_EDGE);
      const isAgain =
        last !== null && now - last.at < DOUBLE_TAP_MILLISECONDS && last.zone === zone;

      forgetPendingTap();
      lastTapRef.current = { at: now, zone };

      if (isAgain && zone !== "middle") {
        skipRef.current(zone === "back" ? -SKIP_SECONDS : SKIP_SECONDS);
        setCue({ kind: zone === "back" ? "back" : "forward", at: now });

        return;
      }

      if (zone === "middle" && !isAgain) {
        pendingTapRef.current = setTimeout(() => {
          pendingTapRef.current = null;
          togglePlayRef.current();
          setCue({ kind: "toggle", at: Date.now() });
        }, DOUBLE_TAP_MILLISECONDS);
      }
    },
    [setIsIdle, setActivity],
  );

  const isOnThePicture = (target: EventTarget | null) =>
    target instanceof Element &&
    (target === stageRef.current ||
      target instanceof HTMLVideoElement ||
      target instanceof HTMLCanvasElement ||
      target.matches('[data-slot="picture-cover"], [data-slot="episode-fade"]'));

  const onClickStage = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (pressClosesAMenuRef.current) {
      pressClosesAMenuRef.current = false;

      return;
    }

    if (!hasFinePointer() || event.detail !== 1 || !isOnThePicture(event.target)) {
      return;
    }

    forgetPendingTap();
    pendingTapRef.current = setTimeout(() => {
      pendingTapRef.current = null;
      togglePlayRef.current();
      setCue({ kind: "toggle", at: Date.now() });
    }, DOUBLE_TAP_MILLISECONDS);
  };

  const onDoubleClickStage = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!hasFinePointer() || !isOnThePicture(event.target)) {
      return;
    }

    forgetPendingTap();
    toggleFullscreenRef.current();
  };

  const onLeaveStage = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!aLeaveWorthHiding(event.pointerType)) {
        return;
      }

      pointRef.current = null;
      setIsIdle(isPlaying);
    },
    [isPlaying],
  );

  const toggleFullscreen = useCallback(() => {
    const stage = stageRef.current;

    if (stage === null) {
      return;
    }

    const owner: FullscreenOwner = document;
    const target: FullscreenTarget = stage;
    const picture: FullscreenVideo | null = videoRef.current;

    if (isFullscreen) {
      if (owner.exitFullscreen === undefined) {
        picture?.webkitExitFullscreen?.();

        return;
      }

      void owner.exitFullscreen();

      return;
    }

    if (target.requestFullscreen === undefined) {
      picture?.webkitEnterFullscreen?.();

      return;
    }

    void target.requestFullscreen();
  }, [isFullscreen]);

  const toggleFullscreenRef = useRef(toggleFullscreen);

  useEffect(() => {
    toggleFullscreenRef.current = toggleFullscreen;
  });

  useEffect(() => {
    const controls = controlsElement;

    if (controls === null) {
      return;
    }

    setControlsTall(Math.round(controls.getBoundingClientRect().height));

    const watching = new ResizeObserver(([seen]) => {
      const tall = Math.round(seen?.contentRect.height ?? 0);

      setControlsTall((was) => (was === tall ? was : tall));
    });

    watching.observe(controls);

    return () => {
      watching.disconnect();
    };
  }, [controlsElement]);

  const isBarUp = (!isIdle && !isResting) || isShowingStats || isMenuOpen || state === "failed";
  const isBarUpRef = useRef(isBarUp);
  const foundOnScreen = useOnScreen(media.id, onScreen !== undefined);
  const onScreenNow = foundOnScreen === null ? null : onScreenAt(foundOnScreen, position);
  const onScreenWays =
    onScreen === undefined
      ? null
      : {
          onOpenPerson: (personId: number) => {
            onScreen.onOpenPerson(personId, position);
          },
          onOpenAlbum: (albumId: string) => {
            onScreen.onOpenAlbum(albumId, position);
          },
        };

  useEffect(() => {
    if (!isImmersive) {
      return undefined;
    }

    const root = document.documentElement;

    root.dataset["valenceWatching"] = isBarUp ? "shown" : "hidden";

    return () => {
      delete root.dataset["valenceWatching"];
    };
  }, [isImmersive, isBarUp]);

  useEffect(() => {
    isBarUpRef.current = isBarUp;
  });

  useEffect(() => {
    const element = videoRef.current;

    if (element === null || !("requestVideoFrameCallback" in element)) {
      return;
    }

    let handle = 0;
    let previous: number | null = null;

    const measure = (_now: number, metadata: { mediaTime: number }) => {
      if (previous !== null) {
        const gap = metadata.mediaTime - previous;

        if (gap > 0 && gap < 1) {
          frameSecondsRef.current = gap;
        }
      }

      const skew = metadata.mediaTime - element.currentTime;

      if (Math.abs(skew) < MOST_FRAME_SKEW_SECONDS) {
        frameSkewRef.current = skew;
      }

      previous = metadata.mediaTime;
      handle = element.requestVideoFrameCallback(measure);
    };

    handle = element.requestVideoFrameCallback(measure);

    return () => {
      element.cancelVideoFrameCallback(handle);
    };
  }, [session]);

  useEffect(() => {
    if (isImmersive) {
      stageRef.current?.focus({ preventScroll: true });
    }
  }, [isImmersive, media.id]);

  useEffect(() => {
    if (!isImmersive) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      setIsIdle(false);
      setActivity((count) => count + 1);

      if (isAsking) {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return;
      }

      if (
        (event.key === "ArrowLeft" || event.key === "ArrowRight") &&
        target instanceof HTMLElement &&
        target.getAttribute("role") === "slider"
      ) {
        return;
      }

      const shortcuts: Record<string, () => void> = {
        " ": togglePlay,
        k: togglePlay,
        ArrowLeft: () => {
          skipRef.current(-SKIP_SECONDS);
        },
        ArrowRight: () => {
          skipRef.current(SKIP_SECONDS);
        },
        ",": () => {
          stepFrame(-1);
        },
        ".": () => {
          stepFrame(1);
        },
        j: () => {
          skipRef.current(-JUMP_SECONDS);
        },
        l: () => {
          skipRef.current(JUMP_SECONDS);
        },
        f: toggleFullscreen,
        m: () => {
          toggleMuteRef.current();
        },
        c: () => {
          setSelectedSubtitleId((current) =>
            current === SUBTITLES_OFF
              ? (subtitleTracks.find((track) => track.delivery === "text")?.id ?? SUBTITLES_OFF)
              : SUBTITLES_OFF,
          );
        },
      };

      const act = shortcuts[event.key.length === 1 ? event.key.toLowerCase() : event.key];

      if (act === undefined) {
        return;
      }

      event.preventDefault();
      act();
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isImmersive, isAsking, togglePlay, stepFrame, toggleFullscreen, subtitleTracks]);

  useEffect(() => {
    if (!isImmersive) {
      return;
    }

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isFullscreen) {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isImmersive, isFullscreen, onClose]);

  const finish = () => {
    if (attachedForRef.current !== media.id || hasMovedOnRef.current || hasFinishedRef.current) {
      return;
    }

    hasFinishedRef.current = true;
    onProgress?.(
      reachedRef.current.mediaId === media.id ? reachedRef.current.seconds : 0,
      duration,
    );

    if (party?.isTimekeeper === true && party.isPlaying) {
      party.onCommand({ kind: "pause", atSeconds: duration });
    }

    if (seekedToTheEndRef.current) {
      playsOnFromTheEndRef.current = isPlaying;
      setHeldAtTheEndOf(media.id);

      return;
    }

    onEnded?.();
  };

  const playTheNext = () => {
    if (following === null || onSelectEpisode === undefined) {
      return;
    }

    hasMovedOnRef.current = true;
    onProgress?.(duration, duration);
    onSelectEpisode(following);
  };

  /**
   * Makes the next episode ready in the last stretch of this one, so it can follow on with no gap,
   * and lets go of it again where somebody seeks back out of that stretch.
   *
   * @param seconds - Where this episode is.
   */
  const readyTheNext = (seconds: number) => {
    if (!followsGapless || readPlaybackPreferences().directPlaysMore) {
      return;
    }

    const readied = theReadiedEpisode();

    if (!isTimeToReadyAhead(seconds, duration)) {
      if (readied.isReadyingFor(following.id) && !hasReachedTheEnd(seconds, duration)) {
        readied.drop();
      }

      return;
    }

    if (readied.isReadyingFor(following.id)) {
      return;
    }

    const next = following;
    const { requestedQuality, autoRung } = request;
    const rememberedAudio = readPlaybackPreferences().audioLanguage;
    const clientId = platformInUse().thisClientId();

    readied.readyAhead(next.id, async () => {
      const known =
        requestedQuality === "auto" || requestedQuality === "original"
          ? null
          : await cache.ensureQueryData(libraryQueries.detail(next.id)).catch(() => null);
      const quality = qualityToAsk(
        requestedQuality,
        autoRung,
        known === null ? null : (sharpestStepOf(known)?.id ?? null),
      );
      const { audioStreamIndex, audioLanguage } = await soundtrackToAsk(
        cache,
        next.id,
        rememberedAudio,
      );

      return {
        choices: {
          mediaId: next.id,
          startSeconds: 0,
          audioStreamIndex,
          audioLanguage,
          subtitleStreamIndex: undefined,
          quality,
        },
        outcome: await startPlaybackSession(
          next.id,
          deviceProfile,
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
          theRefusedOrigins().list(),
          audioLanguage,
        ),
      };
    });
  };

  const asItPlays = {
    onTimeUpdate: (seconds: number) => {
      if (attachedForRef.current !== media.id || hasMovedOnRef.current) {
        return;
      }

      reachedRef.current = { mediaId: media.id, seconds };
      readyTheNext(seconds);

      if (pendingSkipRef.current === null) {
        setPosition(seconds);
      }

      setHeldFrame(null);
      onProgress?.(seconds, duration);

      if (!hasReachedTheEnd(seconds, duration)) {
        hasFinishedRef.current = false;

        return;
      }

      videoRef.current?.pause();
      finish();
    },
    onDurationChange: setReportedDuration,
    onPlayingChange: (playing: boolean) => {
      setIsPlaying(playing);

      if (!playing) {
        void reportReached();
      }
    },
    onBufferingChange: setIsBuffering,
    onEnded: finish,
  };

  useEffect(() => {
    castTimeRef.current = asItPlays.onTimeUpdate;
  });

  const theTitleBar = (
    <MediaPlayerHeading
      label={describePlaying(media)}
      onClose={onClose}
      closeLabel={t("common.close")}
      actions={<ScreenTimeLeft className="shrink-0 pt-2 text-(--player-ink-soft)" />}
      className={
        isImmersive
          ? cn(
              "z-40 pt-[calc(1rem+env(safe-area-inset-top,0px))] ps-[calc(1rem+env(safe-area-inset-left,0px))] pe-[calc(1rem+env(safe-area-inset-right,0px))]",
              isBarUp ? "" : "[&_*]:pointer-events-none",
            )
          : "static p-0 [background:none] text-text"
      }
    />
  );

  const pausedOn =
    onScreenNow !== null &&
    (onScreenNow.people.length > 0 || onScreenNow.song !== null) &&
    !isPlaying &&
    state === "playing" &&
    isBarUp &&
    !isMenuOpen &&
    !isShowingStats &&
    nextOffer === null
      ? onScreenNow
      : null;

  return (
    <section
      className={isImmersive ? "relative flex h-full flex-col" : "flex flex-col gap-3"}
      onPointerMove={(event) => {
        const last = pointRef.current;

        if (last !== null && last.x === event.clientX && last.y === event.clientY) {
          return;
        }

        pointRef.current = { x: event.clientX, y: event.clientY };

        setIsIdle(false);
        setActivity((count) => count + 1);
      }}
      onPointerLeave={onLeaveStage}
    >
      {isImmersive ? null : theTitleBar}

      <div
        ref={stageRef}
        tabIndex={-1}
        onPointerDown={() => {
          pressClosesAMenuRef.current = isMenuOpen;
        }}
        onPointerUp={onTapStage}
        onClick={onClickStage}
        onDoubleClick={onDoubleClickStage}
        data-resting={isBarUp ? undefined : ""}
        className={cn(
          "group/player text-(--player-ink) [color-scheme:dark] outline-none",
          isImmersive
            ? "relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-void"
            : "relative overflow-hidden rounded-xl bg-void",
          isIdle && !isShowingStats && !isMenuOpen ? "cursor-none" : "cursor-default",
        )}
      >
        {isImmersive ? theTitleBar : null}

        <ProblemScreen
          problem={
            state === "failed" && stoppedBy !== null
              ? describePlaybackProblem(stoppedBy.problem, stoppedBy.reason)
              : null
          }
          details={
            stoppedBy === null
              ? ""
              : describeProblemDetails({
                  problem: stoppedBy.problem,
                  cause: stoppedBy.cause,
                  title: describePlaying(media),
                  positionSeconds: position,
                  how: session?.mode ?? null,
                  sessionId: session?.sessionId ?? null,
                  build: theBuildInfo(),
                })
          }
          onRetry={() => {
            recoveriesRef.current = {};
            comebacksRef.current = [];

            const at = placeRef.current?.read();

            setRequest((asked) => ({
              ...asked,
              startSeconds: Math.floor(at ?? asked.startSeconds),
              startedBecause: "retried",
            }));
          }}
          onSignIn={() => {
            window.location.reload();
          }}
        />

        {state === "reconnecting" ? (
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center">
            <span
              role="status"
              className="rounded-full bg-void/60 px-4 py-2 text-sm font-medium text-(--player-ink) backdrop-blur-md"
            >
              {t("client.playback.playbackProblems.reconnecting")}
            </span>
          </div>
        ) : null}

        <VideoSurface
          label={media.title}
          videoRef={videoRef}
          className={isImmersive ? "h-full w-full object-contain" : ""}
          {...(fetchableTrack === null
            ? {}
            : {
                textTrack: {
                  id: fetchableTrack.id,
                  label: fetchableTrack.label,
                  language: fetchableTrack.language ?? "und",
                  src: subtitleTrackUrl(media.id, fetchableTrack.id),
                },
              })}
          isDrawnElsewhere
          {...asItPlays}
        />

        <PictureCanvas
          canvasRef={pictureRef}
          isShown={isDrawnByTheEngine}
          className="absolute inset-0 size-full"
        />

        <div
          data-slot="picture-cover"
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-void/1 will-change-[opacity]"
        />

        <ContentAdvisory
          certification={detail?.metadata.certification ?? null}
          region={detail?.metadata.certificationRegion ?? null}
          advisories={detail?.metadata.advisories ?? null}
          isShown={isAdvising && advisedFor === media.id}
        />

        <div
          data-slot="episode-fade"
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-void transition-opacity duration-300 ease-linear"
          style={{ opacity: 1 - fade }}
        />

        {fetchableTrack === null ? null : (
          <SubtitleCues
            mediaId={media.id}
            track={fetchableTrack}
            atSeconds={position - subtitleOffset}
            video={videoRef}
            picture={enginePictureRef}
            offsetSeconds={subtitleOffset}
            style={captionStyle}
            isLifted={isBarUp}
            isOverCards={pausedOn !== null}
          />
        )}

        {!isPoppedOut ? null : (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-void text-center">
            <Icon of={PictureInPictureIcon} size={32} className="text-(--player-ink-soft)" />

            <p className="text-sm text-(--player-ink-soft)">
              {t("screens.videoPlayer.playingInAFloatingWindow")}
            </p>

            <Button variant="glass" size="sm" shape="pill" onClick={popOut}>
              {t("screens.videoPlayer.bringItBack")}
            </Button>
          </div>
        )}

        <StageCue cue={cue} isPlaying={isPlaying} />

        <Toaster
          where={PLAYER_TOASTS}
          position="top-center"
          contained
          label={t("common.notifications")}
        />

        {castState !== "connected" ? null : (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-void text-center">
            <Icon of={CastIcon} size={32} className="text-(--player-ink-soft)" />

            <p className="text-sm text-(--player-ink-soft)">{t("common.playingOnAnotherDevice")}</p>

            <p className="max-w-xs text-xs text-(--player-ink-soft)">
              {t("screens.videoPlayer.theControlsBelowStillWorkStopping")}
            </p>
          </div>
        )}

        {heldFrame === null ? null : (
          <div
            role="presentation"
            className="pointer-events-none absolute inset-0 bg-void bg-contain bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${heldFrame.url})` }}
          />
        )}

        {!isSayingSo ? null : (
          <div
            className={cn(
              "pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3",
              "animate-in fade-in-0 duration-[var(--duration-base)] ease-[var(--ease-out)]",
              "motion-reduce:duration-[var(--duration-instant)]",
            )}
          >
            <Spinner
              label={
                party?.isHeld === true
                  ? waitingWord(party.waitingFor)
                  : t(WAITING_FOR_MORE[whatIsPlaying(media)])
              }
              size="lg"
            />

            <p className="rounded-full bg-void/60 px-4 py-1.5 text-sm font-medium text-(--player-ink) backdrop-blur-md">
              {party?.isHeld === true
                ? waitingWord(party.waitingFor)
                : t(WAITING_FOR_MORE[whatIsPlaying(media)])}
            </p>
          </div>
        )}

        {state === "starting" ? (
          <div
            className={
              heldFrame === null
                ? "pointer-events-none absolute inset-0 flex items-center justify-center"
                : "pointer-events-none absolute end-3 top-3 rounded-full bg-void/60 p-2 text-(--player-ink)"
            }
          >
            <Spinner
              label={
                heldFrame === null
                  ? t("screens.videoPlayer.preparingPlayback")
                  : heldFrame.isItemChange
                    ? t("screens.videoPlayer.loadingTheNextEpisode")
                    : t("screens.videoPlayer.changingTheStream")
              }
              size={heldFrame === null ? "lg" : "sm"}
            />
          </div>
        ) : null}

        {isShowingStats ? (
          <motion.div
            drag
            dragControls={statsDrag}
            dragListener={false}
            dragMomentum={false}
            dragElastic={0}
            dragConstraints={stageRef}
            className="pointer-events-none absolute start-3 top-16 z-50 w-[min(32rem,calc(100%-1.5rem))]"
          >
            <StreamStats
              onGrab={(event) => {
                statsDrag.start(event);
              }}
              media={media}
              session={session}
              detail={detail}
              health={health}
              delivered={delivered}
              engine={engineStats}
              sessionStartSeconds={request.startSeconds}
              history={statsHistory}
              {...(party === undefined
                ? {}
                : {
                    party: {
                      isPlaying: party.isPlaying,
                      isHeld: party.isHeld,
                      waitingFor: party.waitingFor,
                      referenceSeconds: party.referenceSeconds,
                      jitterMs: party.jitterMs,
                      members: party.members,
                    },
                  })}
              onClose={() => {
                setIsShowingStats(false);
              }}
            />
          </motion.div>
        ) : null}

        <div
          className="pointer-events-none absolute start-[calc(1rem+env(safe-area-inset-left,0px))] end-[calc(1rem+env(safe-area-inset-right,0px))] z-[15] flex flex-col items-end gap-3 *:pointer-events-auto transition-[bottom] duration-[var(--duration-base)] ease-[var(--ease-out)] motion-reduce:transition-none"
          style={{
            bottom: isBarUp
              ? `calc(${(Math.max(controlsTall, CONTROLS_TALL_AT_LEAST) + CLEAR_OF_THE_CONTROLS * 2).toString()}px + env(safe-area-inset-bottom, 0px))`
              : CLEAR_OF_THE_EDGE,
          }}
        >
          {skippable === null ? null : (
            <Button
              size="lg"
              variant="glass"
              shape="pill"
              icon={SkipForwardFilledIcon}
              onClick={() => {
                seek(skippable.endSeconds);
              }}
            >
              {describeSkip(skippable)}
            </Button>
          )}

          <AnimatePresence>
            {pausedOn === null || onScreenWays === null ? null : (
              <OnScreenStrip now={pausedOn} {...onScreenWays} />
            )}
          </AnimatePresence>

          <AnimatePresence>
            {nextOffer === null || following === null || isMenuOpen ? null : (
              <NextEpisodeCard
                key={following.id}
                episode={following}
                offer={nextOffer}
                isCounting={willCarryOn && !isHeldAtTheEnd}
                onPlay={playTheNext}
                onWatchCredits={() => {
                  setNextHiddenFor(media.id);
                }}
              />
            )}
          </AnimatePresence>
        </div>

        <div
          aria-hidden
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-[14] h-56 [background:var(--player-scrim)] transition-opacity ease-[var(--ease-out)] motion-reduce:transition-none ${
            isBarUp
              ? "opacity-100 duration-[var(--duration-base)]"
              : "opacity-0 duration-[var(--duration-leaving)]"
          }`}
        />

        <div
          ref={holdControls}
          className={`absolute z-[15] bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] start-[calc(1rem+env(safe-area-inset-left,0px))] end-[calc(1rem+env(safe-area-inset-right,0px))] transition-[opacity,translate] ease-[var(--ease-out)] motion-reduce:transition-none ${
            isBarUp
              ? "translate-y-0 opacity-100 duration-[var(--duration-base)]"
              : "pointer-events-none translate-y-2 opacity-0 duration-[var(--duration-leaving)]"
          }`}
        >
          <PlayerControls
            segments={segments}
            chapters={chapters}
            fetchableSubtitles={subtitleFetching.offered}
            fetchingSubtitle={subtitleFetching.fetching}
            onFetchSubtitle={(code) => {
              void subtitleFetching.fetchIn(code);
            }}
            {...(mayFindSubtitles
              ? {
                  onFindSubtitles: () => {
                    setIsFindingSubtitles(true);
                  },
                }
              : {})}
            {...(renderPartyMenu === undefined
              ? {}
              : {
                  partyMenu: renderPartyMenu({
                    isHidden: !isBarUp,
                    isPlaying,
                    onOpenChange: setIsMenuOpen,
                  }),
                })}
            {...(onScreenWays === null || onScreenNow === null
              ? {}
              : {
                  onScreenMenu: (
                    <OnScreenMenu
                      now={onScreenNow}
                      {...onScreenWays}
                      onOpenChange={setIsMenuOpen}
                      isDisabled={state !== "playing"}
                    />
                  ),
                })}
            title={media.title}
            playingId={media.id}
            episodes={episodes}
            following={following}
            {...(onSelectEpisode === undefined ? {} : { onSelectEpisode })}
            {...(watchedFractionFor === undefined ? {} : { watchedFractionFor })}
            {...(shuffle === undefined ? {} : { shuffle })}
            isPlaying={isPlaying}
            position={position}
            duration={duration}
            volume={volume}
            {...(canBoost ? { boost, onBoostChange: setBoost } : {})}
            {...(isToneMappedHere
              ? { hdrBrightness, onHdrBrightnessChange: setHdrBrightness }
              : {})}
            isMuted={isMuted}
            isFullscreen={isFullscreen}
            isShowingStats={isShowingStats}
            playbackRate={playbackRate}
            subtitleTracks={subtitleTracks}
            selectedSubtitleId={selectedSubtitleId}
            audioTracks={audioTracks}
            selectedAudioIndex={selectedAudioIndex}
            availableQualitySteps={availableQualitySteps}
            qualityLimit={qualityLimit}
            originalLabel={detail === null ? t("common.original") : originalLabel(detail)}
            originalStep={detail === null ? null : (sharpestStepOf(detail)?.id ?? null)}
            qualityStepsSavingNothing={qualityStepsSavingNothing}
            qualityStepCosts={qualityStepCosts}
            selectedQuality={
              detail !== null && sharpestStepOf(detail)?.id === request.requestedQuality
                ? "auto"
                : request.requestedQuality
            }
            autoRung={
              isOnALadder && typeof ladder?.activeHeight === "number"
                ? rungOfHeight(ladder.activeHeight)
                : (browserRung ?? request.autoRung)
            }
            isDisabled={state !== "playing"}
            onTogglePlay={togglePlay}
            onSeek={seek}
            onSkip={skip}
            onPlaybackRateChange={setPlaybackRate}
            onSubtitleChange={chooseSubtitle}
            onAudioChange={changeAudio}
            onQualityChange={changeQuality}
            onMenuOpenChange={setIsMenuOpen}
            isShowingRemaining={isShowingRemaining}
            onToggleTimeDisplay={() => {
              setIsShowingRemaining((showing) => {
                writePlaybackPreferences({ showsRemaining: !showing });

                return !showing;
              });
            }}
            captionStyle={captionStyle}
            onCaptionStyleChange={setCaptionStyle}
            onCaptionStyleReset={() => {
              setCaptionStyle(DEFAULT_CAPTION_STYLE);
            }}
            onVolumeChange={(next) => {
              if (next > 0) {
                loudestRef.current = next;
              }

              setVolume(next);
              isSilencedByPolicyRef.current = false;
              setIsMuted(next === 0);
            }}
            onToggleMute={toggleMute}
            onToggleFullscreen={toggleFullscreen}
            {...(hasTelevision
              ? {
                  onPlayOnTv: () => {
                    const element = videoRef.current;

                    element?.pause();
                    setSendingAt(element?.currentTime ?? 0);
                  },
                }
              : {})}
            castState={castState}
            onCast={() => {
              const element = videoRef.current;

              if (element === null) {
                return;
              }

              if (!isReachableOrigin(window.location.origin)) {
                failed(t("screens.videoPlayer.openValenceAtItsAddressOn"), {
                  where: PLAYER_TOASTS,
                  compact: true,
                  id: CAST_NOTICE,
                });

                return;
              }

              dismiss(CAST_NOTICE, PLAYER_TOASTS);

              const context = castContextRef.current;

              if (context !== null) {
                void context.requestSession().catch(() => {});

                return;
              }

              void promptForDevice(element).then((outcome) => {
                if (outcome === "shown" || outcome === "dismissed") {
                  return;
                }

                failed(
                  window.location.protocol === "https:"
                    ? t("screens.videoPlayer.thisBrowserOfferedNoDeviceSafari")
                    : t("screens.videoPlayer.thisBrowserOnlyCastsOverA"),
                  { where: PLAYER_TOASTS, compact: true, id: CAST_NOTICE },
                );
              });
            }}
            {...(canPopOut ? { onPopOut: popOut } : {})}
            isPoppedOut={isPoppedOut}
            onToggleStats={() => {
              setIsShowingStats((showing) => !showing);
            }}
            subtitleOffsetSeconds={subtitleOffset}
            onSubtitleOffsetChange={setSubtitleOffset}
            renderChapterFrame={(seconds: number) => (
              <TrickplayFrame trickplay={trickplay} seconds={seconds} isFluid />
            )}
            renderPreview={(seconds: number) => (
              <TrickplayPreview
                trickplay={trickplay}
                seconds={seconds}
                segment={segmentAt(segments, seconds)}
              />
            )}
          />
        </div>

        {isImmersive && isFullscreen ? (
          <PausedScreen
            media={media}
            isShown={isResting}
            secondsLeft={Math.max(duration - position, 0)}
            {...(stillWatching === undefined ? {} : { asking: stillWatching })}
          />
        ) : null}
      </div>

      {isImmersive && !isFullscreen ? (
        <PausedScreen
          media={media}
          isShown={isResting}
          secondsLeft={Math.max(duration - position, 0)}
          {...(stillWatching === undefined ? {} : { asking: stillWatching })}
        />
      ) : null}

      <PlayOnDialog
        media={sendingAt === null ? null : { id: media.id, title: media.title }}
        startSeconds={sendingAt ?? 0}
        onClose={() => {
          setSendingAt(null);
        }}
        onSent={() => {
          setSendingAt(null);
          onClose();
        }}
      />

      <FindSubtitlesDialog
        media={isFindingSubtitles ? { id: media.id, name: media.title } : null}
        onClose={() => {
          setIsFindingSubtitles(false);
        }}
        onFetched={() => {
          void fetchSubtitleTracks(media.id)
            .catch(() => [])
            .then(setSubtitleTracks);
        }}
      />
    </section>
  );
};

VideoPlayer.displayName = "VideoPlayer";

export { VideoPlayer };
