import type { Permission } from "@ValenceContracts/schemas/Permission";
import { sessionQueries } from "@ValenceClient/query/sessionQueries";
import { NO_PROFILE_CONTROLS } from "@ValenceContracts/constants/NO_PROFILE_CONTROLS";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { summariseDetail } from "@ValenceClient/library/summariseDetail";
import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { libraryQueries } from "@ValenceClient/query/libraryQueries";
import { aboutQueries } from "@ValenceClient/query/aboutQueries";
import { startPlaybackSession } from "@ValenceClient/playback/startPlaybackSession";
import { readAudioLanguage, saveAudioLanguage } from "@ValenceClient/playback/languagePreference";
import { forgetTheReadiedEpisode } from "@ValenceClient/playback/theReadiedEpisode";
import { playbackQueries } from "@ValenceClient/query/playbackQueries";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { MediaDetailSchema } from "@ValenceContracts/schemas/Library";
import { Player } from "@ValenceTv/screens/Player/Player";
import { aWatchParty } from "@ValenceClient/testing/aWatchParty";
import { aWatchPartyStateWith } from "@ValenceClient/testing/aWatchPartyStateWith";
import { aPartyMember } from "@ValenceClient/testing/aPartyMember";
import type { WatchPartyState } from "@ValenceClient/party/useWatchParty";
import { aFakeVideoPlayer as mockAFakeVideoPlayer } from "@ValenceTv/testing/aFakeVideoPlayer";
import type { SubtitleCue } from "@ValenceClient/playback/fetchSubtitleCues";
import type { SubtitleTrack } from "@ValenceClient/playback/fetchSubtitles";
import type { StartedSession } from "@ValenceClient/playback/startPlaybackSession";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import type { MediaSegment } from "@ValenceContracts/schemas/MediaSegment";
import type { ShowDetail } from "@ValenceContracts/schemas/Show";
import type { ViewerProfile } from "@ValenceContracts/schemas/ViewerProfile";
import type { ServerFeature } from "@ValenceContracts/schemas/ServerFeature";
import type { Session } from "@ValenceTv/playback/usePlaybackSession";
import { DEFAULT_DISCORD_PRESENCE } from "@ValenceContracts/schemas/DiscordPresence";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";
import { isTheServerUp } from "@ValenceClient/session/isTheServerUp";
import { reportWhatStopped } from "@ValenceClient/playback/reportWhatStopped";
import { signOutHere } from "@ValenceTv/session/signOutHere";
import { encode } from "uqr";

type Heard = (event: { eventType: string; eventKeyAction?: number }) => void;

type Asked = {
  startSeconds: number;
  audio: number | undefined;
  quality: string | undefined;
  converted?: string | undefined;
  heardIn?: string;
  held?: true;
};

type Controlled = { onPause: () => void; onResume: () => void; onSeek: (seconds: number) => void };

const mockVideo = { current: mockAFakeVideoPlayer() };

const mockSession: { current: Session; asked: Asked[] } = {
  current: { kind: "starting" },
  asked: [],
};

const mockMenu: { back: (() => void) | null } = { back: null };

const mockRing: { isListening: boolean; turn: (degrees: number) => void } = {
  isListening: false,
  turn: () => undefined,
};

const mockControlled: { current: Controlled | null } = { current: null };

const mockRemote = new Set<Heard>();

const mockReport = jest.fn<Promise<boolean>, [string, object]>(() => Promise.resolve(true));

jest.mock("@ValenceClient/session/auth", () => ({
  fetchSession: () => new Promise(() => undefined),
}));

jest.mock("uqr", () => {
  const actual = jest.requireActual<{ encode: (value: string) => object }>("uqr");

  return { ...actual, encode: jest.fn(actual.encode) };
});

jest.mock("@ValenceClient/session/isTheServerUp", () => ({ isTheServerUp: jest.fn() }));
jest.mock("@ValenceClient/playback/reportWhatStopped", () => ({ reportWhatStopped: jest.fn() }));
jest.mock("@ValenceTv/session/signOutHere", () => ({
  signOutHere: jest.fn(() => Promise.resolve()),
}));

jest.mock("expo-video", () => ({
  useVideoPlayer: () => mockVideo.current,
  VideoView: () => null,
}));

jest.mock("@ValenceTv/playback/usePlaybackSession", () => ({
  usePlaybackSession: (
    _mediaId: string,
    startSeconds: number,
    _isPlaying: () => boolean,
    audio: number | undefined,
    quality: string | undefined,
    converted?: string,
    attempt?: number,
    _measure?: () => undefined,
    heardIn?: string,
    isHeld?: boolean,
  ) => {
    mockSession.asked.push({
      startSeconds,
      audio,
      quality,
      converted,
      ...(attempt === undefined || attempt === 0 ? {} : { attempt }),
      ...(heardIn === undefined ? {} : { heardIn }),
      ...(isHeld === true ? { held: true as const } : {}),
    });

    return mockSession.current;
  },
}));

jest.mock("@ValenceClient/playback/startPlaybackSession", () => ({
  ...jest.requireActual<object>("@ValenceClient/playback/startPlaybackSession"),
  startPlaybackSession: jest.fn(() => new Promise(() => undefined)),
}));

jest.mock("@ValenceTv/playback/useRemoteControlled", () => ({
  useRemoteControlled: (controlled: Controlled) => {
    mockControlled.current = controlled;
  },
}));

jest.mock("@ValenceTv/navigation/useMenuButton", () => ({
  useMenuButton: (back: (() => void) | null) => {
    mockMenu.back = back;
  },
}));

jest.mock("@ValenceTv/remote/useRemoteRing", () => ({
  useRemoteRing: (isListening: boolean, onTurn: (degrees: number) => void) => {
    mockRing.isListening = isListening;
    mockRing.turn = onTurn;
  },
}));

jest.mock("@ValenceClient/playback/watchProgress", () => ({
  ...jest.requireActual<object>("@ValenceClient/playback/watchProgress"),
  reportWatchProgress: (mediaId: string, report: object) => mockReport(mediaId, report),
}));

jest.mock("react-native/Libraries/Components/TV/TVEventHandler", () => ({
  __esModule: true,
  default: {
    addListener: (heard: Heard) => {
      mockRemote.add(heard);

      return {
        remove: () => {
          mockRemote.delete(heard);
        },
      };
    },
  },
}));

const MEDIA_ID = "00000000-0000-4000-8000-000000000002";

const LIBRARY_ID = "00000000-0000-4000-8000-00000000f1f1";

const DETAIL = MediaDetailSchema.parse({
  id: MEDIA_ID,
  libraryId: LIBRARY_ID,
  title: "Half Loop",
  year: 2022,
  container: "mkv",
  durationSeconds: 3000,
  videoCodec: "hevc",
  videoRange: "SDR",
  width: 1920,
  height: 1080,
  bitrateKbps: 8000,
  addedAt: "2026-01-01T00:00:00.000Z",
  metadata: {
    hasPoster: true,
    hasBackdrop: true,
    hasLogo: false,
    certification: "15",
    certificationRegion: "GB",
    seriesTitle: "Severance",
    seasonNumber: 1,
    episodeNumber: 2,
  },
  audioStreams: [
    { index: 1, codec: "eac3", channels: 6, language: "eng", isDefault: true, isAtmos: false },
    { index: 2, codec: "aac", channels: 2, language: "fra", isAtmos: false },
  ],
  subtitleStreams: [],
});

const FILM = MediaDetailSchema.parse({
  ...DETAIL,
  title: "Arrival",
  metadata: { hasPoster: true, hasBackdrop: true, hasLogo: false },
});

const THIS_EPISODE = summariseDetail(DETAIL);

const NEXT_EPISODE: MediaSummary = {
  ...THIS_EPISODE,
  id: "00000000-0000-4000-8000-000000000003",
  title: "In Perpetuity",
  episodeNumber: 3,
};

const SHOW: ShowDetail = {
  id: "catalogue-95396",
  libraryId: LIBRARY_ID,
  title: "Severance",
  seasonCount: 1,
  episodeCount: 2,
  latestAddedAt: "2026-01-01T00:00:00.000Z",
  coverMediaId: MEDIA_ID,
  seriesId: null,
  seasons: [{ seasonNumber: 1, episodes: [THIS_EPISODE, NEXT_EPISODE] }],
};

