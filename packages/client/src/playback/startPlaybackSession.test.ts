import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { z } from "zod";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  startPlaybackSession,
  stopPlaybackSession,
  stopWatching,
  heartbeatPlaybackSession,
  sendPresenceHeartbeat,
  describeWhy,
} from "@ValenceClient/playback/startPlaybackSession";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import type { PlaybackPlan, Reason } from "@ValenceContracts/schemas/PlaybackPlan";
import type { DeviceProfile } from "@ValenceContracts/schemas/DeviceProfile";

type JsonRequestInit = Omit<RequestInit, "body"> & { body?: string };

type FetchLike = (
  input: string,
  init?: JsonRequestInit,
) => Promise<{ ok: boolean; status: number; json: () => Promise<JsonValue> }>;

const fetchMock = vi.fn<FetchLike>();

const SentBodySchema = z.object({
  deviceProfile: z.object({ name: z.string() }),
  clientId: z.string(),
  startSeconds: z.number(),
  requestedQuality: z.string().optional(),
  converted: z.string().optional(),
  isReadiedAhead: z.boolean().optional(),
  startedBecause: z.string().optional(),
  refusedOrigins: z.array(z.string()).optional(),
  audioStreamIndex: z.number().optional(),
  audioLanguage: z.string().optional(),
});

const sentBody = () => SentBodySchema.parse(JSON.parse(fetchMock.mock.calls[0]?.[1]?.body ?? "{}"));

const reason: Reason = {
  code: "ClientSupportsSource",
  detail: verbatimMessage("Client declares support"),
};

const plan: PlaybackPlan = {
  mediaId: "3f2504e0-4f89-41d3-9a0c-0305e82c3301",
  container: { kind: "passthrough", reason },
  video: { kind: "passthrough", reason },
  audio: { kind: "passthrough", streamIndex: 1, reason },
  subtitles: { kind: "none", reason },
};

const profile: DeviceProfile = {
  schemaVersion: 1,
  name: "Browser",
  maxWidth: 1920,
  maxHeight: 1080,
  maxBitrateKbps: 8000,
  maxAudioChannels: 2,
  supportedVideoRanges: ["SDR"],
  tenBitVideoCodecs: [],
  maxVideoLevels: {},
  canPlayInterlaced: true,
  canPlayAnamorphic: true,
  canRotate: true,
  needsIdrKeyframes: false,
  unsupportedAudioProfiles: [],
  supportedSubtitleFormats: ["webvtt"],
  directPlayProfiles: [{ container: "mp4", videoCodecs: ["h264"], audioCodecs: ["aac"] }],
  transcodingProfiles: [
    { container: "ts", videoCodec: "h264", audioCodec: "aac", protocol: "hls" },
  ],
};

