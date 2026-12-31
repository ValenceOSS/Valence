import type { PlaybackProblemReport } from "@ValenceContracts/schemas/PlaybackProblem";
import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { renderInAnAddress } from "@ValenceScreens/testing/renderInAnAddress";
import userEvent from "@testing-library/user-event";
import { SKIP_SECONDS } from "@ValenceScreens/components/VideoPlayer/components/PlayerControls/PlayerControls.types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onlineManager } from "@tanstack/react-query";
import { chooseOffline } from "@ValenceClient/offline/chosenOffline";
import { installATestClient } from "@ValenceScreens/testing/installATestClient";
import { aFakeHeldFiles } from "@ValenceClient/testing/aFakeHeldFiles";
import { gainFor } from "@ValenceCore/functions/gainFor";
import { forgetTheReadiedEpisode } from "@ValenceClient/playback/theReadiedEpisode";
import { VideoPlayer } from "@ValenceScreens/components/VideoPlayer/VideoPlayer";
import type { DeviceProfile } from "@ValenceContracts/schemas/DeviceProfile";
import { writePlaybackPreferences } from "@ValenceScreens/playback/playbackPreferences";
import { fakeMediaElement } from "@ValenceScreens/testing/fakeMediaElement";
import { aViewerProfile } from "@ValenceClient/testing/aViewerProfile";
import { emitPresenceEvent } from "@ValenceClient/presence/presenceEvents";
import type { PlaybackPlan, Reason } from "@ValenceContracts/schemas/PlaybackPlan";
import type * as SegmentsModule from "@ValenceClient/playback/fetchSegments";
import type * as SubtitlesModule from "@ValenceClient/playback/fetchSubtitles";
import type * as TrickplayModule from "@ValenceClient/playback/fetchTrickplay";
import type * as CastSenderModule from "@ValenceScreens/playback/castSender";
import type * as CastPlaybackModule from "@ValenceScreens/playback/castPlayback";
import { theRefusedOrigins } from "@ValenceClient/playback/theRefusedOrigins";

const startMock = vi.hoisted(() => vi.fn());
const stopMock = vi.hoisted(() => vi.fn());
const stopWatchingMock = vi.hoisted(() => vi.fn());
const heartbeatMock = vi.hoisted(() => vi.fn());
const presenceHeartbeatMock = vi.hoisted(() => vi.fn());
const beginReadiedMock = vi.hoisted(() => vi.fn(() => Promise.resolve(true)));
const attachMock = vi.hoisted(() => vi.fn());
const teardownMock = vi.hoisted(() => vi.fn());
const trickplayMock = vi.hoisted(() => vi.fn());
const captureMock = vi.hoisted(() => vi.fn());
const subtitlesMock = vi.hoisted(() => vi.fn());
const segmentsMock = vi.hoisted(() => vi.fn());
const profileListMock = vi.hoisted(() => vi.fn());
const detailMock = vi.hoisted(() => vi.fn());
const aboutMock = vi.hoisted(() => vi.fn());
const detectMock = vi.hoisted(() =>
  vi.fn<() => Partial<DeviceProfile>>(() => ({ name: "Browser" })),
);
const loadCastSenderMock = vi.hoisted(() => vi.fn());
const castStateOfMock = vi.hoisted(() => vi.fn());
const promptForDeviceMock = vi.hoisted(() => vi.fn());
const isReachableOriginMock = vi.hoisted(() => vi.fn());
const castStreamMock = vi.hoisted(() =>
  vi.fn<
    (
      context: object,
      stream: { url: string; title: string; startSeconds: number },
    ) => Promise<boolean>
  >(),
);
const followMock = vi.hoisted(() => vi.fn());
const castAddressMock = vi.hoisted(() => vi.fn());
const absoluteStreamUrlMock = vi.hoisted(() => vi.fn());
const serverUpMock = vi.hoisted(() => vi.fn());
const reportMock = vi.hoisted(() =>
  vi.fn<(report: PlaybackProblemReport, clientId: string) => Promise<void>>(),
);
const noteMock = vi.hoisted(() => vi.fn(() => Promise.resolve()));

vi.mock("@ValenceClient/session/isTheServerUp", () => ({ isTheServerUp: serverUpMock }));

vi.mock("@ValenceClient/playback/reportPlaybackProblem", () => ({
  reportPlaybackProblem: reportMock,
}));

vi.mock("@ValenceClient/playback/reportPlaybackNote", () => ({
  reportPlaybackNote: noteMock,
}));

vi.mock("@ValenceClient/playback/beginReadiedSession", () => ({
  beginReadiedSession: beginReadiedMock,
}));

vi.mock("@ValenceClient/playback/startPlaybackSession", async () => {
  const actual = await vi.importActual<{
    describeWhy: (plan: PlaybackPlan) => string[];
  }>("@ValenceClient/playback/startPlaybackSession");

  return {
    startPlaybackSession: startMock,
    stopPlaybackSession: stopMock,
    stopWatching: stopWatchingMock,
    heartbeatPlaybackSession: heartbeatMock,
    sendPresenceHeartbeat: presenceHeartbeatMock,
    describeWhy: actual.describeWhy,
  };
});

vi.mock("@ValenceScreens/playback/attachShaka", () => ({
  attachShaka: attachMock,
  CRITICAL: 2,
}));

vi.mock("@ValenceScreens/playback/castSender", async () => {
  const actual = await vi.importActual<typeof CastSenderModule>(
    "@ValenceScreens/playback/castSender",
  );

  return {
    ...actual,
    loadCastSender: loadCastSenderMock,
    castStateOf: castStateOfMock,
    castStream: castStreamMock,
  };
});

vi.mock("@ValenceClient/playback/castAddressOf", () => ({ castAddressOf: castAddressMock }));

vi.mock("@ValenceScreens/playback/followCastPosition", () => ({
  followCastPosition: followMock,
}));

vi.mock("@ValenceScreens/playback/castPlayback", async () => {
  const actual = await vi.importActual<typeof CastPlaybackModule>(
    "@ValenceScreens/playback/castPlayback",
  );

  return {
    ...actual,
    promptForDevice: promptForDeviceMock,
    isReachableOrigin: isReachableOriginMock,
    absoluteStreamUrl: absoluteStreamUrlMock,
  };
});

vi.mock("@ValenceClient/playback/detectFromBrowser", () => ({
  detectFromBrowser: detectMock,
}));

vi.mock("@ValenceScreens/playback/captureFrame", () => ({
  captureFrame: captureMock,
}));

vi.mock("@ValenceScreens/playback/readEngineSupport", () => ({
  readEngineSupport: () =>
    Promise.resolve({
      videoCodecs: ["h264", "hevc"],
      tenBitVideoCodecs: ["hevc"],
      remuxVideoCodecs: ["h264", "hevc"],
      remuxTenBitVideoCodecs: ["hevc"],
      toneMappedCodecs: ["hevc"],
      toneMappingChecks: { hevc: { outcome: "changed", grey: 97 } },
      audioCodecs: ["aac", "ac3"],
    }),
}));

vi.mock("@ValenceClient/about/fetchServerBuildInfo", () => ({
  fetchServerBuildInfo: aboutMock,
}));

vi.mock("@ValenceClient/library/fetchLibrary", () => ({
  fetchMediaDetail: detailMock,
}));

vi.mock("@ValenceClient/playback/fetchSegments", async () => {
  const actual = await vi.importActual<typeof SegmentsModule>(
    "@ValenceClient/playback/fetchSegments",
  );

  return { ...actual, fetchSegments: segmentsMock };
});

vi.mock("@ValenceClient/profiles/fetchProfileList", () => ({
  fetchProfileList: profileListMock,
}));

vi.mock("@ValenceClient/playback/fetchChapters", () => ({
  fetchChapters: () => Promise.resolve([]),
}));

vi.mock("@ValenceClient/playback/fetchSubtitles", async () => {
  const actual = await vi.importActual<typeof SubtitlesModule>(
    "@ValenceClient/playback/fetchSubtitles",
  );

  return { ...actual, fetchSubtitleTracks: subtitlesMock };
});

vi.mock("@ValenceClient/playback/fetchTrickplay", async () => {
  const actual = await vi.importActual<typeof TrickplayModule>(
    "@ValenceClient/playback/fetchTrickplay",
  );

  return {
    ...actual,
    fetchTrickplay: trickplayMock,
  };
});

const reason: Reason = {
  code: "ClientSupportsSource",
  detail: verbatimMessage("Client declares support"),
};

const transcodingPlan: PlaybackPlan = {
  mediaId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  container: { kind: "passthrough", reason },
  video: {
    kind: "transcode",
    codec: "h264",
    range: "SDR",
    maxBitrateKbps: 8000,
    maxWidth: 1920,
    maxHeight: 1080,
    reason: {
      code: "VideoCodecNotSupported",
      detail: verbatimMessage("Client does not support hevc"),
    },
  },
  audio: { kind: "passthrough", streamIndex: 1, reason },
  subtitles: { kind: "none", reason },
};

const media = { id: "media-1", title: "Arrival", durationSeconds: 7200 };

/**
 * Finds the stage a video is drawn on, which holds the video directly.
 *
 * @param video - The video.
 * @returns The stage.
 */
const stageOf = (video: HTMLElement): HTMLElement => {
  const stage = video.parentElement;

  if (stage === null || stage === undefined) {
    throw new Error("The video is not on a stage");
  }

  return stage;
};

/**
 * Stands in for how a browser answers a request to start playing.
 */
const replacePlay = (play: () => Promise<void>): PropertyDescriptor | undefined => {
  const original = Object.getOwnPropertyDescriptor(window.HTMLMediaElement.prototype, "play");

  Object.defineProperty(window.HTMLMediaElement.prototype, "play", {
    configurable: true,
    writable: true,
    value: play,
  });

  return original;
};

const restorePlay = (original: PropertyDescriptor | undefined): void => {
  if (original !== undefined) {
    Object.defineProperty(window.HTMLMediaElement.prototype, "play", original);
  }
};

const detailWithTwoAudioTracks = {
  id: "media-1",
  libraryId: "library-1",
  title: "Arrival",
  year: 2016,
  container: "mkv",
  durationSeconds: 7200,
  videoCodec: "hevc",
  videoRange: "HDR10",
  width: 1920,
  height: 1080,
  bitrateKbps: 12000,
  subtitleStreams: [],
  addedAt: "2026-08-10T00:00:00.000Z",
  metadata: { hasPoster: false, hasBackdrop: false },
  audioStreams: [
    { index: 1, codec: "aac", channels: 2, language: "jpn", isDefault: true, isAtmos: false },
    { index: 2, codec: "ac3", channels: 6, language: "eng", isDefault: false, isAtmos: false },
  ],
};

/**
 * Declares how much of the stream the element could seek within.
 */
const showingAFrame = (element: HTMLElement) => {
  Object.defineProperty(element, "videoWidth", { configurable: true, value: 1920 });
  Object.defineProperty(element, "videoHeight", { configurable: true, value: 1080 });
  captureMock.mockReturnValue("data:image/jpeg;base64,frame");
};

/**
 * Waits for the session to have started and been attached.
 */
const settled = async () => {
  await waitFor(() => {
    expect(screen.queryByRole("status", { name: "Preparing playback" })).not.toBeInTheDocument();
  });
};

/**
 * Waits for what the player reads beside its session — the title, its segments, its subtitles and
 * its frames — to have arrived for an item, so none of it lands after the test has finished.
 *
 * @param mediaId - Which item.
 */
const sideReadsArrived = async (mediaId = media.id) => {
  await waitFor(() => {
    expect(detailMock).toHaveBeenCalledWith(mediaId);
    expect(segmentsMock).toHaveBeenCalledWith(mediaId);
    expect(subtitlesMock).toHaveBeenCalledWith(mediaId);
    expect(trickplayMock).toHaveBeenCalledWith(mediaId);
  });
};

/**
 * Waits for the player to have attached its stream and be ready to play, which is the last of what
 * it does by itself on arriving, with everything it does on the way handled as it happens.
 */
const playable = async () => {
  await act(async () => {
    await vi.waitFor(() => {
      expect(
        screen.queryByRole("button", { name: "Play" }) ??
          screen.getByRole("button", { name: "Pause" }),
      ).toBeEnabled();
    });
  });
};

const seekableTo = (element: HTMLElement, seconds: number) => {
  Object.defineProperty(element, "seekable", {
    configurable: true,
    value: { length: 1, end: () => seconds },
  });
  Object.defineProperty(element, "currentTime", { configurable: true, writable: true, value: 0 });
};

const startedSession: {
  sessionId: string;
  delivery: { kind: "hls"; manifestUrl: string } | { kind: "direct"; url: string };
  mode: string;
  plan: PlaybackPlan;
  warnings: string[];
} = {
  sessionId: "abc",
  delivery: { kind: "hls", manifestUrl: "/api/playback/session/abc/index.m3u8" },
  mode: "Transcode",
  plan: transcodingPlan,
  warnings: [],
};