const aTrackOfWords = (
  id: string,
  label: string,
  change: Partial<SubtitleTrack> = {},
): SubtitleTrack => ({
  id,
  language: "en",
  label,
  format: "srt",
  isForced: false,
  isHearingImpaired: false,
  delivery: "text",
  streamIndex: null,
  ...change,
});

const aCue = (from: number, to: number, text: string): SubtitleCue => ({
  from,
  to,
  spans: [
    {
      text,
      fontFamily: null,
      fontHeight: null,
      colour: null,
      opacity: null,
      isBold: false,
      isItalic: false,
      isUnderlined: false,
      isStruckThrough: false,
    },
  ],
  alignment: 2,
  position: null,
  margins: { left: 0, right: 0, vertical: 0 },
  isSign: false,
});

const STARTED: StartedSession = {
  sessionId: "session-1",
  delivery: { kind: "hls", manifestUrl: "/api/sessions/session-1/main.m3u8", dashUrl: null },
  mode: "direct",
  plan: {
    mediaId: MEDIA_ID,
    container: {
      kind: "passthrough",
      reason: { code: "ClientSupportsSource", detail: verbatimMessage("fine") },
    },
    video: {
      kind: "passthrough",
      reason: { code: "ClientSupportsSource", detail: verbatimMessage("fine") },
    },
    audio: {
      kind: "passthrough",
      streamIndex: 1,
      reason: { code: "ClientSupportsSource", detail: verbatimMessage("fine") },
    },
    subtitles: {
      kind: "none",
      reason: { code: "ClientSupportsSource", detail: verbatimMessage("none") },
    },
  },
  warnings: [],
  reuse: null,
  keptCopies: [],
};

const SOURCE = {
  uri: "https://valence.example/api/sessions/session-1/main.m3u8",
  headers: { authorization: "Bearer a-token" },
  contentType: "hls",
} as const;

const READY: Session = { kind: "ready", source: SOURCE, started: STARTED };

const CONVERTING: Session = {
  ...READY,
  started: {
    ...STARTED,
    plan: {
      ...STARTED.plan,
      video: {
        kind: "transcode",
        codec: "h264",
        range: "SDR",
        maxBitrateKbps: 8000,
        maxWidth: 1920,
        maxHeight: 1080,
        reason: { code: "ClientCouldNotPlayTheCopy", detail: verbatimMessage("converted") },
      },
      audio: {
        kind: "transcode",
        streamIndex: 1,
        codec: "aac",
        channels: 2,
        maxBitrateKbps: 384,
        reason: { code: "ClientCouldNotPlayTheCopy", detail: verbatimMessage("converted") },
      },
    },
  },
};

const aViewer = (askStillWatchingAfter: number): ViewerProfile => ({
  id: "00000000-0000-4000-8000-0000000000aa",
  name: "Marques",
  colour: "#3a8ee8",
  avatar: { kind: "initial", font: PLUS_JAKARTA_SANS_AS_STORED },
  askStillWatchingAfter,
  showsWhatIamWatching: false,
  discordPresence: DEFAULT_DISCORD_PRESENCE,
  prefersBestCopy: false,
  showsSeasonalRows: true,
  skipsIntros: false,
  showsOnScreen: true,
  language: null,
  isOwner: true,
  hasPin: false,
  ...NO_PROFILE_CONTROLS,
  mayRequest: true,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
});

type Setup = {
  detail?: typeof DETAIL;
  startSeconds?: number;
  carriedOn?: number;
  segments?: MediaSegment[];
  tracks?: SubtitleTrack[];
  subtitleLanguage?: string;
  audioLanguage?: string;
  startedFrom?: string;
  cues?: Record<string, SubtitleCue[]>;
  styledCues?: Record<string, SubtitleCue[]>;
  show?: ShowDetail | null;
  viewer?: ViewerProfile;
  watchParty?: WatchPartyState;
  features?: ServerFeature[] | "unanswered";
  nextDetail?: typeof DETAIL;
  shuffled?: readonly string[];
  permissions?: Permission[];
};

const draw = async (setup: Setup = {}) => {
  const detail = setup.detail ?? DETAIL;
  const cache = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity, gcTime: Infinity } },
  });
  const onLeave = jest.fn();
  const onNext = jest.fn();

  cache.setQueryData(libraryQueries.detail(MEDIA_ID).queryKey, detail);
  if (setup.nextDetail !== undefined) {
    cache.setQueryData(libraryQueries.detail(NEXT_EPISODE.id).queryKey, setup.nextDetail);
  }

  if (setup.features !== "unanswered") {
    cache.setQueryData(aboutQueries.server().queryKey, {
      features: setup.features ?? ["playback.audioLanguage"],
    });
  }
  cache.setQueryData(playbackQueries.segments(MEDIA_ID).queryKey, setup.segments ?? []);
  cache.setQueryData(playbackQueries.chapters(MEDIA_ID).queryKey, []);
  cache.setQueryData(playbackQueries.subtitleTracks(MEDIA_ID).queryKey, setup.tracks ?? []);
  cache.setQueryData(playbackQueries.trickplay(MEDIA_ID).queryKey, null);
  cache.setQueryData(
    libraryQueries.shows(LIBRARY_ID).queryKey,
    setup.show === undefined || setup.show === null ? [] : [setup.show],
  );

  if (setup.show !== undefined && setup.show !== null) {
    cache.setQueryData(libraryQueries.show(LIBRARY_ID, setup.show.id).queryKey, setup.show);
  }

  for (const [trackId, cues] of Object.entries(setup.cues ?? {})) {
    cache.setQueryData(playbackQueries.plainCues(MEDIA_ID, trackId).queryKey, cues);
  }

  for (const [trackId, cues] of Object.entries(setup.styledCues ?? {})) {
    cache.setQueryData(playbackQueries.styledCues(MEDIA_ID, trackId).queryKey, cues);
  }

  if (setup.permissions !== undefined) {
    cache.setQueryData(sessionQueries.permissions().queryKey, {
      permissions: setup.permissions,
      isAdministrator: false,
    });
  }

  if (setup.viewer !== undefined) {
    cache.setQueryData(profileQueries.watching().queryKey, setup.viewer);
  }

  const screenWith = (watchParty: WatchPartyState | undefined) => (
    <QueryClientProvider client={cache}>
      <Player
        mediaId={MEDIA_ID}
        startSeconds={setup.startSeconds ?? 0}
        {...(setup.subtitleLanguage === undefined
          ? {}
          : { subtitleLanguage: setup.subtitleLanguage })}
        {...(setup.audioLanguage === undefined ? {} : { audioLanguage: setup.audioLanguage })}
        {...(setup.startedFrom === undefined ? {} : { startedFrom: setup.startedFrom })}
        carriedOn={setup.carriedOn ?? 0}
        {...(setup.shuffled === undefined ? {} : { shuffled: setup.shuffled })}
        onLeave={onLeave}
        onNext={onNext}
        {...(watchParty === undefined ? {} : { watchParty })}
      />
    </QueryClientProvider>
  );
  const screen = screenWith(setup.watchParty);
  const drawn = await render(screen);

  return {
    cache,
    drawn,
    onLeave,
    onNext,
    redraw: () => drawn.rerender(screen),
    redrawIn: (watchParty: WatchPartyState) => drawn.rerender(screenWith(watchParty)),
  };
};

const tell = (
  event: string,
  payload: Record<string, string | number | boolean | null | { message: string }>,
) =>
  act(() => {
    mockVideo.current.tell(event, payload);
  });

const press = (eventType: string, eventKeyAction?: number) =>
  act(() => {
    for (const heard of mockRemote) {
      heard(eventKeyAction === undefined ? { eventType } : { eventType, eventKeyAction });
    }
  });

const menu = () =>
  act(() => {
    mockMenu.back?.();
  });

const playingAt = async (position: number, duration = 3000) => {
  await tell("sourceLoad", { duration });
  await tell("timeUpdate", { currentTime: position });
  await tell("playingChange", { isPlaying: true });
};