const started = {
  sessionId: "abc",
  delivery: { kind: "hls", manifestUrl: "/api/playback/session/abc/index.m3u8" },
  mode: "DirectPlay",
  plan,
  warnings: [],
};

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(started) });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("startPlaybackSession", () => {
  it("returns the session on success", async () => {
    const outcome = await startPlaybackSession("media-1", profile, "client-1");

    expect(outcome).toMatchObject({ kind: "started", session: { sessionId: "abc" } });
  });

  it("sends the device profile with the request", async () => {
    await startPlaybackSession("media-1", profile, "client-1");

    expect(sentBody()).toMatchObject({ deviceProfile: { name: "Browser" }, startSeconds: 0 });
  });

  it("marks the next episode made ready ahead, which the server does not count as playing yet", async () => {
    await startPlaybackSession(
      "media-1",
      profile,
      "client-1",
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      true,
    );

    expect(sentBody()).toMatchObject({ isReadiedAhead: true });
  });

  it("says why the stream is being asked for, for the server log", async () => {
    await startPlaybackSession(
      "media-1",
      profile,
      "client-1",
      1669,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      false,
      false,
      "recovering",
    );

    expect(sentBody()).toMatchObject({ startSeconds: 1669, startedBecause: "recovering" });
  });

  it("says no reason where it was given none", async () => {
    await startPlaybackSession("media-1", profile, "client-1");

    expect(sentBody()).not.toHaveProperty("startedBecause");
  });

  it("names the linked servers this client could not stream from directly", async () => {
    await startPlaybackSession(
      "media-1",
      profile,
      "client-1",
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      false,
      false,
      "recovering",
      ["https://films.example"],
    );

    expect(sentBody()).toMatchObject({ refusedOrigins: ["https://films.example"] });
  });

  it("asks for the language to hear where it was given one", async () => {
    await startPlaybackSession(
      "media-1",
      profile,
      "client-1",
      0,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      false,
      true,
      false,
      "next",
      [],
      "ja",
    );

    expect(sentBody()).toMatchObject({ audioLanguage: "ja" });
    expect(sentBody()).not.toHaveProperty("audioStreamIndex");
  });

  it("asks for no language where it was given none", async () => {
    await startPlaybackSession("media-1", profile, "client-1");

    expect(sentBody()).not.toHaveProperty("audioLanguage");
  });

  it("names none where every linked server could be reached", async () => {
    await startPlaybackSession("media-1", profile, "client-1");

    expect(sentBody()).not.toHaveProperty("refusedOrigins");
  });

  it("says whether the next episode should follow on with no gap, off where the server did not say", async () => {
    const outcome = await startPlaybackSession("media-1", profile, "client-1");

    expect(outcome.kind === "started" && outcome.session.playsEpisodesGapless === true).toBe(false);
    expect(sentBody()).not.toHaveProperty("isReadiedAhead");
  });

  it("sends a seek position when given one", async () => {
    await startPlaybackSession("media-1", profile, "client-1", 120);

    expect(sentBody()).toMatchObject({ startSeconds: 120 });
  });

  it("sends the requested quality when it is not Original", async () => {
    await startPlaybackSession("media-1", profile, "client-1", 0, undefined, "720p");

    expect(sentBody().requestedQuality).toBe("720p");
  });

  it("asks for what to convert after a copy failed to play", async () => {
    await startPlaybackSession(
      "media-1",
      profile,
      "client-1",
      15,
      undefined,
      "original",
      undefined,
      "picture",
    );

    expect(sentBody()).toMatchObject({ startSeconds: 15, converted: "picture" });
  });

  it("asks for nothing to be converted where nothing failed", async () => {
    await startPlaybackSession("media-1", profile, "client-1");

    expect(sentBody().converted).toBeUndefined();
  });

  it("omits the requested quality for Original", async () => {
    await startPlaybackSession("media-1", profile, "client-1", 0, undefined, "original");

    expect(sentBody().requestedQuality).toBeUndefined();
  });

  it("reports the server reason when it refuses", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 422,
      json: () => Promise.resolve({ error: "This server has no working H.264 encoder." }),
    });

    await expect(startPlaybackSession("media-1", profile, "client-1")).resolves.toMatchObject({
      kind: "failed",
      reason: "This server has no working H.264 encoder.",
    });
  });

  it("reports an unreachable server", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(startPlaybackSession("media-1", profile, "client-1")).resolves.toMatchObject({
      kind: "failed",
      reason: "Couldn’t reach the server.",
      problem: "unreachable",
    });
  });

  it("says which problem the server named when it refused", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 500,
      json: () => Promise.resolve({ error: "connect ECONNREFUSED", problem: "converterDown" }),
    });

    await expect(startPlaybackSession("media-1", profile, "client-1")).resolves.toMatchObject({
      problem: "converterDown",
    });
  });

  it("reads the problem from the answer where a server too old to name it refused", async () => {
    const refusing = (status: number) => ({
      ok: false,
      status,
      json: () => Promise.resolve({ error: "No." }),
    });

    for (const [status, problem] of [
      [404, "missing"],
      [422, "unconvertible"],
      [429, "tooManyStreams"],
      [401, "signedOut"],
      [502, "unreachable"],
      [500, "unknown"],
    ] as const) {
      fetchMock.mockResolvedValue(refusing(status));

      await expect(startPlaybackSession("media-1", profile, "client-1")).resolves.toMatchObject({
        problem,
      });
    }
  });

  it("says the server could not be reached where a proxy answered with no body to read", async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: () => Promise.reject(new Error("not json")),
    });

    await expect(startPlaybackSession("media-1", profile, "client-1")).resolves.toMatchObject({
      problem: "unreachable",
    });
  });

  it("accepts a direct delivery", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          ...started,
          delivery: { kind: "direct", url: "/api/playback/media-1/file" },
        }),
    });

    await expect(startPlaybackSession("media-1", profile, "client-1")).resolves.toMatchObject({
      kind: "started",
      session: { delivery: { kind: "direct" } },
    });
  });

  it("does not report a contract mismatch as a network failure", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ sessionId: "abc" }),
    });

    const outcome = await startPlaybackSession("media-1", profile, "client-1");

    expect(outcome).toMatchObject({
      kind: "failed",
      reason: "The server sent a response Valence couldn’t read.",
    });
  });
});

