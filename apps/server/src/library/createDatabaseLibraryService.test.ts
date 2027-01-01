import type { Viewer } from "@ValenceServer/visibility/Viewer";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { access, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { asc, eq, inArray } from "drizzle-orm";
import { aMigratedDatabase } from "@ValenceServer/db/aMigratedDatabase";
import { createDatabaseProfileLimits } from "@ValenceServer/profiles/limits/createDatabaseProfileLimits";
import {
  book,
  bookChapter,
  continueWatchingDismissal,
  library,
  libraryBlock,
  mediaItem,
  mediaPart,
  rating,
  seasonSource,
  series,
  titleLikeness,
  user,
  viewerProfile,
  watchProgress,
  musicArtist,
} from "@ValenceServer/db/Schema";
import { createDatabaseLibraryService } from "@ValenceServer/library/createDatabaseLibraryService";
import type { DiskAnswers } from "@ValenceServer/sources/createDiskAnswers";
import type { JsonValue } from "@ValenceContracts/schemas/JsonValue";
import { createDatabaseMusicStore } from "@ValenceServer/music/createDatabaseMusicStore";
import type { JobQueue } from "@ValenceServer/jobs/JobQueue";
import type { MetadataProvider } from "@ValenceServer/library/MetadataProvider";
import type { MediaProbe, Transcoder } from "@ValenceServer/transcoder/TranscoderClient";

const STARTING_POSTGRES_MS = 60_000;

const SERVER = { kind: "server" } as const;

const FILMS_ID = "9c858901-8a57-4791-81fe-4c455b099bc9";

const SHOWS_ID = "0b6f3a52-2a0c-4f7e-9d7b-1f3a7c2b8e11";

const NOT_USED = (): Promise<never> => Promise.reject(new Error("not used"));

const TRANSCODER: Transcoder = {
  isReachable: () => Promise.resolve(true),
  measureCache: () => Promise.resolve(null),
  sweepPreviews: NOT_USED,
  forgetPreview: NOT_USED,
  requestDownload: NOT_USED,
  requestRendition: NOT_USED,
  stopRendition: () => Promise.resolve(false),
  forgetRendition: () => Promise.resolve(false),
  readDownloadFile: NOT_USED,
  stopDownload: NOT_USED,
  forgetDownload: NOT_USED,
  forgetTrickplay: NOT_USED,
  sweepTrickplay: NOT_USED,
  probe: NOT_USED,
  startSession: NOT_USED,
  readSessionFile: () => Promise.resolve(null),
  readFile: () => Promise.resolve(null),
  readAudioRendition: () => Promise.resolve(null),
  fingerprint: NOT_USED,
  requestTrickplay: NOT_USED,
  readTrickplayFile: () => Promise.resolve(null),
  stopSession: () => Promise.resolve(true),
  heartbeatSession: () => Promise.resolve(true),
  listFonts: () => Promise.resolve([]),
  readFont: () => Promise.resolve(new ArrayBuffer(0)),
  readSubtitle: NOT_USED,
  readFrame: NOT_USED,
  requestPreview: NOT_USED,
  readPreviewFile: () => Promise.resolve(null),
  readMonitor: () => Promise.resolve({}),
  openMonitorSocket: () => Promise.resolve(null),
  capabilities: NOT_USED,
};

const JOBS: JobQueue = {
  startWorking: () => Promise.resolve(),
  enqueue: () => Promise.resolve(null),
  enqueueAfter: () => Promise.resolve(null),
  readState: NOT_USED,
  readProgress: () => null,
  reportProgress: () => undefined,
  listRunning: () => [],
  liveJob: () => Promise.resolve(null),
  countWaiting: () => Promise.resolve(0),
  cancel: () => Promise.resolve(false),
  cancelFor: () => Promise.resolve(0),
  isCancelled: () => false,
  pause: () => false,
  resume: () => false,
  pauseAll: () => {},
  resumeAll: () => {},
  isEverythingPaused: () => false,
  isPaused: () => false,
  untilResumed: () => Promise.resolve(),
  currentJob: () => null,
  setSchedule: () => Promise.resolve(),
  clearSchedule: () => Promise.resolve(),
  listSchedules: () => Promise.resolve([]),
  stop: () => Promise.resolve(),
};

/**
 * A film as the scan would store it, with whatever the test cares about on top.
 *
 * @param id - The film.
 * @param title - What it is called.
 * @param extra - Anything else about it.
 * @returns The row.
 */
const aFilm = (
  id: string,
  title: string,
  extra: Partial<typeof mediaItem.$inferInsert> = {},
): typeof mediaItem.$inferInsert => ({
  id,
  libraryId: FILMS_ID,
  path: `/films/${id}.mkv`,
  title,
  sizeBytes: 1,
  modifiedAtMs: 1,
  container: "mkv",
  durationSeconds: 60,
  videoCodec: "h264",
  videoRange: "sdr",
  width: 1920,
  height: 1080,
  audioStreams: [],
  subtitleStreams: [],
  ...extra,
});

/**
 * A library service over a fresh database holding a library of three films, a second version of
 * one of them, and an account whose profile has rated one.
 *
 * @returns The service and the database under it.
 */
const aLibrary = async (jobs: JobQueue = JOBS) => {
  const db = await aMigratedDatabase();

  await db.insert(user).values({ id: "ada", name: "Ada", email: "ada@example.com" });
  await db
    .insert(viewerProfile)
    .values({ id: "watcher", userId: "ada", name: "Ada", colour: "pink" });
  await db.insert(library).values([
    { id: FILMS_ID, name: "Films", kind: "movies", path: "/films" },
    { id: SHOWS_ID, name: "Shows", kind: "shows", path: "/shows" },
  ]);
  await db.insert(series).values({ id: "a-show", libraryId: SHOWS_ID, key: "show", title: "Show" });
  await db.insert(mediaItem).values([
    aFilm("arrival", "Arrival", {
      year: 2016,
      rating: 7.9,
      genres: ["Drama", "Science Fiction"],
      castMembers: [{ personId: 1, name: "Amy Adams", character: "Louise" }],
    }),
    aFilm("alien", "Alien", {
      year: 1979,
      rating: 8.5,
      genres: ["Horror", "Science Fiction"],
      tagline: "In space no one can hear you scream.",
    }),
    aFilm("brazil", "Brazil", { year: 1985, genres: ["Comedy"] }),
    aFilm("alien-cut", "Alien", { parentId: "alien" }),
  ]);
  await db.insert(rating).values({
    id: "a-rating",
    profileId: "watcher",
    mediaItemId: "brazil",
    stars: 4,
  });

  const service = createDatabaseLibraryService({
    db,
    files: { listFiles: NOT_USED },
    transcoder: TRANSCODER,
    jobs,
  });

  return { db, service };
};

/**
 * Lists the titles of a library's page of films.
 *
 * @param found - What the service answered.
 * @returns The titles, in order.
 */
const titlesIn = (found: { items: { title: string }[] } | null): string[] =>
  found?.items.map((item) => item.title) ?? [];

const ADA: Viewer = { kind: "account", accountId: "ada", profileId: null, isAdministrator: false };

describe("the release calendar", { timeout: STARTING_POSTGRES_MS }, () => {
  /**
   * A library holding the first two episodes of a show's second season, over a catalogue that
   * knows the season runs to three.
   *
   * @returns The service and what the catalogue was asked.
   */
  const aShowAiring = async () => {
    const db = await aMigratedDatabase();

    await db.insert(library).values({ id: SHOWS_ID, name: "Shows", kind: "shows", path: "/shows" });
    await db
      .insert(series)
      .values({ id: "a-show", libraryId: SHOWS_ID, key: "show", title: "Show" });
    await db.insert(mediaItem).values(
      [1, 2].map((episodeNumber) =>
        aFilm(`episode-${episodeNumber.toString()}`, `Episode ${episodeNumber.toString()}`, {
          libraryId: SHOWS_ID,
          path: `/shows/show/s02e0${episodeNumber.toString()}.mkv`,
          seriesId: "a-show",
          seriesTitle: "Show",
          seasonNumber: 2,
          episodeNumber,
          externalId: "300",
        }),
      ),
    );

    const describeAiringSeason = vi.fn(() =>
      Promise.resolve({
        seasonNumber: 2,
        episodes: [
          { episodeNumber: 1, title: "One", airDate: "2026-09-28", stillUrl: null },
          { episodeNumber: 2, title: "Two", airDate: "2026-10-05", stillUrl: "/two.jpg" },
          { episodeNumber: 3, title: "Three", airDate: "2026-10-12", stillUrl: null },
        ],
      }),
    );

    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: TRANSCODER,
      jobs: JOBS,
      providers: [{ name: "catalogue", describe: NOT_USED, describeAiringSeason }],
    });

    return { service, describeAiringSeason };
  };

  it("lists the episodes airing in the days asked about, saying which are on disk", async () => {
    const { service } = await aShowAiring();

    const episodes = await service.releaseCalendar(SERVER, "2026-10-01", "2026-10-31");

    expect(
      episodes.map((episode) => [
        episode.externalId,
        episode.seasonNumber,
        episode.episodeNumber,
        episode.airDate,
        episode.isHeld,
        episode.stillUrl,
      ]),
    ).toEqual([
      ["300", 2, 2, "2026-10-05", true, "/two.jpg"],
      ["300", 2, 3, "2026-10-12", false, null],
    ]);
    expect(episodes[0]?.show).toMatchObject({ title: "Show", seriesId: "a-show" });
  });

  it("names the stills of the episodes a series in the catalogue is airing", async () => {
    const { service, describeAiringSeason } = await aShowAiring();

    const stills = await service.airingStills(["300", "300"]);

    expect([...stills]).toEqual([["tv:300:s2e2", "/two.jpg"]]);
    expect(describeAiringSeason).toHaveBeenCalledTimes(1);
  });

  it("reads a title’s backdrop and logo from the catalogue once, however often it is asked", async () => {
    const db = await aMigratedDatabase();
    const describeTitle = vi.fn(() =>
      Promise.resolve({
        title: "A Film",
        year: 2026,
        overview: null,
        posterUrl: null,
        backdropUrl: "/backdrop.jpg",
        genres: [],
        runtimeMinutes: null,
        cast: [],
        trailerKey: null,
      }),
    );
    const readLogoUrl = vi.fn(() => Promise.resolve("/logo.png"));
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: TRANSCODER,
      jobs: JOBS,
      providers: [{ name: "catalogue", describe: NOT_USED, describeTitle, readLogoUrl }],
    });

    const title = { kind: "movie" as const, externalId: "100" };

    expect([...(await service.catalogueArtwork([title, title]))]).toEqual([
      ["movie:100", { backdropUrl: "/backdrop.jpg", logoUrl: "/logo.png" }],
    ]);
    await service.catalogueArtwork([title]);
    expect(describeTitle).toHaveBeenCalledTimes(1);
    expect(readLogoUrl).toHaveBeenCalledWith({ externalId: "100", isSeries: false });
  });

  it("asks the catalogue about a show once, however often the calendar is read", async () => {
    const { service, describeAiringSeason } = await aShowAiring();

    await service.releaseCalendar(SERVER, "2026-10-01", "2026-10-31");
    await service.releaseCalendar(SERVER, "2026-09-01", "2026-09-30");

    expect(describeAiringSeason).toHaveBeenCalledOnce();
  });
});

