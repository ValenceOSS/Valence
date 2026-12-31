import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { act, fireEvent, render, userEvent, waitFor } from "@testing-library/react-native";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fetchMediaDetail } from "@ValenceClient/library/fetchLibrary";
import { MediaDetailSchema } from "@ValenceContracts/schemas/Library";
import { fetchSegments } from "@ValenceClient/playback/fetchSegments";
import {
  heartbeatPlaybackSession,
  sendPresenceHeartbeat,
  startPlaybackSession,
  stopPlaybackSession,
  stopWatching,
} from "@ValenceClient/playback/startPlaybackSession";
import { reportWatchProgress } from "@ValenceClient/playback/watchProgress";
import { fetchSubtitleTracks } from "@ValenceClient/playback/fetchSubtitles";
import { fetchSubtitleCues } from "@ValenceClient/playback/fetchSubtitleCues";
import { fetchPlainSubtitleCues } from "@ValenceClient/playback/fetchPlainSubtitleCues";
import {
  readAudioLanguage,
  readSubtitleLanguage,
  saveAudioLanguage,
  saveSubtitleLanguage,
} from "@ValenceClient/playback/languagePreference";
import { fetchServerBuildInfo } from "@ValenceClient/about/fetchServerBuildInfo";
import { theCookiesThisPhoneHolds } from "@ValenceMobile/platform/theCookiesThisPhoneHolds";
import { lockAsync, OrientationLock } from "expo-screen-orientation";
import { theFakePlayer } from "@ValenceMobile/testing/theFakePlayer";
import { holdAWindowOf } from "@ValenceMobile/testing/holdAWindowOf";
import { installPlatform } from "@ValenceClient/platform/installPlatform";
import { aFakePlatform } from "@ValenceClient/testing/aFakePlatform";
import { aFakeHeldFiles } from "@ValenceClient/testing/aFakeHeldFiles";
import { rememberWatchedOffline, watchedOffline } from "@ValenceClient/offline/watchedOffline";
import { aWatchParty } from "@ValenceClient/testing/aWatchParty";
import { aWatchPartyStateWith } from "@ValenceClient/testing/aWatchPartyStateWith";
import { Watching } from "@ValenceMobile/components/Watching/Watching";
import { beginReadiedSession } from "@ValenceClient/playback/beginReadiedSession";
import {
  forgetTheReadiedEpisode,
  theReadiedEpisode,
} from "@ValenceClient/playback/theReadiedEpisode";
import { viewingQueries } from "@ValenceClient/query/viewingQueries";
import type { HeldFile } from "@ValenceContracts/schemas/HeldFile";
import type { SubtitleTrack } from "@ValenceClient/playback/fetchSubtitles";
import type { SubtitleCue } from "@ValenceClient/playback/fetchSubtitleCues";
import type { StartedSession, StartOutcome } from "@ValenceClient/playback/startPlaybackSession";
import type { PlaybackPlan } from "@ValenceContracts/schemas/PlaybackPlan";
import type { ReactNode } from "react";
import type { PlaybackProblem } from "@ValenceContracts/schemas/PlaybackProblem";
import { fetchMyPermissions } from "@ValenceClient/session/fetchMyPermissions";
import { isTheServerUp } from "@ValenceClient/session/isTheServerUp";
import { reportWhatStopped } from "@ValenceClient/playback/reportWhatStopped";
import { profileQueries } from "@ValenceClient/query/profileQueries";
import { aProfile } from "@ValenceMobile/testing/aProfile";

jest.mock("@ValenceClient/playback/startPlaybackSession");
jest.mock("@ValenceClient/playback/beginReadiedSession", () => ({
  beginReadiedSession: jest.fn(() => Promise.resolve(true)),
}));
jest.mock("@ValenceClient/library/fetchLibrary");
jest.mock("@ValenceClient/about/fetchServerBuildInfo", () => ({ fetchServerBuildInfo: jest.fn() }));
jest.mock("@ValenceClient/playback/fetchSegments", () => ({
  ...jest.requireActual<object>("@ValenceClient/playback/fetchSegments"),
  fetchSegments: jest.fn(),
}));

jest.mock("@ValenceClient/playback/fetchSubtitles", () => ({
  ...jest.requireActual<object>("@ValenceClient/playback/fetchSubtitles"),
  fetchSubtitleTracks: jest.fn(),
}));
jest.mock("@ValenceClient/playback/fetchSubtitleCues", () => ({
  ...jest.requireActual<object>("@ValenceClient/playback/fetchSubtitleCues"),
  fetchSubtitleCues: jest.fn(),
}));
jest.mock("@ValenceClient/playback/fetchPlainSubtitleCues", () => ({
  fetchPlainSubtitleCues: jest.fn(),
}));

jest.mock("@ValenceClient/playback/fetchChapters", () => ({
  fetchChapters: () => Promise.resolve([]),
}));
jest.mock("@ValenceClient/session/isTheServerUp", () => ({ isTheServerUp: jest.fn() }));
jest.mock("@ValenceClient/session/fetchMyPermissions", () => ({ fetchMyPermissions: jest.fn() }));
jest.mock("@ValenceClient/playback/reportWhatStopped", () => ({ reportWhatStopped: jest.fn() }));
jest.mock("@ValenceClient/playback/watchProgress", () => ({
  REPORT_EVERY_MILLISECONDS: 10_000,
  reportWatchProgress: jest.fn(),
}));

const reason = {
  code: "ClientSupportsSource",
  detail: verbatimMessage("Client declares support"),
} as const;

const A_PLAN: PlaybackPlan = {
  mediaId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  container: { kind: "passthrough", reason },
  video: { kind: "passthrough", reason },
  audio: { kind: "passthrough", streamIndex: 1, reason },
  subtitles: { kind: "none", reason },
};

const around = (children: ReactNode) => (
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    {children}
  </QueryClientProvider>
);

const started = (delivery: StartedSession["delivery"]): StartOutcome => ({
  kind: "started",
  session: {
    sessionId: "a-session",
    delivery,
    mode: "Direct play",
    plan: A_PLAN,
    warnings: [],
    reuse: null,
    keptCopies: [],
  },
});

const aTrack = (id: string, change: Partial<SubtitleTrack> = {}): SubtitleTrack => ({
  id,
  language: "en",
  label: "English",
  format: "subrip",
  isForced: false,
  isHearingImpaired: false,
  delivery: "text",
  streamIndex: null,
  ...change,
});