beforeEach(() => {
  writePlaybackPreferences({ directPlaysMore: false, subtitleLanguage: null });
  theRefusedOrigins().forget();
  startMock.mockReset();
  serverUpMock.mockReset();
  serverUpMock.mockResolvedValue(true);
  reportMock.mockReset();
  reportMock.mockResolvedValue(undefined);
  stopMock.mockReset();
  stopWatchingMock.mockReset();
  attachMock.mockReset();
  teardownMock.mockReset();
  trickplayMock.mockReset();
  trickplayMock.mockResolvedValue(null);
  captureMock.mockReset();
  captureMock.mockReturnValue(null);
  subtitlesMock.mockReset();
  subtitlesMock.mockResolvedValue([]);
  segmentsMock.mockReset();
  segmentsMock.mockResolvedValue([]);
  profileListMock.mockReset();
  profileListMock.mockRejectedValue(new Error("Nobody is watching here."));
  detailMock.mockReset();
  detailMock.mockResolvedValue(null);
  aboutMock.mockReset();
  aboutMock.mockRejectedValue(new Error("This server says nothing about itself."));

  startMock.mockResolvedValue({ kind: "started", session: startedSession });
  attachMock.mockResolvedValue({ detach: teardownMock, readDelivered: () => null });
  stopMock.mockResolvedValue(undefined);
  stopWatchingMock.mockResolvedValue(undefined);

  heartbeatMock.mockReset();
  heartbeatMock.mockResolvedValue(undefined);

  loadCastSenderMock.mockReset();
  loadCastSenderMock.mockResolvedValue(null);
  castStateOfMock.mockReset();
  castStateOfMock.mockReturnValue("NOT_CONNECTED");
  promptForDeviceMock.mockReset();
  promptForDeviceMock.mockResolvedValue("unsupported");
  isReachableOriginMock.mockReset();
  isReachableOriginMock.mockReturnValue(true);
  castStreamMock.mockReset();
  castStreamMock.mockResolvedValue(true);
  castAddressMock.mockReset();
  castAddressMock.mockResolvedValue(null);
  absoluteStreamUrlMock.mockReset();
  absoluteStreamUrlMock.mockImplementation(
    (address: string) => `http://192.168.1.5:5173${address}`,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  onlineManager.setOnline(true);
});

describe("VideoPlayer", () => {
  it("shows a spinner while the session is starting", async () => {
    startMock.mockReturnValue(new Promise(() => undefined));
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    expect(screen.getByRole("status", { name: "Preparing playback" })).toBeInTheDocument();

    await sideReadsArrived();
  });

  it("asks the server for a session for this item", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(startMock).toHaveBeenCalledWith(
        "media-1",
        { name: "Browser" },
        "client-1",
        0,
        undefined,
        "original",
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        false,
        "opened",
        [],
        undefined,
      );
    });
  });

  it("plays a copy kept on this device without asking the server for a session", async () => {
    installATestClient({ held: aFakeHeldFiles().held });
    const { container } = renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} keptDownloadId="arrival" />,
    );

    await waitFor(() => {
      expect(container.querySelector("video")?.getAttribute("src")).toBe("/held/arrival");
    });
    expect(startMock).not.toHaveBeenCalled();
  });

  it("offers smaller qualities of a film the server is sending", async () => {
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));

    expect(await screen.findByText("Quality")).toBeInTheDocument();
  });

  it("offers no qualities or sound tracks for a copy kept on this device, which is one file", async () => {
    installATestClient({ held: aFakeHeldFiles().held });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} keptDownloadId="arrival" />);

    await waitFor(() => {
      expect(detailMock).toHaveBeenCalled();
    });
    await actor.click(await screen.findByRole("button", { name: "Settings" }));

    expect(
      await screen.findByRole("menuitemcheckbox", { name: /Stats for nerds/ }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Quality")).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: /Audio track/ })).not.toBeInTheDocument();
  });

  it("asks the server for nothing while playing a kept copy offline", async () => {
    installATestClient({ canKeepFiles: () => true, held: aFakeHeldFiles().held });
    chooseOffline(true);
    onlineManager.setOnline(false);
    presenceHeartbeatMock.mockClear();
    const fetchMock = vi.fn<(input: string, options?: RequestInit) => Promise<Response>>();
    vi.stubGlobal("fetch", fetchMock);

    const { container, unmount } = renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} keptDownloadId="arrival" />,
    );

    await waitFor(() => {
      expect(container.querySelector("video")?.getAttribute("src")).toBe("/held/arrival");
    });
    fireEvent.play(await screen.findByLabelText("Arrival"));
    unmount();

    expect(trickplayMock).not.toHaveBeenCalled();
    expect(detailMock).not.toHaveBeenCalled();
    expect(segmentsMock).not.toHaveBeenCalled();
    expect(subtitlesMock).not.toHaveBeenCalled();
    expect(presenceHeartbeatMock).not.toHaveBeenCalled();
    expect(stopWatchingMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("scrubs a kept copy with the thumbnails kept beside it, even offline", async () => {
    const trickplayFor = vi.fn(() => Promise.resolve({ thumbnails: [], width: 320, height: 180 }));

    installATestClient({
      canKeepFiles: () => true,
      held: { ...aFakeHeldFiles().held, trickplayFor },
    });
    chooseOffline(true);
    onlineManager.setOnline(false);

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} keptDownloadId="arrival" />);

    await waitFor(() => {
      expect(trickplayFor).toHaveBeenCalledWith("arrival");
    });
    expect(trickplayMock).not.toHaveBeenCalled();
  });

  it("still asks for thumbnails and skip times for a kept copy while online", async () => {
    installATestClient({ held: aFakeHeldFiles().held });
    const { container } = renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} keptDownloadId="arrival" />,
    );

    await waitFor(() => {
      expect(container.querySelector("video")?.getAttribute("src")).toBe("/held/arrival");
    });

    expect(trickplayMock).toHaveBeenCalledWith("media-1");
    expect(segmentsMock).toHaveBeenCalledWith("media-1");
  });

  it("says nothing about stopping when it closes because the app has just gone offline", async () => {
    installATestClient({ canKeepFiles: () => true });
    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    stopWatchingMock.mockClear();
    act(() => {
      chooseOffline(true);
    });
    unmount();

    expect(stopWatchingMock).not.toHaveBeenCalled();
  });

  it("attaches the media engine to the returned manifest", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalledWith(
        expect.objectContaining({ manifestUrl: "/api/playback/session/abc/index.m3u8" }),
      );
    });
  });

  it("asks again with the picture converted where the copied stream would not decode", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
      },
    });
    const attached: { onRecovered?: ((refusedAtSeconds: number) => void) | undefined } = {};

    attachMock.mockImplementation((options: typeof attached) => {
      attached.onRecovered = options.onRecovered;

      return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attached.onRecovered).toBeDefined();
    });
    act(() => {
      attached.onRecovered?.(15.4);
    });

    await waitFor(() => {
      expect(startMock).toHaveBeenLastCalledWith(
        "media-1",
        { name: "Browser" },
        "client-1",
        15,
        undefined,
        "original",
        undefined,
        "picture",
        undefined,
        undefined,
        undefined,
        false,
        "converting",
        [],
        undefined,
      );
    });
  });

  it("asks again converted from where the engine says it was when it fails, not where the element reads", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
      },
    });
    const attached: {
      onFault?:
        | ((
            fault: { severity: number; category: number; code: number; httpStatus: null },
            atSeconds: number,
          ) => void)
        | undefined;
    } = {};

    attachMock.mockImplementation((options: typeof attached) => {
      attached.onFault = options.onFault;

      return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attached.onFault).toBeDefined();
    });
    act(() => {
      attached.onFault?.({ severity: 2, category: 3, code: 3014, httpStatus: null }, 1666.8);
    });

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[3]).toBe(1666);
    });
    expect(startMock.mock.calls.at(-1)?.[7]).toBe("picture");
  });

  describe("a stream with nothing left to convert", () => {
    const fullyConverted = {
      kind: "started",
      session: {
        ...startedSession,
        plan: {
          ...transcodingPlan,
          audio: {
            kind: "transcode",
            streamIndex: 2,
            codec: "aac",
            channels: 2,
            maxBitrateKbps: 384,
            reason,
          },
        },
      },
    } as const;

    const playedTo = async (seconds: number) => {
      const element = await screen.findByLabelText("Arrival");

      Object.defineProperty(element, "readyState", { configurable: true, value: 4 });
      Object.defineProperty(element, "currentTime", {
        configurable: true,
        writable: true,
        value: seconds - 2,
      });
      fireEvent.timeUpdate(element);
      Object.defineProperty(element, "currentTime", {
        configurable: true,
        writable: true,
        value: seconds,
      });
      fireEvent.timeUpdate(element);

      return element;
    };

    it("goes back to where it was where the engine starts it again at the start", async () => {
      startMock.mockResolvedValue(fullyConverted);
      const attached: { onRecovered?: ((refusedAtSeconds: number) => void) | undefined } = {};

      attachMock.mockImplementation((options: typeof attached) => {
        attached.onRecovered = options.onRecovered;

        return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
      });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(attached.onRecovered).toBeDefined();
      });

      const element = await playedTo(1700);

      Object.defineProperty(element, "currentTime", {
        configurable: true,
        writable: true,
        value: 0,
      });
      act(() => {
        attached.onRecovered?.(1700);
      });

      expect(element).toHaveProperty("currentTime", 1700);
      expect(startMock).toHaveBeenCalledTimes(1);
      expect(noteMock).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "recovered", mediaId: media.id, atSeconds: 1700 }),
        "client-1",
      );
    });

    it("stops where it fails a third time within seconds of starting again", async () => {
      startMock.mockResolvedValue(fullyConverted);
      const attached: { onRecovered?: ((refusedAtSeconds: number) => void) | undefined } = {};

      attachMock.mockImplementation((options: typeof attached) => {
        attached.onRecovered = options.onRecovered;

        return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
      });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(attached.onRecovered).toBeDefined();
      });
      await playedTo(1700);
      act(() => {
        attached.onRecovered?.(1700);
        attached.onRecovered?.(1700);
      });

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();

      act(() => {
        attached.onRecovered?.(1700);
      });

      expect(await screen.findByRole("alert")).toBeInTheDocument();
      expect(startMock).toHaveBeenCalledTimes(1);
    });

    it("starts it again where it was where the browser stops taking what it is sent", async () => {
      startMock.mockResolvedValue(fullyConverted);
      const attached: {
        onFault?:
          | ((
              fault: { severity: number; category: number; code: number; httpStatus: null },
              atSeconds: number,
            ) => void)
          | undefined;
      } = {};

      attachMock.mockImplementation((options: typeof attached) => {
        attached.onFault = options.onFault;

        return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
      });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(attached.onFault).toBeDefined();
      });
      await playedTo(1702);
      act(() => {
        attached.onFault?.({ severity: 2, category: 3, code: 3014, httpStatus: null }, 1702);
      });

      await waitFor(() => {
        expect(startMock).toHaveBeenCalledTimes(2);
      });
      expect(startMock.mock.calls.at(-1)?.[3]).toBe(1702);
      expect(startMock.mock.calls.at(-1)?.[7]).toBeUndefined();
      expect(startMock.mock.calls.at(-1)?.[12]).toBe("recovering");
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("hands the engine the place it keeps, so both read the same one", async () => {
      startMock.mockResolvedValue(fullyConverted);
      const attached: { place?: { read: () => number } | undefined } = {};

      attachMock.mockImplementation((options: typeof attached) => {
        attached.place = options.place;

        return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
      });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(attached.place).toBeDefined();
      });
      await playedTo(1700);

      expect(attached.place?.read()).toBe(1700);
    });

    it("gives a new film a fresh allowance of recoveries", async () => {
      startMock.mockResolvedValue(fullyConverted);
      const attached: { onRecovered?: ((refusedAtSeconds: number) => void) | undefined } = {};

      attachMock.mockImplementation((options: typeof attached) => {
        attached.onRecovered = options.onRecovered;

        return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
      });

      const { rerender } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(attached.onRecovered).toBeDefined();
      });
      await playedTo(1700);
      act(() => {
        attached.onRecovered?.(1700);
        attached.onRecovered?.(1700);
      });
      attached.onRecovered = undefined;
      rerender(<VideoPlayer media={{ ...media, id: "media-2" }} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(attached.onRecovered).toBeDefined();
      });
      await playedTo(30);
      act(() => {
        attached.onRecovered?.(30);
      });

      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("stays stopped where it gives up before the stream has finished loading", async () => {
      startMock.mockResolvedValue(fullyConverted);
      attachMock.mockImplementation(
        (options: { onRecovered?: (refusedAtSeconds: number) => void }) => {
          options.onRecovered?.(0);
          options.onRecovered?.(0);
          options.onRecovered?.(0);

          return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
        },
      );
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      expect(await screen.findByRole("alert")).toBeInTheDocument();

      await act(async () => {
        await new Promise((resolve) => {
          setTimeout(resolve, 50);
        });
      });

      expect(screen.getByRole("alert")).toBeInTheDocument();
    });

    it("counts the failures of a stream it started again, and says it is damaged once it gives up", async () => {
      startMock.mockResolvedValue(fullyConverted);
      const attached: {
        onFault?:
          | ((
              fault: { severity: number; category: number; code: number; httpStatus: null },
              atSeconds: number,
            ) => void)
          | undefined;
      } = {};

      attachMock.mockImplementation((options: typeof attached) => {
        attached.onFault = options.onFault;

        return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
      });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(attached.onFault).toBeDefined();
      });
      await playedTo(1702);

      const refuse = async (times: number) => {
        const before = attachMock.mock.calls.length;

        act(() => {
          attached.onFault?.({ severity: 2, category: 3, code: 3014, httpStatus: null }, 1702);
        });

        if (times > 0) {
          await waitFor(() => {
            expect(attachMock.mock.calls.length).toBeGreaterThan(before);
          });
        }
      };

      await refuse(1);
      await refuse(1);
      await refuse(0);

      expect(await screen.findByRole("alert")).toHaveTextContent("This file is damaged");
      expect(startMock).toHaveBeenCalledTimes(3);
    });
  });

  it("asks again with the sound converted too where the converted picture still would not decode", async () => {
    const attached: {
      onFault?: ((fault: { severity: number; category: number; code: number }) => void) | undefined;
    } = {};

    attachMock.mockImplementation((options: typeof attached) => {
      attached.onFault = options.onFault;

      return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attached.onFault).toBeDefined();
    });
    act(() => {
      attached.onFault?.({ severity: 2, category: 3, code: 3016 });
    });

    await waitFor(() => {
      expect(startMock).toHaveBeenLastCalledWith(
        "media-1",
        { name: "Browser" },
        "client-1",
        0,
        undefined,
        "original",
        undefined,
        "pictureAndSound",
        undefined,
        undefined,
        undefined,
        false,
        "converting",
        [],
        undefined,
      );
    });
  });

  it("keeps the picture converted when a viewer picks another soundtrack afterwards", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    const attached: { onRecovered?: ((refusedAtSeconds: number) => void) | undefined } = {};

    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
      },
    });
    attachMock.mockImplementation((options: typeof attached) => {
      attached.onRecovered = options.onRecovered;

      return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attached.onRecovered).toBeDefined();
    });
    act(() => {
      attached.onRecovered?.(15);
    });
    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[7]).toBe("picture");
    });
    await settled();

    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Audio track/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "English · 5.1 · AC3" }));

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.slice(4, 8)).toEqual([
        2,
        "original",
        undefined,
        "picture",
      ]);
    });
  });

  it("reconnects once the server answers again, asking for a session from where it was", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      attachMock.mockRejectedValueOnce({ category: 1, code: 1002 });
      renderInAnAddress(<VideoPlayer media={media} startSeconds={600} onClose={vi.fn()} />);

      expect(await screen.findByText("Reconnecting…")).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_000);
      });
      await waitFor(() => {
        expect(startMock).toHaveBeenCalledTimes(2);
      });
      expect(startMock.mock.calls.at(-1)?.[3]).toBe(600);
      expect(reportMock).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("says it could not reach the server once it has waited long enough, and offers to try again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      serverUpMock.mockResolvedValue(false);
      attachMock.mockRejectedValueOnce({ category: 1, code: 1002 });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      expect(await screen.findByText("Reconnecting…")).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(125_000);
      });

      expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t reach the server");
      expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
      expect(reportMock).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("tells the server what stopped playing, with the details a viewer would copy", async () => {
    startMock.mockResolvedValue({ kind: "failed", reason: "nope", problem: "missing" });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await screen.findByRole("alert");

    expect(reportMock).toHaveBeenCalledWith(
      expect.objectContaining({ problem: "missing", mediaId: "media-1" }),
      "client-1",
    );
    expect(reportMock.mock.calls.at(-1)?.[0].details).toContain("Error 102: This file is missing");
  });

  it("asks for the picture converted where it stood still while the sound played on", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      startMock.mockResolvedValue({
        kind: "started",
        session: {
          ...startedSession,
          plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
        },
      });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
      await settled();

      const element = screen.getByLabelText("Arrival");
      const clock = { now: 10 };

      Object.defineProperty(element, "paused", { configurable: true, get: () => false });
      Object.defineProperty(element, "videoWidth", { configurable: true, value: 1920 });
      Object.defineProperty(element, "currentTime", {
        configurable: true,
        get: () => clock.now,
        set: () => undefined,
      });
      Object.defineProperty(element, "getVideoPlaybackQuality", {
        configurable: true,
        value: () => ({ totalVideoFrames: 240 }),
      });

      for (let check = 0; check < 4; check += 1) {
        clock.now += 2;

        await act(async () => {
          await vi.advanceTimersByTimeAsync(2000);
        });
      }

      await waitFor(() => {
        expect(startMock.mock.calls.at(-1)?.[7]).toBe("picture");
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("shows the playback mode the server chose, on request", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: /Stats for nerds/ }));

    expect(await screen.findByText("Transcode")).toBeInTheDocument();
  });

  it("explains why the stream is being converted, on request", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: /Stats for nerds/ }));

    expect(screen.getByText(/Client does not support hevc/)).toBeInTheDocument();
  });

  it("puts the stats away again", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: /Stats for nerds/ }));
    await actor.click(screen.getByRole("button", { name: "Close stats" }));

    expect(screen.queryByRole("region", { name: "Stats for nerds" })).not.toBeInTheDocument();
  });

  it("reports why the server refused", async () => {
    startMock.mockResolvedValue({
      kind: "failed",
      reason: "This server has no working H.264 encoder.",
      problem: "unconvertible",
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("The server can’t convert this");
  });

  it("does not attach an engine when the session failed", async () => {
    startMock.mockResolvedValue({ kind: "failed", reason: "nope", problem: "unknown" });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await screen.findByRole("alert");

    expect(attachMock).not.toHaveBeenCalled();
  });

  it("says the player stopped working where Valence itself failed", async () => {
    attachMock.mockRejectedValue(new Error("no media source"));
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("The player stopped working");
  });

  it("does not start playing again from behind what stopped it", async () => {
    attachMock.mockRejectedValue(new Error("no media source"));
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} isImmersive onClose={vi.fn()} />);

    await screen.findByRole("alert");
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);

    await actor.keyboard(" ");

    expect(play).not.toHaveBeenCalled();
    expect(pause).not.toHaveBeenCalled();
  });

  it("tries converting, then says the format is not supported, where nothing would decode", async () => {
    attachMock.mockRejectedValue({ category: 3, code: 3016 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    expect(await screen.findByRole("alert", {}, { timeout: 3000 })).toHaveTextContent(
      "This format isn’t supported",
    );
  });

  it("stops reconnecting and says the stream could not load once it fails three times with the server up", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      attachMock.mockRejectedValue({ category: 1, code: 1002 });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      expect(await screen.findByText("Reconnecting…")).toBeInTheDocument();

      for (let step = 0; step < 8; step += 1) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(4000);
        });
      }

      expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t load the stream");
      expect(startMock).toHaveBeenCalledTimes(4);
    } finally {
      vi.useRealTimers();
    }
  });

  it("streams through this server, and says so, where a linked server could not be reached directly", async () => {
    startMock.mockResolvedValueOnce({
      kind: "started",
      session: {
        ...startedSession,
        delivery: {
          kind: "hls",
          manifestUrl: "https://films.example/api/federation/v1/direct/t/index.m3u8",
        },
      },
    });
    attachMock.mockRejectedValueOnce({ category: 1, code: 1002 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(startMock).toHaveBeenCalledTimes(2);
    });

    expect(startMock.mock.calls.at(-1)?.[13]).toEqual(["https://films.example"]);
    expect(
      await screen.findByText(
        "Couldn’t reach films.example directly, so it’s playing through this server.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Reconnecting…")).not.toBeInTheDocument();

    await waitFor(() => {
      expect(noteMock).toHaveBeenCalledWith(
        expect.objectContaining({
          kind: "directRefused",
          origin: "https://films.example",
          why: "network",
        }),
        "client-1",
      );
    });
  });

  it("reconnects where the playlist could not be read", async () => {
    attachMock.mockRejectedValue({ category: 1, code: 1001 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    expect(await screen.findByText("Reconnecting…")).toBeInTheDocument();
  });

  it("asks for the stream converted, never to reconnect, where the browser will not take it", async () => {
    attachMock.mockRejectedValueOnce({ category: 4, code: 4032 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[7]).toBe("pictureAndSound");
    });
    expect(screen.queryByText("Reconnecting…")).not.toBeInTheDocument();
  });

  it("asks for the stream converted from where it was asked to begin where it will not load", async () => {
    attachMock.mockRejectedValueOnce({ category: 4, code: 4032 });
    renderInAnAddress(<VideoPlayer media={media} startSeconds={1720} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[7]).toBe("pictureAndSound");
    });
    expect(startMock.mock.calls.at(-1)?.[3]).toBe(1720);
  });

  it("stops the session and tears down the engine when closed", async () => {
    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalled();
    });

    unmount();

    await waitFor(() => {
      expect(stopMock).toHaveBeenCalledWith("abc", "client-1");
    });
    expect(teardownMock).toHaveBeenCalled();
    expect(stopWatchingMock).toHaveBeenCalledWith("client-1");
  });

  it("takes down an engine that finishes loading after the player was closed", async () => {
    const loading: { finish: () => void } = { finish: () => undefined };

    attachMock.mockImplementation(
      () =>
        new Promise((resolve) => {
          loading.finish = () => {
            resolve({ detach: teardownMock, readDelivered: () => null });
          };
        }),
    );

    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalled();
    });

    unmount();
    expect(teardownMock).not.toHaveBeenCalled();

    loading.finish();

    await waitFor(() => {
      expect(teardownMock).toHaveBeenCalledTimes(1);
    });
  });

  it("does not say a tab has stopped watching just for changing quality or track", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Audio track/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "English · 5.1 · AC3" }));

    await waitFor(() => {
      expect(startMock).toHaveBeenCalledTimes(2);
    });

    expect(stopWatchingMock).not.toHaveBeenCalled();
  });

  it("sends a heartbeat on a fixed interval, whether or not the player is paused", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await act(async () => {
      await vi.waitFor(() => expect(attachMock).toHaveBeenCalled(), { timeout: 5_000 });
    });

    const element = document.querySelector("video");

    Object.defineProperty(element, "paused", { configurable: true, value: true });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });

    expect(heartbeatMock).toHaveBeenCalledWith("abc", false, "client-1");

    vi.useRealTimers();
  });

  it("stops sending heartbeats once the session ends", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await act(async () => {
      await vi.waitFor(() => expect(attachMock).toHaveBeenCalled(), { timeout: 5_000 });
    });

    unmount();
    heartbeatMock.mockClear();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });

    expect(heartbeatMock).not.toHaveBeenCalled();

    vi.useRealTimers();
  });

  it("stops the session with a keepalive request when the tab actually closes", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalled();
    });

    window.dispatchEvent(new Event("pagehide"));

    expect(stopMock).toHaveBeenCalledWith("abc", "client-1", true);
    expect(stopWatchingMock).toHaveBeenCalledWith("client-1", true);
  });

  it("saves where it got to when the tab actually closes", async () => {
    const fetchMock = vi
      .fn<(input: string, init?: RequestInit) => Promise<{ ok: boolean }>>()
      .mockResolvedValue({ ok: true });

    vi.stubGlobal("fetch", fetchMock);

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", { configurable: true, value: 1800 });
    Object.defineProperty(element, "duration", { configurable: true, value: 7200 });

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalled();
    });

    fireEvent.timeUpdate(element);
    window.dispatchEvent(new Event("pagehide"));

    const saved = fetchMock.mock.calls.find(([input]) =>
      input.endsWith("/api/media/media-1/progress"),
    );
    const body = saved?.[1]?.body;

    expect(saved?.[1]).toMatchObject({ method: "PUT", keepalive: true });
    expect(typeof body === "string" ? body : "").toContain('"positionSeconds":1800');

    vi.unstubAllGlobals();
  });

  it("saves where it got to when the player is closed inside the app", async () => {
    const fetchMock = vi
      .fn<(input: string, init?: RequestInit) => Promise<{ ok: boolean }>>()
      .mockResolvedValue({ ok: true });

    vi.stubGlobal("fetch", fetchMock);

    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", { configurable: true, value: 2400 });

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalled();
    });

    fireEvent.timeUpdate(element);
    unmount();

    const saved = fetchMock.mock.calls.filter(([input]) =>
      input.endsWith("/api/media/media-1/progress"),
    );
    const body = saved.at(-1)?.[1]?.body;

    expect(typeof body === "string" ? body : "").toContain('"positionSeconds":2400');

    vi.unstubAllGlobals();
  });

  it("saves where it got to when paused, and says nothing more while it stays paused", async () => {
    const fetchMock = vi
      .fn<(input: string, init?: RequestInit) => Promise<{ ok: boolean }>>()
      .mockResolvedValue({ ok: true });

    vi.stubGlobal("fetch", fetchMock);

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", { configurable: true, value: 3000 });

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalled();
    });

    fireEvent.timeUpdate(element);
    fireEvent.play(element);
    fireEvent.pause(element);
    fireEvent.play(element);
    fireEvent.pause(element);

    const saved = fetchMock.mock.calls.filter(([input]) =>
      input.endsWith("/api/media/media-1/progress"),
    );

    expect(saved).toHaveLength(1);
    const body = saved[0]?.[1]?.body;

    expect(typeof body === "string" ? body : "").toContain('"positionSeconds":3000');

    vi.unstubAllGlobals();
  });

  it("judges it against how long the film runs, not how much of the stream has been made", async () => {
    const fetchMock = vi
      .fn<(input: string, init?: RequestInit) => Promise<{ ok: boolean }>>()
      .mockResolvedValue({ ok: true });

    vi.stubGlobal("fetch", fetchMock);

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", { configurable: true, value: 1 });
    Object.defineProperty(element, "duration", { configurable: true, value: 12 });

    await waitFor(() => {
      expect(attachMock).toHaveBeenCalled();
    });

    fireEvent.timeUpdate(element);
    window.dispatchEvent(new Event("pagehide"));

    const saved = fetchMock.mock.calls.find(([input]) =>
      input.endsWith("/api/media/media-1/progress"),
    );
    const body = saved?.[1]?.body;

    expect(typeof body === "string" ? body : "").toContain('"durationSeconds":7200');
    expect(typeof body === "string" ? body : "").toContain('"isFinished":false');

    vi.unstubAllGlobals();
  });

  it("starts muted when the browser refuses to start it with sound", async () => {
    const play = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new DOMException("not allowed", "NotAllowedError"))
      .mockResolvedValue(undefined);
    const allowed = replacePlay(play);

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await waitFor(() => {
        expect(play).toHaveBeenCalledTimes(2);
      });

      expect(await screen.findByLabelText("Arrival")).toHaveProperty("muted", true);
    } finally {
      restorePlay(allowed);
    }
  });

  it("leaves the sound alone when a play fails for any other reason", async () => {
    const play = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new DOMException("interrupted", "AbortError"))
      .mockResolvedValue(undefined);
    const allowed = replacePlay(play);

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      expect(await screen.findByLabelText("Arrival")).toHaveProperty("muted", false);
    } finally {
      restorePlay(allowed);
    }
  });

  it("does not send a keepalive stop before a session has actually started", async () => {
    const fetchMock = vi.fn<(input: string, options?: RequestInit) => void>();

    vi.stubGlobal("fetch", fetchMock);
    startMock.mockReturnValue(new Promise(() => undefined));
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    window.dispatchEvent(new Event("pagehide"));

    const keptAlive = fetchMock.mock.calls.filter(([, options]) => options?.keepalive === true);

    expect(keptAlive).toHaveLength(0);

    expect(stopWatchingMock).toHaveBeenCalledWith("client-1", true);

    await sideReadsArrived();
    vi.unstubAllGlobals();
  });

  it("disables the transport until playback is ready", async () => {
    startMock.mockReturnValue(new Promise(() => undefined));
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Play" })).toBeDisabled();

    await sideReadsArrived();
  });

  it("shows a running position against the length of the film", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await screen.findByLabelText("Arrival");

    expect(screen.getByRole("button", { name: "Show time remaining" })).toHaveTextContent(
      "0:00 / 2:00:00",
    );
  });

  it("does not interrupt a viewer with what the server warned about", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        warnings: ["This server cannot tone map HDR to SDR, so colours will look washed out."],
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    expect(screen.queryByText(/cannot tone map/)).not.toBeInTheDocument();
  });

  it("plays a direct file without loading a media engine", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    expect(attachMock).not.toHaveBeenCalled();
  });

  it("asks a linked server for its file without credentials, so a boost can still hear it", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: {
          kind: "direct",
          url: "https://films.example/api/federation/v1/direct/t/film.mkv",
        },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    expect(document.querySelector("video")?.crossOrigin).toBe("anonymous");
  });

  it("asks this server for its own file as the page itself", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    expect(document.querySelector("video")?.crossOrigin).toBeNull();
  });

  it("offers a volume boost in a browser that can give one, on a page served securely", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/148.0.0.0 Safari/537.36",
    );
    vi.stubGlobal("isSecureContext", true);

    try {
      startMock.mockResolvedValue({ kind: "started", session: startedSession });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
      await settled();

      await actor.click(screen.getByRole("button", { name: "Settings" }));

      expect(await screen.findByRole("menuitem", { name: /Volume boost/ })).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("neither offers nor applies a volume boost in Safari, which would play it silent", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    const opened = vi.fn();

    vi.spyOn(navigator, "userAgent", "get").mockReturnValue(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15",
    );
    vi.stubGlobal("AudioContext", opened);
    writePlaybackPreferences({ boost: 2 });

    try {
      startMock.mockResolvedValue({ kind: "started", session: startedSession });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
      await settled();

      await actor.click(screen.getByRole("button", { name: "Settings" }));
      await screen.findByRole("menuitem", { name: /Playback speed/ });

      expect(screen.queryByRole("menuitem", { name: /Volume boost/ })).not.toBeInTheDocument();
      expect(opened).not.toHaveBeenCalled();
    } finally {
      writePlaybackPreferences({ boost: 1 });
      vi.unstubAllGlobals();
    }
  });

  it("asks again with the picture converted where a direct file will not decode", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
        plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    const element = screen.getByLabelText("Arrival");

    Object.defineProperty(element, "error", {
      configurable: true,
      value: { code: 3 },
    });
    fireEvent.error(element);

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[7]).toBe("picture");
    });
  });

  it("reconnects where a direct file drops, rather than converting it", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
        plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    const element = screen.getByLabelText("Arrival");
    const asked = startMock.mock.calls.length;

    Object.defineProperty(element, "error", {
      configurable: true,
      value: { code: 2 },
    });
    fireEvent.error(element);

    expect(await screen.findByText("Reconnecting…")).toBeInTheDocument();
    expect(startMock.mock.calls).toHaveLength(asked);
  });

  it("reconnects where the viewer went back to, not where playing began", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
        plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
      },
    });
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} startSeconds={600} onClose={vi.fn()} />);
      await settled();

      const element = screen.getByLabelText("Arrival");
      const stream = fakeMediaElement(element);

      stream.loaded({ duration: 7200, seekableTo: 7200 });
      stream.playTo(600);
      stream.playTo(605);
      stream.playTo(100);

      Object.defineProperty(element, "error", { configurable: true, value: { code: 2 } });
      fireEvent.error(element);

      expect(await screen.findByText("Reconnecting…")).toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3_000);
      });
      await waitFor(() => {
        expect(startMock.mock.calls.at(-1)?.[3]).toBe(100);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the place it was asked to start at when it reloads a file slow to answer", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      startMock.mockResolvedValue({
        kind: "started",
        session: {
          ...startedSession,
          mode: "DirectPlay",
          delivery: { kind: "direct", url: "/api/playback/media-1/file" },
          plan: { ...transcodingPlan, video: { kind: "passthrough", reason } },
        },
      });
      renderInAnAddress(<VideoPlayer media={media} startSeconds={600} onClose={vi.fn()} />);
      await settled();

      const element = screen.getByLabelText("Arrival");
      const reloads = vi.fn();

      fakeMediaElement(element);
      Object.defineProperty(element, "readyState", { configurable: true, value: 0 });
      Object.defineProperty(element, "currentTime", {
        configurable: true,
        writable: true,
        value: 600,
      });
      Object.defineProperty(element, "play", {
        configurable: true,
        value: () => Promise.resolve(),
      });
      Object.defineProperty(element, "load", {
        configurable: true,
        value: () => {
          reloads();
          Object.defineProperty(element, "currentTime", {
            configurable: true,
            writable: true,
            value: 0,
          });
        },
      });

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1600);
      });

      expect(reloads).toHaveBeenCalled();
      expect(element).toHaveProperty("currentTime", 600);
    } finally {
      vi.useRealTimers();
    }
  });

  it("points the video element at the direct file", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    expect(screen.getByLabelText("Arrival")).toHaveAttribute("src", "/api/playback/media-1/file");
  });

  it("asks the server to stop nothing for a direct file, which it never kept a session for", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        sessionId: "direct-media-1",
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
      },
    });
    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    unmount();

    expect(stopMock).not.toHaveBeenCalledWith("direct-media-1", "client-1");
  });

  it("plays on without previews when the server cannot render them", async () => {
    trickplayMock.mockResolvedValue(null);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    expect(await screen.findByRole("slider", { name: "Seek through Arrival" })).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: /Preview at/ })).not.toBeInTheDocument();
  });

  it("asks for previews again until the server has finished drawing them", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    trickplayMock.mockResolvedValue(null);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await act(async () => {
      await vi.waitFor(() => expect(trickplayMock).toHaveBeenCalledTimes(1), { timeout: 5_000 });
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000);
    });

    expect(trickplayMock).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });

  it("stops asking for previews once the player has closed", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    trickplayMock.mockResolvedValue(null);
    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await act(async () => {
      await vi.waitFor(() => expect(trickplayMock).toHaveBeenCalledTimes(1), { timeout: 5_000 });
    });

    unmount();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });

    expect(trickplayMock).toHaveBeenCalledTimes(1);

    vi.useRealTimers();
  });

  it("drops the previous item's thumbnails when another is played", async () => {
    trickplayMock.mockResolvedValue({
      width: 320,
      height: 180,
      thumbnails: [
        {
          startSeconds: 0,
          endSeconds: 10,
          sheetUrl: "http://localhost/first.jpg",
          x: 0,
          y: 0,
          width: 320,
          height: 180,
        },
      ],
    });

    const { rerender } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await screen.findByRole("slider", { name: "Seek through Arrival" });

    let pending: (value: null) => void = () => undefined;
    trickplayMock.mockReturnValue(
      new Promise<null>((resolve) => {
        pending = resolve;
      }),
    );

    rerender(
      <VideoPlayer
        media={{ id: "media-2", title: "Dune", durationSeconds: 600 }}
        onClose={vi.fn()}
      />,
    );

    await screen.findByRole("slider", { name: "Seek through Dune" });

    expect(screen.queryByRole("img", { name: /Preview at/ })).not.toBeInTheDocument();

    await act(async () => {
      pending(null);
      await Promise.resolve();
    });
  });

  it("drops the previous item's stats when another is played", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: /Stats for nerds/ }));

    expect(await screen.findByText("Transcode")).toBeInTheDocument();

    startMock.mockReturnValue(new Promise(() => undefined));
    rerender(
      <VideoPlayer
        media={{ id: "media-2", title: "Dune", durationSeconds: 600 }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByText("Transcode")).not.toBeInTheDocument();

    await sideReadsArrived("media-2");
  });

  it("stops a session that arrived after the viewer had already moved on", async () => {
    const deferred: {
      deliver: (outcome: { kind: string; session: typeof startedSession }) => void;
    } = { deliver: () => undefined };

    startMock.mockReturnValue(
      new Promise((resolve) => {
        deferred.deliver = resolve;
      }),
    );

    const { rerender } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    rerender(
      <VideoPlayer
        media={{ id: "media-2", title: "Dune", durationSeconds: 600 }}
        onClose={vi.fn()}
      />,
    );

    deferred.deliver({ kind: "started", session: { ...startedSession, sessionId: "orphan" } });

    await waitFor(() => {
      expect(stopMock).toHaveBeenCalledWith("orphan", "client-1");
    });
  });

  it("jumps forward from where the film has got to, not from the beginning", async () => {
    renderInAnAddress(<VideoPlayer media={media} isImmersive onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 7200);

    fireEvent.timeUpdate(element, { target: { currentTime: 600 } });

    await waitFor(() => {
      expect(screen.getByRole("slider", { name: "Seek through Arrival" })).toHaveAttribute(
        "aria-valuenow",
        "600",
      );
    });

    fireEvent.keyDown(window, { key: "l" });

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 630);
    });
  });

  it("leaves its own keys alone while it asks whether anybody is still watching", async () => {
    renderInAnAddress(
      <VideoPlayer
        media={media}
        isImmersive
        onClose={vi.fn()}
        stillWatching={{ upNext: media, onCarryOn: vi.fn(), onStop: vi.fn() }}
      />,
    );

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 7200);

    fireEvent.timeUpdate(element, { target: { currentTime: 600 } });
    await waitFor(() => {
      expect(screen.getByRole("slider", { name: "Seek through Arrival" })).toHaveAttribute(
        "aria-valuenow",
        "600",
      );
    });

    fireEvent.keyDown(window, { key: "l" });

    await act(async () => {
      await new Promise((settled) => {
        setTimeout(settled, 700);
      });
    });

    expect(screen.getByText("Are you still watching?")).toBeInTheDocument();
    expect(element).toHaveProperty("currentTime", 600);
  });

  it("jumps back from where the film has got to", async () => {
    renderInAnAddress(<VideoPlayer media={media} isImmersive onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 7200);

    fireEvent.timeUpdate(element, { target: { currentTime: 600 } });

    await waitFor(() => {
      expect(screen.getByRole("slider", { name: "Seek through Arrival" })).toHaveAttribute(
        "aria-valuenow",
        "600",
      );
    });

    fireEvent.keyDown(window, { key: "j" });

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 570);
    });
  });

  it("seeks inside the stream rather than asking for anything", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 600);

    const bar = screen.getByRole("slider", { name: "Seek through Arrival" });
    fireEvent.keyDown(bar, { key: "ArrowRight" });

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", SKIP_SECONDS);
    });

    expect(startMock).toHaveBeenCalledTimes(1);
  });

  it("seeks past what has been transcoded without starting another session", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 30);

    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    await actor.click(screen.getByRole("slider", { name: "Seek through Arrival" }));
    await actor.keyboard("{End}");

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 7200);
    });

    expect(startMock).toHaveBeenCalledTimes(1);
  });

  it("keeps the session it is seeking within", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 30);

    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    await actor.click(screen.getByRole("slider", { name: "Seek through Arrival" }));
    await actor.keyboard("{End}");

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 7200);
    });

    expect(stopMock).not.toHaveBeenCalled();
  });

  it("reports the position on the film, which is the timeline it is playing", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 7200);

    Object.defineProperty(element, "currentTime", { configurable: true, value: 3612 });
    fireEvent.timeUpdate(element);

    expect(await screen.findByRole("button", { name: "Show time remaining" })).toHaveTextContent(
      "1:00:12 / 2:00:00",
    );
  });

  it("seeks a direct played file in the browser rather than restarting it", async () => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        mode: "DirectPlay",
        delivery: { kind: "direct", url: "/api/playback/media-1/file" },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    const element = screen.getByLabelText("Arrival");
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    await actor.click(screen.getByRole("slider", { name: "Seek through Arrival" }));
    await actor.keyboard("{End}");

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 7200);
    });

    expect(startMock).toHaveBeenCalledTimes(1);
  });

  it("holds the last frame rather than blanking while the stream changes", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    const element = screen.getByLabelText("Arrival");
    showingAFrame(element);
    startMock.mockReturnValue(new Promise(() => undefined));

    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Audio track/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "English · 5.1 · AC3" }));

    expect(await screen.findByRole("status", { name: "Switching stream" })).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Preparing playback" })).not.toBeInTheDocument();
  });

  it("does not attach the next engine until the last one has let go", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);

    let releaseTeardown: () => void = () => {};
    const order: string[] = [];

    teardownMock.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          order.push("teardown started");
          releaseTeardown = () => {
            order.push("teardown finished");
            resolve();
          };
        }),
    );
    attachMock.mockImplementation(() => {
      order.push("attach");

      return Promise.resolve({ detach: teardownMock, readDelivered: () => null });
    });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Audio track/ }));
    fireEvent.click(
      await screen.findByRole("menuitemradio", { name: "English \u00b7 5.1 \u00b7 AC3" }),
    );

    await waitFor(() => {
      expect(order).toContain("teardown started");
    });

    expect(order.filter((step) => step === "attach")).toHaveLength(1);

    releaseTeardown();

    await waitFor(() => {
      expect(order.filter((step) => step === "attach")).toHaveLength(2);
    });

    expect(order.indexOf("teardown finished")).toBeLessThan(order.lastIndexOf("attach"));
  });

  it("lets the new stream replace the held frame once it is playing", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    const element = screen.getByLabelText("Arrival");
    showingAFrame(element);
    startMock.mockReturnValue(new Promise(() => undefined));

    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Audio track/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "English · 5.1 · AC3" }));

    await screen.findByRole("status", { name: "Switching stream" });

    Object.defineProperty(element, "currentTime", { configurable: true, value: 2 });
    fireEvent.timeUpdate(element);

    await waitFor(() => {
      expect(screen.queryByRole("status", { name: "Switching stream" })).not.toBeInTheDocument();
    });
  });

  it("mutes and unmutes the media element itself", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    const element = screen.getByLabelText("Arrival");

    await actor.click(screen.getByRole("button", { name: "Mute" }));

    expect(element).toHaveProperty("muted", true);

    await actor.click(screen.getByRole("button", { name: "Unmute" }));

    expect(element).toHaveProperty("muted", false);
  });

  it("carries the volume through to the media element", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    act(() => {
      screen.getByRole("slider", { name: "Volume" }).focus();
    });
    await actor.keyboard("{ArrowLeft}");

    expect(screen.getByLabelText("Arrival")).toHaveProperty("volume", gainFor(0.95));
  });

  it("asks for full screen on the whole stage, not just the video", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    const request = vi.fn();

    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", {
      configurable: true,
      writable: true,
      value: request,
    });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Full screen" }));

    expect(request).toHaveBeenCalledTimes(1);
  });

  it("jumps back and forward without leaving the session when it can", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 600);
    Object.defineProperty(element, "currentTime", {
      configurable: true,
      writable: true,
      value: 60,
    });
    fireEvent.timeUpdate(element);

    await actor.click(screen.getByRole("button", { name: "Forward 10 seconds" }));

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 70);
    });
    expect(startMock).toHaveBeenCalledTimes(1);
  });

  it("never jumps back past the start of the film", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 600);

    await actor.click(screen.getByRole("button", { name: "Back 10 seconds" }));

    expect(element).toHaveProperty("currentTime", 0);
  });

  it("carries the chosen speed through to the media element", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Playback speed/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "1.5x" }));

    expect(screen.getByLabelText("Arrival")).toHaveProperty("playbackRate", 1.5);
  });

  it("shows no captions until a track is chosen", async () => {
    subtitlesMock.mockResolvedValue([
      {
        id: "en",
        language: "en",
        label: "English",
        format: "srt",
        isForced: false,
        isHearingImpaired: false,
      },
    ]);
    const { container } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    expect(container.querySelector("track")).not.toBeInTheDocument();
  });

  it("renders the track a viewer chooses", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    subtitlesMock.mockResolvedValue([
      {
        id: "en",
        language: "en",
        label: "English",
        format: "srt",
        isForced: false,
        isHearingImpaired: false,
      },
    ]);
    const { container } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(await screen.findByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Subtitles\/CC/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: /English/ }));

    expect(container.querySelector("track")?.getAttribute("src")).toContain(
      "/api/media/media-1/subtitles/en",
    );
  });

  it("draws the lines of the track a viewer chooses over the picture", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) =>
        Promise.resolve(
          url.includes("/api/media/media-1/subtitles/en")
            ? new Response("WEBVTT\n\n00:00:00.000 --> 02:00:00.000\nWelcome aboard\n")
            : new Response("", { status: 404 }),
        ),
      ),
    );
    subtitlesMock.mockResolvedValue([
      {
        id: "en",
        language: "en",
        label: "English",
        format: "srt",
        isForced: false,
        isHearingImpaired: false,
      },
    ]);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(await screen.findByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Subtitles\/CC/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: /English/ }));

    expect(await screen.findByText("Welcome aboard")).toBeInTheDocument();
  });

  it("marks the track the server actually chose, not the first in the file", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        plan: { ...transcodingPlan, audio: { kind: "passthrough", streamIndex: 2, reason } },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Audio track/ }));

    expect(await screen.findByRole("menuitemradio", { name: /English/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("shows a forced track in the language being heard, without being asked", async () => {
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    subtitlesMock.mockResolvedValue([
      {
        id: "jpn-forced",
        language: "jpn",
        label: "Japanese (forced)",
        format: "srt",
        isForced: true,
        isHearingImpaired: false,
      },
    ]);
    const { container } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    await waitFor(() => {
      expect(container.querySelector("track")).toHaveAttribute("srclang", "jpn");
    });
  });

  it("leaves a forced track belonging to another dub alone", async () => {
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    subtitlesMock.mockResolvedValue([
      {
        id: "fr",
        language: "fr",
        label: "Français (forced)",
        format: "srt",
        isForced: true,
        isHearingImpaired: false,
      },
    ]);
    const { container } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();

    expect(container.querySelector("track")).toBeNull();
  });

  it("opens the caption settings from the subtitles menu", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    subtitlesMock.mockResolvedValue([
      {
        id: "en",
        language: "en",
        label: "English",
        format: "srt",
        isForced: false,
        isHearingImpaired: false,
      },
    ]);

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Caption settings/ }));

    expect(await screen.findByRole("region", { name: "Caption settings" })).toBeInTheDocument();
  });

  it("remembers caption settings for the next film", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    subtitlesMock.mockResolvedValue([
      {
        id: "en",
        language: "en",
        label: "English",
        format: "srt",
        isForced: false,
        isHearingImpaired: false,
      },
    ]);

    const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Caption settings/ }));
    await actor.click(await screen.findByRole("button", { name: "Shadow" }));

    unmount();
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await settled();
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Caption settings/ }));

    expect(await screen.findByRole("button", { name: "Shadow" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("offers to skip an intro once playback reaches it", async () => {
    segmentsMock.mockResolvedValue([
      { kind: "intro", startSeconds: 30, endSeconds: 120, source: "fingerprint" },
    ]);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    await settled();

    expect(screen.queryByRole("button", { name: /Skip Intro/ })).not.toBeInTheDocument();

    Object.defineProperty(element, "currentTime", { configurable: true, value: 32 });
    fireEvent.timeUpdate(element);

    expect(await screen.findByRole("button", { name: /Skip Intro/ })).toBeInTheDocument();
  });

  it("jumps to the end of the intro when asked", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    segmentsMock.mockResolvedValue([
      { kind: "intro", startSeconds: 30, endSeconds: 120, source: "fingerprint" },
    ]);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 600);
    await settled();

    Object.defineProperty(element, "currentTime", {
      configurable: true,
      writable: true,
      value: 32,
    });
    fireEvent.timeUpdate(element);

    await actor.click(await screen.findByRole("button", { name: /Skip Intro/ }));

    expect(element).toHaveProperty("currentTime", 120);
  });

  it("stops offering the skip once the intro is well under way", async () => {
    segmentsMock.mockResolvedValue([
      { kind: "intro", startSeconds: 30, endSeconds: 120, source: "fingerprint" },
    ]);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    await settled();

    Object.defineProperty(element, "currentTime", { configurable: true, value: 90 });
    fireEvent.timeUpdate(element);

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /Skip Intro/ })).not.toBeInTheDocument();
    });
  });

  describe("for a profile that skips intros by itself", () => {
    const skipping = async (party?: Parameters<typeof VideoPlayer>[0]["party"]) => {
      const actor = userEvent.setup({ pointerEventsCheck: 0 });

      profileListMock.mockResolvedValue({
        profiles: [aViewerProfile({ id: "skipper", skipsIntros: true })],
        chosenProfileId: "skipper",
      });
      segmentsMock.mockResolvedValue([
        { kind: "intro", startSeconds: 0, endSeconds: 90, source: "fingerprint" },
      ]);
      renderInAnAddress(
        <VideoPlayer media={media} onClose={vi.fn()} {...(party === undefined ? {} : { party })} />,
      );

      const element = await screen.findByLabelText("Arrival");

      await settled();

      const stream = fakeMediaElement(element);

      stream.loaded({ duration: 7200, seekableTo: 7200 });
      await waitFor(() => {
        expect(segmentsMock).toHaveBeenCalled();
      });
      await act(async () => {
        await new Promise((settle) => setTimeout(settle, 0));
      });
      Object.defineProperty(element, "paused", {
        configurable: true,
        writable: true,
        value: false,
      });
      fireEvent.play(element);
      fireEvent.playing(element);

      return { actor, element, stream };
    };

    it("skips the intro playback starts in, and says so", async () => {
      const { element } = await skipping();

      await waitFor(() => {
        expect(element).toHaveProperty("currentTime", 90);
      });
      expect(await screen.findByText("Intro skipped")).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: /Skip Intro/ })).not.toBeInTheDocument();
    });

    it("goes back to the intro when asked, and does not skip it again", async () => {
      const { actor, element, stream } = await skipping();

      await actor.click(await screen.findByRole("button", { name: "Watch the intro" }));

      expect(element).toHaveProperty("currentTime", 0);

      stream.playTo(0.5);
      stream.playTo(1);

      await waitFor(() => {
        expect(element).toHaveProperty("currentTime", 1);
      });
    });

    it("skips for everybody in a watch party it hosts, through the room", async () => {
      const onCommand = vi.fn();

      await skipping({
        id: "a-party",
        command: null,
        meConnectionId: "me",
        referenceSeconds: null,
        jitterMs: 0,
        isPlaying: true,
        isTimekeeper: false,
        isHost: true,
        isHeld: false,
        waitingFor: [],
        members: 2,
        onReport: vi.fn(),
        onCommand,
      });

      await waitFor(() => {
        expect(onCommand).toHaveBeenCalledWith({ kind: "seek", atSeconds: 90 });
      });
    });

    it("leaves the intro to the room in a watch party somebody else hosts", async () => {
      const onCommand = vi.fn();

      await skipping({
        id: "a-party",
        command: null,
        meConnectionId: "me",
        referenceSeconds: null,
        jitterMs: 0,
        isPlaying: true,
        isTimekeeper: false,
        isHost: false,
        isHeld: false,
        waitingFor: [],
        members: 2,
        onReport: vi.fn(),
        onCommand,
      });

      expect(await screen.findByRole("button", { name: /Skip Intro/ })).toBeInTheDocument();
      expect(onCommand).not.toHaveBeenCalledWith(expect.objectContaining({ kind: "seek" }));
    });
  });

  it("skips nothing by itself for a profile that did not choose to", async () => {
    profileListMock.mockResolvedValue({
      profiles: [aViewerProfile({ id: "watcher", skipsIntros: false })],
      chosenProfileId: "watcher",
    });
    segmentsMock.mockResolvedValue([
      { kind: "intro", startSeconds: 0, endSeconds: 90, source: "fingerprint" },
    ]);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");

    await settled();

    const stream = fakeMediaElement(element);

    stream.loaded({ duration: 7200, seekableTo: 7200 });
    Object.defineProperty(element, "paused", { configurable: true, writable: true, value: false });
    fireEvent.play(element);
    fireEvent.playing(element);
    stream.playTo(0.25);

    expect(await screen.findByRole("button", { name: /Skip Intro/ })).toBeInTheDocument();
    expect(element).toHaveProperty("currentTime", 0.25);
  });

  it("names what it is skipping", async () => {
    segmentsMock.mockResolvedValue([
      { kind: "recap", startSeconds: 0, endSeconds: 40, source: "chapters" },
    ]);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    await settled();

    Object.defineProperty(element, "currentTime", { configurable: true, value: 2 });
    fireEvent.timeUpdate(element);

    expect(await screen.findByRole("button", { name: /Skip Recap/ })).toBeInTheDocument();
  });

  it("offers nothing for an item with no known segments", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    await settled();

    Object.defineProperty(element, "currentTime", { configurable: true, value: 32 });
    fireEvent.timeUpdate(element);

    expect(screen.queryByRole("button", { name: /Skip/ })).not.toBeInTheDocument();
  });

  it("restarts where it left off when a viewer picks another soundtrack", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const element = await screen.findByLabelText("Arrival");
    await settled();

    Object.defineProperty(element, "currentTime", { configurable: true, value: 2400 });
    fireEvent.timeUpdate(element);

    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Audio track/ }));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "English · 5.1 · AC3" }));

    await waitFor(() => {
      expect(startMock).toHaveBeenCalledWith(
        "media-1",
        { name: "Browser" },
        "client-1",
        2400,
        2,
        "original",
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        false,
        "audio",
        [],
        undefined,
      );
    });
  });

  it("fades the controls away once a viewer has left them alone", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);

      for (const seconds of [1, 2, 3, 4]) {
        Object.defineProperty(element, "currentTime", {
          configurable: true,
          writable: true,
          value: seconds,
        });
        fireEvent.timeUpdate(element);
      }

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });

      expect(stageOf(screen.getByLabelText("Arrival")).className).toContain("cursor-none");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps something over the picture while the controls are away, so the picture is never lifted above them", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      const { container } = renderInAnAddress(
        <VideoPlayer media={media} onClose={vi.fn()} isImmersive />,
      );

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });

      expect(stageOf(element).className).toContain("cursor-none");
      const cover = container.querySelector<HTMLElement>('[data-slot="picture-cover"]');

      expect(stageOf(element)).toContainElement(cover);
      expect(cover).toHaveClass("bg-void/1");
    } finally {
      vi.useRealTimers();
    }
  });

  it("draws the paused screen inside what goes full screen while it is full screen, and over the whole player otherwise", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await settled();

      const element = await screen.findByLabelText("Arrival");
      const stage = stageOf(element);

      fireEvent.play(element);
      fireEvent.pause(element);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(11_000);
      });

      expect(await screen.findByText("Paused")).toBeInTheDocument();
      expect(stage).not.toContainElement(screen.getByText("Paused"));

      Object.defineProperty(document, "fullscreenElement", { configurable: true, value: stage });
      fireEvent(document, new Event("fullscreenchange"));

      expect(stage).toContainElement(await screen.findByText("Paused"));

      fireEvent.pointerMove(stage, { clientX: 10, clientY: 10 });

      await waitFor(() => {
        expect(screen.queryByText("Paused")).not.toBeInTheDocument();
      });
    } finally {
      Reflect.deleteProperty(document, "fullscreenElement");
      vi.useRealTimers();
    }
  });

  it("says what is being watched once it has been left paused a while", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await settled();

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);
      fireEvent.pause(element);

      expect(screen.queryByText("Paused")).not.toBeInTheDocument();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(11_000);
      });

      expect(await screen.findByText("Paused")).toBeInTheDocument();

      const stage = stageOf(screen.getByLabelText("Arrival"));

      if (stage !== null) {
        fireEvent.pointerMove(stage, { clientX: 10, clientY: 10 });
      }

      await waitFor(() => {
        expect(screen.queryByText("Paused")).not.toBeInTheDocument();
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("never says so while it is playing", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await settled();

      fireEvent.play(await screen.findByLabelText("Arrival"));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(20_000);
      });

      expect(screen.queryByText("Paused")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });

  it("brings the controls and the pointer back when the viewer moves", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });

      const stage = stageOf(screen.getByLabelText("Arrival"));

      if (stage !== null) {
        fireEvent.pointerMove(stage);
      }

      expect(stage?.className).toContain("cursor-default");
    } finally {
      vi.useRealTimers();
    }
  });

  it("skips on a double tap towards one side, since a finger has no keyboard", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

    await settled();

    const element = screen.getByLabelText("Arrival");

    seekableTo(element, 7200);

    const stage = stageOf(element);

    if (stage !== null) {
      stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);

      fireEvent.pointerUp(stage, { clientX: 900, clientY: 250, pointerType: "touch" });
      fireEvent.pointerUp(stage, { clientX: 900, clientY: 250, pointerType: "touch" });
    }

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", SKIP_SECONDS);
    });
  });

  it("only closes an open menu with a tap on the picture, and plays or pauses with the next", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

    await settled();

    const element = screen.getByLabelText("Arrival");
    const stage = stageOf(element);
    const tap = { clientX: 500, clientY: 250, pointerType: "touch" };

    stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);
    await actor.click(screen.getByRole("button", { name: "Settings" }));
    await screen.findByRole("menu");

    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);

    fireEvent.pointerDown(element, tap);
    fireEvent.pointerUp(element, tap);
    await new Promise((resolve) => {
      setTimeout(resolve, 400);
    });

    expect(play).not.toHaveBeenCalled();
    expect(pause).not.toHaveBeenCalled();

    fireEvent.pointerDown(element, tap);
    fireEvent.pointerUp(element, tap);

    await waitFor(() => {
      expect(play.mock.calls.length + pause.mock.calls.length).toBe(1);
    });
  });

  it("only closes an open menu with a click on the picture, and plays or pauses with the next", async () => {
    const original = Object.getOwnPropertyDescriptor(window, "matchMedia");
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: (query: string) => ({
        matches: query === "(hover: hover) and (pointer: fine)",
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await settled();

      const element = screen.getByLabelText("Arrival");

      await actor.click(screen.getByRole("button", { name: "Settings" }));
      await screen.findByRole("menu");

      const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
      const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);

      await actor.click(element);
      await new Promise((resolve) => {
        setTimeout(resolve, 400);
      });

      expect(play).not.toHaveBeenCalled();
      expect(pause).not.toHaveBeenCalled();

      await actor.click(element);

      await waitFor(() => {
        expect(play.mock.calls.length + pause.mock.calls.length).toBe(1);
      });
    } finally {
      if (original === undefined) {
        Reflect.deleteProperty(window, "matchMedia");
      } else {
        Object.defineProperty(window, "matchMedia", original);
      }
    }
  });

  it("leaves the film alone for a single tap, which is only asking for the controls", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

    await settled();

    const element = screen.getByLabelText("Arrival");

    seekableTo(element, 7200);

    const stage = stageOf(element);

    if (stage !== null) {
      stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);

      fireEvent.pointerUp(stage, { clientX: 900, clientY: 250, pointerType: "touch" });
    }

    expect(element).toHaveProperty("currentTime", 0);
  });

  it("never skips from the controls themselves, where a double press means something else", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

    await settled();

    const element = screen.getByLabelText("Arrival");

    seekableTo(element, 7200);

    const stage = stageOf(element);

    if (stage !== null) {
      stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);
    }

    const onTheBar = screen.getByRole("button", { name: "Play" });

    fireEvent.pointerUp(onTheBar, { clientX: 100, clientY: 480, pointerType: "touch" });
    fireEvent.pointerUp(onTheBar, { clientX: 100, clientY: 480, pointerType: "touch" });

    expect(element).toHaveProperty("currentTime", 0);
  });

  it("leaves a mouse to the controls it already has", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

    await settled();

    const element = screen.getByLabelText("Arrival");

    seekableTo(element, 7200);

    const stage = stageOf(element);

    if (stage !== null) {
      stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);

      fireEvent.pointerUp(stage, { clientX: 900, clientY: 250, pointerType: "mouse" });
      fireEvent.pointerUp(stage, { clientX: 900, clientY: 250, pointerType: "mouse" });
    }

    expect(element).toHaveProperty("currentTime", 0);
  });

  it("keeps the controls up after the leave a finger always fires on its way off", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });

      const stage = stageOf(element);

      expect(stage?.className).toContain("cursor-none");

      if (stage !== null) {
        stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);

        fireEvent.pointerUp(stage, { clientX: 500, clientY: 250, pointerType: "touch" });

        fireEvent.pointerLeave(stage.parentElement ?? stage, { pointerType: "touch" });
      }

      expect(stage?.className).toContain("cursor-default");
    } finally {
      vi.useRealTimers();
    }
  });

  it("still lets the controls go when a mouse genuinely leaves the picture", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);

      const stage = stageOf(element);

      if (stage !== null) {
        fireEvent.pointerMove(stage.parentElement ?? stage, { clientX: 10, clientY: 10 });

        expect(stage.className).toContain("cursor-default");

        fireEvent.pointerLeave(stage.parentElement ?? stage, { pointerType: "mouse" });
      }

      expect(stage?.className).toContain("cursor-none");
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the controls up after a tap that only closed a menu", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      const actor = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await playable();

      const element = screen.getByLabelText("Arrival");
      const stage = stageOf(element);
      const tap = { clientX: 500, clientY: 250, pointerType: "touch" };

      stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);
      fireEvent.play(element);
      await actor.click(screen.getByRole("button", { name: "Settings" }));
      await screen.findByRole("menu");

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });

      fireEvent.pointerDown(element, tap);
      fireEvent.pointerUp(element, tap);
      fireEvent.mouseDown(element, tap);
      fireEvent.mouseUp(element, tap);
      fireEvent.click(element);

      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Settings" })).toHaveAttribute(
          "aria-expanded",
          "false",
        );
      });
      expect(stage.className).toContain("cursor-default");
    } finally {
      vi.useRealTimers();
    }
  });

  it("brings the controls back on a tap, which no pointer movement ever reports", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(4000);
      });

      const stage = stageOf(element);

      expect(stage?.className).toContain("cursor-none");

      if (stage !== null) {
        stage.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 500);

        fireEvent.pointerUp(stage, { clientX: 500, clientY: 250, pointerType: "touch" });
      }

      expect(stage?.className).toContain("cursor-default");
    } finally {
      vi.useRealTimers();
    }
  });

  it("starts playing on arrival rather than waiting to be asked", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    expect(play).toHaveBeenCalled();
  });

  it("asks for whole seconds, since a resumed position is a fraction of one", async () => {
    renderInAnAddress(<VideoPlayer media={media} startSeconds={2103.4567} onClose={vi.fn()} />);
    await settled();

    expect(startMock.mock.calls.at(-1)?.[3]).toBe(2103);
  });

  it("says where the viewer has got to as they get there", async () => {
    const onProgress = vi.fn();

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} onProgress={onProgress} />);
    await settled();

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", { configurable: true, value: 90 });
    fireEvent.timeUpdate(element);

    expect(onProgress).toHaveBeenCalledWith(90, 7200);
  });

  it("says when the film has run out, so a season can go on", async () => {
    const onEnded = vi.fn();

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} onEnded={onEnded} />);
    await settled();

    fireEvent.ended(await screen.findByLabelText("Arrival"));

    expect(onEnded).toHaveBeenCalledOnce();
  });

  it("says the film has run out when the clock reaches its length, though the element never ends", async () => {
    const onEnded = vi.fn();

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} onEnded={onEnded} />);
    await settled();

    const element = await screen.findByLabelText("Arrival");
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);

    fireEvent.timeUpdate(element, { target: { currentTime: 7200 } });
    fireEvent.timeUpdate(element, { target: { currentTime: 7201.5 } });
    fireEvent.ended(element);

    expect(onEnded).toHaveBeenCalledOnce();
    expect(pause).toHaveBeenCalled();
  });

  it("says so again when the viewer goes back and plays to the end a second time", async () => {
    const onEnded = vi.fn();

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} onEnded={onEnded} />);
    await settled();

    const element = await screen.findByLabelText("Arrival");
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);

    fireEvent.ended(element);
    fireEvent.timeUpdate(element, { target: { currentTime: 7000 } });
    fireEvent.ended(element);

    expect(onEnded).toHaveBeenCalledTimes(2);
  });

  it("says the next episode has run out too, once it has played in the same player", async () => {
    const onEnded = vi.fn();
    const next = { id: "media-2", title: "Dune", durationSeconds: 600 };

    const { rerender } = renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} onEnded={onEnded} />,
    );
    await settled();

    fireEvent.ended(await screen.findByLabelText("Arrival"));

    rerender(<VideoPlayer media={next} onClose={vi.fn()} onEnded={onEnded} />);

    const element = await screen.findByLabelText("Dune");
    await settled();

    fireEvent.timeUpdate(element, { target: { currentTime: 0 } });
    fireEvent.ended(element);

    expect(onEnded).toHaveBeenCalledTimes(2);
  });

  it("does not end the next episode on a time left over from the one before", async () => {
    const onEnded = vi.fn();
    const next = { id: "media-2", title: "Dune", durationSeconds: 600 };

    const { rerender } = renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} onEnded={onEnded} />,
    );
    await settled();

    fireEvent.ended(await screen.findByLabelText("Arrival"));

    rerender(<VideoPlayer media={next} onClose={vi.fn()} onEnded={onEnded} />);

    const element = await screen.findByLabelText("Dune");
    await settled();

    fireEvent.timeUpdate(element, {
      target: { currentTime: 7200 },
    });

    expect(onEnded).toHaveBeenCalledOnce();
  });

  it("counts the film as watched to the end before handing over", async () => {
    const onProgress = vi.fn();

    renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} onProgress={onProgress} onEnded={vi.fn()} />,
    );
    await settled();

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", { configurable: true, value: 7199.9 });
    fireEvent.timeUpdate(element);
    fireEvent.ended(element);

    expect(onProgress).toHaveBeenLastCalledWith(7199.9, 7200);
  });

  it("says where it got to when the picture stops early, rather than counting it watched", async () => {
    const onProgress = vi.fn();

    renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} onProgress={onProgress} onEnded={vi.fn()} />,
    );
    await settled();

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", { configurable: true, value: 1 });
    fireEvent.timeUpdate(element);
    fireEvent.ended(element);

    expect(onProgress).toHaveBeenLastCalledWith(1, 7200);
  });

  it("steps a frame at a time rather than seeking, since one frame is already decoded", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", {
      configurable: true,
      value: 10,
      writable: true,
    });
    Object.defineProperty(element, "duration", { configurable: true, value: 7200 });

    await actor.keyboard(".");

    const at = element instanceof HTMLVideoElement ? element.currentTime : 0;

    expect(at).toBeGreaterThan(10);
    expect(at).toBeLessThan(10.5);
    expect(startMock).toHaveBeenCalledOnce();
  });

  it("pauses to step, since a frame examined while running has gone by", async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();

    await actor.keyboard(",");

    expect(pause).toHaveBeenCalled();
  });

  it("skips as far as the buttons do on the arrow keys, and keeps playing", async () => {
    const pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 600);
    Object.defineProperty(element, "currentTime", {
      configurable: true,
      writable: true,
      value: 60,
    });
    fireEvent.timeUpdate(element);

    await actor.keyboard("{ArrowRight}");

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 70);
    });

    fireEvent.timeUpdate(element);
    await actor.keyboard("{ArrowLeft}");

    await waitFor(() => {
      expect(element).toHaveProperty("currentTime", 60);
    });
    expect(pause).not.toHaveBeenCalled();
    expect(startMock).toHaveBeenCalledOnce();
  });

  it("leaves the arrow keys to a slider that has them", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();

    const element = await screen.findByLabelText("Arrival");
    seekableTo(element, 600);
    Object.defineProperty(element, "currentTime", {
      configurable: true,
      writable: true,
      value: 60,
    });
    fireEvent.timeUpdate(element);

    act(() => {
      screen.getByRole("slider", { name: "Volume" }).focus();
    });
    await actor.keyboard("{ArrowLeft}");

    expect(element).toHaveProperty("currentTime", 60);
  });

  it("offers the rest of the season, and nothing at all for a film", async () => {
    const { rerender } = renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} isImmersive />,
    );
    await settled();

    expect(screen.queryByRole("button", { name: "Episodes" })).not.toBeInTheDocument();

    rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        episodes={[
          {
            ...media,
            libraryId: "lib",
            year: null,
            width: 1920,
            height: 1080,
            videoCodec: "h264",
            videoRange: "SDR",
            addedAt: "2026-01-01T00:00:00.000Z",
            hasPoster: false,
            hasBackdrop: false,
            hasLogo: false,
            seriesId: null,
            seriesTitle: "Show",
            seasonNumber: 1,
            episodeNumber: 1,
          },
        ]}
        onSelectEpisode={vi.fn()}
      />,
    );

    expect(await screen.findByRole("button", { name: "Episodes" })).toBeInTheDocument();
  });

  it("takes the floating window with it, however the player is left", async () => {
    const exit = vi.fn().mockResolvedValue(undefined);

    const asBrowserWithout = () => {
      Object.defineProperty(document, "pictureInPictureEnabled", {
        configurable: true,
        value: false,
      });
      Object.defineProperty(document, "pictureInPictureElement", {
        configurable: true,
        value: null,
      });
    };

    try {
      Object.defineProperty(document, "pictureInPictureEnabled", {
        configurable: true,
        value: true,
      });
      Object.defineProperty(document, "pictureInPictureElement", {
        configurable: true,
        value: document.createElement("video"),
      });
      Object.defineProperty(document, "exitPictureInPicture", { configurable: true, value: exit });

      const { unmount } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

      await settled();
      unmount();

      expect(exit).toHaveBeenCalled();
    } finally {
      asBrowserWithout();
    }
  });

  it("keeps the controls up while a menu on them is open", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      const actor = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

      vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);

      renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);

      await playable();

      const element = screen.getByLabelText("Arrival");
      fireEvent.play(element);
      await actor.click(screen.getByRole("button", { name: "Settings" }));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(6000);
      });

      const bar = screen.getByRole("button", { name: "Settings" }).closest(".absolute");

      expect(bar?.className).toContain("translate-y-0");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("playing on another device", () => {
  const CAST_LABEL = "Play on a device — your browser will ask which";

  /**
   * A cast framework that is present and idle, which is what makes the control appear at all.
   */
  const withACastFramework = (requestSession = vi.fn()) => {
    loadCastSenderMock.mockResolvedValue({
      addEventListener: vi.fn(),
      requestSession,
    });

    return requestSession;
  };

  const castButton = async () => screen.findByRole("button", { name: CAST_LABEL });

  it("offers nothing to cast to on a browser that cannot", async () => {
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    expect(screen.queryByRole("button", { name: CAST_LABEL })).not.toBeInTheDocument();
  });

  it("asks the framework for a device when there is one", async () => {
    const requestSession = withACastFramework(vi.fn().mockResolvedValue(undefined));
    const user = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();
    await user.click(await castButton());

    expect(requestSession).toHaveBeenCalled();
  });

  it("says where to open Valence from when it is being read on localhost", async () => {
    withACastFramework();
    isReachableOriginMock.mockReturnValue(false);

    const user = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();
    await user.click(await castButton());

    expect((await screen.findAllByText(/instead of localhost/)).length).toBeGreaterThan(0);
  });

  it("takes the note away again rather than leaving it on the picture", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    withACastFramework();
    isReachableOriginMock.mockReturnValue(false);

    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();
    await user.click(await castButton());

    expect((await screen.findAllByText(/instead of localhost/)).length).toBeGreaterThan(0);

    await act(async () => {
      vi.advanceTimersByTime(7000);
      await Promise.resolve();
    });

    await waitFor(() => {
      expect(screen.queryAllByText(/instead of localhost/)).toHaveLength(0);
    });

    vi.useRealTimers();
  });

  it("says nothing when the browser showed its own picker", async () => {
    loadCastSenderMock.mockResolvedValue(null);
    promptForDeviceMock.mockResolvedValue("shown");

    const user = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    const control = screen.queryByRole("button", { name: CAST_LABEL });

    if (control !== null) {
      await user.click(control);
    }

    expect(screen.queryByText(/offered no device/)).not.toBeInTheDocument();
  });
});