describe("what comes next in a programme", { timeout: STARTING_POSTGRES_MS }, () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-23T00:00:00.000Z") });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const WATCHER: Viewer = {
    kind: "account",
    accountId: "ada",
    profileId: "watcher",
    isAdministrator: false,
  };

  const anEpisode = (id: string, seasonNumber: number, episodeNumber: number) =>
    aFilm(id, `Episode ${id}`, {
      libraryId: SHOWS_ID,
      path: `/shows/${id}.mkv`,
      seriesId: "a-show",
      seriesTitle: "Show",
      seasonNumber,
      episodeNumber,
      durationSeconds: 1500,
    });

  const seen = (mediaItemId: string, at: string, positionSeconds = 1500) => ({
    id: `seen-${mediaItemId}`,
    profileId: "watcher",
    mediaItemId,
    positionSeconds,
    durationSeconds: 1500,
    isFinished: positionSeconds >= 1500,
    updatedAt: new Date(at),
  });

  const aProgramme = async () => {
    const made = await aLibrary();

    await made.db
      .insert(mediaItem)
      .values([
        anEpisode("s1e1", 1, 1),
        anEpisode("s1e2", 1, 2),
        anEpisode("s1e3", 1, 3),
        anEpisode("s2e1", 2, 1),
      ]);

    return made;
  };

  const idsOf = (found: { episode: { id: string } }[]) => found.map((one) => one.episode.id);

  it("offers the episode after the last one finished, with when that one was watched", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([seen("s1e1", "2026-10-01T00:00:00.000Z"), seen("s1e2", "2026-10-02T00:00:00.000Z")]);

    const found = await service.upNext(WATCHER);

    expect(found.map((one) => [one.episode.id, one.lastWatchedAt])).toEqual([
      ["s1e3", "2026-10-02T00:00:00.000Z"],
    ]);
  });

  it("lets a programme go once nothing of it has been watched for a year", async () => {
    const { db, service } = await aProgramme();

    await db.insert(watchProgress).values([seen("s1e1", "2025-09-01T00:00:00.000Z")]);

    expect(await service.upNext(WATCHER)).toEqual([]);
  });

  it("runs on into the next season after the last episode of one", async () => {
    const { db, service } = await aProgramme();

    await db.insert(watchProgress).values(seen("s1e3", "2026-10-02T00:00:00.000Z"));

    expect(idsOf(await service.upNext(WATCHER))).toEqual(["s2e1"]);
  });

  it("offers nothing from a library or genre the profile keeps off its home page", async () => {
    const { db, service } = await aProgramme();

    await db.insert(watchProgress).values(seen("s1e3", "2026-10-02T00:00:00.000Z"));

    const [{ libraryId } = { libraryId: "" }] = await db
      .select({ libraryId: mediaItem.libraryId })
      .from(mediaItem)
      .where(eq(mediaItem.id, "s1e3"));

    await db.update(mediaItem).set({ genres: ["Animation"] });

    expect(
      await service.upNext(WATCHER, {
        leftOutLibraryIds: [libraryId],
        leftOutGenres: [],
        leftOutSections: [],
      }),
    ).toEqual([]);
    expect(
      await service.upNext(WATCHER, {
        leftOutLibraryIds: [],
        leftOutGenres: ["Animation"],
        leftOutSections: [],
      }),
    ).toEqual([]);
    expect(
      idsOf(
        await service.upNext(WATCHER, {
          leftOutLibraryIds: [],
          leftOutGenres: ["Drama"],
          leftOutSections: [],
        }),
      ),
    ).toEqual(["s2e1"]);
  });

  it("passes over an episode already watched", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([seen("s1e2", "2026-10-01T00:00:00.000Z"), seen("s1e1", "2026-10-02T00:00:00.000Z")]);

    expect(idsOf(await service.upNext(WATCHER))).toEqual(["s1e3"]);
  });

  it("offers an episode only just started, which is not one to carry on with", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([
        seen("s1e1", "2026-10-01T00:00:00.000Z"),
        seen("s1e2", "2026-10-02T00:00:00.000Z", 10),
      ]);

    expect(idsOf(await service.upNext(WATCHER))).toEqual(["s1e2"]);
  });

  it("leaves a programme to its half-watched episode, which is offered already", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([
        seen("s1e1", "2026-10-01T00:00:00.000Z"),
        seen("s1e2", "2026-10-02T00:00:00.000Z", 600),
      ]);

    expect(await service.upNext(WATCHER)).toEqual([]);
  });

  it("goes by the last story episode finished, not a special watched since", async () => {
    const { db, service } = await aProgramme();

    await db.insert(mediaItem).values(anEpisode("s0e1", 0, 1));
    await db
      .insert(watchProgress)
      .values([seen("s1e1", "2026-10-01T00:00:00.000Z"), seen("s0e1", "2026-10-02T00:00:00.000Z")]);

    expect(idsOf(await service.upNext(WATCHER))).toEqual(["s1e2"]);
  });

  it("still finds a programme under way behind many more recently watched to the end", async () => {
    const { db, service } = await aProgramme();
    const finishedShows = Array.from({ length: 25 }, (_, at) => `done-${at.toString()}`);

    await db
      .insert(series)
      .values(finishedShows.map((id) => ({ id, libraryId: SHOWS_ID, key: id, title: id })));
    await db.insert(mediaItem).values(
      finishedShows.map((id) => ({
        ...anEpisode(`${id}-e1`, 1, 1),
        seriesId: id,
        seriesTitle: id,
      })),
    );
    await db
      .insert(watchProgress)
      .values([
        seen("s1e1", "2026-09-01T00:00:00.000Z"),
        ...finishedShows.map((id, at) =>
          seen(`${id}-e1`, `2026-10-${(at + 1).toString().padStart(2, "0")}T00:00:00.000Z`),
        ),
      ]);

    expect(idsOf(await service.upNext(WATCHER))).toEqual(["s1e2"]);
  });

  it("leaves out a next episode taken off continue watching since the programme was watched", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([seen("s1e1", "2026-10-01T00:00:00.000Z"), seen("s1e2", "2026-10-02T00:00:00.000Z")]);
    await db.insert(continueWatchingDismissal).values({
      profileId: "watcher",
      mediaItemId: "s1e3",
      dismissedAt: new Date("2026-10-03T00:00:00.000Z"),
    });

    expect(await service.upNext(WATCHER)).toEqual([]);
  });

  it("offers the next episode again once more of the programme is watched", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([seen("s1e2", "2026-10-01T00:00:00.000Z"), seen("s1e1", "2026-10-04T00:00:00.000Z")]);
    await db.insert(continueWatchingDismissal).values({
      profileId: "watcher",
      mediaItemId: "s1e3",
      dismissedAt: new Date("2026-10-03T00:00:00.000Z"),
    });

    expect(idsOf(await service.upNext(WATCHER))).toEqual(["s1e3"]);
  });

  it("offers the next episode again once that episode itself is played, however briefly", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([
        seen("s1e2", "2026-10-01T00:00:00.000Z"),
        seen("s1e3", "2026-10-04T00:00:00.000Z", 10),
      ]);
    await db.insert(continueWatchingDismissal).values({
      profileId: "watcher",
      mediaItemId: "s1e3",
      dismissedAt: new Date("2026-10-03T00:00:00.000Z"),
    });

    expect(idsOf(await service.upNext(WATCHER))).toEqual(["s1e3"]);
  });

  it("has nothing once every episode is watched", async () => {
    const { db, service } = await aProgramme();

    await db
      .insert(watchProgress)
      .values([
        seen("s1e1", "2026-10-01T00:00:00.000Z"),
        seen("s1e2", "2026-10-01T00:00:00.000Z"),
        seen("s1e3", "2026-10-01T00:00:00.000Z"),
        seen("s2e1", "2026-10-02T00:00:00.000Z"),
      ]);

    expect(await service.upNext(WATCHER)).toEqual([]);
  });

  it("has nothing for an account with no profile chosen, whose watching is nobody’s", async () => {
    const { db, service } = await aProgramme();

    await db.insert(watchProgress).values(seen("s1e1", "2026-10-01T00:00:00.000Z"));

    expect(await service.upNext(ADA)).toEqual([]);
  });

  it("has nothing from a library out of the account’s reach", async () => {
    const { db, service } = await aProgramme();

    await db.insert(watchProgress).values(seen("s1e1", "2026-10-01T00:00:00.000Z"));
    await db.insert(libraryBlock).values({ userId: "ada", libraryId: SHOWS_ID });

    expect(await service.upNext(WATCHER)).toEqual([]);
  });
});

