import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "@ValenceServer/App";
import { signUpForTest } from "@ValenceServer/auth/signUpForTest";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemoryPermissionService } from "@ValenceServer/auth/createMemoryPermissionService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { PreRollChoiceSchema, PreRollSetupSchema } from "@ValenceContracts/schemas/PreRoll";
import { PreRollRuleSchema } from "@ValenceContracts/schemas/PreRollRule";
import type { MediaDetail } from "@ValenceContracts/schemas/Library";

const BASE = "http://localhost:8420";

const MEDIA_ID = "9c858901-8a57-4791-81fe-4c455b099bc9";

const FILM: MediaDetail = {
  id: MEDIA_ID,
  libraryId: "2b6f0cc9-04f0-4f26-9f1a-1d5b2ea92d9f",
  title: "Arrival",
  year: 2016,
  container: "mkv",
  durationSeconds: 7200,
  videoCodec: "hevc",
  videoRange: "SDR",
  videoBitDepth: 8,
  canCopySegments: true,
  videoIsInterlaced: false,
  width: 1920,
  height: 1080,
  bitrateKbps: 8000,
  audioStreams: [],
  subtitleStreams: [],
  addedAt: "2026-08-10T00:00:00.000Z",
  metadata: { hasPoster: false, hasBackdrop: false, hasLogo: false },
};

let folder = "";

beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "valence-pre-roll-"));
});

afterEach(async () => {
  await rm(folder, { recursive: true, force: true });
});

const signedIn = async (mayChangeSettings: boolean) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService({ libraries: [], media: [FILM] }),
    playback: createMemoryPlaybackService(),
    subtitles: createMemorySubtitleService({}),
    segments: createMemorySegmentService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
  });
  const cookie = await signUpForTest(app, auth, {
    name: "Dan",
    email: "dan@valence.local",
    password: "a-long-password",
  });
  const accountId = store.user[0]?.id ?? "";

  if (mayChangeSettings) {
    permissions.state.overrides[accountId] = [{ permission: "server.settings", effect: "allow" }];
  }

  await settings.write({
    preRoll: { ...(await settings.read()).preRoll, isOn: true, folder },
  });

  const send = (method: string, path: string, type: string, body?: string) =>
    app.request(`${BASE}${path}`, {
      method,
      headers: { cookie, origin: BASE, "content-type": type },
      ...(body === undefined ? {} : { body }),
    });

  return {
    accountId,
    upload: (name: string) =>
      send(
        "POST",
        `/api/admin/pre-roll/clips?name=${encodeURIComponent(name)}`,
        "application/octet-stream",
        "moving pictures",
      ),
    saveRule: (clipId: string, rule: object) =>
      send(
        "PUT",
        `/api/admin/pre-roll/clips/${clipId}`,
        "application/json",
        JSON.stringify(PreRollRuleSchema.parse(rule)),
      ),
    choose: async () =>
      PreRollChoiceSchema.parse(
        await (await send("GET", `/api/media/${MEDIA_ID}/pre-roll`, "application/json")).json(),
      ),
  };
};

describe("servePreRoll", () => {
  it("plays an uploaded clip for the accounts its rule names, and nobody else", async () => {
    const server = await signedIn(true);
    const uploaded = await server.upload("Ident.mp4");

    expect(uploaded.status).toBe(201);
    expect(await readFile(join(folder, "Ident.mp4"), "utf8")).toBe("moving pictures");

    const clipId = PreRollSetupSchema.parse(await uploaded.json()).clips[0]?.id ?? "";

    await server.saveRule(clipId, {
      points: ["beforeFilms"],
      accountIds: [server.accountId],
      unskippableAccountIds: [server.accountId],
    });

    expect((await server.choose()).clips).toEqual([
      { id: clipId, address: `/api/pre-roll/${clipId}`, isSkippable: false },
    ]);

    await server.saveRule(clipId, { points: ["beforeFilms"], accountIds: ["somebody-else"] });

    expect((await server.choose()).clips).toEqual([]);
  });

  it("takes only a playable file with a plain name, once", async () => {
    const server = await signedIn(true);

    expect((await server.upload("notes.txt")).status).toBe(415);
    expect((await server.upload("../escaped.mp4")).status).toBe(400);
    expect((await server.upload("Ident.mp4")).status).toBe(201);
    expect((await server.upload("Ident.mp4")).status).toBe(409);
  });

  it("keeps uploads and rules to those who may change the server settings", async () => {
    const server = await signedIn(false);

    expect((await server.upload("Ident.mp4")).status).toBe(403);
    expect((await server.saveRule("0123456789abcdef", {})).status).toBe(403);
  });
});