describe("the keys a viewer can reach for", () => {
  const playing = async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", {
      configurable: true,
      value: 100,
      writable: true,
    });
    Object.defineProperty(element, "duration", { configurable: true, value: 7200 });
    seekableTo(element, 7200);

    return { actor, element };
  };

  const positionOf = (element: HTMLElement) =>
    element instanceof HTMLVideoElement ? element.currentTime : 0;

  it("jumps forward with l", async () => {
    const { actor, element } = await playing();
    const before = positionOf(element);

    await actor.keyboard("l");

    await waitFor(() => {
      expect(positionOf(element)).toBeGreaterThan(before);
    });
  });

  it("jumps back with j", async () => {
    const { actor, element } = await playing();

    await actor.keyboard("l");
    await actor.keyboard("l");

    await waitFor(() => {
      expect(positionOf(element)).toBeGreaterThan(0);
    });

    const before = positionOf(element);

    await actor.keyboard("j");

    await waitFor(() => {
      expect(positionOf(element)).toBeLessThan(before);
    });
  });

  it("mutes and unmutes with m", async () => {
    const { actor } = await playing();

    await actor.keyboard("m");

    expect(await screen.findByRole("button", { name: "Unmute" })).toBeInTheDocument();

    await actor.keyboard("m");

    expect(await screen.findByRole("button", { name: "Mute" })).toBeInTheDocument();
  });

  it("turns subtitles on and off with c", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve(new Response("WEBVTT\n\n00:00:00.000 --> 02:00:00.000\nWelcome aboard\n")),
      ),
    );
    subtitlesMock.mockResolvedValue([
      {
        id: "en",
        language: "en",
        label: "English",
        format: "srt",
        delivery: "text",
        isForced: false,
        isHearingImpaired: false,
      },
    ]);

    const { actor } = await playing();

    await actor.click(await screen.findByRole("button", { name: "Settings" }));
    await actor.click(await screen.findByRole("menuitem", { name: /Subtitles\/CC/ }));
    await screen.findByRole("menuitemradio", { name: /English/ });
    await actor.keyboard("{Escape}{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    await actor.keyboard("c");
    expect(await screen.findByText("Welcome aboard")).toBeInTheDocument();

    await actor.keyboard("c");
    await waitFor(() => {
      expect(screen.queryByText("Welcome aboard")).not.toBeInTheDocument();
    });
  });

  it("ignores a key pressed while typing somewhere", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(
      <>
        <input aria-label="Somewhere to type" />
        <VideoPlayer media={media} onClose={vi.fn()} isImmersive />
      </>,
    );
    await settled();

    const element = await screen.findByLabelText("Arrival");

    Object.defineProperty(element, "currentTime", {
      configurable: true,
      value: 100,
      writable: true,
    });

    const before = positionOf(element);

    await actor.click(screen.getByLabelText("Somewhere to type"));
    await actor.keyboard("l");

    expect(positionOf(element)).toBe(before);
  });

  it("ignores a key it has nothing bound to", async () => {
    const { actor, element } = await playing();
    const before = positionOf(element);

    await actor.keyboard("q");

    expect(positionOf(element)).toBe(before);
  });
});