describe("createDatabaseLibraryService", { timeout: STARTING_POSTGRES_MS }, () => {
  it("puts a film or a series out of an account’s reach only where its library is blocked", async () => {
    const { db, service } = await aLibrary();

    await db.insert(mediaItem).values(
      aFilm("pilot", "Pilot", {
        libraryId: SHOWS_ID,
        path: "/shows/pilot.mkv",
        seriesId: "a-show",
        seasonNumber: 1,
        episodeNumber: 1,
      }),
    );

    expect(await service.isOutOfReach(ADA, "arrival")).toBe(false);
    expect(await service.isSeriesOutOfReach(ADA, "a-show")).toBe(false);

    await db.insert(libraryBlock).values([
      { userId: "ada", libraryId: FILMS_ID },
      { userId: "ada", libraryId: SHOWS_ID },
    ]);

    expect(await service.isOutOfReach(ADA, "arrival")).toBe(true);
    expect(await service.isSeriesOutOfReach(ADA, "a-show")).toBe(true);
  });

  it("puts an excluded item out of reach of viewers, though not of an administrator's account", async () => {
    const { db, service } = await aLibrary();

    await db.update(mediaItem).set({ excludedAt: new Date() }).where(eq(mediaItem.id, "arrival"));

    expect(await service.isOutOfReach(ADA, "arrival")).toBe(true);
    expect(
      await service.isOutOfReach(
        { kind: "account", accountId: "boss", isAdministrator: true, profileId: null },
        "arrival",
      ),
    ).toBe(false);

    await db.update(mediaItem).set({ excludedAt: null }).where(eq(mediaItem.id, "arrival"));

    expect(await service.isOutOfReach(ADA, "arrival")).toBe(false);
  });

  it("keeps a series within reach while any one of its episodes is, and out of it only when none is", async () => {
    const { db, service } = await aLibrary();

    await db
      .insert(series)
      .values({ id: "mixed", libraryId: SHOWS_ID, key: "mixed", title: "Mixed" });
    await db.insert(mediaItem).values([
      aFilm("one", "One", {
        libraryId: SHOWS_ID,
        path: "/shows/one.mkv",
        seriesId: "mixed",
        seasonNumber: 1,
        episodeNumber: 1,
      }),
      aFilm("two", "Two", {
        libraryId: FILMS_ID,
        path: "/films/two.mkv",
        seriesId: "mixed",
        seasonNumber: 1,
        episodeNumber: 2,
      }),
    ]);
    await db.insert(libraryBlock).values({ userId: "ada", libraryId: SHOWS_ID });

    expect(await service.isSeriesOutOfReach(ADA, "mixed")).toBe(false);
    expect(await service.isSeriesOutOfReach(ADA, "nothing-here")).toBe(false);

    await db.insert(libraryBlock).values({ userId: "ada", libraryId: FILMS_ID });

    expect(await service.isSeriesOutOfReach(ADA, "mixed")).toBe(true);
  });

  it("looks again for the photos a music library went without once it looks up artwork again", async () => {
    const { db, service } = await aLibrary();
    const musicId = "7c1e5b2a-9d3f-4a6e-8b0c-1f2e3d4c5b6a";

    await db
      .insert(library)
      .values({ id: musicId, name: "Music", kind: "music", path: "/music", looksUpArtwork: false });

    const store = createDatabaseMusicStore(db);
    const bare = await store.keepArtist(musicId, "Bare", null);
    const pictured = await store.keepArtist(musicId, "Pictured", null);
    const at = new Date("2026-12-01T00:00:00Z");

    await db.update(musicArtist).set({ lookedUpAt: at });
    await db
      .update(musicArtist)
      .set({ imagePath: "/art/p.webp" })
      .where(eq(musicArtist.id, pictured.id));

    await service.update(musicId, { defaultAudioLanguage: null, looksUpArtwork: true });

    const lookedUp = new Map(
      (
        await db
          .select({ id: musicArtist.id, lookedUpAt: musicArtist.lookedUpAt })
          .from(musicArtist)
      ).map((row) => [row.id, row.lookedUpAt]),
    );

    expect(lookedUp.get(bare.id)).toBeNull();
    expect(lookedUp.get(pictured.id)).toEqual(at);
  });

  it("changes a library only to a kind that reads the same files", async () => {
    const { service } = await aLibrary();

    expect(
      await service.update(SHOWS_ID, { defaultAudioLanguage: null, kind: "anime" }),
    ).toMatchObject({ kind: "anime", flavour: null, fulfilment: null });
    expect(
      await service.update(FILMS_ID, { defaultAudioLanguage: null, kind: "shows" }),
    ).toMatchObject({ kind: "shows" });
    expect(
      await service.update(FILMS_ID, { defaultAudioLanguage: null, kind: "music" }),
    ).toMatchObject({ kind: "shows" });
  });

  it("matches a library afresh under its new kind and keeps what was watched", async () => {
    const enqueue = vi.fn(() => Promise.resolve(null));
    const { db, service } = await aLibrary({ ...JOBS, enqueue });

    await db.update(mediaItem).set({ externalId: "348" }).where(eq(mediaItem.id, "alien"));

    await service.update(FILMS_ID, { defaultAudioLanguage: null, kind: "shows" });

    const [alien] = await db
      .select({ externalId: mediaItem.externalId })
      .from(mediaItem)
      .where(eq(mediaItem.id, "alien"));

    expect(alien).toEqual({ externalId: null });
    expect(await db.select({ mediaItemId: rating.mediaItemId }).from(rating)).toEqual([
      { mediaItemId: "brazil" },
    ]);
    expect(enqueue).toHaveBeenCalledWith(
      "library.scan",
      { libraryId: FILMS_ID, force: true },
      FILMS_ID,
    );
  });

  it("relabels a library without reading it again", async () => {
    const enqueue = vi.fn(() => Promise.resolve(null));
    const { service } = await aLibrary({ ...JOBS, enqueue });

    expect(
      await service.update(FILMS_ID, {
        defaultAudioLanguage: null,
        kind: "movies",
        flavour: "Documentaries",
      }),
    ).toMatchObject({ kind: "movies", flavour: "Documentaries" });
    expect(enqueue).not.toHaveBeenCalled();
  });

  it("keeps the shape a library chose for its covers, square until it chooses", async () => {
    const { service } = await aLibrary();

    expect((await service.list(SERVER)).find((one) => one.id === SHOWS_ID)).toMatchObject({
      coverShape: "square",
    });
    expect(
      await service.update(SHOWS_ID, { defaultAudioLanguage: null, coverShape: "book" }),
    ).toMatchObject({ coverShape: "book" });
    expect((await service.list(SERVER)).find((one) => one.id === SHOWS_ID)).toMatchObject({
      coverShape: "book",
    });
  });

  it("counts the films in a library once each, whatever versions they come in", async () => {
    const { service } = await aLibrary();

    expect((await service.list(SERVER)).map((one) => [one.name, one.itemCount])).toEqual(
      expect.arrayContaining([
        ["Films", 3],
        ["Shows", 0],
      ]),
    );
  });

  it("finds a film by its title, tagline or cast whatever the case", async () => {
    const { service } = await aLibrary();
    /**
     * Searches the films.
     *
     * @param words - What was typed.
     * @returns What was found.
     */
    const search = (words: string) =>
      service.listItems(SERVER, FILMS_ID, { search: words, limit: 10, offset: 0 });

    expect(titlesIn(await search("ARRIV"))).toEqual(["Arrival"]);
    expect(titlesIn(await search("no one can HEAR"))).toEqual(["Alien"]);
    expect(titlesIn(await search("amy adams"))).toEqual(["Arrival"]);
    expect(titlesIn(await search("nobody"))).toEqual([]);
  });

  it("puts the titles that answer a search best first, rather than in alphabetical order", async () => {
    const { db, service } = await aLibrary();

    await db
      .insert(mediaItem)
      .values([
        aFilm("story", "A Reacher Story"),
        aFilm("night", "Big Night", { overview: "A drifter called Reacher comes to town." }),
        aFilm("returns", "Reacher Returns"),
        aFilm("reacher", "Reacher"),
      ]);

    const found = await service.listItems(SERVER, FILMS_ID, {
      search: "reacher",
      limit: 10,
      offset: 0,
    });

    expect(titlesIn(found)).toEqual(["Reacher", "Reacher Returns", "A Reacher Story"]);
  });

  it("gives a show one place in a search, so its episodes never push out a film", async () => {
    const { db, service } = await aLibrary();
    const episode = (id: string, seasonNumber: number, episodeNumber: number) =>
      aFilm(id, `Part ${id}`, { seriesTitle: "Superb", seasonNumber, episodeNumber, rating: 9 });

    await db
      .insert(mediaItem)
      .values([
        episode("special", 0, 1),
        episode("later", 1, 2),
        episode("opening", 1, 1),
        aFilm("superhuman", "Superhuman", { rating: 5 }),
      ]);

    const found = await service.listItems(SERVER, FILMS_ID, {
      search: "super",
      limit: 2,
      offset: 0,
      showsOnce: true,
    });

    expect(found?.items.map((item) => item.id)).toEqual(["opening", "superhuman"]);
    expect(found?.total).toBe(2);
  });

  it("finds a name by its words in any order", async () => {
    const { db, service } = await aLibrary();

    await db
      .insert(mediaItem)
      .values([
        aFilm("road", "The Long Road to Example Town"),
        aFilm("example", "Example Road"),
        aFilm("river", "The Long River"),
      ]);

    const found = await service.listItems(SERVER, FILMS_ID, {
      search: "example road",
      limit: 10,
      offset: 0,
    });

    expect(titlesIn(found)).toEqual(["Example Road", "The Long Road to Example Town"]);
  });

  it("takes letters inside a name in the cast or a description for nothing", async () => {
    const { db, service } = await aLibrary();
    /**
     * Searches the films, a page of one at a time.
     *
     * @param search - What was typed.
     * @param offset - Where the page starts.
     * @returns The titles found.
     */
    const titles = async (search: string, offset = 0) =>
      titlesIn(await service.listItems(SERVER, FILMS_ID, { search, limit: 1, offset }));

    await db
      .insert(mediaItem)
      .values([
        aFilm("named", "Wallpaper"),
        aFilm("played", "Braves", { castMembers: [{ personId: 9, name: "Sam Wallace" }] }),
        aFilm("told", "Heights", { overview: "A mountaineer climbs a wall." }),
      ]);

    await expect(titles("wall")).resolves.toEqual(["Wallpaper"]);
    await expect(titles("wall", 1)).resolves.toEqual([]);
    await expect(titles("wallace")).resolves.toEqual(["Braves"]);
    await expect(titles("mountaineer")).resolves.toEqual(["Heights"]);
    await expect(titles("mountain")).resolves.toEqual([]);
  });

  it("forgives a slip of the keyboard only where nothing answers what was typed", async () => {
    const { db, service } = await aLibrary();
    /**
     * Searches the films.
     *
     * @param words - What was typed.
     * @returns The titles found.
     */
    const titles = async (words: string) =>
      titlesIn(await service.listItems(SERVER, FILMS_ID, { search: words, limit: 10, offset: 0 }));

    await db
      .insert(mediaItem)
      .values([
        aFilm("told", "Another Night", { overview: "Somebody finds the lanten." }),
        aFilm("meant", "The Lantern-Keeper"),
        aFilm("typed", "Lanterns"),
      ]);

    await expect(titles("lantern keper")).resolves.toEqual(["The Lantern-Keeper"]);
    await expect(titles("lanten")).resolves.toEqual([
      "Lanterns",
      "The Lantern-Keeper",
      "Another Night",
    ]);
    await expect(titles("lanterns")).resolves.toEqual(["Lanterns"]);
    await expect(titles("wantern")).resolves.toEqual([]);
  });

  it("finds and ranks titles whatever their punctuation and accents", async () => {
    const { db, service } = await aLibrary();

    await db
      .insert(mediaItem)
      .values([
        aFilm("named", "Big Night", { overview: "Somebody meets Mr. Éxample." }),
        aFilm("second", "The Return of Mr. Éxample"),
        aFilm("first", "Mr. Éxample"),
      ]);

    const search = (words: string) =>
      service.listItems(SERVER, FILMS_ID, { search: words, limit: 10, offset: 0 });
    const inOrder = ["Mr. Éxample", "The Return of Mr. Éxample"];

    expect(titlesIn(await search("mr example"))).toEqual(inOrder);
    expect(titlesIn(await search("mr. éxample"))).toEqual(inOrder);
    expect(titlesIn(await search("."))).not.toContain("Arrival");
  });

  it("filters by a genre, and counts what matched", async () => {
    const { service } = await aLibrary();
    const found = await service.listItems(SERVER, FILMS_ID, {
      genre: "Science Fiction",
      limit: 1,
      offset: 0,
    });

    expect(found?.total).toBe(2);
    expect(titlesIn(found)).toEqual(["Alien"]);
  });

  it("carries each item's story and this server's certification only where they're asked for", async () => {
    const { service, db } = await aLibrary();

    await db
      .update(mediaItem)
      .set({ overview: "A crew meets something.", certifications: { GB: "18", US: "R" } })
      .where(eq(mediaItem.id, "alien"));

    const plain = await service.listItems(SERVER, FILMS_ID, {
      search: "alien",
      limit: 1,
      offset: 0,
    });
    const detailed = await service.listItems(SERVER, FILMS_ID, {
      search: "alien",
      withDetails: true,
      limit: 1,
      offset: 0,
    });

    expect(plain?.items[0]).not.toHaveProperty("overview");
    expect(detailed?.items[0]).toMatchObject({
      overview: "A crew meets something.",
      tagline: "In space no one can hear you scream.",
      certification: "18",
    });
  });

  describe("across libraries", () => {
    /**
     * A library holding films and an episode of a programme, rated above every film.
     *
     * @returns The service and the database under it.
     */
    const withAnEpisode = async () => {
      const made = await aLibrary();

      await made.db.insert(mediaItem).values(
        aFilm("pilot", "Pilot", {
          libraryId: SHOWS_ID,
          path: "/shows/pilot.mkv",
          seriesId: "a-show",
          seasonNumber: 1,
          episodeNumber: 1,
          rating: 9.1,
        }),
      );

      return made;
    };

    it("reads every library asked for in one answer, the best rated first and the unrated last", async () => {
      const { service } = await withAnEpisode();
      const found = await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], {
        order: "rated",
        limit: 10,
        offset: 0,
      });

      expect(titlesIn(found)).toEqual(["Pilot", "Alien", "Arrival", "Brazil"]);
      expect(found.total).toBe(4);
    });

    it("counts what matched only where asked, and otherwise says how far it has read", async () => {
      const { service } = await withAnEpisode();
      const asked = { order: "title", limit: 2, offset: 1 } as const;

      expect((await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], asked)).total).toBe(4);
      expect(
        (await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], { ...asked, counted: false }))
          .total,
      ).toBe(3);
    });

    describe("each programme once", () => {
      /**
       * A library whose newest arrivals are a whole season of one programme, then the films.
       *
       * @returns The service and the database under it.
       */
      const withASeasonPack = async () => {
        const made = await aLibrary();
        const added = (day: number) => new Date(Date.UTC(2026, 10, day));

        await made.db.insert(series).values({
          id: "other-show",
          libraryId: SHOWS_ID,
          key: "other",
          title: "Other",
        });
        await made.db.insert(mediaItem).values([
          ...[1, 2, 3, 4, 5, 6].map((number) =>
            aFilm(`pack-${number.toString()}`, `Show ${number.toString()}`, {
              libraryId: SHOWS_ID,
              path: `/shows/pack-${number.toString()}.mkv`,
              seriesId: "a-show",
              seriesTitle: "Show",
              seasonNumber: 1,
              episodeNumber: number,
              rating: number === 5 ? 9 : 6 + number / 10,
              addedAt: added(10 + number),
            }),
          ),
          aFilm("other-1", "Other 1", {
            libraryId: SHOWS_ID,
            path: "/shows/other-1.mkv",
            seriesId: "other-show",
            seriesTitle: "Other",
            seasonNumber: 1,
            episodeNumber: 1,
            addedAt: added(9),
          }),
          aFilm("loose", "Loose 1", {
            libraryId: SHOWS_ID,
            path: "/shows/loose.mkv",
            seriesTitle: "Loose",
            addedAt: added(8),
          }),
          aFilm("loose-2", "Loose 2", {
            libraryId: SHOWS_ID,
            path: "/shows/loose-2.mkv",
            seriesTitle: "Loose",
            addedAt: added(7),
          }),
        ]);
        await made.db
          .update(mediaItem)
          .set({ addedAt: added(1) })
          .where(inArray(mediaItem.id, ["arrival", "alien", "brazil", "alien-cut"]));

        return made;
      };

      it("counts a page in programmes and films, each programme by its newest episode", async () => {
        const { service } = await withASeasonPack();
        const found = await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], {
          order: "newest",
          showsOnce: true,
          limit: 4,
          offset: 0,
        });

        expect(titlesIn(found)).toEqual(["Show 6", "Other 1", "Loose 1", "Alien"]);
        expect(found.total).toBe(6);
      });

      it("stands a programme by its best episode where the best are asked for", async () => {
        const { service } = await withASeasonPack();
        const found = await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], {
          order: "rated",
          showsOnce: true,
          limit: 10,
          offset: 0,
        });

        expect(titlesIn(found).filter((title) => title.startsWith("Show"))).toEqual(["Show 5"]);
      });

      it("keeps to whatever else was asked of the items", async () => {
        const { service } = await withASeasonPack();
        const found = await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], {
          order: "newest",
          minRating: 6.25,
          showsOnce: true,
          limit: 10,
          offset: 0,
        });

        expect(titlesIn(found)).toEqual(["Show 6", "Alien", "Arrival"]);
      });

      it("lists every file where each programme once is not asked for", async () => {
        const { service } = await withASeasonPack();
        const found = await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], {
          order: "newest",
          limit: 4,
          offset: 0,
        });

        expect(titlesIn(found)).toEqual(["Show 6", "Show 5", "Show 4", "Show 3"]);
      });
    });

    it("leaves a library of programmes out where films are asked for", async () => {
      const { service } = await withAnEpisode();
      const found = await service.listItemsAcross(SERVER, [FILMS_ID, SHOWS_ID], {
        kind: "films",
        limit: 10,
        offset: 0,
      });

      expect(titlesIn(found)).not.toContain("Pilot");
    });

    it("reads nothing from a library the account may not reach", async () => {
      const { db, service } = await withAnEpisode();

      await db.insert(libraryBlock).values({ userId: "ada", libraryId: SHOWS_ID });

      const found = await service.listItemsAcross(ADA, [FILMS_ID, SHOWS_ID], {
        limit: 10,
        offset: 0,
      });

      expect(titlesIn(found)).not.toContain("Pilot");
      expect(titlesIn(found)).toContain("Arrival");
    });
  });

  it("puts what the profile rated first and the unrated after, by title", async () => {
    const { service } = await aLibrary();
    const found = await service.listItems(SERVER, FILMS_ID, {
      order: "yourRating",
      profileId: "watcher",
      limit: 10,
      offset: 0,
    });

    expect(titlesIn(found)).toEqual(["Brazil", "Alien", "Arrival"]);
  });

  it("offers each genre and decade once, in order, and the best rating", async () => {
    const { service } = await aLibrary();

    await expect(service.listFacets(SERVER)).resolves.toEqual({
      genres: ["Comedy", "Drama", "Horror", "Science Fiction"],
      decades: [2010, 1980, 1970],
      maxRating: 8.5,
      audioLanguages: [],
      audioCodecs: [],
      audioChannels: [],
      occasions: [],
    });
  });

  describe("by occasion", () => {
    /**
     * The library, with the catalogue tying Arrival to Christmas and Brazil to Halloween, and a
     * programme it also ties to Christmas.
     *
     * @returns The service.
     */
    const withOccasions = async () => {
      const made = await aLibrary();
      const likeness = (kind: string, catalogueId: string, keywordIds: number[]) => ({
        kind,
        catalogueId,
        genreIds: [],
        keywordIds,
        castIds: [],
        crewIds: [],
        recommendedIds: [],
      });

      await made.db.update(mediaItem).set({ externalId: "100" }).where(eq(mediaItem.id, "arrival"));
      await made.db.update(mediaItem).set({ externalId: "101" }).where(eq(mediaItem.id, "brazil"));
      await made.db
        .insert(titleLikeness)
        .values([
          likeness("film", "100", [42, 207317]),
          likeness("film", "101", [3335]),
          likeness("series", "102", [207317]),
        ]);

      return made;
    };

    it("lists the films tied to any of the occasions asked for", async () => {
      const { service } = await withOccasions();

      const christmas = await service.listItems(SERVER, FILMS_ID, {
        occasions: ["christmas"],
        limit: 10,
        offset: 0,
      });
      const either = await service.listItems(SERVER, FILMS_ID, {
        occasions: ["christmas", "halloween"],
        order: "title",
        limit: 10,
        offset: 0,
      });
      const easter = await service.listItems(SERVER, FILMS_ID, {
        occasions: ["easter"],
        limit: 10,
        offset: 0,
      });

      expect(titlesIn(christmas)).toEqual(["Arrival"]);
      expect(titlesIn(either)).toEqual(["Arrival", "Brazil"]);
      expect(easter?.total).toBe(0);
    });

    it("offers the occasions the films held are tied to, in the order of the year", async () => {
      const { service } = await withOccasions();

      expect((await service.listFacets(SERVER)).occasions).toEqual(["halloween", "christmas"]);
    });
  });

  describe("by audio", () => {
    const withAudio = async () => {
      const made = await aLibrary();

      await made.db
        .update(mediaItem)
        .set({
          audioStreams: [
            {
              index: 1,
              codec: "truehd",
              channels: 8,
              language: "eng",
              isAtmos: true,
              isDefault: true,
            },
            {
              index: 2,
              codec: "ac3",
              channels: 6,
              language: "fra",
              isAtmos: false,
              isDefault: false,
            },
          ],
        })
        .where(eq(mediaItem.id, "arrival"));
      await made.db
        .update(mediaItem)
        .set({
          audioStreams: [
            {
              index: 1,
              codec: "aac",
              channels: 2,
              language: "jpn",
              isAtmos: false,
              isDefault: true,
            },
          ],
        })
        .where(eq(mediaItem.id, "alien"));

      return made;
    };

    const titlesWith = async (audio: {
      languages: string[];
      codecs: string[];
      channels: number[];
    }) => {
      const { service } = await withAudio();

      return titlesIn(await service.listItems(SERVER, FILMS_ID, { audio, limit: 10, offset: 0 }));
    };

    it("offers each language, codec and channel count held", async () => {
      const { service } = await withAudio();

      await expect(service.listFacets(SERVER)).resolves.toMatchObject({
        audioLanguages: ["eng", "fra", "jpn"],
        audioCodecs: ["atmos", "aac", "ac3", "truehd"],
        audioChannels: [8, 6, 2],
      });
    });

    it("finds what holds a track in a language", async () => {
      expect(await titlesWith({ languages: ["jpn"], codecs: [], channels: [] })).toEqual(["Alien"]);
    });

    it("finds what holds Atmos, or a codec, or a channel count", async () => {
      expect(await titlesWith({ languages: [], codecs: ["atmos"], channels: [] })).toEqual([
        "Arrival",
      ]);
      expect(await titlesWith({ languages: [], codecs: ["aac", "ac3"], channels: [] })).toEqual([
        "Alien",
        "Arrival",
      ]);
      expect(await titlesWith({ languages: [], codecs: [], channels: [2] })).toEqual(["Alien"]);
    });

    it("asks every choice of the same track", async () => {
      expect(await titlesWith({ languages: ["fra"], codecs: [], channels: [6] })).toEqual([
        "Arrival",
      ]);
      expect(await titlesWith({ languages: ["fra"], codecs: [], channels: [8] })).toEqual([]);
    });
  });

  it("finds what a person was in", async () => {
    const { service } = await aLibrary();

    expect((await service.findByPerson(SERVER, 1)).map((item) => item.title)).toEqual(["Arrival"]);
    await expect(service.findByPerson(SERVER, 2)).resolves.toEqual([]);
  });

  it("finds people by name, with how many titles of theirs are here", async () => {
    const { service } = await aLibrary();

    await expect(service.findPeople(SERVER, "ADAMS", 10)).resolves.toEqual([
      { personId: 1, name: "Amy Adams", imageUrl: null, titleCount: 1 },
    ]);
    await expect(service.findPeople(SERVER, "nobody", 10)).resolves.toEqual([]);
  });

  it("finds people whatever the accents and punctuation of their names, counting each once", async () => {
    const { db, service } = await aLibrary();

    await db.insert(mediaItem).values([
      aFilm("first", "First", {
        overview: "Bob Stone comes home.",
        castMembers: [
          { personId: 7, name: "Zoë O’Neil-Hart", character: "One", imageUrl: "zoe.jpg" },
          { personId: 8, name: "Someone Else", character: "Two" },
          { personId: null, name: "Zoe Nobody", character: "Three" },
        ],
      }),
      aFilm("second", "Second", {
        castMembers: [{ personId: 7, name: "Zoe O'Neil Hart", character: "One" }],
      }),
    ]);

    const [found, ...others] = await service.findPeople(SERVER, "zoe oneil hart", 10);

    expect(others).toEqual([]);
    expect(found).toMatchObject({ personId: 7, imageUrl: "zoe.jpg", titleCount: 2 });
    await expect(service.findPeople(SERVER, "bob stone", 10)).resolves.toEqual([]);
  });

  it("refuses a library once however often it is refused", async () => {
    const { service } = await aLibrary();

    await service.refuseLibrary("ada", FILMS_ID);
    await service.refuseLibrary("ada", FILMS_ID);

    await expect(service.refusedLibraries("ada")).resolves.toEqual([FILMS_ID]);
  });

  it("holds a child profile to the kids’ ceiling in a library opened to its account", async () => {
    const { db, service } = await aLibrary();

    await db
      .insert(viewerProfile)
      .values({ id: "kid", userId: "ada", name: "Kid", colour: "pink", isKids: true });
    await service.allowLibrary("ada", FILMS_ID);

    await expect(createDatabaseProfileLimits(db).ceilingsFor("kid")).resolves.toEqual([]);

    await service.refuseLibrary("ada", FILMS_ID);
    await service.allowLibrary("ada", FILMS_ID);

    await expect(createDatabaseProfileLimits(db).ceilingsFor("kid")).resolves.toEqual([
      { libraryId: FILMS_ID, maximumAge: 12, allowsUnrated: false },
    ]);
  });

  it("says in one lookup whether a library is kept from a viewer, or is not there", async () => {
    const { service } = await aLibrary();
    await expect(service.isLibraryOutOfView(ADA, FILMS_ID)).resolves.toBe(false);

    await service.refuseLibrary("ada", FILMS_ID);

    await expect(service.isLibraryOutOfView(ADA, FILMS_ID)).resolves.toBe(true);
    await expect(
      service.isLibraryOutOfView({ ...ADA, isAdministrator: true }, FILMS_ID),
    ).resolves.toBe(false);
    await expect(service.isLibraryOutOfView(SERVER, FILMS_ID)).resolves.toBe(false);
    await expect(
      service.isLibraryOutOfView(SERVER, "00000000-0000-4000-8000-000000000000"),
    ).resolves.toBe(true);
  });

  it("keeps one ceiling per library, the one set last", async () => {
    const { service } = await aLibrary();

    await service.setCeiling("ada", { libraryId: FILMS_ID, maximumAge: 12, allowsUnrated: true });
    await service.setCeiling("ada", { libraryId: FILMS_ID, maximumAge: 15, allowsUnrated: false });

    await expect(service.ceilingsFor("ada")).resolves.toEqual([
      { libraryId: FILMS_ID, maximumAge: 15, allowsUnrated: false },
    ]);
  });

  it("keeps one exception per film or show, the one set last, and says whether one was cleared", async () => {
    const { service } = await aLibrary();
    const film = { kind: "item", subjectId: "arrival" } as const;
    const show = { kind: "series", subjectId: "a-show" } as const;

    await expect(service.setException("ada", film, "allow", null)).resolves.toBe(true);
    await expect(service.setException("ada", film, "deny", null)).resolves.toBe(true);
    await expect(service.setException("ada", show, "allow", null)).resolves.toBe(true);
    await expect(service.setException("ada", show, "deny", null)).resolves.toBe(true);

    await expect(service.exceptionsOn(film)).resolves.toEqual([
      { accountId: "ada", effect: "deny" },
    ]);
    await expect(service.exceptionsOn(show)).resolves.toEqual([
      { accountId: "ada", effect: "deny" },
    ]);

    await expect(service.clearException("ada", film)).resolves.toBe(true);
    await expect(service.clearException("ada", film)).resolves.toBe(false);
  });
});