const aLine = (from: number, to: number, text: string): SubtitleCue => ({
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

const refused = (problem: PlaybackProblem, why = "No."): StartOutcome => ({
  kind: "failed",
  reason: why,
  problem,
});

beforeEach(() => {
  holdAWindowOf(393, 852);
  jest.mocked(startPlaybackSession).mockReset();
  jest.mocked(stopPlaybackSession).mockReset().mockResolvedValue();
  jest.mocked(stopWatching).mockReset().mockResolvedValue();
  jest.mocked(heartbeatPlaybackSession).mockReset().mockResolvedValue("alive");
  jest.mocked(isTheServerUp).mockReset().mockResolvedValue(true);
  jest
    .mocked(fetchMyPermissions)
    .mockReset()
    .mockResolvedValue({ permissions: [], isAdministrator: false });
  jest.mocked(reportWhatStopped).mockReset();
  jest.mocked(reportWatchProgress).mockReset().mockResolvedValue(true);
  jest.mocked(fetchSegments).mockReset().mockResolvedValue([]);
  jest.mocked(fetchSubtitleTracks).mockReset().mockResolvedValue([]);
  jest.mocked(fetchSubtitleCues).mockReset().mockResolvedValue(null);
  jest.mocked(fetchPlainSubtitleCues).mockReset().mockResolvedValue([]);
  jest.mocked(theCookiesThisPhoneHolds).mockReset().mockResolvedValue(null);
  jest.mocked(lockAsync).mockReset().mockResolvedValue();
  jest
    .mocked(fetchMediaDetail)
    .mockReset()
    .mockReturnValue(new Promise(() => undefined));
  jest
    .mocked(fetchServerBuildInfo)
    .mockReset()
    .mockResolvedValue({ features: ["playback.audioLanguage"] });
  theFakePlayer.currentTime = 420;
  theFakePlayer.duration = 6960;
});

afterEach(() => {
  jest.useRealTimers();
  forgetTheReadiedEpisode();
});

const KEPT: HeldFile = {
  downloadId: "00000000-0000-4000-8000-000000000001",
  mediaId: "00000000-0000-4000-8000-000000000002",
  seriesId: null,
  seriesTitle: "Ted",
  title: "My Two Dads",
  quality: "480p",
  durationSeconds: 1500,
  ofBytes: null,
  state: "here",
  bytes: 250_000_000,
  bytesPerSecond: null,
  failure: null,
  keptAt: "2026-09-29T00:00:00.000Z",
  hasPoster: true,
  hasStill: false,
  hasTrickplay: true,
};

/**
 * A phone holding downloads, whose kept thumbnails are read by the given function.
 *
 * @param trickplayFor - How the kept thumbnails are read.
 */
const aPhoneKeeping = (trickplayFor = jest.fn(() => Promise.resolve(null))) => {
  installPlatform(
    aFakePlatform({ canKeepFiles: () => true, held: { ...aFakeHeldFiles().held, trickplayFor } }),
  );

  return trickplayFor;
};

describe("Watching", () => {
  it("waits in the player without words, and can still be left", async () => {
    jest.mocked(startPlaybackSession).mockReturnValue(new Promise(() => undefined));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    expect(drawn.queryByText(/asking/iu)).toBeNull();
  });

  it("leaves a player alone until it has something to play, since Android takes that as the end", async () => {
    const expoVideo = jest.requireMock<{
      useVideoPlayer: (
        source: { uri: string } | null,
        ready?: (player: typeof theFakePlayer) => void,
      ) => typeof theFakePlayer;
    }>("expo-video");
    const asMocked = expoVideo.useVideoPlayer;
    const play = jest.spyOn(theFakePlayer, "play");

    expoVideo.useVideoPlayer = (source, ready) => {
      if (source === null) {
        ready?.(theFakePlayer);
      }

      return asMocked(source, ready);
    };
    jest.mocked(startPlaybackSession).mockReturnValue(new Promise(() => undefined));

    await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    expect(play).not.toHaveBeenCalled();

    expoVideo.useVideoPlayer = asMocked;
    play.mockRestore();
  });

  it("tells the server what this phone can decode", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(
        started({ kind: "hls", manifestUrl: "/api/playback/a-session/master.m3u8", dashUrl: null }),
      );

    await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(startPlaybackSession).toHaveBeenCalledWith(
        "a-film",
        expect.objectContaining({ schemaVersion: 1 }),
        expect.any(String),
        0,
        undefined,
        "auto",
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        "opened",
        [],
        undefined,
      );
    });
  });

  it("plays the next episode on the session made ready for it, rather than asking for another", async () => {
    const readied = started({
      kind: "hls",
      manifestUrl: "/api/playback/next-session/master.m3u8",
      dashUrl: null,
    });

    theReadiedEpisode().readyAhead("a-film", () =>
      Promise.resolve({
        choices: {
          mediaId: "a-film",
          startSeconds: 0,
          audioStreamIndex: undefined,
          audioLanguage: undefined,
          subtitleStreamIndex: undefined,
          quality: "auto",
        },
        outcome: readied,
      }),
    );
    await act(() => Promise.resolve());

    await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(beginReadiedSession).toHaveBeenCalledWith("a-session", expect.any(String));
    });
    expect(startPlaybackSession).not.toHaveBeenCalled();
  });

  describe("the soundtrack language remembered", () => {
    const anEpisode = (id: string, episodeNumber: number) => ({
      id,
      libraryId: "lib",
      title: `Episode ${episodeNumber.toString()}`,
      year: null,
      durationSeconds: 1800,
      width: 1920,
      height: 1080,
      videoCodec: "h264",
      videoRange: "SDR",
      addedAt: "2026-01-01T00:00:00.000Z",
      hasPoster: false,
      hasBackdrop: false,
      hasLogo: false,
      seriesId: "show",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    const SEASONS = [
      { seasonNumber: 1, episodes: [anEpisode("episode-1", 1), anEpisode("episode-2", 2)] },
    ];

    const IN_JAPANESE_FIRST = MediaDetailSchema.parse({
      id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
      libraryId: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
      title: "An Episode",
      year: 2020,
      container: "mkv",
      durationSeconds: 1800,
      videoCodec: "h264",
      videoRange: "SDR",
      width: 1920,
      height: 1080,
      bitrateKbps: 8000,
      audioStreams: [
        { index: 1, codec: "aac", channels: 2, language: "jpn", isDefault: true, isAtmos: false },
        { index: 2, codec: "aac", channels: 2, language: "eng", isDefault: false, isAtmos: false },
      ],
      subtitleStreams: [],
      addedAt: "2026-01-01T00:00:00.000Z",
      metadata: { overview: null, hasPoster: false, hasBackdrop: false, hasLogo: false },
    });

    const askedFor = (mediaId: string) =>
      jest.mocked(startPlaybackSession).mock.calls.find((call) => call[0] === mediaId);

    beforeEach(() => {
      jest.mocked(fetchMediaDetail).mockResolvedValue(IN_JAPANESE_FIRST);
      jest
        .mocked(startPlaybackSession)
        .mockResolvedValue(started({ kind: "direct", url: "/file" }));
    });

    it("asks to hear the next episode in it, though it is the file’s own default", async () => {
      saveAudioLanguage("jpn");

      await render(around(<Watching mediaId="episode-2" onDone={jest.fn()} />));

      await waitFor(() => {
        expect(askedFor("episode-2")).toBeDefined();
      });
      expect(askedFor("episode-2")?.[4]).toBeUndefined();
      expect(askedFor("episode-2")?.[14]).toBe("ja");
    });

    it("asks an older server for the track itself, though it is the file’s own default", async () => {
      jest.mocked(fetchServerBuildInfo).mockResolvedValue({ features: [] });
      saveAudioLanguage("ja");

      await render(around(<Watching mediaId="episode-2" onDone={jest.fn()} />));

      await waitFor(() => {
        expect(askedFor("episode-2")).toBeDefined();
      });
      expect(askedFor("episode-2")?.[4]).toBe(1);
      expect(askedFor("episode-2")?.[14]).toBeUndefined();
    });

    it("asks for nothing where nothing was remembered", async () => {
      await render(around(<Watching mediaId="episode-2" onDone={jest.fn()} />));

      await waitFor(() => {
        expect(askedFor("episode-2")).toBeDefined();
      });
      expect(askedFor("episode-2")?.[4]).toBeUndefined();
      expect(askedFor("episode-2")?.[14]).toBeUndefined();
    });

    it("readies the next episode in it, and plays that episode on the session readied", async () => {
      saveAudioLanguage("jpn");
      jest.mocked(startPlaybackSession).mockResolvedValue({
        kind: "started",
        session: {
          sessionId: "a-session",
          delivery: { kind: "direct", url: "/file" },
          mode: "Direct play",
          plan: A_PLAN,
          warnings: [],
          reuse: null,
          keptCopies: [],
          playsEpisodesGapless: true,
        },
      });
      theFakePlayer.duration = 1800;

      await render(
        around(
          <Watching
            mediaId="episode-1"
            onDone={jest.fn()}
            seasons={SEASONS}
            onChooseEpisode={jest.fn()}
            willCarryOn
          />,
        ),
      );
      await waitFor(() => {
        expect(theFakePlayer.source).not.toBeNull();
      });
      await act(() => {
        theFakePlayer.say("timeUpdate", {
          currentTime: 1770,
          bufferedPosition: 1780,
          currentLiveTimestamp: null,
          currentOffsetFromLive: null,
        });
      });

      await waitFor(() => {
        expect(askedFor("episode-2")).toBeDefined();
      });
      expect(askedFor("episode-2")?.[12]).toBe("next");
      expect(askedFor("episode-2")?.[14]).toBe("ja");
      await waitFor(() => {
        expect(theReadiedEpisode().isReadyingFor("episode-2")).toBe(true);
      });
      await act(() => Promise.resolve());

      expect(
        theReadiedEpisode().take({
          mediaId: "episode-2",
          startSeconds: 0,
          audioStreamIndex: undefined,
          audioLanguage: "ja",
          subtitleStreamIndex: undefined,
          quality: "auto",
        }),
      ).not.toBeNull();
    });

    it("remembers the language of the track chosen as the file names it", async () => {
      const drawn = await render(around(<Watching mediaId="episode-2" onDone={jest.fn()} />));

      await userEvent.press(await drawn.findByLabelText("Settings"));
      await userEvent.press(await drawn.findByRole("button", { name: "Audio" }));
      await userEvent.press(drawn.getByRole("button", { name: "English · Stereo · AAC" }));

      expect(readAudioLanguage()).toBe("eng");
    });
  });

  it("says what is wrong, where the server would not play it", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(refused("unconvertible", "That file has no video in it."));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    expect(await drawn.findByText("The server can’t convert this")).toBeTruthy();
    expect(drawn.getByText("Error 202")).toBeTruthy();
  });

  it("tells the server’s admin what stopped it, with what the server said", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(refused("missing", "No such input file."));

    await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(reportWhatStopped).toHaveBeenCalledWith(
        expect.objectContaining({ problem: "missing", cause: "No such input file." }),
      );
    });
  });

  it("offers a way out of a refusal", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(refused("unknown"));

    const onDone = jest.fn();
    const drawn = await render(around(<Watching mediaId="one" onDone={onDone} />));

    await drawn.findByText("Something went wrong");
    const wayOut = drawn.getAllByLabelText("Stop watching").at(-1);

    if (wayOut === undefined) {
      throw new Error("The problem has a way out");
    }

    await userEvent.press(wayOut);

    expect(onDone).toHaveBeenCalled();
  });

  it("says it is reconnecting, rather than failing, while the server cannot be reached", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(refused("unreachable"));
    jest.mocked(isTheServerUp).mockResolvedValue(false);

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    expect(await drawn.findByText("Reconnecting…")).toBeTruthy();
    expect(drawn.queryByText("Couldn’t reach the server")).toBeNull();
  });

  it("asks for the session again once the server is back", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValueOnce(refused("unreachable"))
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await drawn.findByText("Reconnecting…");
    await act(() => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(startPlaybackSession).toHaveBeenCalledTimes(2);
    });
  });

  it("starts a session again when the server has forgotten the one playing", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(heartbeatPlaybackSession).mockResolvedValue("gone");

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(30_000);
    });
    await act(() => {
      jest.advanceTimersByTime(3000);
    });

    await waitFor(() => {
      expect(startPlaybackSession).toHaveBeenCalledTimes(2);
    });
  });

  it("lets go of the session on the way out", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "direct", url: "/api/playback/a-session/file" }));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await drawn.unmount();

    expect(stopPlaybackSession).toHaveBeenCalledWith("a-session", expect.any(String));
  });

  it("lets go of a session that arrived after they had already left", async () => {
    let answer = (outcome: StartOutcome) => {
      void outcome;
    };

    jest.mocked(startPlaybackSession).mockReturnValue(
      new Promise((settle) => {
        answer = settle;
      }),
    );

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await drawn.unmount();

    await act(() => {
      answer(started({ kind: "direct", url: "/file" }));
    });

    expect(stopPlaybackSession).toHaveBeenCalledWith("a-session", expect.any(String));
  });

  it("says it is still watching, so the encoder is not collected mid-film", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(90_000);
    });

    expect(jest.mocked(heartbeatPlaybackSession).mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it("tells the sessions page where it is and how far it has buffered", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    theFakePlayer.currentTime = 120;
    theFakePlayer.bufferedPosition = 150;

    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(sendPresenceHeartbeat).toHaveBeenLastCalledWith(
      expect.any(String),
      true,
      expect.objectContaining({ positionSeconds: 120, bufferedAheadSeconds: 30 }),
    );
  });

  it("tells the sessions page it has paused within a second", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    jest.mocked(sendPresenceHeartbeat).mockClear();
    theFakePlayer.currentTime = 42;
    theFakePlayer.playing = false;

    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(sendPresenceHeartbeat).toHaveBeenCalledWith(
      expect.any(String),
      false,
      expect.objectContaining({ positionSeconds: 42 }),
    );
  });

  it("tells presence it has stopped, rather than leaving a viewer on the sessions page", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="one" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await drawn.unmount();

    await waitFor(() => {
      expect(stopWatching).toHaveBeenCalled();
    });
  });

  it("asks again with the picture converted where the copied stream would not play", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));
    await waitFor(() => {
      expect(theFakePlayer.source).not.toBeNull();
    });

    theFakePlayer.currentTime = 15.4;
    await act(() => {
      theFakePlayer.say("statusChange", { status: "error", error: { message: "Bad stream" } });
    });

    await waitFor(() => {
      expect(startPlaybackSession).toHaveBeenLastCalledWith(
        "a-film",
        expect.anything(),
        expect.any(String),
        15,
        undefined,
        "auto",
        undefined,
        "picture",
        undefined,
        undefined,
        undefined,
        undefined,
        "converting",
        [],
        undefined,
      );
    });
  });

  it("says what the player said, once there is nothing left to convert", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue({
      kind: "started",
      session: {
        ...(() => {
          const outcome = started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null });

          if (outcome.kind !== "started") {
            throw new Error("A session was meant to start");
          }

          return outcome.session;
        })(),
        plan: {
          ...A_PLAN,
          video: {
            kind: "transcode",
            codec: "h264",
            range: "SDR",
            maxBitrateKbps: 8000,
            maxWidth: 1920,
            maxHeight: 1080,
            reason,
          },
          audio: {
            kind: "transcode",
            streamIndex: 1,
            codec: "aac",
            channels: 2,
            maxBitrateKbps: 384,
            reason,
          },
        },
      },
    });

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(theFakePlayer.source).not.toBeNull();
    });
    await act(() => {
      theFakePlayer.say("statusChange", { status: "error", error: { message: "Bad stream" } });
    });

    expect(await drawn.findByText("This format isn’t supported")).toBeTruthy();
    expect(reportWhatStopped).toHaveBeenCalledWith(
      expect.objectContaining({ problem: "unsupported", cause: "Bad stream" }),
    );
  });

  it("reconnects rather than blaming the file, where the server stopped answering", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(isTheServerUp).mockResolvedValue(false);

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(theFakePlayer.source).not.toBeNull();
    });
    await act(() => {
      theFakePlayer.say("statusChange", { status: "error", error: { message: "Bad stream" } });
    });

    expect(await drawn.findByText("Reconnecting…")).toBeTruthy();
  });

  it("asks the server to begin where they left off", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    await render(around(<Watching mediaId="a-film" startSeconds={1234.6} onDone={jest.fn()} />));

    await waitFor(() => {
      expect(startPlaybackSession).toHaveBeenCalledWith(
        "a-film",
        expect.anything(),
        expect.any(String),
        1234,
        undefined,
        "auto",
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        "opened",
        [],
        undefined,
      );
    });
  });

  it("writes down where they got to, so the next phone knows", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(30_000);
    });

    expect(reportWatchProgress).toHaveBeenCalledWith(
      "a-film",
      { positionSeconds: 420, durationSeconds: 6960, isFinished: false },
      { isLeaving: false },
    );
  });

  it("burns the subtitles being read into the picture while it plays through AirPlay", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([
      {
        id: "english",
        language: "en",
        label: "English",
        format: "subrip",
        isForced: false,
        isHearingImpaired: false,
        delivery: "text",
        streamIndex: null,
      },
    ]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    theFakePlayer.currentTime = 900;

    await act(() => {
      theFakePlayer.say("isExternalPlaybackActiveChange", { isExternalPlaybackActive: true });
    });

    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBe("english");
    });
    expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[3]).toBe(900);
    expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[12]).toBe("subtitles");

    await act(() => {
      theFakePlayer.say("isExternalPlaybackActiveChange", { isExternalPlaybackActive: false });
    });

    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBeUndefined();
    });
  });

  it("burns the subtitles being read into the picture while it plays in picture-in-picture", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValueOnce(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }))
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/burnt.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([
      {
        id: "english",
        language: "en",
        label: "English",
        format: "subrip",
        isForced: false,
        isHearingImpaired: false,
        delivery: "text",
        streamIndex: null,
      },
    ]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    theFakePlayer.currentTime = 900;

    const play = jest.spyOn(theFakePlayer, "play");

    await act(() => {
      theFakePlayer.popOut();
    });

    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBe("english");
    });
    expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[3]).toBe(900);
    await waitFor(() => {
      expect(play).toHaveBeenCalled();
    });

    play.mockRestore();
  });

  it("keeps its place and plays on when it comes back before the burnt-in picture arrives", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValueOnce(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }))
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/again.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([
      {
        id: "english",
        language: "en",
        label: "English",
        format: "subrip",
        isForced: false,
        isHearingImpaired: false,
        delivery: "text",
        streamIndex: null,
      },
    ]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    jest.mocked(startPlaybackSession).mockReturnValueOnce(new Promise(() => undefined));
    theFakePlayer.currentTime = 900;

    await act(() => {
      theFakePlayer.popOut();
    });
    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBe("english");
    });

    const play = jest.spyOn(theFakePlayer, "play");

    await act(() => {
      theFakePlayer.popBackIn();
    });

    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBeUndefined();
    });
    expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[3]).toBe(900);
    await waitFor(() => {
      expect(play).toHaveBeenCalled();
    });

    play.mockRestore();
  });

  it("keeps the film playing in picture-in-picture while the burnt-in picture is fetched, rather than emptying the player", async () => {
    const aSessionCalled = (sessionId: string): StartOutcome => {
      const outcome = started({ kind: "hls", manifestUrl: `/${sessionId}.m3u8`, dashUrl: null });

      return outcome.kind === "started"
        ? { ...outcome, session: { ...outcome.session, sessionId } }
        : outcome;
    };
    let burnt: (outcome: StartOutcome) => void = () => undefined;

    jest
      .mocked(startPlaybackSession)
      .mockResolvedValueOnce(aSessionCalled("plain"))
      .mockReturnValueOnce(
        new Promise((resolve) => {
          burnt = resolve;
        }),
      );
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([aTrack("english")]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(theFakePlayer.source).toContain("/plain.m3u8");
    });

    theFakePlayer.currentTime = 900;

    await act(() => {
      theFakePlayer.popOut();
    });
    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBe("english");
    });

    expect(theFakePlayer.emptied).toBe(0);
    expect(theFakePlayer.playing).toBe(true);
    expect(stopPlaybackSession).not.toHaveBeenCalledWith("plain", expect.any(String));
    expect(drawn.getByLabelText("Stop watching")).toBeTruthy();

    theFakePlayer.currentTime = 912;

    await act(() => {
      burnt(aSessionCalled("burnt"));
    });
    await waitFor(() => {
      expect(theFakePlayer.source).toContain("/burnt.m3u8");
    });
    await waitFor(() => {
      expect(stopPlaybackSession).toHaveBeenCalledWith("plain", expect.any(String));
    });

    expect(theFakePlayer.emptied).toBe(0);
    expect(theFakePlayer.currentTime).toBe(912);
    expect(stopPlaybackSession).not.toHaveBeenCalledWith("burnt", expect.any(String));
  });

  it("leaves the film paused when it was paused while the burnt-in picture was fetched", async () => {
    let burnt: (outcome: StartOutcome) => void = () => undefined;

    jest
      .mocked(startPlaybackSession)
      .mockResolvedValueOnce(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }))
      .mockReturnValueOnce(
        new Promise((resolve) => {
          burnt = resolve;
        }),
      );
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([aTrack("english")]);
    saveSubtitleLanguage("en");

    await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(theFakePlayer.source).toContain("/master.m3u8");
    });

    await act(() => {
      theFakePlayer.popOut();
    });
    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBe("english");
    });

    theFakePlayer.pause();

    const play = jest.spyOn(theFakePlayer, "play");

    await act(() => {
      burnt(started({ kind: "hls", manifestUrl: "/burnt.m3u8", dashUrl: null }));
    });
    await waitFor(() => {
      expect(theFakePlayer.source).toContain("/burnt.m3u8");
    });
    await act(() => Promise.resolve());

    expect(play).not.toHaveBeenCalled();

    play.mockRestore();
  });

  it("plays on without the subtitles burnt in where that picture cannot be started", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValueOnce(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }))
      .mockResolvedValueOnce({
        kind: "failed",
        problem: "unsupported",
        reason: "The media service failed.",
      });
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([aTrack("english")]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(theFakePlayer.source).toContain("/master.m3u8");
    });

    await act(() => {
      theFakePlayer.popOut();
    });
    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBe("english");
    });
    await act(() => Promise.resolve());

    expect(theFakePlayer.emptied).toBe(0);
    expect(theFakePlayer.playing).toBe(true);
    expect(drawn.queryByText("The media service failed.")).toBeNull();
    expect(stopPlaybackSession).not.toHaveBeenCalled();
  });

  it("leaves a film paused in picture-in-picture paused when its subtitles go back to the phone", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([
      {
        id: "english",
        language: "en",
        label: "English",
        format: "subrip",
        isForced: false,
        isHearingImpaired: false,
        delivery: "text",
        streamIndex: null,
      },
    ]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      theFakePlayer.popOut();
    });
    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBe("english");
    });
    await waitFor(() => {
      expect(theFakePlayer.playing).toBe(true);
    });

    const play = jest.spyOn(theFakePlayer, "play");

    theFakePlayer.pause();

    await act(() => {
      theFakePlayer.popBackIn();
    });

    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[8]).toBeUndefined();
    });
    await act(() => Promise.resolve());

    expect(play).not.toHaveBeenCalled();

    play.mockRestore();
  });

  it("offers to find subtitles to somebody who holds only that permission, though there are none", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest
      .mocked(fetchMyPermissions)
      .mockResolvedValue({ permissions: ["media.subtitles"], isAdministrator: false });

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await userEvent.press(await drawn.findByLabelText("Settings"));
    await userEvent.press(await drawn.findByRole("button", { name: "Subtitles" }));

    expect(await drawn.findByRole("button", { name: "Find subtitles" })).toBeTruthy();
  });

  it("does not offer to find subtitles to somebody who may not", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([aTrack("english")]);

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await userEvent.press(await drawn.findByLabelText("Settings"));
    await userEvent.press(await drawn.findByRole("button", { name: "Subtitles" }));

    expect(await drawn.findByRole("button", { name: "English" })).toBeTruthy();
    expect(drawn.queryByRole("button", { name: "Find subtitles" })).toBeNull();
  });

  it("asks for no lines while subtitles are off", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([aTrack("english", { format: "ass" })]);

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await userEvent.press(await drawn.findByLabelText("Settings"));

    expect(await drawn.findByRole("button", { name: "Subtitles" })).toBeTruthy();
    expect(fetchSubtitleCues).not.toHaveBeenCalled();
    expect(fetchPlainSubtitleCues).not.toHaveBeenCalled();
  });

  it("asks for no lines of a track the server draws into the picture itself", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([
      aTrack("pictures", {
        format: "pgs",
        label: "Pictures",
        delivery: "burnIn",
        streamIndex: 3,
      }),
    ]);

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await userEvent.press(await drawn.findByLabelText("Settings"));
    await userEvent.press(await drawn.findByRole("button", { name: "Subtitles" }));
    await userEvent.press(drawn.getByRole("button", { name: "Pictures" }));

    await waitFor(() => {
      expect(jest.mocked(startPlaybackSession).mock.calls.at(-1)?.[6]).toBe(3);
    });
    expect(fetchSubtitleCues).not.toHaveBeenCalled();
    expect(fetchPlainSubtitleCues).not.toHaveBeenCalled();
  });

  it("asks a script for its own lines and its plain ones at once, so neither waits on the other", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([aTrack("english", { format: "ass" })]);
    jest.mocked(fetchSubtitleCues).mockReturnValue(new Promise(() => undefined));
    saveSubtitleLanguage("en");

    await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(fetchSubtitleCues).toHaveBeenCalledWith(
        "/api/media/a-film/subtitles/english/cues?from=0",
        expect.anything(),
      );
    });
    expect(fetchPlainSubtitleCues).toHaveBeenCalledWith("a-film", "english", expect.anything());
  });

  it("asks a track that is not a script only for its plain lines, and draws them", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest.mocked(fetchSubtitleTracks).mockResolvedValue([aTrack("english")]);
    jest.mocked(fetchPlainSubtitleCues).mockResolvedValue([aLine(400, 440, "Hello there")]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    expect(await drawn.findByText("Hello there")).toBeTruthy();
    expect(fetchPlainSubtitleCues).toHaveBeenCalledWith("a-film", "english", expect.anything());
    expect(fetchSubtitleCues).not.toHaveBeenCalled();
  });

  it("opens the next title on its own tracks, never asking it for the last one’s", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest
      .mocked(fetchSubtitleTracks)
      .mockResolvedValue([aTrack("untagged", { language: null, label: "Unknown" })]);

    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const watching = (mediaId: string) => (
      <QueryClientProvider client={cache}>
        <Watching mediaId={mediaId} onDone={jest.fn()} />
      </QueryClientProvider>
    );
    const drawn = await render(watching("a-film"));

    await userEvent.press(await drawn.findByLabelText("Settings"));
    await userEvent.press(await drawn.findByRole("button", { name: "Subtitles" }));
    await userEvent.press(drawn.getByRole("button", { name: "Unknown" }));

    await waitFor(() => {
      expect(fetchPlainSubtitleCues).toHaveBeenCalledWith("a-film", "untagged", expect.anything());
    });

    await drawn.rerender(watching("b-film"));

    await waitFor(() => {
      expect(fetchSubtitleTracks).toHaveBeenCalledWith("b-film");
    });
    await userEvent.press(await drawn.findByLabelText("Settings"));
    await userEvent.press(await drawn.findByRole("button", { name: "Subtitles" }));

    expect(fetchPlainSubtitleCues).not.toHaveBeenCalledWith(
      "b-film",
      "untagged",
      expect.anything(),
    );
  });

  it("remembers the language of the subtitles chosen, to read the next title in", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest
      .mocked(fetchSubtitleTracks)
      .mockResolvedValue([aTrack("french", { language: "fr", label: "Français" })]);

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await userEvent.press(await drawn.findByLabelText("Settings"));
    await userEvent.press(await drawn.findByRole("button", { name: "Subtitles" }));
    await userEvent.press(drawn.getByRole("button", { name: "Français" }));

    expect(readSubtitleLanguage()).toBe("fr");

    await userEvent.press(drawn.getByRole("button", { name: "Off" }));

    expect(readSubtitleLanguage()).toBe("off");
  });

  it("keeps the language it remembered when the subtitles chosen do not say theirs", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));
    jest
      .mocked(fetchSubtitleTracks)
      .mockResolvedValue([aTrack("untagged", { language: null, label: "Unknown" })]);
    saveSubtitleLanguage("en");

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await userEvent.press(await drawn.findByLabelText("Settings"));
    await userEvent.press(await drawn.findByRole("button", { name: "Subtitles" }));
    await userEvent.press(drawn.getByRole("button", { name: "Unknown" }));

    expect(readSubtitleLanguage()).toBe("en");
  });

  it("never writes over a place saved elsewhere that arrived after it started at the top", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    const cache = new QueryClient({
      defaultOptions: { queries: { retry: false, enabled: false } },
    });
    const drawn = await render(
      <QueryClientProvider client={cache}>
        <Watching mediaId="a-film" onDone={jest.fn()} />
      </QueryClientProvider>,
    );

    await act(() => {
      cache.setQueryData(viewingQueries.progress().queryKey, [
        {
          mediaId: "a-film",
          positionSeconds: 3000,
          durationSeconds: 6960,
          isFinished: false,
          updatedAt: "2026-10-01T00:00:00.000Z",
        },
      ]);
    });
    await act(() => {
      jest.advanceTimersByTime(1);
    });
    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(30_000);
    });

    expect(reportWatchProgress).not.toHaveBeenCalled();

    theFakePlayer.currentTime = 3100;

    await act(() => {
      jest.advanceTimersByTime(30_000);
    });

    expect(reportWatchProgress).toHaveBeenCalledWith(
      "a-film",
      expect.objectContaining({ positionSeconds: 3100 }),
      { isLeaving: false },
    );
  });

  it("writes down where they got to as they pause, and nothing more while it stays paused", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    theFakePlayer.currentTime = 1500;

    await act(() => {
      theFakePlayer.say("playingChange", { isPlaying: false });
      theFakePlayer.say("playingChange", { isPlaying: true });
      theFakePlayer.say("playingChange", { isPlaying: false });
    });

    expect(reportWatchProgress).toHaveBeenCalledTimes(1);
    expect(reportWatchProgress).toHaveBeenCalledWith(
      "a-film",
      expect.objectContaining({ positionSeconds: 1500 }),
      { isLeaving: false },
    );
  });

  it("judges where they got to against how long the library says it runs, not the stream so far", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(fetchMediaDetail).mockResolvedValue(
      MediaDetailSchema.parse({
        id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        libraryId: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
        title: "A Film",
        year: 2020,
        container: "mkv",
        durationSeconds: 6960,
        videoCodec: "hevc",
        videoRange: "SDR",
        width: 1920,
        height: 1080,
        bitrateKbps: 8000,
        audioStreams: [{ index: 1, codec: "aac", channels: 2, isDefault: true, isAtmos: false }],
        subtitleStreams: [],
        addedAt: "2026-01-01T00:00:00.000Z",
        metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
      }),
    );
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    theFakePlayer.currentTime = 1;
    theFakePlayer.duration = 12;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(30_000);
    });

    expect(reportWatchProgress).toHaveBeenCalledWith(
      "a-film",
      { positionSeconds: 1, durationSeconds: 6960, isFinished: false },
      { isLeaving: false },
    );
  });

  it("says nothing about where they got to before anything has loaded", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    theFakePlayer.duration = 0;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(30_000);
    });

    expect(reportWatchProgress).not.toHaveBeenCalled();
  });

  it("writes it down on the way out, where the phone is being put away", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    await drawn.unmount();

    expect(reportWatchProgress).toHaveBeenCalledWith(
      "a-film",
      { positionSeconds: 420, durationSeconds: 6960, isFinished: false },
      { isLeaving: true },
    );
  });

  it("winds a whole file on itself, since the server sent all of it", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(
      around(<Watching mediaId="a-film" startSeconds={600} onDone={jest.fn()} />),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(theFakePlayer.currentTime).toBe(600);
  });

  it("seeks a transcode to where they left it too, since its playlist lays out the whole film", async () => {
    jest
      .mocked(startPlaybackSession)
      .mockResolvedValue(started({ kind: "hls", manifestUrl: "/master.m3u8", dashUrl: null }));

    const drawn = await render(
      around(<Watching mediaId="a-film" startSeconds={600} onDone={jest.fn()} />),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(theFakePlayer.currentTime).toBe(600);
  });

  it("says nothing on the way out about a film it never saw playing", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await drawn.unmount();

    expect(reportWatchProgress).not.toHaveBeenCalled();
  });

  it("hands the player this phone\u2019s session, which it would not ask for itself", async () => {
    jest.mocked(theCookiesThisPhoneHolds).mockResolvedValue("valence.session_token=abc");
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(theFakePlayer.sentWith).toEqual({ Cookie: "valence.session_token=abc" });
  });

  it("asks anyway where this phone holds nothing to send", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(theFakePlayer.sentWith).toBeNull();
  });

  it("turns the phone sideways, since that is the shape of what is playing", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    expect(lockAsync).toHaveBeenCalledWith(OrientationLock.LANDSCAPE);
  });

  it("puts the phone back upright on the way out", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await drawn.unmount();

    expect(lockAsync).toHaveBeenLastCalledWith(OrientationLock.PORTRAIT_UP);
  });

  it("stops watching when they say so", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const onDone = jest.fn();
    const drawn = await render(around(<Watching mediaId="a-film" onDone={onDone} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText("Stop watching"));

    expect(onDone).toHaveBeenCalled();
    await waitFor(() => {
      expect(drawn.queryByLabelText("Reading")).toBeNull();
    });
  });

  it("stops the picture when they ask it to", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Pause")).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText("Pause"));

    expect(theFakePlayer.playing).toBe(false);
  });

  it("offers to start it again once it is stopped", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Pause")).toBeTruthy();
    });

    await act(() => {
      theFakePlayer.playing = false;
      theFakePlayer.say("playingChange", { isPlaying: false });
    });

    expect(drawn.getByLabelText("Play")).toBeTruthy();
  });

  it("goes back ten seconds when asked", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    theFakePlayer.currentTime = 100;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Back 10 seconds")).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText("Back 10 seconds"));

    expect(theFakePlayer.currentTime).toBe(90);
  });

  it("goes forward ten seconds when asked", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    theFakePlayer.currentTime = 100;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Forward 10 seconds")).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText("Forward 10 seconds"));

    expect(theFakePlayer.currentTime).toBe(110);
  });

  it("asks the room to pause rather than pausing, while it is part of a watch party", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    theFakePlayer.currentTime = 100;
    const watchParty = aWatchPartyStateWith(jest.fn, { party: aWatchParty({ mediaId: "a-film" }) });

    const drawn = await render(
      around(<Watching mediaId="a-film" onDone={jest.fn()} watchParty={watchParty} />),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Forward 10 seconds")).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText("Forward 10 seconds"));

    expect(watchParty.send).toHaveBeenCalledWith({ kind: "seek", atSeconds: 110 });
    expect(theFakePlayer.currentTime).toBe(100);

    await userEvent.press(drawn.getByLabelText("Pause"));

    expect(watchParty.send).toHaveBeenCalledWith({ kind: "pause", atSeconds: 100 });
  });

  it("opens the watch party from the controls, to start one around what is playing", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const watchParty = aWatchPartyStateWith(jest.fn);
    const drawn = await render(
      around(<Watching mediaId="a-film" onDone={jest.fn()} watchParty={watchParty} />),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Watch party")).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText("Watch party"));
    await userEvent.press(drawn.getByLabelText("Start a watch party"));

    expect(watchParty.open).toHaveBeenCalledWith("a-film", "watch", expect.any(Boolean));
  });

  it("offers no watch party to a profile the owner keeps from them", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    cache.setQueryData(profileQueries.watching().queryKey, aProfile({ mayJoinParties: false }));

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <Watching mediaId="a-film" onDone={jest.fn()} watchParty={aWatchPartyStateWith(jest.fn)} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Forward 10 seconds")).toBeTruthy();
    });

    expect(drawn.queryByLabelText("Watch party")).toBeNull();
  });

  it("offers no watch party for a copy kept on the phone", async () => {
    aPhoneKeeping();

    const drawn = await render(
      around(
        <Watching
          mediaId={KEPT.mediaId}
          kept={KEPT}
          onDone={jest.fn()}
          watchParty={aWatchPartyStateWith(jest.fn)}
        />,
      ),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Forward 10 seconds")).toBeTruthy();
    });

    expect(drawn.queryByLabelText("Watch party")).toBeNull();
  });

  it("gets out of the way while a film is playing", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(5000);
    });

    await act(() => {
      jest.advanceTimersByTime(1000);
    });

    expect(drawn.queryByLabelText("Stop watching")).toBeNull();
  });

  it("stays where it is while a film is stopped, since they are looking at it", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      theFakePlayer.playing = false;
      theFakePlayer.say("playingChange", { isPlaying: false });
    });

    await act(() => {
      jest.advanceTimersByTime(20_000);
    });

    expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
  });

  it("comes back when the picture is touched", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(5000);
    });

    await fireEvent.press(drawn.getByLabelText("Show controls"));

    expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
  });

  it("names an episode by its programme and place in it, dated by when it was shown", async () => {
    jest.mocked(fetchMediaDetail).mockResolvedValue(
      MediaDetailSchema.parse({
        id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
        libraryId: "3fa85f64-5717-4562-b3fc-2c963f66afa7",
        title: "Felina",
        year: 2008,
        container: "mkv",
        durationSeconds: 3300,
        videoCodec: "hevc",
        videoRange: "SDR",
        width: 1920,
        height: 1080,
        bitrateKbps: 8000,
        audioStreams: [
          {
            index: 1,
            codec: "eac3",
            channels: 6,
            language: "eng",
            isDefault: true,
            isAtmos: false,
          },
        ],
        subtitleStreams: [],
        addedAt: "2026-01-01T00:00:00.000Z",
        metadata: {
          overview: "The end.",
          hasPoster: true,
          hasBackdrop: false,
          hasLogo: false,
          seriesTitle: "Breaking Bad",
          seasonNumber: 5,
          episodeNumber: 16,
          releaseDate: "2013-09-29",
        },
      }),
    );
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="an-episode" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByText("Breaking Bad · S5E16 · Felina")).toBeTruthy();
    });

    expect(drawn.getByText("2013")).toBeTruthy();
  });

  it("tells the phone to keep showing what is playing on the lock screen", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(theFakePlayer.showNowPlayingNotification).toBe(true);
    expect(theFakePlayer.describedAs?.artwork).toContain("/api/media/a-film/image/poster");
  });

  it("carries the film on in a floating picture when somebody leaves the app", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(theFakePlayer.floatsOnLeaving).toBe(true);
    expect(theFakePlayer.staysActiveInBackground).toBe(true);
  });

  it("is still drawn while it is fading, so it does not vanish mid-fade", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
  });

  it("offers to skip an intro while it is playing", async () => {
    jest
      .mocked(fetchSegments)
      .mockResolvedValue([
        { kind: "intro", startSeconds: 400, endSeconds: 500, source: "manual" as const },
      ]);
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    theFakePlayer.currentTime = 405;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Skip Intro")).toBeTruthy();
    });
  });

  it("moves past an intro by itself for a profile that skips them, and says so", async () => {
    jest
      .mocked(fetchSegments)
      .mockResolvedValue([
        { kind: "intro", startSeconds: 0, endSeconds: 90, source: "manual" as const },
      ]);
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));
    theFakePlayer.currentTime = 0;

    const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    cache.setQueryData(profileQueries.watching().queryKey, aProfile({ skipsIntros: true }));

    const drawn = await render(
      <QueryClientProvider client={cache}>
        <Watching mediaId="a-film" onDone={jest.fn()} />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(theFakePlayer.currentTime).toBe(90);
    });
    expect(drawn.getByText("Intro skipped")).toBeTruthy();
  });

  it("holds at the end with the next episode offered, for somebody who moved there by hand", async () => {
    const episode = (id: string, episodeNumber: number) => ({
      id,
      libraryId: "lib",
      title: `Episode ${episodeNumber.toString()}`,
      year: null,
      durationSeconds: 1800,
      width: 1920,
      height: 1080,
      videoCodec: "h264",
      videoRange: "SDR",
      addedAt: "2026-01-01T00:00:00.000Z",
      hasPoster: false,
      hasBackdrop: false,
      hasLogo: false,
      seriesId: "show",
      seriesTitle: "A Show",
      seasonNumber: 1,
      episodeNumber,
    });
    jest
      .mocked(fetchSegments)
      .mockResolvedValue([
        { kind: "credits", startSeconds: 1700, endSeconds: 1800, source: "manual" as const },
      ]);
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));
    theFakePlayer.currentTime = 1702;
    theFakePlayer.duration = 1800;

    const onEnded = jest.fn();
    const drawn = await render(
      around(
        <Watching
          mediaId="episode-1"
          onDone={jest.fn()}
          onEnded={onEnded}
          seasons={[
            { seasonNumber: 1, episodes: [episode("episode-1", 1), episode("episode-2", 2)] },
          ]}
          onChooseEpisode={jest.fn()}
          willCarryOn
        />,
      ),
    );

    await userEvent.press(await drawn.findByText("Watch Credits"));
    await userEvent.press(drawn.getByLabelText("Skip Credits"));

    await act(() => {
      theFakePlayer.say("playToEnd", { isPlaying: false });
    });

    expect(onEnded).not.toHaveBeenCalled();
    expect(drawn.getByText("Play Next")).toBeTruthy();
  });

  it("offers nothing where a film has nothing marked", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(drawn.queryByLabelText("Skip Intro")).toBeNull();
  });

  it("offers nothing long after the thing it would skip", async () => {
    jest
      .mocked(fetchSegments)
      .mockResolvedValue([
        { kind: "intro", startSeconds: 400, endSeconds: 500, source: "manual" as const },
      ]);
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    theFakePlayer.currentTime = 480;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    expect(drawn.queryByLabelText("Skip Intro")).toBeNull();
  });

  it("goes to the end of what it skipped, not a fixed distance", async () => {
    jest
      .mocked(fetchSegments)
      .mockResolvedValue([
        { kind: "credits", startSeconds: 400, endSeconds: 500, source: "manual" as const },
      ]);
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    theFakePlayer.currentTime = 405;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Skip Credits")).toBeTruthy();
    });

    await userEvent.press(drawn.getByLabelText("Skip Credits"));

    expect(theFakePlayer.currentTime).toBe(500);
  });

  it("writes a film down as finished once it is into its credits", async () => {
    jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });

    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    theFakePlayer.currentTime = 6900;

    const drawn = await render(around(<Watching mediaId="a-film" onDone={jest.fn()} />));

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      jest.advanceTimersByTime(11_000);
    });

    expect(reportWatchProgress).toHaveBeenCalledWith(
      "a-film",
      { positionSeconds: 6900, durationSeconds: 6960, isFinished: true },
      { isLeaving: false },
    );
  });

  it("takes no end from a player that has nothing in it yet, which Android reports as one", async () => {
    jest.mocked(startPlaybackSession).mockReturnValue(new Promise(() => undefined));

    const onEnded = jest.fn();

    await render(around(<Watching mediaId="a-film" onDone={jest.fn()} onEnded={onEnded} />));

    await act(() => {
      theFakePlayer.say("playToEnd", { isPlaying: false });
    });

    expect(onEnded).not.toHaveBeenCalled();
  });

  it("takes no end from a film that has not yet said how long it is", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));
    theFakePlayer.duration = 0;

    const onEnded = jest.fn();
    const drawn = await render(
      around(<Watching mediaId="a-film" onDone={jest.fn()} onEnded={onEnded} />),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      theFakePlayer.say("playToEnd", { isPlaying: false });
    });

    expect(onEnded).not.toHaveBeenCalled();
  });

  it("says when the film has played to its end, so what follows can be decided", async () => {
    jest.mocked(startPlaybackSession).mockResolvedValue(started({ kind: "direct", url: "/file" }));

    const onEnded = jest.fn();
    const drawn = await render(
      around(<Watching mediaId="a-film" onDone={jest.fn()} onEnded={onEnded} />),
    );

    await waitFor(() => {
      expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
    });

    await act(() => {
      theFakePlayer.say("playToEnd", { isPlaying: false });
    });

    expect(onEnded).toHaveBeenCalled();
  });

  describe("a copy kept on this phone", () => {
    it("plays the file on the phone, without asking the server for a session", async () => {
      aPhoneKeeping();

      const drawn = await render(
        around(<Watching mediaId={KEPT.mediaId} kept={KEPT} onDone={jest.fn()} />),
      );

      await waitFor(() => {
        expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      });

      expect(theFakePlayer.source).toBe(`/held/${KEPT.downloadId}`);
      expect(startPlaybackSession).not.toHaveBeenCalled();
    });

    it("says the download is missing where the file will not play", async () => {
      aPhoneKeeping();

      const drawn = await render(
        around(<Watching mediaId={KEPT.mediaId} kept={KEPT} onDone={jest.fn()} />),
      );

      await waitFor(() => {
        expect(theFakePlayer.source).not.toBeNull();
      });
      await act(() => {
        theFakePlayer.say("statusChange", { status: "error", error: { message: "Gone" } });
      });

      expect(await drawn.findByText("This download is missing")).toBeTruthy();
    });

    it("is named from what was kept, since the server may not be there to ask", async () => {
      aPhoneKeeping();
      jest.mocked(fetchSegments).mockClear();

      const drawn = await render(
        around(<Watching mediaId={KEPT.mediaId} kept={KEPT} onDone={jest.fn()} />),
      );

      expect(await drawn.findByText(/My Two Dads/u)).toBeTruthy();
      expect(fetchMediaDetail).not.toHaveBeenCalled();
      expect(fetchSegments).not.toHaveBeenCalled();
    });

    it("does not offer to find subtitles, even to somebody who may", async () => {
      aPhoneKeeping();
      jest
        .mocked(fetchMyPermissions)
        .mockResolvedValue({ permissions: ["media.subtitles"], isAdministrator: false });

      const drawn = await render(
        around(<Watching mediaId={KEPT.mediaId} kept={KEPT} onDone={jest.fn()} />),
      );

      await userEvent.press(await drawn.findByLabelText("Settings"));

      expect(fetchMyPermissions).toHaveBeenCalled();
      expect(await drawn.findByRole("button", { name: "Playback speed" })).toBeTruthy();
      expect(drawn.queryByRole("button", { name: "Subtitles" })).toBeNull();
    });

    it("scrubs with the thumbnails kept beside it", async () => {
      const trickplayFor = aPhoneKeeping();

      await render(around(<Watching mediaId={KEPT.mediaId} kept={KEPT} onDone={jest.fn()} />));

      await waitFor(() => {
        expect(trickplayFor).toHaveBeenCalledWith(KEPT.downloadId);
      });
    });

    it("picks up where it was left on this phone", async () => {
      aPhoneKeeping();
      rememberWatchedOffline(KEPT.mediaId, 600, 1500, null);

      const drawn = await render(
        around(<Watching mediaId={KEPT.mediaId} kept={KEPT} onDone={jest.fn()} />),
      );

      await waitFor(() => {
        expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      });

      expect(theFakePlayer.currentTime).toBe(600);
    });

    it("remembers where it got to on the phone, and tells the server nothing", async () => {
      jest.useFakeTimers({ doNotFake: ["nextTick", "queueMicrotask"] });
      aPhoneKeeping();

      const drawn = await render(
        around(<Watching mediaId={KEPT.mediaId} kept={KEPT} onDone={jest.fn()} />),
      );

      await waitFor(() => {
        expect(drawn.getByLabelText("Stop watching")).toBeTruthy();
      });

      await act(() => {
        jest.advanceTimersByTime(30_000);
      });

      await drawn.unmount();

      expect(watchedOffline(null)).toEqual([
        expect.objectContaining({ mediaId: KEPT.mediaId, positionSeconds: 420 }),
      ]);
      expect(reportWatchProgress).not.toHaveBeenCalled();
      expect(heartbeatPlaybackSession).not.toHaveBeenCalled();
      expect(stopWatching).not.toHaveBeenCalled();
      expect(stopPlaybackSession).not.toHaveBeenCalled();
    });
  });
});