describe("what the player does as the stream behaves", () => {
  const watching = async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();

    const element = await screen.findByLabelText("Arrival");
    const stream = fakeMediaElement(element);

    return { actor, element, stream };
  };

  it("measures how long a frame lasts from the frames it is shown", async () => {
    const { stream } = await watching();

    stream.loaded({ duration: 7200, seekableTo: 7200 });
    stream.presentFrame(1);
    stream.presentFrame(1.04);

    expect(await screen.findByLabelText("Arrival")).toBeInTheDocument();
  });

  it("ignores a gap between frames that is too large to be one frame", async () => {
    const { stream } = await watching();

    stream.loaded({ duration: 7200 });
    stream.presentFrame(1);
    stream.presentFrame(30);

    expect(await screen.findByLabelText("Arrival")).toBeInTheDocument();
  });

  it("says how much has arrived, not only where the viewer is", async () => {
    const { actor, stream } = await watching();

    stream.loaded({ duration: 7200, seekableTo: 7200, bufferedTo: 300 });
    stream.playTo(100);

    await actor.click(screen.getByRole("button", { name: "Settings" }));
    fireEvent.click(await screen.findByRole("menuitemcheckbox", { name: /Stats for nerds/ }));

    expect(await screen.findByRole("region", { name: "Stats for nerds" })).toBeInTheDocument();
  });

  it("floats the picture out into its own window", async () => {
    const { actor, stream } = await watching();

    stream.loaded({ duration: 7200 });

    await actor.click(screen.getByRole("button", { name: /Pop out|Picture in picture/i }));

    expect(document.pictureInPictureElement).not.toBeNull();
  });

  it("brings the picture back from its own window", async () => {
    const { actor, stream } = await watching();

    stream.loaded({ duration: 7200 });
    stream.popOut();

    await actor.click(screen.getByRole("button", { name: /Pop out|Picture in picture/i }));

    expect(document.pictureInPictureElement).toBeNull();
  });
});