describe("choosing where a preview starts", { timeout: STARTING_POSTGRES_MS }, () => {
  it("refuses a moment past the end of the file, saying how long it runs, and one for no file", async () => {
    const { service } = await aLibrary();

    await expect(
      service.setPreviewMoment("arrival", { atSeconds: 60, durationSeconds: null }, "ada"),
    ).resolves.toEqual({ kind: "beyondTheEnd", durationSeconds: 60 });
    await expect(
      service.setPreviewMoment("missing", { atSeconds: 10, durationSeconds: null }, "ada"),
    ).resolves.toEqual({ kind: "absent" });
    await expect(service.clearPreviewMoment("arrival")).resolves.toEqual({ cleared: false });
  });

  it("keeps the moment chosen, and says it cleared one only the first time", async () => {
    const { service } = await aLibrary();
    const moment = { atSeconds: 10, durationSeconds: 12 };

    await expect(service.setPreviewMoment("arrival", moment, "ada")).resolves.toEqual({
      kind: "set",
      moment,
    });
    await expect(service.clearPreviewMoment("arrival")).resolves.toEqual({ cleared: true });
    await expect(service.clearPreviewMoment("arrival")).resolves.toEqual({ cleared: false });
    await expect(service.clearPreviewMoment("missing")).resolves.toBeNull();
  });
});