describe("stopPlaybackSession", () => {
  it("tells the server the session is finished", async () => {
    await stopPlaybackSession("abc");

    expect(fetchMock).toHaveBeenCalledWith("/api/playback/session/abc", {
      method: "DELETE",
      keepalive: false,
    });
  });

  it("names the device letting go, so the server knows which viewer left", async () => {
    await stopPlaybackSession("abc", "tab-1");

    expect(fetchMock).toHaveBeenCalledWith("/api/playback/session/abc?clientId=tab-1", {
      method: "DELETE",
      keepalive: false,
    });
  });

  it("asks the browser to finish the request where the page is going away", async () => {
    await stopPlaybackSession("abc", "tab-1", true);

    expect(fetchMock).toHaveBeenCalledWith("/api/playback/session/abc?clientId=tab-1", {
      method: "DELETE",
      keepalive: true,
    });
  });

  it("does not throw when the server is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(stopPlaybackSession("abc")).resolves.toBeUndefined();
  });
});

describe("stopWatching", () => {
  it("tells presence a tab has genuinely stopped watching", async () => {
    await stopWatching("client-1");

    expect(fetchMock).toHaveBeenCalledWith("/api/presence/client-1/watching", {
      method: "DELETE",
      keepalive: false,
    });
  });

  it("can be sent with keepalive, for a tab that is actually closing", async () => {
    await stopWatching("client-1", true);

    expect(fetchMock).toHaveBeenCalledWith("/api/presence/client-1/watching", {
      method: "DELETE",
      keepalive: true,
    });
  });

  it("does not throw when the server is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(stopWatching("client-1")).resolves.toBeUndefined();
  });
});

describe("heartbeatPlaybackSession", () => {
  it("tells the server the session is still wanted, and whether it is playing", async () => {
    await heartbeatPlaybackSession("abc", false);

    expect(fetchMock).toHaveBeenCalledWith("/api/playback/session/abc/heartbeat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isPlaying: false }),
    });
  });

  it("names the device saying so, so the server can tell it is this viewer’s own", async () => {
    await heartbeatPlaybackSession("abc", true, "tab-1");

    expect(fetchMock).toHaveBeenCalledWith("/api/playback/session/abc/heartbeat?clientId=tab-1", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isPlaying: true }),
    });
  });

  it("says the server did not answer, rather than throwing, when it is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(heartbeatPlaybackSession("abc", true)).resolves.toBe("unanswered");
  });

  it("says the session is alive where the server kept it", async () => {
    fetchMock.mockResolvedValue({ ok: true, status: 204, json: () => Promise.resolve(null) });

    await expect(heartbeatPlaybackSession("abc", true)).resolves.toBe("alive");
  });

  it("says the session is gone where the server no longer knows it", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 404, json: () => Promise.resolve(null) });

    await expect(heartbeatPlaybackSession("abc", true)).resolves.toBe("gone");
  });
});

describe("sendPresenceHeartbeat", () => {
  it("tells presence whether this tab is playing", async () => {
    await sendPresenceHeartbeat("client-1", true);

    expect(fetchMock).toHaveBeenCalledWith("/api/presence/client-1/heartbeat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ isPlaying: true }),
    });
  });

  it("does not throw when the server is unreachable", async () => {
    fetchMock.mockRejectedValue(new Error("offline"));

    await expect(sendPresenceHeartbeat("client-1", true)).resolves.toBeUndefined();
  });
});

describe("describeWhy", () => {
  it("says nothing is being converted for direct play", () => {
    expect(describeWhy(plan)).toEqual(["Playing directly, without transcoding."]);
  });

  it("explains a video transcode", () => {
    const reasons = describeWhy({
      ...plan,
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
    });

    expect(reasons).toEqual(["Video: Client does not support hevc"]);
  });

  it("explains every axis that is being converted", () => {
    const reasons = describeWhy({
      ...plan,
      container: {
        kind: "remux",
        target: "ts",
        reason: { code: "ContainerNotSupported", detail: verbatimMessage("no mkv") },
      },
      audio: {
        kind: "transcode",
        streamIndex: 1,
        codec: "aac",
        channels: 2,
        maxBitrateKbps: 256,
        reason: { code: "AudioCodecNotSupported", detail: verbatimMessage("no truehd") },
      },
    });

    expect(reasons).toHaveLength(2);
    expect(reasons.some((line) => line.startsWith("Audio:"))).toBe(true);
    expect(reasons.some((line) => line.startsWith("Container:"))).toBe(true);
  });

  it("explains burned in subtitles", () => {
    const reasons = describeWhy({
      ...plan,
      subtitles: {
        kind: "burnIn",
        streamIndex: 2,
        reason: {
          code: "SubtitleFormatNotSupported",
          detail: verbatimMessage("pgs is image based"),
        },
      },
    });

    expect(reasons).toEqual(["Subtitles: pgs is image based"]);
  });
});