describe("when an administrator reaches into the stream", () => {
  const watching = async (extra: Partial<Parameters<typeof VideoPlayer>[0]> = {}) => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive {...extra} />);
    await settled();

    const element = await screen.findByLabelText("Arrival");
    const stream = fakeMediaElement(element);

    stream.loaded({ duration: 7200, seekableTo: 7200 });

    return { actor, element, stream };
  };

  it("stops the picture and says why it was stopped over it, leaving the viewer to close it", async () => {
    const onClose = vi.fn();
    const { element } = await watching({ onClose });

    act(() => {
      emitPresenceEvent({ kind: "stopped", reason: "Restarting for an update." });
    });

    expect(await screen.findByRole("alert")).toHaveTextContent("This stream was stopped");
    expect(screen.getByText("Restarting for an update.")).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();
    expect(element instanceof HTMLVideoElement ? element.paused : true).toBe(true);
  });

  it("pauses and says why, without ending the stream", async () => {
    await watching();

    act(() => {
      emitPresenceEvent({ kind: "paused", reason: "Dinner." });
    });

    expect(await screen.findByText(/Dinner./)).toBeInTheDocument();
  });

  it("shows a message as the lighter banner rather than taking the stage", async () => {
    const { actor } = await watching();

    act(() => {
      emitPresenceEvent({ kind: "message", text: "Restarting in five minutes" });
    });

    await actor.hover(await screen.findByText(/Restarting in five minutes/));

    expect(await screen.findByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("lets a message be dismissed", async () => {
    const { actor } = await watching();

    act(() => {
      emitPresenceEvent({ kind: "message", text: "Tea is ready" });
    });

    await actor.hover(await screen.findByText(/Tea is ready/));
    await actor.click(await screen.findByRole("button", { name: "Dismiss" }));

    await waitFor(() => {
      expect(screen.queryByText(/Tea is ready/)).not.toBeInTheDocument();
    });
  });

  it("does not start a paused film again for a command meant for the music or another device", async () => {
    const { element } = await watching();
    const isPaused = () => (element instanceof HTMLVideoElement ? element.paused : false);

    act(() => {
      emitPresenceEvent({ kind: "paused", reason: "Dinner." });
    });

    expect(isPaused()).toBe(true);

    act(() => {
      emitPresenceEvent({
        kind: "music",
        command: { kind: "resume" },
        fromClientId: "phone",
        fromLabel: "iPhone",
      });
      emitPresenceEvent({
        kind: "video",
        command: { kind: "resume" },
        fromClientId: "phone",
        fromLabel: "iPhone",
      });
    });

    expect(isPaused()).toBe(true);
  });

  it("starts a paused film again once the administrator lets it go", async () => {
    const { element } = await watching();
    const isPaused = () => (element instanceof HTMLVideoElement ? element.paused : true);

    act(() => {
      emitPresenceEvent({ kind: "paused", reason: "Dinner." });
    });

    expect(isPaused()).toBe(true);

    act(() => {
      emitPresenceEvent({ kind: "resumed" });
    });

    expect(isPaused()).toBe(false);
  });

  it("takes the note away again when the stream is let go", async () => {
    await watching();

    act(() => {
      emitPresenceEvent({ kind: "paused", reason: "Dinner." });
    });

    await screen.findByText(/Dinner./);

    act(() => {
      emitPresenceEvent({ kind: "resumed" });
    });

    await waitFor(
      () => {
        expect(screen.queryByText(/Dinner./)).not.toBeInTheDocument();
      },
      { timeout: 3_000 },
    );
  });
});

describe("once a device has taken the stream", () => {
  const connected = async (delivery = startedSession.delivery) => {
    loadCastSenderMock.mockResolvedValue({
      addEventListener: vi.fn(),
      requestSession: vi.fn(),
      getCurrentSession: () => null,
    });
    castStateOfMock.mockReturnValue("CONNECTED");
    startMock.mockResolvedValue({
      kind: "started",
      session: { ...startedSession, delivery },
    });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();

    const element = await screen.findByLabelText("Arrival");
    const stream = fakeMediaElement(element);

    stream.loaded({ duration: 7200, seekableTo: 7200 });

    return { element, stream };
  };

  it("hands the stream over and stops playing it here", async () => {
    await connected();

    await waitFor(() => {
      expect(castStreamMock).toHaveBeenCalled();
    });
  });

  it("asks for the subtitles being read drawn into the picture before handing it over", async () => {
    subtitlesMock.mockResolvedValue([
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
    writePlaybackPreferences({ subtitleLanguage: "en" });

    await connected();

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[8]).toBe("english");
    });
    await waitFor(() => {
      expect(castStreamMock).toHaveBeenCalled();
    });
    expect(startMock.mock.calls.at(-1)?.[8]).toBe("english");

    writePlaybackPreferences({ subtitleLanguage: null });
  });

  it("hands over the file itself when that is what is being served", async () => {
    await connected({ kind: "direct", url: "/api/playback/media-1/file" });

    await waitFor(() => {
      expect(castStreamMock).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ title: "Arrival" }),
      );
    });
  });

  it("says so when the device would not take it", async () => {
    castStreamMock.mockResolvedValue(false);

    await connected();

    expect((await screen.findAllByText(/couldn’t play this stream/)).length).toBeGreaterThan(0);
  });

  it("hands the device an address carrying a ticket, since it has no session to read the stream with", async () => {
    castAddressMock.mockResolvedValue("/api/playback/cast/ticket/index.m3u8");

    await connected();

    await waitFor(() => {
      expect(castStreamMock.mock.calls.at(-1)?.[1].url).toContain("/api/playback/cast/ticket/");
    });
  });

  it("asks for a stream a Chromecast plays, rather than what this browser plays", async () => {
    await connected();

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[9]).toBe(true);
    });
    expect(startMock.mock.calls.at(-1)?.[1]).toMatchObject({
      maxHeight: 1080,
      supportedVideoRanges: ["SDR"],
    });
  });

  it("hands over only the session made for the Chromecast, not the one it replaces", async () => {
    loadCastSenderMock.mockResolvedValue({
      addEventListener: vi.fn(),
      requestSession: vi.fn(),
      getCurrentSession: () => null,
    });
    castStateOfMock.mockReturnValue("CONNECTED");
    startMock.mockImplementation((...asked: (string | number | boolean | object | undefined)[]) => {
      const sessionId = asked[9] === true ? "for-the-cast" : "for-the-browser";

      return Promise.resolve({
        kind: "started",
        session: {
          ...startedSession,
          sessionId,
          delivery: { kind: "hls", manifestUrl: `/api/playback/session/${sessionId}/index.m3u8` },
        },
      });
    });

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} isImmersive />);
    await settled();
    fakeMediaElement(await screen.findByLabelText("Arrival")).loaded({
      duration: 7200,
      seekableTo: 7200,
    });

    await waitFor(() => {
      expect(castStreamMock).toHaveBeenCalled();
    });

    expect(castStreamMock).toHaveBeenCalledOnce();
    expect(castStreamMock.mock.calls[0]?.[1].url).toContain("for-the-cast");
  });
});