describe("removing a library", { timeout: STARTING_POSTGRES_MS }, () => {
  it("takes everything in it and nothing of another, and says when there is no such library", async () => {
    const { db, service } = await aLibrary();

    await db
      .insert(mediaItem)
      .values(aFilm("pilot", "Pilot", { libraryId: SHOWS_ID, path: "/shows/pilot.mkv" }));

    await expect(service.remove(FILMS_ID)).resolves.toBe(true);
    await expect(service.remove(FILMS_ID)).resolves.toBe(false);

    expect((await db.select().from(library)).map((one) => one.id)).not.toContain(FILMS_ID);
    expect((await db.select().from(mediaItem)).map((one) => one.id)).toEqual(["pilot"]);
    expect(await db.select().from(rating)).toEqual([]);
  });
});

describe("what the folder view says of files", { timeout: STARTING_POSTGRES_MS }, () => {
  it("reads what the library holds of some paths, its left-out rules, and its programmes’ folders", async () => {
    const { db, service } = await aLibrary();

    await db.insert(series).values({
      id: "folder-show",
      libraryId: FILMS_ID,
      key: "folder:/films/A Show",
      title: "A Show",
    });
    await service.leaveOut(FILMS_ID, { path: "/films/brazil.mkv", note: null }, null);

    await db
      .update(mediaItem)
      .set({ path: "/films/Arrival (2016)/arrival.mkv" })
      .where(eq(mediaItem.id, "arrival"));

    const facts = await service.readEntryFacts(
      FILMS_ID,
      ["/films/alien-cut.mkv", "/films/nothing.mkv"],
      ["/films/A Show", "/films/Elsewhere", "/films/Arrival (2016)", "/films"],
    );

    expect(facts.media).toEqual({
      "/films/alien-cut.mkv": {
        id: "alien-cut",
        rootId: "alien",
        seriesId: null,
        title: "Alien",
        seriesTitle: null,
        isMatched: false,
        isExtra: false,
      },
    });
    expect(facts.shows).toEqual({
      "/films/A Show": { seriesId: "folder-show", title: "A Show" },
    });
    expect(facts.films).toEqual({
      "/films/Arrival (2016)": { rootId: "arrival", title: "Arrival" },
    });
    expect(facts.leftOut).toEqual([{ path: "/films/brazil.mkv", isFolder: false }]);
    expect(facts.issues).toEqual({});
  });

  it("holds a file in a book only where the book reads it as one of its parts", async () => {
    const { db, service } = await aLibrary();

    await db
      .insert(library)
      .values({ id: "listening", name: "Audiobooks", kind: "audiobooks", path: "/listening" });
    await db.insert(book).values({
      id: "dune",
      libraryId: "listening",
      path: "/listening/Dune",
      title: "Dune",
      layout: "audio",
      direction: "leftToRight",
    });
    await db.insert(bookChapter).values({
      id: "dune-disc-two",
      bookId: "dune",
      path: "/listening/Dune/CD2/01.mp3",
      number: 2001,
      title: "Part One",
      format: "mp3",
      marks: null,
      sizeBytes: 10,
      modifiedAtMs: 1,
    });

    const facts = await service.readEntryFacts(
      "listening",
      ["/listening/Dune/CD2/01.mp3", "/listening/Dune/CD2/02.mp3"],
      ["/listening/Dune"],
    );

    expect(facts.books).toEqual({
      "/listening/Dune": { id: "dune", title: "Dune" },
      "/listening/Dune/CD2/01.mp3": { id: "dune", title: "Dune" },
    });
  });
});

