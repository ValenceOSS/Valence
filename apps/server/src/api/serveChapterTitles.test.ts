import { describe, expect, it, vi } from "vitest";
import { createApp } from "@ValenceServer/App";
import { signUpForTest } from "@ValenceServer/auth/signUpForTest";
import { createMemoryAuth } from "@ValenceServer/auth/createMemoryAuth";
import { createMemoryLibraryService } from "@ValenceServer/library/createMemoryLibraryService";
import { createMemoryPlaybackService } from "@ValenceServer/playback/createMemoryPlaybackService";
import { createMemoryPermissionService } from "@ValenceServer/auth/createMemoryPermissionService";
import { createMemoryProfileService } from "@ValenceServer/profiles/createMemoryProfileService";
import { createMemorySegmentService } from "@ValenceServer/segments/createMemorySegmentService";
import { createMemorySubtitleService } from "@ValenceServer/subtitles/createMemorySubtitleService";
import { createMemoryWatchProgressService } from "@ValenceServer/progress/createMemoryWatchProgressService";
import { createMemoryFavouriteService } from "@ValenceServer/favourites/createMemoryFavouriteService";
import { createMemoryRatingService } from "@ValenceServer/ratings/createMemoryRatingService";
import { ChapterSetupSchema } from "@ValenceContracts/schemas/ChapterSettings";
import type { ChapterTitles } from "@ValenceContracts/schemas/ChapterTitles";
import type { ChapterTitlesService } from "@ValenceServer/chapters/ChapterTitlesService";

const BASE = "http://localhost:8420";

const ID = "6f4e0c1a-8b0b-4c55-9d7d-6a6a7f0c0002";

const TITLES: ChapterTitles = {
  chapters: [{ title: "Dawn", startSeconds: 0, endSeconds: 60 }],
  use: "automatic",
  isEdited: false,
  lastsSeconds: 60,
  foundBy: null,
};

/**
 * A server with chapter titles, and somebody signed in to it.
 *
 * @param permissionsHeld - What they are given leave to do.
 * @returns A way to ask the server as them, and what it works with.
 */
const signedIn = async (...permissionsHeld: ("media.override" | "server.settings")[]) => {
  const { auth, settings, store } = createMemoryAuth();
  const permissions = createMemoryPermissionService();
  const chapterTitles = {
    ofBook: vi.fn<ChapterTitlesService["ofBook"]>(() => Promise.resolve(TITLES)),
    ofMedia: vi.fn<ChapterTitlesService["ofMedia"]>(() => Promise.resolve(null)),
    saveBook: vi.fn<ChapterTitlesService["saveBook"]>((_id, change) =>
      Promise.resolve({ ...TITLES, use: change.use }),
    ),
    saveMedia: vi.fn<ChapterTitlesService["saveMedia"]>(() => Promise.resolve("outOfOrder")),
  };
  const onChaptersWanted = vi.fn();
  const app = createApp({
    auth,
    settings,
    permissions,
    countUsers: () => Promise.resolve(1),
    promoteToAdmin: () => Promise.resolve(null),
    library: createMemoryLibraryService(),
    playback: createMemoryPlaybackService(),
    segments: createMemorySegmentService(),
    subtitles: createMemorySubtitleService({}),
    profiles: createMemoryProfileService(),
    progress: createMemoryWatchProgressService(),
    favourites: createMemoryFavouriteService(),
    ratings: createMemoryRatingService(),
    chapterTitles,
    onChaptersWanted,
    canListenForChapters: () => Promise.resolve(true),
  });
  const cookie = await signUpForTest(app, auth, {
    name: "Dan",
    email: "dan@valence.local",
    password: "a-long-password",
  });

  permissions.state.overrides[store.user[0]?.id ?? ""] = permissionsHeld.map((permission) => ({
    permission,
    effect: "allow",
  }));

  return {
    chapterTitles,
    onChaptersWanted,
    ask: (path: string, body?: object) =>
      app.request(`${BASE}${path}`, {
        method: body === undefined ? "GET" : "PUT",
        headers: { cookie, origin: BASE, "content-type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      }),
  };
};

describe("serveChapterTitles", () => {
  it("keeps titles and settings to those given leave", async () => {
    const { ask, chapterTitles } = await signedIn();

    expect((await ask(`/api/books/${ID}/chapter-titles`)).status).toBe(404);
    expect(
      (await ask(`/api/media/${ID}/chapter-titles`, { use: "files", chapters: null })).status,
    ).toBe(404);
    expect((await ask("/api/admin/chapters")).status).toBe(403);
    expect(chapterTitles.ofBook).not.toHaveBeenCalled();
    expect(chapterTitles.saveMedia).not.toHaveBeenCalled();
  });

  it("reads and saves an audiobook’s titles, looking for some where found ones are wanted", async () => {
    const { ask, onChaptersWanted } = await signedIn("media.override");

    await expect((await ask(`/api/books/${ID}/chapter-titles`)).json()).resolves.toEqual(TITLES);

    const saved = await ask(`/api/books/${ID}/chapter-titles`, { use: "found", chapters: null });

    await expect(saved.json()).resolves.toMatchObject({ use: "found" });
    expect(onChaptersWanted).toHaveBeenCalledOnce();
  });

  it("says when there is no such film, and when its chapters have changed", async () => {
    const { ask } = await signedIn("media.override");

    expect((await ask(`/api/media/${ID}/chapter-titles`)).status).toBe(404);
    expect(
      (
        await ask(`/api/media/${ID}/chapter-titles`, {
          use: "files",
          chapters: [{ title: "One", startSeconds: 0 }],
        })
      ).status,
    ).toBe(409);
  });

  it("saves the settings and looks for titles again", async () => {
    const { ask, onChaptersWanted } = await signedIn("server.settings");
    const change = { prefersFound: true, looksOnline: false, listens: true, splitsAtScenes: true };

    expect((await ask("/api/admin/chapters", change)).status).toBe(200);
    expect(onChaptersWanted).toHaveBeenCalledOnce();
    expect(ChapterSetupSchema.parse(await (await ask("/api/admin/chapters")).json())).toEqual({
      ...change,
      canListen: true,
    });
  });
});