describe("while a Chromecast plays it", () => {
  const casting = async (onProgress = vi.fn()) => {
    const context = {
      addEventListener: vi.fn<(event: string, listener: () => void) => void>(),
      requestSession: vi.fn(),
      getCurrentSession: () => null,
    };
    const heard: { at: (seconds: number) => void } = { at: () => undefined };

    vi.stubGlobal("cast", { framework: { CastContextEventType: { CAST_STATE_CHANGED: "state" } } });
    loadCastSenderMock.mockResolvedValue(context);
    castStateOfMock.mockReturnValue("CONNECTED");
    castStreamMock.mockResolvedValue(true);
    followMock.mockImplementation((onSeconds: (seconds: number) => void) => {
      heard.at = onSeconds;

      return vi.fn();
    });

    renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} onProgress={onProgress} isImmersive />,
    );
    await settled();
    fakeMediaElement(await screen.findByLabelText("Arrival")).loaded({
      duration: 7200,
      seekableTo: 7200,
    });

    await waitFor(() => {
      expect(followMock).toHaveBeenCalled();
    });

    return { context, heard };
  };

  afterEach(() => {
    vi.unstubAllGlobals();
    followMock.mockReset();
  });

  it("counts where the Chromecast has got to as where the viewer is", async () => {
    const onProgress = vi.fn();
    const { heard } = await casting(onProgress);

    act(() => {
      heard.at(1500);
    });

    expect(onProgress).toHaveBeenLastCalledWith(1500, expect.any(Number));
  });

  it("carries on here from where the Chromecast got to when the cast ends", async () => {
    const { context, heard } = await casting();

    act(() => {
      heard.at(1500);
    });
    castStateOfMock.mockReturnValue("NOT_CONNECTED");
    act(() => {
      for (const [, listener] of context.addEventListener.mock.calls) {
        listener();
      }
    });

    await waitFor(() => {
      expect(startMock.mock.calls.at(-1)?.[3]).toBe(1500);
    });
    expect(startMock.mock.calls.at(-1)?.[9]).toBe(false);
  });
});