describe("leaving files out of a library", { timeout: STARTING_POSTGRES_MS }, () => {
  /**
   * The library of films, its files on the disk exactly as stored, so a scan has nothing to read
   * again and only what it is told to leave out changes.
   *
   * @param alsoOnDisk - Files on the disk the database has not seen.
   * @param transcoder - What reads a file, where a test watches it.
   * @returns The service and the database under it.
   */
  const aLibraryOnDisk = async (alsoOnDisk: string[] = [], transcoder: Transcoder = TRANSCODER) => {
    const { db } = await aLibrary();
    const onDisk = [
      ...["arrival", "alien", "brazil", "alien-cut"].map((id) => `/films/${id}.mkv`),
      ...alsoOnDisk,
    ].map((path) => ({ path, sizeBytes: 1, modifiedAtMs: 1 }));
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: () => Promise.resolve({ files: onDisk, unreadable: [] }) },
      transcoder,
      jobs: JOBS,
    });

    return { db, service };
  };

  it("keeps a film whose file went missing out of sight, and lets it back once it returns", async () => {
    const { db } = await aLibrary();
    const everything = ["arrival", "alien", "brazil", "alien-cut"].map((id) => ({
      path: `/films/${id}.mkv`,
      sizeBytes: 1,
      modifiedAtMs: 1,
    }));
    let onDisk = everything;
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: () => Promise.resolve({ files: onDisk, unreadable: [] }) },
      transcoder: TRANSCODER,
      jobs: JOBS,
    });
    const missingSinceOf = async () =>
      (
        await db
          .select({ missingSince: mediaItem.missingSince })
          .from(mediaItem)
          .where(eq(mediaItem.id, "brazil"))
      )[0]?.missingSince;

    onDisk = everything.filter((file) => file.path !== "/films/brazil.mkv");
    await service.runScan(FILMS_ID);

    expect(await missingSinceOf()).toBeInstanceOf(Date);
    await expect(service.getMedia("brazil")).resolves.toBeNull();

    onDisk = everything;
    await service.runScan(FILMS_ID);

    expect(await missingSinceOf()).toBeNull();
  });

  it("takes a file out at the next scan, and keeps it out", async () => {
    const { db, service } = await aLibraryOnDisk();

    const left = await service.leaveOut(
      FILMS_ID,
      { path: "/films/brazil.mkv", note: "The sound drifts" },
      null,
    );

    expect(left).toMatchObject({
      kind: "left",
      leftOut: { path: "/films/brazil.mkv", isFolder: false, note: "The sound drifts" },
    });

    await service.runScan(FILMS_ID);

    const stored = await db.select({ id: mediaItem.id }).from(mediaItem);

    expect(stored.map((row) => row.id).sort()).toEqual(["alien", "alien-cut", "arrival"]);
    await expect(service.listLeftOut(FILMS_ID)).resolves.toHaveLength(1);
  });

  it("leaves everything inside a folder out, and nothing that only starts with its name", async () => {
    const probe = vi.fn<Transcoder["probe"]>(NOT_USED);
    const { db, service } = await aLibraryOnDisk(
      ["/films/Behind the Scenes/Making of.mkv", "/films/Behind the Scenes/Bloopers.mkv"],
      { ...TRANSCODER, probe },
    );

    await service.leaveOut(FILMS_ID, { path: "/films/Behind the Scenes/", note: null }, null);
    await service.leaveOut(FILMS_ID, { path: "/films/alien", note: null }, null);
    await service.runScan(FILMS_ID);

    const stored = await db.select({ id: mediaItem.id }).from(mediaItem);

    expect(probe.mock.calls.flat().filter((path) => path.includes("Behind the Scenes"))).toEqual(
      [],
    );
    expect(probe.mock.calls.length).toBeGreaterThan(0);
    expect(stored.map((row) => row.id).sort()).toEqual(["alien", "alien-cut", "arrival", "brazil"]);
    await expect(service.listLeftOut(FILMS_ID)).resolves.toMatchObject([
      { path: "/films/Behind the Scenes" },
      { path: "/films/alien" },
    ]);
  });

  it("leaves out every part of a film kept as several files when one part is left out", async () => {
    const probe = vi.fn<Transcoder["probe"]>(NOT_USED);
    const { service } = await aLibraryOnDisk(
      ["/films/Film (1999)/Film (1999) - cd1.mkv", "/films/Film (1999)/Film (1999) - cd2.mkv"],
      { ...TRANSCODER, probe },
    );

    await service.leaveOut(
      FILMS_ID,
      { path: "/films/Film (1999)/Film (1999) - cd1.mkv", note: null },
      null,
    );
    await service.runScan(FILMS_ID);

    expect(probe.mock.calls.flat().filter((path) => path.includes("Film (1999)"))).toEqual([]);
  });

  it("refuses a path outside the library, or the library itself", async () => {
    const { service } = await aLibraryOnDisk();

    await expect(
      service.leaveOut(FILMS_ID, { path: "/elsewhere/film.mkv", note: null }, null),
    ).resolves.toEqual({ kind: "outside" });
    await expect(service.leaveOut(FILMS_ID, { path: "/films", note: null }, null)).resolves.toEqual(
      { kind: "outside" },
    );
    await expect(
      service.leaveOut(
        "9d1b6a52-0000-4f7e-9d7b-1f3a7c2b8e11",
        { path: "/films/a.mkv", note: null },
        null,
      ),
    ).resolves.toEqual({ kind: "noLibrary" });
  });

  it("brings a file back, so the next scan can find it again", async () => {
    const { service } = await aLibraryOnDisk();
    const left = await service.leaveOut(FILMS_ID, { path: "/films/brazil.mkv", note: null }, null);
    const id = left.kind === "left" ? left.leftOut.id : "";

    await expect(service.bringBack(FILMS_ID, id)).resolves.toMatchObject({
      leftOut: { path: "/films/brazil.mkv" },
    });
    await expect(service.listLeftOut(FILMS_ID)).resolves.toEqual([]);
    await expect(service.bringBack(FILMS_ID, id)).resolves.toBeNull();
  });
});

