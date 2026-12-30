import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "@ValenceServer/App";
import { signUpForTest } from "@ValenceServer/auth/signUpForTest";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { createPresenceService } from "./PresenceService";
import type { PlaybackPlan, Reason } from "@ValenceContracts/schemas/PlaybackPlan";

const BASE = "http://localhost:8420";

const CREDENTIALS = {
  name: "Marques",
  email: "marques@valence.local",
  password: "a-long-enough-password",
};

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

const build = () => {
  const { auth, settings, store } = createMemoryAuth();
  const presence = createPresenceService();
  const playback = createMemoryPlaybackService();

  const app = createApp({
    auth,
    settings,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    playback,
    presence,
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
  });

  return { app, auth, presence, store, playback };
};

describe("presence over HTTP", () => {
  it("refuses a heartbeat from nobody signed in", async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/presence/tab-1/heartbeat`, {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE },
      body: JSON.stringify({ isPlaying: true }),
    });

    expect(response.status).toBe(401);
  });

  it("refuses to say a tab stopped watching from nobody signed in", async () => {
    const { app } = build();

    const response = await app.request(`${BASE}/api/presence/tab-1/watching`, {
      method: "DELETE",
      headers: { origin: BASE },
    });

    expect(response.status).toBe(401);
  });

  it("says a tab has stopped watching", async () => {
    const { app, auth, presence, store } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: store.user[0]?.id ?? null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on macOS",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    const response = await app.request(`${BASE}/api/presence/tab-1/watching`, {
      method: "DELETE",
      headers: { cookie, origin: BASE },
    });

    expect(response.status).toBe(204);
    expect(presence.list()).toMatchObject([{ clientId: "tab-1", playback: null }]);
  });

  it("does not clear presence when a session is stopped for an ordinary reason, like a quality change", async () => {
    const { app, auth, presence, store } = build();
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: store.user[0]?.id ?? null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on macOS",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    await app.request(`${BASE}/api/playback/session/direct-media-1`, {
      method: "DELETE",
      headers: { cookie, origin: BASE },
    });

    expect(presence.list()).toMatchObject([
      { clientId: "tab-1", playback: { mediaTitle: "Arrival" } },
    ]);
  });

  it("records a heartbeat from a tab that is signed in, and passes it on to playback", async () => {
    const { app, auth, presence, store, playback } = build();
    const relay = vi.spyOn(playback, "relayPresence");
    const cookie = await signUpForTest(app, auth, CREDENTIALS);

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: store.user[0]?.id ?? null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on macOS",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    const response = await app.request(`${BASE}/api/presence/tab-1/heartbeat`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie, origin: BASE },
      body: JSON.stringify({
        isPlaying: false,
        health: {
          positionSeconds: 42,
          durationSeconds: 7200,
          bufferedAheadSeconds: 12,
          presentedWidth: 1920,
          presentedHeight: 1080,
        },
      }),
    });

    expect(response.status).toBe(204);
    expect(presence.list()[0]?.playback).toMatchObject({
      isPlaying: false,
      health: { positionSeconds: 42 },
    });
    expect(relay).toHaveBeenCalledWith(
      "tab-1",
      "media-1",
      false,
      expect.objectContaining({ positionSeconds: 42 }),
    );
  });

  it("refuses a heartbeat for a tab belonging to another account", async () => {
    const { app, auth, presence, store } = build();
    const mine = await signUpForTest(app, auth, CREDENTIALS);
    const theirs = await signUpForTest(app, auth, {
      name: "Someone else",
      email: "else@valence.local",
      password: "a-long-enough-password",
    });

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: store.user[0]?.id ?? null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on macOS",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    const response = await app.request(`${BASE}/api/presence/tab-1/heartbeat`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: theirs, origin: BASE },
      body: JSON.stringify({ isPlaying: false }),
    });

    expect(mine).not.toBe("");
    expect(theirs).not.toBe("");
    expect(theirs).not.toBe(mine);
    expect(response.status).toBe(403);
    expect(presence.list()[0]?.playback).toMatchObject({ isPlaying: true });
  });

  it("refuses to stop a playback session named against another account’s tab", async () => {
    const { app, auth, presence, store } = build();
    const mine = await signUpForTest(app, auth, CREDENTIALS);
    const theirs = await signUpForTest(app, auth, {
      name: "Someone else",
      email: "else@valence.local",
      password: "a-long-enough-password",
    });

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: store.user[0]?.id ?? null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on macOS",
      send: vi.fn(),
    });

    const response = await app.request(
      `${BASE}/api/playback/session/direct-media-1?clientId=tab-1`,
      { method: "DELETE", headers: { cookie: theirs, origin: BASE } },
    );

    expect(theirs).not.toBe(mine);
    expect(response.status).toBe(403);
  });

  it("refuses to stop a tab belonging to another account", async () => {
    const { app, auth, presence, store } = build();
    const mine = await signUpForTest(app, auth, CREDENTIALS);
    const theirs = await signUpForTest(app, auth, {
      name: "Someone else",
      email: "else@valence.local",
      password: "a-long-enough-password",
    });

    presence.connect({
      clientId: "tab-1",
      socketId: "socket-1",
      accountId: store.user[0]?.id ?? null,
      profileId: null,
      profileName: null,
      deviceLabel: "Chrome on macOS",
      send: vi.fn(),
    });
    presence.startPlayback("tab-1", {
      mediaId: "media-1",
      mediaTitle: "Arrival",
      seriesTitle: null,
      seasonNumber: null,
      episodeNumber: null,
      hasPoster: false,
      hasBackdrop: false,
      mode: "direct",
      reuse: null,
      transcoderSessionId: null,
      plan,
    });

    const response = await app.request(`${BASE}/api/presence/tab-1/watching`, {
      method: "DELETE",
      headers: { cookie: theirs, origin: BASE },
    });

    expect(theirs).not.toBe(mine);
    expect(response.status).toBe(403);
    expect(presence.list()[0]?.playback).toMatchObject({ mediaTitle: "Arrival" });
  });
});