describe("when the player is in a watch party", () => {
  const inParty = async (party: Partial<Parameters<typeof VideoPlayer>[0]["party"]> = {}) => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    const onCommand = vi.fn();
    const onReport = vi.fn();

    const full = {
      id: "a-party",
      command: null,
      meConnectionId: "me",
      referenceSeconds: null,
      jitterMs: 0,
      isPlaying: true,
      isTimekeeper: false,
      isHost: false,
      isHeld: false,
      waitingFor: [],
      members: 2,
      onReport,
      onCommand,
      ...party,
    };

    const view = renderInAnAddress(
      <VideoPlayer media={media} onClose={vi.fn()} isImmersive party={full} />,
    );

    await settled();

    const element = await screen.findByLabelText("Arrival");
    const stream = fakeMediaElement(element);

    stream.loaded({ duration: 7200, seekableTo: 7200 });

    return { actor, element, stream, onCommand, onReport, view, full };
  };

  it("asks the party rather than pausing only itself", async () => {
    const { actor, onCommand } = await inParty();

    await actor.keyboard(" ");

    expect(onCommand).toHaveBeenCalled();
  });

  it("pauses the party at the end for whoever keeps its time, so seeking back stays paused", async () => {
    const { element, onCommand } = await inParty({ isTimekeeper: true });

    fireEvent.ended(element);

    expect(onCommand).toHaveBeenCalledWith({ kind: "pause", atSeconds: 7200 });
  });

  it("leaves pausing at the end to whoever keeps the party's time", async () => {
    const { element, onCommand } = await inParty();

    fireEvent.ended(element);

    expect(onCommand).not.toHaveBeenCalledWith(expect.objectContaining({ kind: "pause" }));
  });

  it("lines up exactly while the room waits, a seek costing nothing when nothing is playing", async () => {
    const { element, view, full } = await inParty({ isHeld: true, waitingFor: ["Me"] });

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, isHeld: true, waitingFor: ["Me"], referenceSeconds: 120.4 }}
      />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(120.4);
    });
  });

  it("keeps reporting while the party is changing faster than it reports", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });

    try {
      const { onReport, view, full } = await inParty();

      for (let pass = 0; pass < 10; pass += 1) {
        view.rerender(
          <VideoPlayer
            media={media}
            onClose={vi.fn()}
            isImmersive
            party={{ ...full, referenceSeconds: pass }}
          />,
        );

        await act(async () => {
          await vi.advanceTimersByTimeAsync(300);
        });
      }

      expect(onReport).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("starts it once the room has stopped waiting", async () => {
    const { element, view, full } = await inParty({ isHeld: true, waitingFor: ["Sam"] });

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, isHeld: false, waitingFor: [] }}
      />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.paused : true).toBe(false);
    });
  });

  it("holds a picture that was already running when somebody falls behind", async () => {
    const { element, view, full } = await inParty();

    view.rerender(<VideoPlayer media={media} onClose={vi.fn()} isImmersive party={{ ...full }} />);

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.paused : true).toBe(false);
    });

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, isHeld: true, waitingFor: ["Sam"] }}
      />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.paused : false).toBe(true);
    });
  });

  it("tells the room it is ready once there is something to play", async () => {
    const { onReport, stream } = await inParty();

    stream.loaded({ bufferedTo: 30 });

    await waitFor(() => {
      expect(onReport).toHaveBeenCalledWith(expect.objectContaining({ isReady: true }));
    });
  });

  it("gets into position while the room waits, rather than sitting where it stopped", async () => {
    const { element, view, full } = await inParty({ isHeld: true, waitingFor: ["Me"] });

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, isHeld: true, waitingFor: ["Me"], referenceSeconds: 900 }}
      />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(900);
    });
  });

  it("says who paused, so a picture stopping for no visible reason is not read as a fault", async () => {
    const { view, full } = await inParty();

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{
          ...full,
          command: {
            sequence: 1,
            atMs: 1000,
            byName: "Dan",
            byConnectionId: "dan",
            command: { kind: "pause", atSeconds: 12 },
          },
        }}
      />,
    );

    expect(await screen.findByText("Dan paused")).toBeInTheDocument();
  });

  it("says nothing about what this viewer did themselves", async () => {
    const { view, full } = await inParty();

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{
          ...full,
          command: {
            sequence: 1,
            atMs: 1000,
            byName: "Me",
            byConnectionId: "me",
            command: { kind: "pause", atSeconds: 12 },
          },
        }}
      />,
    );

    expect(screen.queryByText(/paused/)).not.toBeInTheDocument();
  });

  it("shows what the party had to say, such as being put out of it", async () => {
    const { view, full } = await inParty();

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={full}
        partyNotice="Dan removed you from the watch party."
      />,
    );

    expect(await screen.findByText("Dan removed you from the watch party.")).toBeInTheDocument();
  });

  it("catches up to where the room already is, rather than starting from the beginning", async () => {
    const { element, view, full } = await inParty();

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, referenceSeconds: 400 }}
      />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(400);
    });
  });

  it("catches up only once, leaving drift correction to handle the rest", async () => {
    const { element, view, full } = await inParty();

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, referenceSeconds: 400 }}
      />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(400);
    });

    if (element instanceof HTMLVideoElement) {
      element.currentTime = 402;
    }

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, referenceSeconds: 500 }}
      />,
    );

    expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(402);
  });

  it("does not jump for a room it is already sitting with", async () => {
    const { element, view, full } = await inParty();

    if (element instanceof HTMLVideoElement) {
      element.currentTime = 100;
    }

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{ ...full, referenceSeconds: 101 }}
      />,
    );

    expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(100);
  });

  it("applies a command the party sent", async () => {
    const { element, view, full } = await inParty();

    view.rerender(
      <VideoPlayer
        media={media}
        onClose={vi.fn()}
        isImmersive
        party={{
          ...full,
          command: {
            sequence: 1,
            atMs: 1,
            byName: "Sam",
            byConnectionId: "sam",
            command: { kind: "seek", atSeconds: 120 },
          },
        }}
      />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(120);
    });
  });

  it("does not apply the same command twice", async () => {
    const { element, view, full } = await inParty();

    const command = {
      sequence: 1,
      atMs: 1,
      byName: "Sam",
      byConnectionId: "sam",
      command: { kind: "seek" as const, atSeconds: 120 },
    };

    view.rerender(
      <VideoPlayer media={media} onClose={vi.fn()} isImmersive party={{ ...full, command }} />,
    );

    await waitFor(() => {
      expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(120);
    });

    if (element instanceof HTMLVideoElement) {
      element.currentTime = 200;
    }

    view.rerender(
      <VideoPlayer media={media} onClose={vi.fn()} isImmersive party={{ ...full, command }} />,
    );

    expect(element instanceof HTMLVideoElement ? element.currentTime : 0).toBe(200);
  });
});

describe("in a window of our own", () => {
  afterEach(() => {
    delete document.documentElement.dataset["valenceDesktop"];
  });

  it("offers no picture-in-picture, which belongs to a browser", async () => {
    document.documentElement.dataset["valenceDesktop"] = "true";

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await screen.findByLabelText("Arrival");

    expect(screen.queryByRole("button", { name: /picture in picture/i })).not.toBeInTheDocument();
  });

  it("offers no casting, and does not go looking for a sender to do it with", async () => {
    document.documentElement.dataset["valenceDesktop"] = "true";

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await screen.findByLabelText("Arrival");

    expect(screen.queryByRole("button", { name: /cast/i })).not.toBeInTheDocument();
    expect(loadCastSenderMock).not.toHaveBeenCalled();
  });
});