describe("deleting files by hand", { timeout: STARTING_POSTGRES_MS }, () => {
  it("says which library lost how many, so what follows a scan can follow a deletion", async () => {
    const folder = await mkdtemp(join(tmpdir(), "valence-deleting-"));
    const { db } = await aLibrary();

    await db.update(library).set({ path: folder }).where(eq(library.id, FILMS_ID));
    await db
      .update(mediaItem)
      .set({ path: join(folder, "brazil.mkv") })
      .where(eq(mediaItem.id, "brazil"));
    await writeFile(join(folder, "brazil.mkv"), "");

    const onDeleted = vi.fn();
    const onDeparted = vi.fn();
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: TRANSCODER,
      jobs: JOBS,
      onDeleted,
      onDeparted,
    });

    await expect(service.deleteMedia("brazil")).resolves.toMatchObject({ kind: "deleted" });

    expect(onDeparted).toHaveBeenCalledWith(FILMS_ID, [
      expect.objectContaining({ itemId: "brazil" }),
    ]);
    expect(onDeleted).toHaveBeenCalledWith(FILMS_ID, 1);
  });

  it("deletes every part of a film kept as several files", async () => {
    const folder = await mkdtemp(join(tmpdir(), "valence-deleting-"));
    const { db } = await aLibrary();
    const first = join(folder, "brazil - cd1.mkv");
    const second = join(folder, "brazil - cd2.mkv");

    await db.update(library).set({ path: folder }).where(eq(library.id, FILMS_ID));
    await db.update(mediaItem).set({ path: first }).where(eq(mediaItem.id, "brazil"));
    await db.insert(mediaPart).values(
      [first, second].map((path, index) => ({
        mediaItemId: "brazil",
        position: index + 1,
        path,
        sizeBytes: 0,
        modifiedAtMs: 0,
        durationSeconds: 60,
      })),
    );
    await writeFile(first, "");
    await writeFile(second, "");

    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: TRANSCODER,
      jobs: JOBS,
    });

    await expect(service.deleteMedia("brazil")).resolves.toMatchObject({ kind: "deleted" });
    await expect(access(first)).rejects.toThrow();
    await expect(access(second)).rejects.toThrow();
  });
});

describe("a film kept as several files", { timeout: STARTING_POSTGRES_MS }, () => {
  const PROBE: MediaProbe = {
    container: "mkv",
    durationSeconds: 60,
    bitrateKbps: 1000,
    video: {
      index: 0,
      codec: "h264",
      codecTag: null,
      width: 1920,
      height: 1080,
      range: "SDR",
      rangeBase: "SDR",
      bitrateKbps: 1000,
      bitDepth: 8,
      level: 40,
      frameRate: 24,
      isInterlaced: false,
      refFrames: 4,
      pixelAspect: null,
      rotationDegrees: null,
    },
    audioStreams: [],
    subtitleStreams: [],
    chapters: [],
  };

  /**
   * A library of films on disk holding one film kept as two files, and a second to move it to.
   *
   * @returns The database, both folders and both parts.
   */
  const aSplitFilm = async () => {
    const { db } = await aLibrary();
    const folder = await mkdtemp(join(tmpdir(), "valence-split-"));
    const other = await mkdtemp(join(tmpdir(), "valence-split-other-"));
    const first = join(folder, "Brazil (1985)", "Brazil (1985) - cd1.mkv");
    const second = join(folder, "Brazil (1985)", "Brazil (1985) - cd2.mkv");

    await mkdir(join(folder, "Brazil (1985)"));
    await writeFile(first, "one");
    await writeFile(second, "two");
    await db.update(library).set({ path: folder }).where(eq(library.id, FILMS_ID));
    await db.insert(library).values({ id: "other", name: "Other", kind: "movies", path: other });
    await db.update(mediaItem).set({ path: first }).where(eq(mediaItem.id, "brazil"));
    await db.insert(mediaPart).values(
      [first, second].map((path, index) => ({
        mediaItemId: "brazil",
        position: index + 1,
        path,
        sizeBytes: 3,
        modifiedAtMs: 1,
        durationSeconds: 60,
      })),
    );

    return { db, folder, other, first, second };
  };

  it("answers every part as the film in the Files panel", async () => {
    const { db, first, second } = await aSplitFilm();
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: TRANSCODER,
      jobs: JOBS,
    });

    await expect(service.mediaIdsAt([first, second])).resolves.toEqual({
      [first]: "brazil",
      [second]: "brazil",
    });
  });

  it("moves every part to another library, and remembers where each went", async () => {
    const { db, other } = await aSplitFilm();
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: TRANSCODER,
      jobs: JOBS,
    });

    await expect(service.moveMedia(["brazil"], "other")).resolves.toMatchObject({
      kind: "moved",
    });

    const parts = await db
      .select({ path: mediaPart.path })
      .from(mediaPart)
      .where(eq(mediaPart.mediaItemId, "brazil"))
      .orderBy(asc(mediaPart.position));

    expect(parts.map((part) => part.path)).toEqual([
      join(other, "Brazil (1985)", "Brazil (1985) - cd1.mkv"),
      join(other, "Brazil (1985)", "Brazil (1985) - cd2.mkv"),
    ]);
    await expect(access(join(other, "Brazil (1985)", "Brazil (1985) - cd2.mkv"))).resolves.toBe(
      undefined,
    );
  });

  it("reads it again as one film, not as its first part alone", async () => {
    const { db, first, second } = await aSplitFilm();
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: { ...TRANSCODER, probe: () => Promise.resolve(PROBE) },
      jobs: JOBS,
      providers: [
        {
          name: "naming",
          describe: (facts) => Promise.resolve({ title: facts.title ?? "", year: null }),
        },
      ],
    });

    await service.runReadAgain(FILMS_ID, [first]);

    const parts = await db
      .select({ path: mediaPart.path })
      .from(mediaPart)
      .where(eq(mediaPart.mediaItemId, "brazil"))
      .orderBy(asc(mediaPart.position));
    const items = await db
      .select({ path: mediaItem.path })
      .from(mediaItem)
      .where(eq(mediaItem.libraryId, FILMS_ID));

    expect(parts.map((part) => part.path)).toEqual([first, second]);
    expect(items.map((item) => item.path)).not.toContain(second);
  });
});

