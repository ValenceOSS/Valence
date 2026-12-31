import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it, vi } from "vitest";
import { createPresenceService } from "@ValenceServer/presence/PresenceService";
import type { PlaybackPlan, Reason } from "@ValenceContracts/schemas/PlaybackPlan";
import type { MusicNowPlaying } from "@ValenceContracts/schemas/MusicRemote";
import { activityOf } from "@ValenceServer/screenTime/activityOf";
import type { DeviceReaders } from "@ValenceServer/screenTime/activityOf";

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

const SONG: MusicNowPlaying = {
  trackId: "00000000-0000-4000-8000-000000000001",
  title: "A song",
  artists: ["A band"],
  albumId: "00000000-0000-4000-8000-000000000002",
  hasArtwork: false,
  positionSeconds: 12,
  durationSeconds: 300,
  isPlaying: false,
  volume: 1,
  isMuted: false,
  quality: "lossless",
  upNext: [],
  from: null,
  reportedAtMs: 0,
};

const NOTHING: DeviceReaders = {
  musicOn: () => null,
  listeningOn: () => null,
  readingOn: () => null,
  readingAgeOf: () => null,
};

/**
 * One open tab as presence holds it, playing a film where asked.
 *
 * @param isWatching - Whether it has a film on.
 * @returns The tab.
 */
const aTab = (isWatching: boolean) => {
  const presence = createPresenceService({}, () => 0);

  presence.connect({
    clientId: "tab",
    socketId: "socket",
    profileId: "kid",
    profileName: "Kid",
    deviceLabel: "Chrome on Mac",
    send: vi.fn(),
  });

  if (isWatching) {
    presence.startPlayback("tab", {
      mediaId: "film",
      mediaTitle: "A film",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "transcode",
      reuse: null,
      transcoderSessionId: "stream-1",
      plan,
    });
    presence.heartbeatPlayback("tab", true);
  }

  const [entry] = presence.list();

  if (entry === undefined) {
    throw new Error("The tab did not connect.");
  }

  return entry;
};

describe("activityOf", () => {
  it("reads a video being watched, with the stream converted for it", () => {
    expect(activityOf(aTab(true), NOTHING)).toEqual({
      clientId: "tab",
      kind: "video",
      itemId: "film",
      isPlaying: true,
      transcoderSessionId: "stream-1",
    });
  });

  it("holds a paused song, which does not count but is still what the tab has on", () => {
    expect(activityOf(aTab(false), { ...NOTHING, musicOn: () => SONG })).toMatchObject({
      kind: "music",
      itemId: SONG.trackId,
      isPlaying: false,
    });
  });

  it("reads an audiobook by its chapter", () => {
    expect(
      activityOf(aTab(false), {
        ...NOTHING,
        listeningOn: () => ({
          bookId: "book",
          chapterId: "chapter-3",
          positionSeconds: 0,
          durationSeconds: 600,
          isPlaying: true,
          reportedAtMs: 0,
        }),
      }),
    ).toMatchObject({ kind: "books", itemId: "chapter-3", isPlaying: true });
  });

  it("reads a podcast episode its profile is listening to as listening", () => {
    expect(
      activityOf(aTab(false), {
        ...NOTHING,
        episodeOf: (profileId) => (profileId === "kid" ? "episode-9" : null),
      }),
    ).toMatchObject({ kind: "music", itemId: "episode-9", isPlaying: true });
  });

  it("counts a book being read only while its pages are being turned", () => {
    const reading = {
      ...NOTHING,
      readingOn: () => ({ bookId: "book", fraction: 0.2, pageNumber: 12, reportedAtMs: 0 }),
    };

    expect(activityOf(aTab(false), { ...reading, readingAgeOf: () => 60_000 })).toMatchObject({
      kind: "reading",
      itemId: "book",
    });
    expect(activityOf(aTab(false), { ...reading, readingAgeOf: () => 10 * 60_000 })).toBeNull();
  });

  it("reads a tab doing nothing as nothing", () => {
    expect(activityOf(aTab(false), NOTHING)).toBeNull();
  });
});