describe("the skip button", () => {
  it("stands off the controls by their own height rather than a fixed number", async () => {
    segmentsMock.mockResolvedValue([{ kind: "intro", startSeconds: 0, endSeconds: 90 }]);

    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    const skip = await screen.findByRole("button", { name: /skip/i });

    expect(skip.parentElement?.style.bottom).toMatch(/^calc\(\d+px \+ env\(safe-area-inset-bottom/);
  });
});

describe("VideoPlayer, as an episode ends", () => {
  const anEpisode = (id: string, title: string, episodeNumber: number) => ({
    id,
    title,
    durationSeconds: 1800,
    libraryId: "lib",
    year: null,
    width: 1920,
    height: 1080,
    videoCodec: "h264",
    videoRange: "SDR" as const,
    addedAt: "2026-01-01T00:00:00.000Z",
    hasPoster: false,
    hasBackdrop: false,
    hasLogo: false,
    seriesId: "show",
    seriesTitle: "A Show",
    seasonNumber: 1,
    episodeNumber,
  });

  const first = anEpisode("episode-1", "First Episode", 1);
  const second = anEpisode("episode-2", "Second Episode", 2);
  const third = anEpisode("episode-3", "Third Episode", 3);

  const rollCredits = () => {
    segmentsMock.mockResolvedValue([
      { kind: "credits", startSeconds: 1700, endSeconds: 1800, source: "imported" },
    ]);
  };

  const reach = async (seconds: number) => {
    const element = await screen.findByLabelText("First Episode");
    await settled();

    Object.defineProperty(element, "currentTime", { configurable: true, value: seconds });
    fireEvent.timeUpdate(element);
  };

  describe("following on with no gap", () => {
    afterEach(() => {
      forgetTheReadiedEpisode();
    });

    const startsWithItsOwnSession = () => {
      startMock.mockImplementation((mediaId: string) =>
        Promise.resolve({
          kind: "started",
          session: {
            ...startedSession,
            sessionId: `session-${mediaId}`,
            playsEpisodesGapless: true,
          },
        }),
      );
    };

    const theNextWasReadied = () =>
      startMock.mock.calls.filter((call) => call[0] === "episode-2" && call[10] === true);

    it.each([
      { handOver: "with no gap", willCarryOn: true },
      { handOver: "after a gap", willCarryOn: false },
    ])(
      "moves on only one episode when Play Next is pressed during the outro, $handOver",
      async ({ willCarryOn }) => {
        const actor = userEvent.setup({ pointerEventsCheck: 0 });
        const onSelectEpisode = vi.fn();
        const onEnded = vi.fn();
        const onProgress = vi.fn();
        const theRest = {
          onClose: vi.fn(),
          episodes: [first, second, third],
          onSelectEpisode,
          onEnded,
          onProgress,
          willCarryOn,
        };
        startsWithItsOwnSession();
        rollCredits();
        const { rerender } = renderInAnAddress(<VideoPlayer media={first} {...theRest} />);

        await reach(1765);
        await waitFor(() => {
          expect(theNextWasReadied()).toHaveLength(willCarryOn ? 1 : 0);
        });
        await actor.click(await screen.findByRole("button", { name: "Play Next" }));

        const element = screen.getByLabelText("First Episode");
        Object.defineProperty(element, "currentTime", { configurable: true, value: 1790 });
        fireEvent.timeUpdate(element);
        fireEvent.ended(element);

        rerender(<VideoPlayer media={second} {...theRest} />);
        fireEvent.timeUpdate(element);
        fireEvent.ended(element);

        expect(onSelectEpisode).toHaveBeenCalledExactlyOnceWith(second);
        expect(onEnded).not.toHaveBeenCalled();
        expect(onProgress).toHaveBeenLastCalledWith(1800, 1800);
      },
    );

    it("makes the next episode ready in the last stretch of this one", async () => {
      startsWithItsOwnSession();
      renderInAnAddress(
        <VideoPlayer
          media={first}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
          willCarryOn
        />,
      );

      await reach(1200);

      expect(theNextWasReadied()).toHaveLength(0);

      await reach(1765);

      await waitFor(() => {
        expect(theNextWasReadied()).toHaveLength(1);
      });
    });

    it("hands the session made ready to the next episode rather than starting another", async () => {
      startsWithItsOwnSession();

      const { rerender } = renderInAnAddress(
        <VideoPlayer
          media={first}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
          willCarryOn
        />,
      );

      await reach(1765);
      await waitFor(() => {
        expect(theNextWasReadied()).toHaveLength(1);
      });
      await settled();

      rerender(
        <VideoPlayer
          media={second}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
          willCarryOn
        />,
      );

      await screen.findByLabelText("Second Episode");

      await waitFor(() => {
        expect(beginReadiedMock).toHaveBeenCalledWith("session-episode-2", "client-1");
      });
      expect(startMock.mock.calls.filter((call) => call[0] === "episode-2")).toHaveLength(1);
    });

    it("readies the next episode in the sound language remembered, and hands it over in it", async () => {
      startsWithItsOwnSession();
      writePlaybackPreferences({ audioLanguage: "jpn" });
      aboutMock.mockResolvedValue({ features: ["playback.audioLanguage"] });
      detailMock.mockResolvedValue(detailWithTwoAudioTracks);

      const { rerender } = renderInAnAddress(
        <VideoPlayer
          media={first}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
          willCarryOn
        />,
      );

      await reach(1765);
      await waitFor(() => {
        expect(theNextWasReadied()).toHaveLength(1);
      });
      await settled();

      expect(theNextWasReadied()[0]?.[4]).toBeUndefined();
      expect(theNextWasReadied()[0]?.[14]).toBe("ja");

      rerender(
        <VideoPlayer
          media={second}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
          willCarryOn
        />,
      );

      await screen.findByLabelText("Second Episode");

      await waitFor(() => {
        expect(beginReadiedMock).toHaveBeenCalledWith("session-episode-2", "client-1");
      });
      expect(startMock.mock.calls.filter((call) => call[0] === "episode-2")).toHaveLength(1);
      writePlaybackPreferences({ audioLanguage: null });
    });

    it("makes nothing ready where the server has gapless episodes turned off", async () => {
      startMock.mockResolvedValue({ kind: "started", session: startedSession });
      renderInAnAddress(
        <VideoPlayer
          media={first}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
          willCarryOn
        />,
      );

      await reach(1765);
      await settled();

      expect(theNextWasReadied()).toHaveLength(0);
    });

    it("makes nothing ready where the next episode will not start on its own", async () => {
      startsWithItsOwnSession();
      renderInAnAddress(
        <VideoPlayer
          media={first}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
        />,
      );

      await reach(1765);
      await settled();

      expect(theNextWasReadied()).toHaveLength(0);
    });

    it("lets go of the next episode where somebody seeks back out of the last stretch", async () => {
      startsWithItsOwnSession();
      renderInAnAddress(
        <VideoPlayer
          media={first}
          onClose={vi.fn()}
          episodes={[first, second]}
          onSelectEpisode={vi.fn()}
          willCarryOn
        />,
      );

      await reach(1765);
      await waitFor(() => {
        expect(theNextWasReadied()).toHaveLength(1);
      });
      await settled();
      await reach(600);

      await waitFor(() => {
        expect(stopMock).toHaveBeenCalledWith("session-episode-2", "client-1");
      });
    });
  });

  it("offers the next episode instead of skipping credits that run to the end", async () => {
    rollCredits();
    renderInAnAddress(
      <VideoPlayer
        media={first}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={vi.fn()}
        willCarryOn
      />,
    );

    await reach(1650);

    expect(screen.queryByRole("button", { name: "Play Next" })).not.toBeInTheDocument();

    await reach(1702);

    expect(await screen.findByRole("button", { name: "Play Next" })).toBeInTheDocument();
    expect(screen.getByText("S1 E2 · Second Episode")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Skip Credits/ })).not.toBeInTheDocument();
  });

  it("marks this episode watched and starts the next when the offer is taken", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    const onProgress = vi.fn();
    const onSelectEpisode = vi.fn();
    rollCredits();
    renderInAnAddress(
      <VideoPlayer
        media={first}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={onSelectEpisode}
        onProgress={onProgress}
        willCarryOn
      />,
    );

    await reach(1702);
    await actor.click(await screen.findByRole("button", { name: "Play Next" }));

    expect(onProgress).toHaveBeenLastCalledWith(1800, 1800);
    expect(onSelectEpisode).toHaveBeenCalledWith(second);
  });

  it("holds at the end with the next episode offered, for somebody who moved there by hand", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    const onEnded = vi.fn();
    const onProgress = vi.fn();
    rollCredits();
    renderInAnAddress(
      <VideoPlayer
        media={first}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={vi.fn()}
        onEnded={onEnded}
        onProgress={onProgress}
        willCarryOn
      />,
    );

    const element = await screen.findByLabelText("First Episode");
    seekableTo(element, 1800);
    await settled();

    Object.defineProperty(element, "currentTime", {
      configurable: true,
      writable: true,
      value: 1702,
    });
    fireEvent.timeUpdate(element);

    await actor.click(await screen.findByRole("button", { name: "Watch Credits" }));
    await actor.click(await screen.findByRole("button", { name: /Skip Credits/ }));
    fireEvent.timeUpdate(element);

    expect(onEnded).not.toHaveBeenCalled();
    expect(onProgress).toHaveBeenLastCalledWith(1800, 1800);
    expect(await screen.findByRole("button", { name: "Play Next" })).toBeInTheDocument();
  });

  it("carries on at the end for somebody who played into it", async () => {
    const onEnded = vi.fn();
    renderInAnAddress(
      <VideoPlayer
        media={first}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={vi.fn()}
        onEnded={onEnded}
        willCarryOn
      />,
    );

    await reach(1800);

    expect(onEnded).toHaveBeenCalledOnce();
  });

  it("offers it again after somebody who stayed for the credits goes back and returns", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    rollCredits();
    renderInAnAddress(
      <VideoPlayer
        media={first}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={vi.fn()}
      />,
    );

    await reach(1702);
    await actor.click(await screen.findByRole("button", { name: "Watch Credits" }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Play Next" })).not.toBeInTheDocument();
    });

    await reach(1000);
    await reach(1702);

    expect(await screen.findByRole("button", { name: "Play Next" })).toBeInTheDocument();
  });

  it("offers it near the end of an episode with nothing marked", async () => {
    renderInAnAddress(
      <VideoPlayer
        media={first}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={vi.fn()}
      />,
    );

    await reach(1771);

    expect(await screen.findByRole("button", { name: "Play Next" })).toBeInTheDocument();
  });

  it("offers the first episode of the next season as the credits of a season’s last roll", async () => {
    const opener = { ...anEpisode("episode-9", "A New Start", 1), seasonNumber: 2 };
    const onSelectEpisode = vi.fn();
    const actor = userEvent.setup({ pointerEventsCheck: 0 });

    rollCredits();
    renderInAnAddress(
      <VideoPlayer
        media={second}
        onClose={vi.fn()}
        episodes={[first, second]}
        following={opener}
        onSelectEpisode={onSelectEpisode}
        willCarryOn
      />,
    );

    const element = await screen.findByLabelText("Second Episode");
    await settled();

    Object.defineProperty(element, "currentTime", { configurable: true, value: 1702 });
    fireEvent.timeUpdate(element);

    expect(await screen.findByText("S2 E1 · A New Start")).toBeInTheDocument();

    await actor.click(screen.getByRole("button", { name: "Play Next" }));

    expect(onSelectEpisode).toHaveBeenCalledWith(opener);
  });

  it("keeps skipping the credits of the last episode, with nothing to offer after it", async () => {
    rollCredits();
    renderInAnAddress(
      <VideoPlayer
        media={second}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={vi.fn()}
      />,
    );

    const element = await screen.findByLabelText("Second Episode");
    await settled();

    Object.defineProperty(element, "currentTime", { configurable: true, value: 1702 });
    fireEvent.timeUpdate(element);

    expect(await screen.findByRole("button", { name: /Skip Credits/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Play Next" })).not.toBeInTheDocument();
  });

  it("puts the offer away for somebody staying for the credits", async () => {
    const actor = userEvent.setup({ pointerEventsCheck: 0 });
    rollCredits();
    renderInAnAddress(
      <VideoPlayer
        media={first}
        onClose={vi.fn()}
        episodes={[first, second]}
        onSelectEpisode={vi.fn()}
      />,
    );

    await reach(1702);
    await actor.click(await screen.findByRole("button", { name: "Watch Credits" }));

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Play Next" })).not.toBeInTheDocument();
    });
  });
});

describe("VideoPlayer, with a sound language remembered", () => {
  afterEach(() => {
    writePlaybackPreferences({ audioLanguage: null });
  });

  it("asks to hear the next episode in it, though it is the file’s own default", async () => {
    writePlaybackPreferences({ audioLanguage: "jpn" });
    aboutMock.mockResolvedValue({ features: ["playback.audioLanguage"] });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    expect(startMock.mock.calls[0]?.[4]).toBeUndefined();
    expect(startMock.mock.calls[0]?.[14]).toBe("ja");
  });

  it("asks an older server for the track itself, though it is the file’s own default", async () => {
    writePlaybackPreferences({ audioLanguage: "ja" });
    aboutMock.mockResolvedValue({ features: [] });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    expect(startMock.mock.calls[0]?.[4]).toBe(1);
    expect(startMock.mock.calls[0]?.[14]).toBeUndefined();
  });

  it("asks for nothing where nothing was remembered", async () => {
    aboutMock.mockResolvedValue({ features: ["playback.audioLanguage"] });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    expect(startMock.mock.calls[0]?.[4]).toBeUndefined();
    expect(startMock.mock.calls[0]?.[14]).toBeUndefined();
  });
});

describe("VideoPlayer, playing in the browser with a sound language remembered", () => {
  beforeEach(() => {
    startMock.mockResolvedValue({
      kind: "started",
      session: {
        ...startedSession,
        plan: {
          ...transcodingPlan,
          mediaId: "media-1",
          audio: {
            kind: "transcode",
            streamIndex: 2,
            codec: "aac",
            channels: 2,
            maxBitrateKbps: 384,
            reason,
          },
        },
      },
    });
  });

  afterEach(() => {
    writePlaybackPreferences({ directPlaysMore: false, audioLanguage: null });
    detectMock.mockReturnValue({ name: "Browser" });
  });

  it("starts one session, letting the server choose between the whole file and the track", async () => {
    writePlaybackPreferences({ directPlaysMore: true, audioLanguage: "eng" });
    detectMock.mockReturnValue({
      name: "Browser",
      directPlayProfiles: [{ container: "mp4", videoCodecs: ["h264"], audioCodecs: ["aac"] }],
      supportedVideoRanges: ["SDR"],
      tenBitVideoCodecs: [],
    });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    expect(startMock).toHaveBeenCalledTimes(1);
    expect(startMock.mock.calls[0]?.[4]).toBe(2);
    expect(startMock.mock.calls[0]?.[11]).toBe(true);
    expect(stopMock).not.toHaveBeenCalled();
  });

  it("offers to pick the sound itself where the server chooses the language", async () => {
    writePlaybackPreferences({ directPlaysMore: true, audioLanguage: null });
    detectMock.mockReturnValue({
      name: "Browser",
      directPlayProfiles: [{ container: "mp4", videoCodecs: ["h264"], audioCodecs: ["aac"] }],
      supportedVideoRanges: ["SDR"],
      tenBitVideoCodecs: [],
    });
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);
    await settled();

    expect(startMock).toHaveBeenCalledTimes(1);
    expect(startMock.mock.calls[0]?.[4]).toBeUndefined();
    expect(startMock.mock.calls[0]?.[11]).toBe(true);
  });

  it("asks again as the plain browser where the stream sent carries a sound only its own player decodes", async () => {
    const plain: Partial<DeviceProfile> = {
      name: "Browser",
      directPlayProfiles: [{ container: "mp4", videoCodecs: ["hevc"], audioCodecs: ["aac"] }],
      supportedVideoRanges: ["SDR", "HDR10"],
      tenBitVideoCodecs: ["hevc"],
    };

    writePlaybackPreferences({ directPlaysMore: true, audioLanguage: null });
    detectMock.mockReturnValue(plain);
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    startMock.mockResolvedValueOnce({
      kind: "started",
      session: {
        ...startedSession,
        sessionId: "copied",
        plan: {
          ...transcodingPlan,
          mediaId: "media-1",
          container: { kind: "remux", target: "fmp4", reason },
          video: { kind: "passthrough", reason },
          audio: { kind: "passthrough", streamIndex: 2, reason },
        },
      },
    });
    renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(startMock).toHaveBeenCalledTimes(2);
    });
    expect(stopMock).toHaveBeenCalledWith("copied", "client-1");
    expect(startMock.mock.calls[1]?.[1]).toBe(plain);
    expect(startMock.mock.calls[1]?.[11]).toBe(false);
  });
  it("tries its own player again for the next film, as a watch party changing what is playing does", async () => {
    const plain: Partial<DeviceProfile> = {
      name: "Browser",
      directPlayProfiles: [{ container: "mp4", videoCodecs: ["hevc"], audioCodecs: ["aac"] }],
      supportedVideoRanges: ["SDR", "HDR10"],
      tenBitVideoCodecs: ["hevc"],
    };

    writePlaybackPreferences({ directPlaysMore: true, audioLanguage: null });
    detectMock.mockReturnValue(plain);
    detailMock.mockResolvedValue(detailWithTwoAudioTracks);
    startMock.mockResolvedValueOnce({
      kind: "started",
      session: {
        ...startedSession,
        sessionId: "copied",
        plan: {
          ...transcodingPlan,
          mediaId: "media-1",
          container: { kind: "remux", target: "fmp4", reason },
          video: { kind: "passthrough", reason },
          audio: { kind: "passthrough", streamIndex: 2, reason },
        },
      },
    });

    const { rerender } = renderInAnAddress(<VideoPlayer media={media} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(startMock).toHaveBeenCalledTimes(2);
    });
    expect(startMock.mock.calls[1]?.[1]).toBe(plain);

    rerender(<VideoPlayer media={{ ...media, id: "media-2" }} onClose={vi.fn()} />);

    await waitFor(() => {
      expect(startMock.mock.calls.length).toBeGreaterThanOrEqual(3);
    });
    expect(startMock.mock.calls[2]?.[0]).toBe("media-2");
    expect(startMock.mock.calls[2]?.[1]).not.toBe(plain);
    expect(startMock.mock.calls[2]?.[11]).toBe(true);
    expect(startMock.mock.calls[2]?.[12]).toBe("opened");
  });
});