describe("a season read from another show", { timeout: STARTING_POSTGRES_MS }, () => {
  /**
   * A show kept in its folder, whose seventh season the catalogue lists as a show of its own.
   *
   * @param extra - What else the catalogue answers.
   * @returns The database, the service and what the catalogue was asked for a show's shape.
   */
  const aRevivedShow = async (extra: Partial<MetadataProvider> = {}, keptAnswers?: DiskAnswers) => {
    const db = await aMigratedDatabase();

    await db.insert(library).values({ id: SHOWS_ID, name: "Shows", kind: "shows", path: "/shows" });
    await db
      .insert(series)
      .values({ id: "old", libraryId: SHOWS_ID, key: "folder:/shows/Old", title: "Old" });
    await db.insert(mediaItem).values(
      [1, 2].map((episodeNumber) =>
        aFilm(`s7e${episodeNumber.toString()}`, `Episode ${episodeNumber.toString()}`, {
          libraryId: SHOWS_ID,
          path: `/shows/Old/Season 07/Old - S07E0${episodeNumber.toString()}.mkv`,
          seriesId: "old",
          seriesTitle: "Old",
          seasonNumber: 7,
          episodeNumber,
          externalId: "100",
        }),
      ),
    );

    const describeSeries = vi.fn(
      (
        externalId: string,
        _order?: string,
        borrowed: readonly {
          seasonNumber: number;
          externalId: string;
          externalSeason: number;
        }[] = [],
      ) =>
        Promise.resolve({
          seasons: [
            ...(externalId === "900"
              ? [{ seasonNumber: 1, episodeCount: 6, name: "Season 1", episodes: [] }]
              : [{ seasonNumber: 6, episodeCount: 1, episodes: [] }]),
            ...borrowed.map((one) => ({
              seasonNumber: one.seasonNumber,
              episodeCount: 6,
              episodes: [],
            })),
          ],
        }),
    );
    const enqueue = vi.fn(() => Promise.resolve("job"));
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles: NOT_USED },
      transcoder: TRANSCODER,
      jobs: { ...JOBS, enqueue },
      providers: [
        {
          name: "catalogue",
          describe: () => Promise.resolve(null),
          describeSeries,
          describeTitle: (externalId) =>
            Promise.resolve(
              externalId === "900"
                ? {
                    title: "Old",
                    year: 2026,
                    overview: null,
                    posterUrl: null,
                    backdropUrl: null,
                    genres: [],
                    runtimeMinutes: null,
                    cast: [],
                    trailerKey: null,
                  }
                : null,
            ),
          ...extra,
        },
      ],
      ...(keptAnswers === undefined ? {} : { keptAnswers }),
    });

    return { db, service, describeSeries, enqueue };
  };

  it("keeps which show and season a season is read from, and reads the season again", async () => {
    const { db, service, enqueue } = await aRevivedShow();

    await expect(
      service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 1 }),
    ).resolves.toEqual({ corrected: 2, jobId: "job" });
    await expect(service.readSeasonSource?.("s7e2")).resolves.toEqual({
      source: { externalId: "900", externalSeason: 1, title: "Old", year: 2026 },
      canChoose: true,
    });
    expect(enqueue).toHaveBeenCalledWith(
      "library.readAgain",
      {
        libraryId: SHOWS_ID,
        paths: ["/shows/Old/Season 07/Old - S07E01.mkv", "/shows/Old/Season 07/Old - S07E02.mkv"],
        keepsMatches: true,
      },
      SHOWS_ID,
    );

    await service.chooseSeasonSource?.("s7e2", { externalId: "900", externalSeason: 1 });

    await expect(db.select().from(seasonSource)).resolves.toHaveLength(1);
  });

  it("turns away a season the other show does not have, and a show the catalogue does not know", async () => {
    const { db, service } = await aRevivedShow();

    await expect(
      service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 2 }),
    ).resolves.toBe("noSuchSeason");
    await expect(
      service.chooseSeasonSource?.("s7e1", { externalId: "404", externalSeason: 1 }),
    ).resolves.toBe("noSuchSeason");
    await expect(db.select().from(seasonSource)).resolves.toEqual([]);
  });

  it("lays the season out from the other show on the show’s page", async () => {
    const { service, describeSeries } = await aRevivedShow();

    await service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 1 });

    const detail = await service.getShow(SERVER, SHOWS_ID, "old");

    expect(describeSeries).toHaveBeenLastCalledWith("100", undefined, [
      expect.objectContaining({ seasonNumber: 7, externalId: "900", externalSeason: 1 }),
    ]);
    expect(detail?.shape?.map((one) => one.seasonNumber)).toEqual([6, 7]);
  });

  it("says where a show’s files follow another order, and nothing where they follow its own", async () => {
    const { db, service } = await aRevivedShow();

    expect(await service.getShow(SERVER, SHOWS_ID, "old")).not.toHaveProperty("isInAnotherOrder");

    await db.update(series).set({ episodeOrder: "dvd" });

    await expect(service.getShow(SERVER, SHOWS_ID, "old")).resolves.toMatchObject({
      isInAnotherOrder: true,
    });
  });

  it("goes back to the show’s own season", async () => {
    const { db, service } = await aRevivedShow();

    await service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 1 });
    await service.chooseSeasonSource?.("s7e2", null);

    await expect(service.readSeasonSource?.("s7e1")).resolves.toEqual({
      source: null,
      canChoose: true,
    });
    await expect(db.select().from(seasonSource)).resolves.toEqual([]);
  });

  it("lists the seasons another show has, to choose from", async () => {
    const { service } = await aRevivedShow();

    await expect(service.readCatalogueSeasons?.("900")).resolves.toEqual({
      seasons: [{ seasonNumber: 1, name: "Season 1", episodeCount: 6, airDate: null }],
    });
  });

  it("lays what airs in the other show out on the calendar under the series’ own season", async () => {
    const { service } = await aRevivedShow({
      describeAiringSeason: (externalId) =>
        Promise.resolve(
          externalId === "900"
            ? {
                seasonNumber: 1,
                episodes: [
                  { episodeNumber: 2, title: "Two", airDate: "2026-10-05", stillUrl: null },
                  { episodeNumber: 3, title: "Three", airDate: "2026-10-12", stillUrl: null },
                ],
              }
            : {
                seasonNumber: 7,
                episodes: [
                  { episodeNumber: 3, title: "Wrong", airDate: "2026-10-12", stillUrl: null },
                ],
              },
        ),
    });

    await service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 1 });

    const episodes = await service.releaseCalendar(SERVER, "2026-10-01", "2026-10-31");

    expect(
      episodes.map((episode) => [
        episode.externalId,
        episode.seasonNumber,
        episode.episodeNumber,
        episode.title,
        episode.isHeld,
      ]),
    ).toEqual([
      ["100", 7, 2, "Two", true],
      ["100", 7, 3, "Three", false],
    ]);
  });

  it("keeps what airs on disk under names of its own, and asks again when refreshed", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-01T00:00:00.000Z") });

    try {
      const held = new Map<string, JsonValue>();
      const keptAnswers: DiskAnswers = {
        read: (key) => Promise.resolve(held.get(key)),
        write: (key, value) => {
          held.set(key, value);

          return Promise.resolve();
        },
        sweep: () => Promise.resolve(0),
      };
      let title = "Three";
      const describeNextEpisode = vi.fn(() =>
        Promise.resolve({ seasonNumber: 7, episodeNumber: 3, title, airDate: "2026-10-12" }),
      );
      const { service } = await aRevivedShow({ describeNextEpisode }, keptAnswers);

      await service.comingUp(SERVER);
      await vi.waitFor(() => {
        expect([...held.keys()]).toEqual(["next-episode:100"]);
      });

      title = "Renamed";
      await service.refreshWhatAirs();

      const coming = await service.comingUp(SERVER);

      expect(coming.map(({ episode }) => episode.title)).toEqual(["Renamed"]);
      expect(describeNextEpisode).toHaveBeenCalledTimes(2);
      await vi.waitFor(() => {
        expect([...held.keys()].toSorted()).toEqual(["airing-season:100", "next-episode:100"]);
      });
    } finally {
      vi.useRealTimers();
    }
  });

  it("leaves out a show from a library or genre the profile keeps off its home page", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-01T00:00:00.000Z") });

    try {
      const { db, service } = await aRevivedShow({
        describeNextEpisode: () =>
          Promise.resolve({
            seasonNumber: 7,
            episodeNumber: 3,
            title: "Three",
            airDate: "2026-10-12",
          }),
      });

      await db.update(mediaItem).set({ genres: ["Animation"] });

      expect(await service.comingUp(SERVER)).toHaveLength(1);
      expect(
        await service.comingUp(SERVER, {
          leftOutLibraryIds: [SHOWS_ID],
          leftOutGenres: [],
          leftOutSections: [],
        }),
      ).toEqual([]);
      expect(
        await service.comingUp(SERVER, {
          leftOutLibraryIds: [],
          leftOutGenres: ["Animation"],
          leftOutSections: [],
        }),
      ).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("says what comes up next in the other show, under the series’ own season", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-10-01T00:00:00.000Z") });

    try {
      const { service } = await aRevivedShow({
        describeNextEpisode: (externalId) =>
          Promise.resolve(
            externalId === "900"
              ? { seasonNumber: 1, episodeNumber: 3, title: "Three", airDate: "2026-10-12" }
              : null,
          ),
      });

      await service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 1 });

      const coming = await service.comingUp(SERVER);

      expect(coming.map(({ episode }) => [episode.seasonNumber, episode.episodeNumber])).toEqual([
        [7, 3],
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("cannot read a season of a series filed by its title rather than a folder from elsewhere", async () => {
    const { db, service } = await aRevivedShow();

    await db.update(series).set({ key: "title:old" }).where(eq(series.id, "old"));

    await expect(service.readSeasonSource?.("s7e1")).resolves.toEqual({
      source: null,
      canChoose: false,
    });
    await expect(
      service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 1 }),
    ).resolves.toBeNull();
  });

  it("says the catalogue could not be asked rather than that the show has no such season", async () => {
    const { service } = await aRevivedShow({ describeSeries: () => Promise.resolve(null) });

    await expect(
      service.chooseSeasonSource?.("s7e1", { externalId: "900", externalSeason: 1 }),
    ).resolves.toBe("catalogueUnavailable");
  });
});

describe("a music library read again", { timeout: STARTING_POSTGRES_MS }, () => {
  it("reads each folder holding one of the songs once, and nothing outside them", async () => {
    const db = await aMigratedDatabase();
    const musicId = "5d9b8a3e-6f0c-4b1e-9c7a-2e4f6a8b0c1d";

    await db.insert(library).values({ id: musicId, name: "Music", kind: "music", path: "/music" });

    const listFiles = vi.fn((_within: string) => Promise.resolve({ files: [], unreadable: [] }));
    const service = createDatabaseLibraryService({
      db,
      files: { listFiles },
      transcoder: TRANSCODER,
      jobs: JOBS,
      music: {
        store: createDatabaseMusicStore(db),
        artwork: { keep: () => Promise.resolve(null), isKept: () => Promise.resolve(true) },
        files: {
          readTags: () => Promise.resolve(null),
          readSidecarLyrics: () => Promise.resolve(null),
          findFolderArt: () => Promise.resolve(null),
          findArtistImage: () => Promise.resolve(null),
        },
      },
    });

    await service.runReadAgain(musicId, [
      "/music/Grey/One/01.flac",
      "/music/Grey/One/02.flac",
      "/music/Grey/Two/01.flac",
    ]);

    expect(listFiles.mock.calls.map(([within]) => within)).toEqual([
      "/music/Grey/One",
      "/music/Grey/Two",
    ]);
  });
});