describe("Player", () => {
  beforeEach(() => {
    global.fetch = jest.fn(() => new Promise<Response>(() => undefined));
    jest.mocked(startPlaybackSession).mockClear();
    mockVideo.current = mockAFakeVideoPlayer();
    mockSession.current = READY;
    mockSession.asked = [];
    mockMenu.back = null;
    mockControlled.current = null;
    mockReport.mockClear();
    jest.mocked(isTheServerUp).mockReset().mockResolvedValue(true);
    jest.mocked(reportWhatStopped).mockReset();
  });

  afterEach(() => {
    jest.useRealTimers();
    forgetTheReadiedEpisode();
  });

  describe("the soundtrack language remembered", () => {
    const IN_JAPANESE_FIRST = MediaDetailSchema.parse({
      ...DETAIL,
      audioStreams: [
        { index: 1, codec: "aac", channels: 2, language: "jpn", isDefault: true, isAtmos: false },
        { index: 2, codec: "aac", channels: 2, language: "eng", isDefault: false, isAtmos: false },
      ],
    });

    it("asks to hear the next episode in it, though it is the file’s own default", async () => {
      saveAudioLanguage("jpn");

      await draw({ detail: IN_JAPANESE_FIRST });

      expect(mockSession.asked.at(-1)).toMatchObject({ audio: undefined, heardIn: "ja" });
    });

    it("asks an older server for the track itself, however either side spells the language", async () => {
      saveAudioLanguage("ja");

      await draw({ detail: IN_JAPANESE_FIRST, features: [] });

      expect(mockSession.asked.at(-1)?.audio).toBe(1);
      expect(mockSession.asked.at(-1)?.heardIn).toBeUndefined();
    });

    it("hears the language the sender was hearing over the one it remembers", async () => {
      saveAudioLanguage("jpn");

      await draw({ detail: IN_JAPANESE_FIRST, audioLanguage: "eng" });

      expect(mockSession.asked.at(-1)).toMatchObject({ heardIn: "en" });
    });

    it("asks for nothing where nothing was remembered", async () => {
      await draw({ detail: IN_JAPANESE_FIRST });

      expect(mockSession.asked.at(-1)).toEqual({
        startSeconds: 0,
        audio: undefined,
        quality: "original",
      });
    });

    it("starts nothing until the server says what it can do, then one session in it", async () => {
      saveAudioLanguage("jpn");

      const { cache } = await draw({ detail: IN_JAPANESE_FIRST, features: "unanswered" });

      expect(mockSession.asked.length).toBeGreaterThan(0);
      expect(mockSession.asked.every((asked) => asked.held === true)).toBe(true);

      await act(() => {
        cache.setQueryData(aboutQueries.server().queryKey, {
          features: ["playback.audioLanguage"],
        });
      });

      await waitFor(() => {
        expect(mockSession.asked.at(-1)?.held).toBeUndefined();
      });

      const unheld = mockSession.asked.filter((asked) => asked.held !== true);

      expect(unheld.every((asked) => asked.heardIn === "ja" && asked.audio === undefined)).toBe(
        true,
      );
    });

    it("asks for the track itself where the server could not say what it can do", async () => {
      saveAudioLanguage("jpn");
      global.fetch = jest.fn((address: string | URL | Request) =>
        (typeof address === "string"
          ? address
          : "url" in address
            ? address.url
            : address.href
        ).includes("/api/about")
          ? Promise.reject(new Error("offline"))
          : new Promise<Response>(() => undefined),
      );

      await draw({ detail: IN_JAPANESE_FIRST, features: "unanswered" });

      await waitFor(() => {
        expect(mockSession.asked.at(-1)?.held).toBeUndefined();
      });

      const unheld = mockSession.asked.filter((asked) => asked.held !== true);

      expect(unheld.every((asked) => asked.audio === 1 && asked.heardIn === undefined)).toBe(true);
    });

    it("starts straight away where nothing was remembered, whatever the server has said", async () => {
      await draw({ detail: IN_JAPANESE_FIRST, features: "unanswered" });

      expect(mockSession.asked.some((asked) => asked.held === true)).toBe(false);
    });

    it("hands the next episode the language it was sent, or the one chosen since", async () => {
      const { drawn, onNext } = await draw({ show: SHOW, audioLanguage: "eng" });

      await userEvent.press(drawn.getByRole("button", { name: "Next episode" }));

      expect(onNext).toHaveBeenLastCalledWith(NEXT_EPISODE, 0, "eng", undefined);

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Audio, English · 5.1 · EAC3" }));
      await userEvent.press(drawn.getByRole("button", { name: "Français · Stereo · AAC" }));
      await userEvent.press(drawn.getByRole("button", { name: "Next episode" }));

      expect(onNext).toHaveBeenLastCalledWith(NEXT_EPISODE, 0, "fra", undefined);
    });

    it("readies the next episode in the language it was sent, over the one it remembers", async () => {
      saveAudioLanguage("jpn");
      mockSession.current = { ...READY, started: { ...STARTED, playsEpisodesGapless: true } };

      await draw({
        detail: IN_JAPANESE_FIRST,
        show: SHOW,
        nextDetail: IN_JAPANESE_FIRST,
        audioLanguage: "eng",
      });
      await playingAt(2970);

      await waitFor(() => {
        expect(
          jest
            .mocked(startPlaybackSession)
            .mock.calls.find((call) => call[0] === NEXT_EPISODE.id)?.[14],
        ).toBe("en");
      });
    });

    it("readies the next episode to be heard in it", async () => {
      saveAudioLanguage("jpn");
      mockSession.current = { ...READY, started: { ...STARTED, playsEpisodesGapless: true } };

      await draw({ detail: IN_JAPANESE_FIRST, show: SHOW, nextDetail: IN_JAPANESE_FIRST });
      await playingAt(2970);

      await waitFor(() => {
        expect(
          jest.mocked(startPlaybackSession).mock.calls.find((call) => call[0] === NEXT_EPISODE.id),
        ).toBeDefined();
      });

      const readied = jest
        .mocked(startPlaybackSession)
        .mock.calls.find((call) => call[0] === NEXT_EPISODE.id);

      expect(readied?.[4]).toBeUndefined();
      expect(readied?.[12]).toBe("next");
      expect(readied?.[14]).toBe("ja");
    });
  });

  describe("starting", () => {
    it("waits with the player held while the session starts", async () => {
      mockSession.current = { kind: "starting" };

      const { drawn } = await draw();

      expect(drawn.container.queryAll((node) => node.type === "ActivityIndicator")).toHaveLength(1);
      expect(mockVideo.current.pause).toHaveBeenCalled();
      expect(mockVideo.current.replaceAsync).not.toHaveBeenCalled();
    });

    it("opens what the server sent, named for the system, and plays it from where it was asked to start", async () => {
      await draw({ startSeconds: 120 });

      expect(mockVideo.current.replaceAsync).toHaveBeenCalledWith({
        ...SOURCE,
        metadata: { title: "Severance", artist: "S1: E2 · Half Loop" },
      });
      expect(mockVideo.current.currentTime).toBe(120);
      expect(mockVideo.current.play).toHaveBeenCalled();
    });

    it("says which device started it, for a moment as it starts", async () => {
      const { drawn } = await draw({ startedFrom: "Dan’s iPhone" });

      expect(drawn.getByText("Started from Dan’s iPhone")).toBeTruthy();
    });

    it("names a film by its own title, with no episode beneath", async () => {
      await draw({ detail: FILM });

      expect(mockVideo.current.replaceAsync).toHaveBeenCalledWith(
        expect.objectContaining({ metadata: { title: "Arrival" } }),
      );
    });

    it("asks for the session from where it was told to start, at the quality last chosen", async () => {
      platformInUse().store.write("valence.qualityPreference", "720p");

      await draw({ startSeconds: 45 });

      expect(mockSession.asked.at(-1)).toEqual({
        startSeconds: 45,
        audio: undefined,
        quality: "720p",
      });
    });
  });

  describe("when it cannot play", () => {
    it("says what is wrong where the session failed, and goes back", async () => {
      mockSession.current = { kind: "failed", reason: "The file has gone.", problem: "missing" };

      const { drawn, onLeave } = await draw();

      expect(await drawn.findByText("This file is missing")).toBeTruthy();
      expect(drawn.getByText("Error 102")).toBeTruthy();
      expect(reportWhatStopped).toHaveBeenCalledWith(
        expect.objectContaining({ problem: "missing", cause: "The file has gone." }),
      );

      await userEvent.press(drawn.getByRole("button", { name: "Go back" }));

      expect(onLeave).toHaveBeenCalledTimes(1);
    });

    it("asks again with the picture converted where the copied stream would not play", async () => {
      await draw();

      await tell("timeUpdate", { currentTime: 15.4 });
      await tell("statusChange", { status: "error", error: { message: "Bad stream" } });

      await waitFor(() => {
        expect(mockSession.asked.at(-1)).toMatchObject({
          startSeconds: 15.4,
          converted: "picture",
        });
      });
    });

    it("says what the player said went wrong once it has loaded", async () => {
      mockSession.current = CONVERTING;

      const { drawn } = await draw();

      await tell("statusChange", { status: "error", error: { message: "Bad stream" } });

      expect(await drawn.findByText("This format isn’t supported")).toBeTruthy();
      expect(reportWhatStopped).toHaveBeenCalledWith(
        expect.objectContaining({ problem: "unsupported", cause: "Bad stream" }),
      );
    });

    it("says the sign-in ran out when the server turned the television away", async () => {
      mockSession.current = CONVERTING;

      const { drawn } = await draw();

      await tell("statusChange", { status: "error", error: { message: "Error -1013 refused" } });

      expect(await drawn.findByText("You’ve been signed out")).toBeTruthy();

      await userEvent.press(drawn.getByRole("button", { name: "Sign in" }));

      expect(signOutHere).toHaveBeenCalledTimes(1);
    });

    it("reconnects rather than blaming the file, where the server stopped answering", async () => {
      mockSession.current = CONVERTING;
      jest.mocked(isTheServerUp).mockResolvedValue(false);

      const { drawn } = await draw();

      await tell("statusChange", { status: "error", error: { message: "Bad stream" } });

      expect(await drawn.findByText("Reconnecting…")).toBeTruthy();
      expect(drawn.queryByText("This format isn’t supported")).toBeNull();
    });

    it("asks for the session again where the server has forgotten it", async () => {
      jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });
      mockSession.current = { kind: "lost" };

      await draw();
      await act(async () => {
        jest.advanceTimersByTime(3000);
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(mockSession.asked.at(-1)).toMatchObject({ attempt: 1 });
      });
    });

    it("pays no heed to an error while it is still switching streams", async () => {
      mockSession.current = { kind: "starting" };

      await draw();

      await tell("statusChange", { status: "error", error: { message: "Bad stream" } });

      expect(isTheServerUp).not.toHaveBeenCalled();
    });
  });

  describe("the controls", () => {
    it("show what is playing, its year, its rating and the episode", async () => {
      const { drawn } = await draw();

      expect(drawn.getByText("Severance 2022")).toBeTruthy();
      expect(drawn.getByText(/2022/u)).toBeTruthy();
      expect(drawn.getByRole("image", { name: /15/u })).toBeTruthy();
      expect(drawn.getByText("S1: E2 · Half Loop")).toBeTruthy();
    });

    it("pause while playing and play while paused", async () => {
      const { drawn } = await draw();

      await userEvent.press(drawn.getByRole("button", { name: "Play" }));

      expect(mockVideo.current.play).toHaveBeenCalledTimes(2);

      await tell("playingChange", { isPlaying: true });
      await userEvent.press(drawn.getByRole("button", { name: "Pause" }));

      expect(mockVideo.current.pause).toHaveBeenCalledTimes(1);
    });

    it("go back and forward ten seconds, never before the start or past the end", async () => {
      const { drawn } = await draw();

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 5 });

      const [back, forward] = drawn.getAllByRole("button", { name: "10s" });

      if (back === undefined || forward === undefined) {
        throw new Error("The skip buttons were not drawn.");
      }

      await userEvent.press(back);

      expect(mockVideo.current.currentTime).toBe(0);

      await tell("timeUpdate", { currentTime: 2995 });
      await userEvent.press(forward);

      expect(mockVideo.current.currentTime).toBe(3000);
    });

    it("move on to the next episode, with none having followed on untouched", async () => {
      const { drawn, onNext } = await draw({ show: SHOW, carriedOn: 3 });

      await userEvent.press(drawn.getByRole("button", { name: "Next episode" }));

      expect(onNext).toHaveBeenCalledWith(NEXT_EPISODE, 0, undefined, undefined);
    });

    it("hands on the shuffle once it is turned on, this episode counted as played", async () => {
      const { drawn, onNext } = await draw({ show: SHOW });

      await userEvent.press(drawn.getByRole("button", { name: "Shuffle episodes" }));
      await userEvent.press(drawn.getByRole("button", { name: "Next episode" }));

      expect(onNext).toHaveBeenCalledWith(NEXT_EPISODE, 0, undefined, [THIS_EPISODE.id]);
    });

    it("offers nothing to follow once every episode has played in the shuffle", async () => {
      const { drawn } = await draw({ show: SHOW, shuffled: [NEXT_EPISODE.id] });

      expect(drawn.getByRole("button", { name: "Stop shuffling" })).toBeTruthy();
      expect(drawn.queryByRole("button", { name: "Next episode" })).toBeNull();
    });

    it("returns to the order of the programme once shuffling stops", async () => {
      const { drawn, onNext } = await draw({ show: SHOW, shuffled: [NEXT_EPISODE.id] });

      await userEvent.press(drawn.getByRole("button", { name: "Stop shuffling" }));
      await userEvent.press(drawn.getByRole("button", { name: "Next episode" }));

      expect(onNext).toHaveBeenCalledWith(NEXT_EPISODE, 0, undefined, undefined);
    });

    it("offer no next episode for a film", async () => {
      const { drawn } = await draw({ detail: FILM });

      expect(drawn.queryByRole("button", { name: "Next episode" })).toBeNull();
    });

    describe("left alone", () => {
      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      it("go away after a few seconds of playing, and come back at a press", async () => {
        const { drawn } = await draw();

        await playingAt(100);
        await act(() => {
          jest.advanceTimersByTime(4900);
        });

        expect(drawn.getByRole("button", { name: "Pause" })).toBeTruthy();

        await act(() => {
          jest.advanceTimersByTime(200);
        });

        expect(drawn.queryByRole("button", { name: "Pause" })).toBeNull();

        await press("down");

        expect(drawn.getByRole("button", { name: "Pause" })).toBeTruthy();
      });

      it("stay up while paused", async () => {
        const { drawn } = await draw();

        await act(() => {
          jest.advanceTimersByTime(20_000);
        });

        expect(drawn.getByRole("button", { name: "Play" })).toBeTruthy();
      });

      it("let left and right skip ten seconds while they are away, without bringing them back to do it", async () => {
        const { drawn } = await draw();

        await playingAt(100);
        await act(() => {
          jest.advanceTimersByTime(5000);
        });
        await press("left");

        expect(mockVideo.current.currentTime).toBe(90);

        await act(() => {
          jest.advanceTimersByTime(5000);
        });
        await press("right");

        expect(mockVideo.current.currentTime).toBe(110);
        expect(drawn.getByRole("button", { name: "Pause" })).toBeTruthy();
      });
    });
  });

  describe("the remote", () => {
    it("pauses and plays with Play/Pause whatever is showing", async () => {
      await draw();

      await tell("playingChange", { isPlaying: true });
      await press("playPause");

      expect(mockVideo.current.pause).toHaveBeenCalledTimes(1);

      await tell("playingChange", { isPlaying: false });
      await press("playPause");

      expect(mockVideo.current.play).toHaveBeenCalledTimes(2);
    });

    it("skips ten seconds with a remote’s rewind and fast-forward keys, whatever is showing", async () => {
      await draw();

      await playingAt(100);
      mockVideo.current.currentTime = 100;
      await press("rewind");

      expect(mockVideo.current.currentTime).toBe(90);

      await press("fastForward");

      expect(mockVideo.current.currentTime).toBe(110);
    });

    it("leaves left and right to move between the controls while they are up", async () => {
      await draw();

      await playingAt(100);
      mockVideo.current.currentTime = 100;
      await press("right");

      expect(mockVideo.current.currentTime).toBe(100);
    });

    it("lets another device pause, play and move the player", async () => {
      await draw();

      mockControlled.current?.onPause();
      mockControlled.current?.onResume();
      mockControlled.current?.onSeek(321);

      expect(mockVideo.current.pause).toHaveBeenCalledTimes(1);
      expect(mockVideo.current.play).toHaveBeenCalledTimes(2);
      expect(mockVideo.current.currentTime).toBe(321);
    });
  });

  describe("carrying on", () => {
    it("keeps playing where it is when a party is joined, rather than loading it again", async () => {
      const { redrawIn } = await draw();

      await playingAt(1200);
      await redrawIn(aWatchPartyStateWith(jest.fn, { party: aWatchParty({ mediaId: MEDIA_ID }) }));

      expect(mockVideo.current.replaceAsync).toHaveBeenCalledTimes(1);
    });

    it("reconnects where the viewer went back to, not where playing began", async () => {
      jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });
      jest.mocked(isTheServerUp).mockResolvedValueOnce(false).mockResolvedValue(true);

      const { drawn } = await draw({ startSeconds: 1800 });

      await playingAt(1800);
      await playingAt(600);
      await tell("statusChange", { status: "error", error: { message: "Bad stream" } });

      expect(await drawn.findByText("Reconnecting…")).toBeTruthy();

      await act(async () => {
        jest.advanceTimersByTime(10_000);
        await Promise.resolve();
      });

      await waitFor(() => {
        expect(mockSession.asked.at(-1)).toMatchObject({ startSeconds: 600 });
      });
    });
  });

  describe("in a watch party", () => {
    it("leaves starting to the room rather than playing on its own", async () => {
      await draw({
        watchParty: aWatchPartyStateWith(jest.fn, { party: aWatchParty({ mediaId: MEDIA_ID }) }),
      });

      expect(mockVideo.current.replaceAsync).toHaveBeenCalled();
      expect(mockVideo.current.play).not.toHaveBeenCalled();
    });

    it("asks the room to pause and to move, rather than doing either itself", async () => {
      const watchParty = aWatchPartyStateWith(jest.fn, {
        party: aWatchParty({ mediaId: MEDIA_ID }),
      });
      const { drawn } = await draw({ watchParty });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 100 });
      await userEvent.press(drawn.getByRole("button", { name: "Play" }));

      expect(watchParty.send).toHaveBeenCalledWith({ kind: "pause", atSeconds: 100 });

      const [back] = drawn.getAllByRole("button", { name: "10s" });

      if (back === undefined) {
        throw new Error("The skip buttons were not drawn.");
      }

      await userEvent.press(back);

      expect(watchParty.send).toHaveBeenCalledWith({ kind: "seek", atSeconds: 90 });
      expect(mockVideo.current.currentTime).toBe(0);

      mockControlled.current?.onResume();

      expect(watchParty.send).toHaveBeenCalledWith({ kind: "play", atSeconds: 100 });
    });

    it("starts a party from the settings, around what is playing", async () => {
      const watchParty = aWatchPartyStateWith(jest.fn);
      const { drawn } = await draw({ watchParty });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Watch party, Off" }));
      await userEvent.press(drawn.getByRole("button", { name: "Start a watch party" }));

      expect(watchParty.open).toHaveBeenCalledWith(MEDIA_ID, "watch", expect.any(Boolean));
    });

    it("offers no party in the settings to a profile the owner keeps out of them", async () => {
      const { drawn } = await draw({
        watchParty: aWatchPartyStateWith(jest.fn),
        viewer: { ...aViewer(0), mayJoinParties: false },
      });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.queryByRole("button", { name: "Watch party, Off" })).toBeNull();
    });

    it("asks for the password a party wants, and Menu gives up on it", async () => {
      const watchParty = aWatchPartyStateWith(jest.fn, {
        passwordWanted: { partyId: "p-9", wasWrong: false },
      });
      const { drawn } = await draw({ watchParty });

      expect(drawn.getByText("This watch party has a password")).toBeTruthy();

      await menu();

      expect(watchParty.stopAsking).toHaveBeenCalled();
    });

    it("keeps the remote on the password a party asks for, rather than the controls behind it", async () => {
      const watchParty = aWatchPartyStateWith(jest.fn, {
        party: aWatchParty({ mediaId: MEDIA_ID }),
        passwordWanted: { partyId: "p-9", wasWrong: false },
      });
      const { drawn } = await draw({ watchParty });

      await playingAt(100);

      expect(drawn.queryByRole("button", { name: "Pause" })).toBeNull();

      await press("right");
      await press("select");

      expect(watchParty.send).not.toHaveBeenCalled();
      expect(drawn.queryByRole("button", { name: "Pause" })).toBeNull();
      expect(drawn.getByText("This watch party has a password")).toBeTruthy();
    });

    it("brings the controls back once the password is given", async () => {
      const asking = aWatchPartyStateWith(jest.fn, {
        passwordWanted: { partyId: "p-9", wasWrong: false },
      });
      const { drawn, redrawIn } = await draw({ watchParty: asking });

      await playingAt(100);
      await redrawIn({
        ...asking,
        passwordWanted: null,
        party: aWatchParty({ mediaId: MEDIA_ID }),
      });
      await press("select");

      expect(drawn.getByRole("button", { name: "Pause" })).toBeTruthy();
    });

    it("draws the invitation once, not again each time the film or the room moves on", async () => {
      const party = aWatchParty({
        mediaId: MEDIA_ID,
        members: [
          {
            connectionId: "me",
            accountId: "a-1",
            profileId: "pr-1",
            name: "Sam",
            role: "host",
            joinedAtMs: 0,
            isWatching: true,
            isReady: true,
            positionSeconds: 0,
            reportedAtMs: 0,
            bufferedAheadSeconds: 0,
          },
        ],
      });
      const watchParty = aWatchPartyStateWith(jest.fn, { party, referenceSeconds: 0 });
      const { drawn, redrawIn } = await draw({ watchParty });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Watch party, 1 in the party" }));

      expect(drawn.getByRole("button", { name: "Leave" })).toBeTruthy();

      jest.mocked(encode).mockClear();

      for (let second = 1; second <= 10; second += 1) {
        await tell("timeUpdate", { currentTime: second });
        await redrawIn({ ...watchParty, referenceSeconds: second, waitingFor: [] });
      }

      expect(encode).not.toHaveBeenCalled();
    });

    it("says what somebody else in the room did", async () => {
      const { drawn } = await draw({
        watchParty: aWatchPartyStateWith(jest.fn, {
          party: aWatchParty({ mediaId: MEDIA_ID }),
          command: {
            sequence: 1,
            atMs: 1,
            byName: "Jo",
            byConnectionId: "them",
            command: { kind: "pause", atSeconds: 40 },
          },
        }),
      });

      expect(drawn.getByText("Jo paused")).toBeTruthy();
    });
  });

  describe("Menu", () => {
    it("leaves while paused", async () => {
      const { onLeave } = await draw();

      await menu();

      expect(onLeave).toHaveBeenCalledTimes(1);
    });

    it("puts the controls away first while playing, then leaves", async () => {
      const { drawn, onLeave } = await draw();

      await playingAt(100);
      await menu();

      expect(onLeave).not.toHaveBeenCalled();
      expect(drawn.queryByRole("button", { name: "Pause" })).toBeNull();

      await menu();

      expect(onLeave).toHaveBeenCalledTimes(1);
    });

    it("lists the programme’s episodes in the settings, playing the one chosen", async () => {
      const { drawn, onNext } = await draw({ show: SHOW });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Episodes, S1: E2" }));
      await userEvent.press(drawn.getByRole("button", { name: "S1: E3, In Perpetuity" }));

      expect(onNext).toHaveBeenCalledWith(NEXT_EPISODE, 0, undefined, undefined);
    });

    it("closes the episodes without playing anything on choosing the one playing", async () => {
      const { drawn, onNext } = await draw({ show: SHOW });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Episodes, S1: E2" }));
      await userEvent.press(drawn.getByRole("button", { name: "S1: E2, Half Loop" }));

      expect(onNext).not.toHaveBeenCalled();
      expect(drawn.queryByRole("button", { name: "S1: E3, In Perpetuity" })).toBeNull();
    });

    it("offers no episodes for a film", async () => {
      const { drawn } = await draw({ detail: FILM });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.queryByRole("button", { name: /Episodes/ })).toBeNull();
    });

    it("closes the settings, and steps back to them from a choice", async () => {
      const { drawn } = await draw();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Speed, Normal" }));

      expect(drawn.getByRole("button", { name: "1.5×" })).toBeTruthy();

      await menu();

      expect(drawn.getByRole("button", { name: "Speed, Normal" })).toBeTruthy();

      await menu();

      expect(drawn.queryByRole("button", { name: "Speed, Normal" })).toBeNull();
      expect(drawn.getByRole("button", { name: "Settings" })).toBeTruthy();
    });
  });

  describe("scrubbing", () => {
    it("moves a cursor with left and right while on the bar, and jumps there when pressed", async () => {
      const { drawn } = await draw();

      await playingAt(100);
      await fireEvent(drawn.getByRole("button", { name: "Seek" }), "focus");
      await press("right");
      await press("right");

      expect(drawn.getAllByText("2:00")).toHaveLength(2);
      expect(mockVideo.current.currentTime).toBe(0);

      await press("left");

      expect(drawn.getAllByText("1:50")).toHaveLength(2);

      await userEvent.press(drawn.getByRole("button", { name: "Seek" }));

      expect(mockVideo.current.currentTime).toBe(110);
    });

    it("leaves playing where it was when the remote moves off the bar", async () => {
      const { drawn } = await draw();

      await playingAt(100);

      const bar = drawn.getByRole("button", { name: "Seek" });

      await fireEvent(bar, "focus");
      await press("right");
      await fireEvent(bar, "blur");

      expect(drawn.getAllByText("1:40")).toHaveLength(1);
      expect(mockVideo.current.currentTime).toBe(0);
      expect(mockRing.isListening).toBe(false);
    });

    it("keeps the cursor within the title", async () => {
      const { drawn } = await draw();

      await playingAt(4, 3000);
      await fireEvent(drawn.getByRole("button", { name: "Seek" }), "focus");
      await press("left");

      expect(drawn.getAllByText("0:00")).toHaveLength(2);
    });

    it("moves the cursor as a thumb turns round the ring", async () => {
      const { drawn } = await draw();

      await playingAt(100);
      await fireEvent(drawn.getByRole("button", { name: "Seek" }), "focus");

      expect(mockRing.isListening).toBe(true);

      await act(() => {
        mockRing.turn(180);
      });

      expect(drawn.getAllByText("2:10")).toHaveLength(2);
    });

    describe("with a direction held", () => {
      beforeEach(() => {
        jest.useFakeTimers();
      });

      afterEach(() => {
        jest.useRealTimers();
      });

      it("runs the cursor on, faster the longer it is held, until it is let go", async () => {
        const { drawn } = await draw();

        await playingAt(100);
        await fireEvent(drawn.getByRole("button", { name: "Seek" }), "focus");
        await press("longRight", 0);
        await act(() => {
          jest.advanceTimersByTime(300);
        });

        expect(drawn.getAllByText("2:31")).toHaveLength(2);

        await press("longRight", 1);
        await act(() => {
          jest.advanceTimersByTime(1000);
        });

        expect(drawn.getAllByText("2:31")).toHaveLength(2);
      });
    });
  });

  describe("the settings", () => {
    it("name the sound track the server is sending, not the file’s own first choice", async () => {
      mockSession.current = {
        ...READY,
        started: {
          ...STARTED,
          plan: { ...STARTED.plan, audio: { ...STARTED.plan.audio, streamIndex: 2 } },
        },
      };

      const { drawn } = await draw();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.getByRole("button", { name: "Audio, Français · Stereo · AAC" })).toBeTruthy();
    });

    it("list each setting with what it is set to now", async () => {
      const { drawn } = await draw();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.getByRole("button", { name: "Quality, Original" })).toBeTruthy();
      expect(drawn.getByRole("button", { name: "Audio, English · 5.1 · EAC3" })).toBeTruthy();
      expect(drawn.getByRole("button", { name: "Subtitles, Off" })).toBeTruthy();
      expect(drawn.getByRole("button", { name: "Speed, Normal" })).toBeTruthy();
      expect(drawn.getByRole("button", { name: "Stats for nerds, Off" })).toBeTruthy();
    });

    it("change how fast it plays", async () => {
      const { drawn } = await draw();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Speed, Normal" }));

      expect(drawn.getAllByRole("button")).toEqual(
        ["0.5×", "0.75×", "Normal", "1.25×", "1.5×", "2×"].map((name) =>
          drawn.getByRole("button", { name }),
        ),
      );

      await userEvent.press(drawn.getByRole("button", { name: "1.5×" }));

      expect(mockVideo.current.playbackRate).toBe(1.5);

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.getByRole("button", { name: "Speed, 1.5×" })).toBeTruthy();
    });

    it("offer only the qualities the file can give, and restart from where it was at the one chosen", async () => {
      const { drawn } = await draw();

      await tell("timeUpdate", { currentTime: 250 });
      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Quality, Original" }));

      expect(drawn.queryByRole("button", { name: /4K/ })).toBeNull();
      expect(drawn.queryByRole("button", { name: /1440p/ })).toBeNull();
      expect(drawn.getByRole("button", { name: "1080p, up to 4.5 Mbps · ~1.7 GB" })).toBeTruthy();

      await userEvent.press(drawn.getByRole("button", { name: "720p, up to 2.5 Mbps · ~938 MB" }));

      expect(platformInUse().store.read("valence.qualityPreference")).toBe("720p");
      expect(mockSession.asked.at(-1)).toEqual({
        startSeconds: 250,
        audio: undefined,
        quality: "720p",
      });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.getByRole("button", { name: "Quality, 720p" })).toBeTruthy();
    });

    it("leave the session be when the quality in use is chosen again", async () => {
      const { drawn } = await draw();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Quality, Original" }));

      const asked = mockSession.asked.length;

      await userEvent.press(drawn.getByRole("button", { name: "Original (1080p)" }));

      expect(mockSession.asked.slice(asked).every((one) => one.quality === "original")).toBe(true);
      expect(platformInUse().store.read("valence.qualityPreference")).toBeNull();
    });

    it("start a new session from where it was for another sound track", async () => {
      const { drawn } = await draw();

      await tell("timeUpdate", { currentTime: 80 });
      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Audio, English · 5.1 · EAC3" }));
      await userEvent.press(drawn.getByRole("button", { name: "Français · Stereo · AAC" }));

      expect(mockSession.asked.at(-1)).toEqual({ startSeconds: 80, audio: 2, quality: "original" });
      expect(readAudioLanguage()).toBe("fra");

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.getByRole("button", { name: "Audio, Français · Stereo · AAC" })).toBeTruthy();
    });

    it("show the subtitles chosen, and only those sent as text", async () => {
      const { drawn } = await draw({
        tracks: [
          aTrackOfWords("en", "English"),
          aTrackOfWords("burnt", "Signs", { delivery: "burnIn" }),
        ],
        cues: { en: [aCue(20, 25, "Please enjoy each fact equally.")] },
      });

      await tell("timeUpdate", { currentTime: 22 });
      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Subtitles, Off" }));

      expect(drawn.queryByRole("button", { name: "Signs" })).toBeNull();

      await userEvent.press(drawn.getByRole("button", { name: "English" }));

      expect(drawn.getByText("Please enjoy each fact equally.")).toBeTruthy();
    });

    it("move the subtitles later against the picture when asked", async () => {
      const { drawn } = await draw({
        tracks: [aTrackOfWords("en", "English")],
        cues: { en: [aCue(20, 25, "Please enjoy each fact equally.")] },
      });

      await tell("timeUpdate", { currentTime: 20.25 });
      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Subtitles, Off" }));
      await userEvent.press(drawn.getByRole("button", { name: "English" }));

      expect(drawn.getByText("Please enjoy each fact equally.")).toBeTruthy();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Subtitle timing, In sync" }));
      await userEvent.press(drawn.getByRole("button", { name: "+0.50s" }));

      expect(drawn.queryByText("Please enjoy each fact equally.")).toBeNull();
      expect(drawn.getByRole("button", { name: "Subtitle timing, +0.50s" })).toBeTruthy();
    });

    it("draw the subtitles as this television is set to, chosen a part at a time", async () => {
      const { drawn } = await draw({
        tracks: [aTrackOfWords("en", "English")],
        cues: { en: [aCue(20, 25, "Please enjoy each fact equally.")] },
      });

      await tell("timeUpdate", { currentTime: 22 });
      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Subtitles, Off" }));
      await userEvent.press(drawn.getByRole("button", { name: "English" }));
      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Caption settings, 100%" }));
      await userEvent.press(drawn.getByRole("button", { name: "Text colour, White" }));
      await userEvent.press(drawn.getByRole("button", { name: "Yellow" }));

      expect(drawn.getByRole("button", { name: "Text colour, Yellow" })).toBeTruthy();
      expect(drawn.getByText("Please enjoy each fact equally.").parent).toHaveStyle({
        color: "rgba(255, 255, 0, 1)",
      });

      await menu();

      expect(drawn.getByRole("button", { name: "Caption settings, 100%" })).toBeTruthy();
    });

    it.each([
      { permissions: ["media.subtitles" as const], isOffered: true },
      { permissions: [], isOffered: false },
    ])(
      "offer to find subtitles only to somebody who may: %j",
      async ({ permissions, isOffered }) => {
        const { drawn } = await draw({ tracks: [aTrackOfWords("en", "English")], permissions });
        await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
        await userEvent.press(drawn.getByRole("button", { name: "Subtitles, Off" }));

        expect(drawn.queryByRole("button", { name: "Find subtitles…" }) !== null).toBe(isOffered);
      },
    );

    it("offer no timing or caption settings while no subtitles are read", async () => {
      const { drawn } = await draw({ tracks: [aTrackOfWords("en", "English")] });

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.queryByRole("button", { name: /Subtitle timing/ })).toBeNull();
      expect(drawn.queryByRole("button", { name: /Caption settings/ })).toBeNull();
    });

    it("start on forced subtitles in the language being spoken", async () => {
      const { drawn } = await draw({
        tracks: [aTrackOfWords("forced", "English (forced)", { isForced: true, language: "eng" })],
        cues: { forced: [aCue(0, 10, "Lumon")] },
      });

      expect(drawn.getByText("Lumon")).toBeTruthy();
    });

    it("start on the subtitles the phone or browser that sent it was reading", async () => {
      const { drawn } = await draw({
        tracks: [
          aTrackOfWords("en", "English"),
          aTrackOfWords("fr", "Français", { language: "fr" }),
        ],
        cues: { en: [aCue(0, 10, "Hello")], fr: [aCue(0, 10, "Bonjour")] },
        subtitleLanguage: "fr",
      });

      expect(drawn.getByText("Bonjour")).toBeTruthy();
    });

    it("draw a script’s own lines, where it has them", async () => {
      const { drawn } = await draw({
        tracks: [aTrackOfWords("en", "English", { format: "ass" })],
        cues: { en: [aCue(0, 10, "Plain hello")] },
        styledCues: { en: [aCue(0, 10, "Styled hello")] },
        subtitleLanguage: "en",
      });

      expect(drawn.getByText("Styled hello")).toBeTruthy();
      expect(drawn.queryByText("Plain hello")).toBeNull();
    });

    it("draw a script’s plain lines while its own are on their way", async () => {
      const { drawn } = await draw({
        tracks: [aTrackOfWords("en", "English", { format: "ass" })],
        cues: { en: [aCue(0, 10, "Plain hello")] },
        subtitleLanguage: "en",
      });

      expect(drawn.getByText("Plain hello")).toBeTruthy();
      expect(global.fetch).toHaveBeenCalledWith(
        `/api/media/${MEDIA_ID}/subtitles/en/cues?from=0`,
        expect.anything(),
      );
    });

    it("ask a track that is not a script for its plain lines, and nothing else", async () => {
      await draw({ tracks: [aTrackOfWords("en", "English")], subtitleLanguage: "en" });

      expect(global.fetch).toHaveBeenCalledWith(
        `/api/media/${MEDIA_ID}/subtitles/en?from=0`,
        expect.anything(),
      );
      expect(global.fetch).not.toHaveBeenCalledWith(
        expect.stringContaining("/cues"),
        expect.anything(),
      );
    });

    it("ask for no lines while subtitles are off", async () => {
      await draw({ tracks: [aTrackOfWords("en", "English")], subtitleLanguage: "off" });

      expect(global.fetch).not.toHaveBeenCalledWith(
        expect.stringContaining("/subtitles/"),
        expect.anything(),
      );
    });

    it("ask to hear the language the sender was hearing", async () => {
      await draw({ audioLanguage: "fra" });

      expect(mockSession.asked.at(-1)).toMatchObject({ audio: undefined, heardIn: "fr" });
    });

    it("ask to hear the language the sender was hearing where it is the default one", async () => {
      await draw({ audioLanguage: "eng" });

      expect(mockSession.asked.at(-1)).toMatchObject({ audio: undefined, heardIn: "en" });
    });

    it("ask an older server for the soundtrack the sender was hearing, the default one too", async () => {
      await draw({ audioLanguage: "fra", features: [] });

      expect(mockSession.asked.at(-1)?.audio).toBe(2);

      await draw({ audioLanguage: "eng", features: [] });

      expect(mockSession.asked.at(-1)?.audio).toBe(1);
    });

    it("start with no subtitles where the sender had them off, forced ones aside", async () => {
      const { drawn } = await draw({
        tracks: [aTrackOfWords("en", "English")],
        cues: { en: [aCue(0, 10, "Hello")] },
        subtitleLanguage: "off",
      });

      expect(drawn.queryByText("Hello")).toBeNull();
    });

    it("show the stats for nerds over the picture and put them away again", async () => {
      const { drawn } = await draw();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Stats for nerds, Off" }));

      expect(drawn.getByText("Stats for nerds")).toBeTruthy();
      expect(drawn.getByText("session-1")).toBeTruthy();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));
      await userEvent.press(drawn.getByRole("button", { name: "Stats for nerds, On" }));

      expect(drawn.queryByText("session-1")).toBeNull();
    });
  });

  describe("skipping", () => {
    it("offers to skip the intro while it plays, and skips to its end", async () => {
      const { drawn } = await draw({
        segments: [{ kind: "intro", startSeconds: 10, endSeconds: 70, source: "manual" }],
      });

      expect(drawn.queryByRole("button", { name: "Skip Intro" })).toBeNull();

      await tell("timeUpdate", { currentTime: 15 });
      await userEvent.press(drawn.getByRole("button", { name: "Skip Intro" }));

      expect(mockVideo.current.currentTime).toBe(70);
    });

    it("hides the offer while the settings are open", async () => {
      const { drawn } = await draw({
        segments: [{ kind: "recap", startSeconds: 0, endSeconds: 60, source: "manual" }],
      });

      await tell("timeUpdate", { currentTime: 5 });

      expect(drawn.getByRole("button", { name: "Skip Recap" })).toBeTruthy();

      await userEvent.press(drawn.getByRole("button", { name: "Settings" }));

      expect(drawn.queryByRole("button", { name: "Skip Recap" })).toBeNull();
    });
  });

  describe("skipping intros by itself", () => {
    const AT_THE_START: MediaSegment = {
      kind: "intro",
      startSeconds: 0,
      endSeconds: 70,
      source: "manual",
    };

    const inAParty = (role: "host" | "guest") =>
      aWatchPartyStateWith(jest.fn, {
        party: aWatchParty({
          mediaId: MEDIA_ID,
          members: [aPartyMember({ connectionId: "me", role })],
        }),
        meConnectionId: "me",
      });

    it("moves past an intro playback starts in, and says so with a way back", async () => {
      const { drawn } = await draw({
        viewer: { ...aViewer(0), skipsIntros: true },
        segments: [AT_THE_START],
      });

      await playingAt(0);

      expect(mockVideo.current.currentTime).toBe(70);
      expect(drawn.getByText("Intro skipped")).toBeTruthy();
      expect(drawn.queryByRole("button", { name: "Skip Intro" })).toBeNull();

      await userEvent.press(drawn.getByRole("button", { name: "Watch the intro" }));

      expect(mockVideo.current.currentTime).toBe(0);
      expect(drawn.queryByText("Intro skipped")).toBeNull();

      await tell("timeUpdate", { currentTime: 1 });

      expect(mockVideo.current.currentTime).toBe(0);
    });

    it("leaves the intro alone for a profile that watches them", async () => {
      const { drawn } = await draw({ viewer: aViewer(0), segments: [AT_THE_START] });

      await playingAt(0);

      expect(mockVideo.current.currentTime).toBe(0);
      expect(drawn.getByRole("button", { name: "Skip Intro" })).toBeTruthy();
    });

    it("skips for the whole room from the television hosting the party", async () => {
      const watchParty = inAParty("host");

      await draw({
        viewer: { ...aViewer(0), skipsIntros: true },
        segments: [AT_THE_START],
        watchParty,
      });

      await playingAt(0);

      expect(watchParty.send).toHaveBeenCalledWith({ kind: "seek", atSeconds: 70 });
    });

    it("leaves the intro to the room on a television that is not hosting the party", async () => {
      const watchParty = inAParty("guest");

      const { drawn } = await draw({
        viewer: { ...aViewer(0), skipsIntros: true },
        segments: [AT_THE_START],
        watchParty,
      });

      await playingAt(0);

      expect(watchParty.send).not.toHaveBeenCalledWith(expect.objectContaining({ kind: "seek" }));
      expect(drawn.getByRole("button", { name: "Skip Intro" })).toBeTruthy();
    });
  });

  describe("what comes next", () => {
    it("offers the next episode as the credits roll", async () => {
      const { drawn } = await draw({
        show: SHOW,
        segments: [{ kind: "credits", startSeconds: 2800, endSeconds: 3000, source: "manual" }],
      });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2700 });

      expect(drawn.queryByText("S1 E3 · In Perpetuity")).toBeNull();

      await tell("timeUpdate", { currentTime: 2850 });

      expect(drawn.getByText("Next Episode")).toBeTruthy();
      expect(drawn.getByText("S1 E3 · In Perpetuity")).toBeTruthy();
      expect(drawn.queryByRole("button", { name: "Skip Credits" })).toBeNull();
    });

    it("offers it in the last half minute of an episode whose credits are not marked", async () => {
      const { drawn } = await draw({ show: SHOW });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2975 });

      expect(drawn.getByText("S1 E3 · In Perpetuity")).toBeTruthy();
    });

    it("plays it on its own at the end, counting one more followed on", async () => {
      const { onNext } = await draw({ show: SHOW, carriedOn: 1 });

      await tell("playToEnd", {});

      expect(onNext).toHaveBeenCalledWith(NEXT_EPISODE, 2, undefined, undefined);
    });

    it("lets the episode end without carrying on for a kids’ profile", async () => {
      const { onNext, onLeave } = await draw({
        show: SHOW,
        viewer: { ...aViewer(0), isKids: true },
      });

      await tell("playToEnd", {});

      expect(onNext).not.toHaveBeenCalled();
      expect(onLeave).toHaveBeenCalled();
    });

    it("starts the count of episodes followed on untouched again when Play Next is pressed", async () => {
      const { drawn, onNext } = await draw({ show: SHOW, carriedOn: 1 });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2990 });
      await userEvent.press(drawn.getByRole("button", { name: "Play Next" }));

      expect(onNext).toHaveBeenCalledWith(NEXT_EPISODE, 0, undefined, undefined);
    });

    it("counts this episode finished when the next is started during its credits", async () => {
      const { drawn } = await draw({
        show: SHOW,
        segments: [{ kind: "credits", startSeconds: 2700, endSeconds: 3000, source: "manual" }],
      });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2750 });
      await userEvent.press(drawn.getByRole("button", { name: "Play Next" }));
      await drawn.unmount();

      expect(mockReport).toHaveBeenCalledWith(
        MEDIA_ID,
        expect.objectContaining({ positionSeconds: 3000, isFinished: true }),
      );
    });

    it("stays with the credits when asked while they are still rolling", async () => {
      const { drawn, onLeave } = await draw({ show: SHOW });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2990 });
      await userEvent.press(drawn.getByRole("button", { name: "Watch Credits" }));

      expect(drawn.queryByText("S1 E3 · In Perpetuity")).toBeNull();
      expect(onLeave).not.toHaveBeenCalled();
    });

    it("holds at the end for somebody who moved there by hand, rather than carrying on", async () => {
      const { drawn, onNext, onLeave } = await draw({ show: SHOW });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2995 });
      await userEvent.press(drawn.getByRole("button", { name: "Watch Credits" }));

      const [, forward] = drawn.getAllByRole("button", { name: "10s" });

      if (forward === undefined) {
        throw new Error("The skip buttons were not drawn.");
      }

      await userEvent.press(forward);
      await tell("playToEnd", {});

      expect(onNext).not.toHaveBeenCalled();
      expect(onLeave).not.toHaveBeenCalled();
      expect(drawn.getByRole("button", { name: "Play Next" })).toBeTruthy();
    });

    it("keeps the controls away while the card shows, and leaves left and right to it", async () => {
      const { drawn } = await draw({ show: SHOW });

      await playingAt(2990);

      const before = mockVideo.current.currentTime;

      expect(drawn.queryByRole("button", { name: "Settings" })).toBeNull();

      await press("right");
      await press("left");

      expect(mockVideo.current.currentTime).toBe(before);
      expect(drawn.queryByRole("button", { name: "Settings" })).toBeNull();
      expect(drawn.getByRole("button", { name: "Play Next" })).toBeTruthy();
    });

    it("offers the card again after somebody who put it away goes back and returns", async () => {
      const { drawn } = await draw({ show: SHOW });

      await playingAt(2990);
      await menu();

      expect(drawn.queryByRole("button", { name: "Play Next" })).toBeNull();

      await tell("timeUpdate", { currentTime: 2000 });
      await tell("timeUpdate", { currentTime: 2990 });

      expect(drawn.getByRole("button", { name: "Play Next" })).toBeTruthy();
    });

    it("puts the card away with the Menu button, rather than leaving the episode", async () => {
      const { drawn, onLeave } = await draw({ show: SHOW });

      await playingAt(2990);
      await menu();

      expect(onLeave).not.toHaveBeenCalled();
      expect(drawn.queryByRole("button", { name: "Play Next" })).toBeNull();
    });

    it("asks whether anybody is still there once enough have followed on untouched, and waits", async () => {
      const { drawn, onNext } = await draw({ show: SHOW, carriedOn: 2, viewer: aViewer(2) });

      await tell("playToEnd", {});

      expect(drawn.getByText("Are you still watching?")).toBeTruthy();
      expect(onNext).not.toHaveBeenCalled();

      await userEvent.press(drawn.getByRole("button", { name: "Keep watching" }));

      expect(onNext).toHaveBeenCalledWith(NEXT_EPISODE, 0, undefined, undefined);
    });

    it("leaves once the credits have ended and somebody chose to stay", async () => {
      const { drawn, onLeave } = await draw({ show: SHOW, carriedOn: 2, viewer: aViewer(2) });

      await tell("playToEnd", {});
      await userEvent.press(drawn.getByRole("button", { name: "Cancel" }));

      expect(onLeave).toHaveBeenCalledTimes(1);
    });

    it("leaves at the end of a film", async () => {
      const { onLeave } = await draw({ detail: FILM });

      await tell("playToEnd", {});

      expect(onLeave).toHaveBeenCalledTimes(1);
    });

    it("stays on the last frame of a film in a watch party, rather than leaving the party", async () => {
      const { onLeave } = await draw({
        detail: FILM,
        watchParty: aWatchPartyStateWith(jest.fn, { party: aWatchParty({ mediaId: MEDIA_ID }) }),
      });

      await tell("playToEnd", {});

      expect(onLeave).not.toHaveBeenCalled();
    });
  });

  describe("reporting where the viewer is", () => {
    it("says where they stopped as the screen closes", async () => {
      const { drawn } = await draw();

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 100 });
      await drawn.unmount();

      expect(mockReport).toHaveBeenCalledWith(MEDIA_ID, {
        positionSeconds: 100,
        durationSeconds: 3000,
        isFinished: false,
      });
    });

    it("says where they stopped as they pause, and nothing more while it stays paused", async () => {
      await draw();

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 600 });
      await tell("playingChange", { isPlaying: true });
      await tell("playingChange", { isPlaying: false });
      await tell("playingChange", { isPlaying: true });
      await tell("playingChange", { isPlaying: false });

      expect(mockReport).toHaveBeenCalledTimes(1);
      expect(mockReport).toHaveBeenCalledWith(
        MEDIA_ID,
        expect.objectContaining({ positionSeconds: 600 }),
      );
    });

    it("counts it finished once its marked credits begin", async () => {
      const { drawn } = await draw({
        segments: [{ kind: "credits", startSeconds: 2400, endSeconds: 3000, source: "manual" }],
      });

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2450 });
      await drawn.unmount();

      expect(mockReport).toHaveBeenCalledWith(
        MEDIA_ID,
        expect.objectContaining({ positionSeconds: 2450, isFinished: true }),
      );
    });

    it("judges it against how long the library says it runs, not how much stream there is yet", async () => {
      const { drawn } = await draw();

      await tell("sourceLoad", { duration: 12 });
      await tell("timeUpdate", { currentTime: 1 });
      await drawn.unmount();

      expect(mockReport).toHaveBeenCalledWith(MEDIA_ID, {
        positionSeconds: 1,
        durationSeconds: 3000,
        isFinished: false,
      });
    });

    it("counts it finished once the credits are all that is left", async () => {
      const { drawn } = await draw();

      await tell("sourceLoad", { duration: 3000 });
      await tell("timeUpdate", { currentTime: 2995 });
      await drawn.unmount();

      expect(mockReport).toHaveBeenCalledWith(
        MEDIA_ID,
        expect.objectContaining({ positionSeconds: 2995, isFinished: true }),
      );
    });

    it("says nothing before anything has played", async () => {
      const { drawn } = await draw();

      await drawn.unmount();

      expect(mockReport).not.toHaveBeenCalled();
    });
  });
});
