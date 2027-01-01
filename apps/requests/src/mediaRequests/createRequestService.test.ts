import { verbatimMessage } from "@ValenceI18n/verbatimMessage";
import { describe, expect, it, vi } from "vitest";
import { createMemoryRecordStore } from "@ValenceRequests/stores/createMemoryRecordStore";
import { aProfile } from "@ValenceRequests/testing/aProfile";
import { anAnimeShow } from "@ValenceRequests/testing/anAnimeShow";
import { aScratchDatabase } from "@ValenceRequests/db/aScratchDatabase";
import { createDatabaseMediaRequestStore } from "@ValenceRequests/mediaRequests/createDatabaseMediaRequestStore";
import { createDatabaseRequestItemStore } from "@ValenceRequests/mediaRequests/createDatabaseRequestItemStore";
import { createRequestService } from "@ValenceRequests/mediaRequests/createRequestService";
import type { MediaRequestDraft } from "@ValenceContracts/schemas/MediaRequest";
import type { MediaRequestRecord } from "@ValenceRequests/mediaRequests/MediaRequestRecord";
import type { RequestItemRecord } from "@ValenceRequests/mediaRequests/RequestItemRecord";

const AT = new Date("2026-09-19T00:00:00.000Z");

const DUNE: MediaRequestDraft = {
  kind: "film",
  tmdbId: 438631,
  libraryId: "films",
  libraryPath: "/media/Films",
  requestedBy: { id: "someone", name: "Someone" },
  isApproved: false,
  catalogue: {
    title: "Dune",
    year: 2021,
    releaseDates: { theatrical: "2021-10-22", digital: "2021-12-03", physical: null },
  },
};

const SEVERANCE: MediaRequestDraft = {
  kind: "series",
  tmdbId: 95396,
  libraryId: "series",
  libraryPath: "/media/Series",
  seasons: [1],
  requestedBy: { id: "someone", name: "Someone" },
  isApproved: true,
  catalogue: {
    title: "Severance",
    year: 2022,
    episodes: [
      { season: 1, episode: 1, title: "Good News About Hell", airDate: "2022-02-18" },
      { season: 2, episode: 1, title: "Hello, Ms. Cobel", airDate: "2025-01-17" },
    ],
  },
};

const PINK_FLOYD: MediaRequestDraft = {
  kind: "artist",
  musicBrainzId: "83d91898-7763-47d7-b03b-b92132375c47",
  libraryId: "music",
  libraryPath: "/media/Music",
  releaseTypes: ["album"],
  requestedBy: { id: "someone", name: "Someone" },
  isApproved: true,
  catalogue: {
    title: "Pink Floyd",
    year: null,
    artist: "Pink Floyd",
    albums: [
      {
        id: "a4c2e8f0-9d1b-3c5e-8f7a-2b4d6e8f0a1c",
        title: "The Wall",
        type: "album",
        firstReleased: "1979-11-30",
      },
      {
        id: "b3c6d2f6-1f0b-3a5d-8c2e-6e0f5b1a2c3d",
        title: "Pulse",
        type: "live",
        firstReleased: "1995-05-29",
      },
    ],
  },
};

/**
 * A service over stores in memory.
 */
const aService = () => {
  const requests = createMemoryRecordStore<MediaRequestRecord>();
  const items = createMemoryRecordStore<RequestItemRecord>();
  const onChange = vi.fn();

  return {
    service: createRequestService({ requests, items, now: () => AT, onChange }),
    requests,
    items,
    onChange,
  };
};

const PROJECT_HAIL_MARY: MediaRequestDraft = {
  kind: "book",
  openLibraryId: 21_277_329,
  libraryId: "books",
  libraryPath: "/media/Books",
  requestedBy: { id: "someone", name: "Someone" },
  isApproved: true,
  catalogue: { title: "Project Hail Mary", year: 2021, artist: "Andy Weir" },
};

describe("createRequestService", () => {
  it("makes a request waiting on approval, for a film held until its release", async () => {
    const { service, onChange } = aService();

    const { request, isNew } = await service.add(DUNE);

    expect(isNew).toBe(true);
    expect(request).toMatchObject({
      title: "Dune",
      state: "awaitingApproval",
      releaseDate: "2021-12-03",
      requestedBy: { id: "someone", name: "Someone" },
    });
    expect(request.items).toMatchObject([{ season: null, state: "waiting" }]);
    expect(onChange).toHaveBeenCalled();
  });

  it("adds to a request already made for the same title, approving it where the asker may", async () => {
    const { service } = aService();

    await service.add({ ...SEVERANCE, isApproved: false });

    const { request, isNew } = await service.add({ ...SEVERANCE, seasons: [2] });

    expect(isNew).toBe(false);
    expect(request.approval).toBe("approved");
    expect(request.seasons).toEqual([1, 2]);
    expect(request.items.map((item) => item.title)).toEqual([
      "Good News About Hell",
      "Hello, Ms. Cobel",
    ]);
    expect(await service.list()).toHaveLength(1);
  });

  it("keeps somebody else asking among those who asked, without approving it for everyone", async () => {
    const { service } = aService();

    await service.add(DUNE);

    const { request, isNew } = await service.add({
      ...DUNE,
      requestedBy: { id: "another", name: "Another" },
      isApproved: true,
    });

    expect(isNew).toBe(false);
    expect(request.approval).toBe("awaiting");
    expect(request.requestedBy).toEqual({ id: "someone", name: "Someone", askingProfile: null });
    expect(request.alsoAskedBy).toEqual([{ id: "another", name: "Another" }]);

    const again = await service.add({ ...DUNE, requestedBy: { id: "another", name: "Another" } });

    expect(again.request.alsoAskedBy).toHaveLength(1);
  });

  it("joins somebody to a request, once", async () => {
    const { service } = aService();
    const { request } = await service.add(DUNE);

    await service.join(request.id, { id: "another", name: "Another" });
    const joined = await service.join(request.id, { id: "another", name: "Another" });

    expect(joined?.alsoAskedBy).toEqual([{ id: "another", name: "Another" }]);
    expect(await service.join(request.id, { id: "someone", name: "Someone" })).toMatchObject({
      alsoAskedBy: [{ id: "another", name: "Another" }],
    });
    expect(await service.join("nowhere", { id: "another", name: "Another" })).toBeNull();
  });

  it("names whoever asked as their accounts are called now, telling of it only when anything changed", async () => {
    const { service, requests, onChange } = aService();
    const { request } = await service.add(DUNE);

    await service.join(request.id, { id: "another", name: "Another", profileId: null });
    await requests.update(request.id, {
      profileAsk: {
        asker: { id: "another", name: "Another" },
        profileId: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
        profileName: "4K",
      },
    });
    onChange.mockClear();

    const renamed = await service.renameAskers([
      { id: "someone", name: "Sam" },
      { id: "another", name: "Kit" },
      { id: "stranger", name: "Nobody here" },
    ]);

    expect(renamed).toBe(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(await service.find(request.id)).toMatchObject({
      requestedBy: { id: "someone", name: "Sam" },
      alsoAskedBy: [{ id: "another", name: "Kit", profileId: null }],
      profileAsk: { asker: { id: "another", name: "Kit" }, profileName: "4K" },
    });

    onChange.mockClear();

    expect(await service.renameAskers([{ id: "someone", name: "Sam" }])).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("takes one asker off a request, the next becoming the first where the first leaves", async () => {
    const { service } = aService();
    const { request } = await service.add(DUNE);

    await service.join(request.id, { id: "another", name: "Another" });
    await service.join(request.id, { id: "third", name: "Third" });

    const left = await service.leave(request.id, { id: "someone", askingProfile: null });

    expect(left?.requestedBy).toEqual({ id: "another", name: "Another", askingProfile: null });
    expect(left?.alsoAskedBy).toEqual([{ id: "third", name: "Third" }]);

    const leftAgain = await service.leave(request.id, { id: "third", askingProfile: null });

    expect(leftAgain?.requestedBy).toEqual({
      id: "another",
      name: "Another",
      askingProfile: null,
    });
    expect(leftAgain?.alsoAskedBy).toEqual([]);
  });

  it("leaves the last asker on, and nobody who did not ask", async () => {
    const { service } = aService();
    const { request } = await service.add(DUNE);

    expect(await service.leave(request.id, { id: "someone", askingProfile: null })).toBeNull();

    await service.join(request.id, { id: "another", name: "Another" });

    expect(await service.leave(request.id, { id: "stranger", askingProfile: null })).toBeNull();
    expect(await service.find(request.id)).toMatchObject({
      alsoAskedBy: [{ id: "another", name: "Another" }],
    });
  });

  it("waits for the operator on a later ask at a higher profile, then switches or keeps", async () => {
    const requests = createMemoryRecordStore<MediaRequestRecord>();
    const items = createMemoryRecordStore<RequestItemRecord>();
    const uhd = aProfile({ id: "3fa85f64-5717-4562-b3fc-2c963f66afa6", name: "UHD", position: 0 });
    const hd = aProfile({ id: "3fa85f64-5717-4562-b3fc-2c963f66afa7", name: "HD", position: 1 });
    const service = createRequestService({
      requests,
      items,
      profiles: { list: () => Promise.resolve([uhd, hd]) },
      now: () => AT,
    });
    const { request } = await service.add({ ...DUNE, profileId: hd.id });

    const later = await service.add({
      ...DUNE,
      profileId: uhd.id,
      requestedBy: { id: "priya", name: "Priya" },
    });

    expect(later.request.profileId).toBe(hd.id);
    expect(later.request.profileAsk).toEqual({
      asker: { id: "priya", name: "Priya" },
      profileId: uhd.id,
      profileName: "UHD",
    });
    expect(later.request.alsoAskedBy).toEqual([
      { id: "priya", name: "Priya", profileId: uhd.id, profileName: "UHD" },
    ]);

    const switched = await service.decideProfileAsk(request.id, { choice: "switch" });

    expect(switched).toMatchObject({ profileId: uhd.id, profileAsk: null });
    expect(await service.decideProfileAsk(request.id, { choice: "keep" })).toBeNull();
  });

  it("keeps the quality asked for, and changes it", async () => {
    const { service } = aService();
    const profileId = "6ba7b810-9dad-11d1-80b4-00c04fd430c8";
    const { request } = await service.add({ ...DUNE, profileId });

    expect(request.profileId).toBe(profileId);
    expect((await service.add(DUNE)).request.profileId).toBe(profileId);
    expect((await service.change(request.id, { profileId: null }, null))?.profileId).toBeNull();
  });

  it("keeps whether its release is picked by hand, and changes it", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...DUNE, isPickedByHand: true });

    expect(request.isPickedByHand).toBe(true);
    expect((await service.add(DUNE)).request.isPickedByHand).toBe(true);
    expect(
      (await service.change(request.id, { isPickedByHand: false }, null))?.isPickedByHand,
    ).toBe(false);
  });

  it("approves and refuses", async () => {
    const { service } = aService();
    const { request } = await service.add(DUNE);

    expect((await service.approve(request.id))?.approval).toBe("approved");
    expect(await service.refuse(request.id, "Not in this house")).toMatchObject({
      state: "refused",
      refusedBecause: "Not in this house",
    });
    expect(await service.approve("missing")).toBeNull();
  });

  it("wants lossless copies of an artist’s lossy albums once told to, and lets them be once not", async () => {
    const { service } = aService();
    const { request } = await service.add(PINK_FLOYD);
    const held = {
      mediaId: null,
      episodes: [],
      folder: null,
      seasonFolders: [],
      albums: [{ id: "a4c2e8f0-9d1b-3c5e-8f7a-2b4d6e8f0a1c", quality: "mp3" as const }],
    };

    const wanting = await service.change(
      request.id,
      { upgradesToLossless: true },
      PINK_FLOYD.catalogue,
      held,
    );

    expect(wanting?.upgradesToLossless).toBe(true);
    expect(wanting?.items).toMatchObject([{ title: "The Wall", heldQuality: "mp3" }]);

    const letting = await service.change(
      request.id,
      { upgradesToLossless: false },
      PINK_FLOYD.catalogue,
      held,
    );

    expect(letting?.items).toMatchObject([{ state: "available", heldQuality: null }]);
  });

  it("asks which narration of an audiobook to fetch, and waits for each one chosen", async () => {
    const { service } = aService();
    const { request } = await service.add({
      kind: "book",
      openLibraryId: 1,
      libraryId: "books",
      libraryPath: "/media/Books",
      bookFormats: ["audiobook"],
      requestedBy: { id: "someone", name: "Someone" },
      isApproved: true,
      catalogue: {
        title: "A Book",
        year: null,
        narrations: [
          { asin: "A", narrators: ["Ann Reader"], runtimeMinutes: 600, series: null },
          { asin: "B", narrators: ["Bob Voice"], runtimeMinutes: 610, series: null },
        ],
      },
    });

    expect(request.isAskingNarration).toBe(true);
    expect(await service.decideNarration(request.id, ["Z"])).toBeNull();

    const chosen = await service.decideNarration(request.id, ["A", "B"]);

    expect(chosen?.isAskingNarration).toBe(false);
    expect(chosen?.items.map((item) => item.narration).toSorted()).toEqual(["A", "B"]);
  });

  it("changes the seasons asked for with what the catalogue says", async () => {
    const { service } = aService();
    const { request } = await service.add(SEVERANCE);

    const changed = await service.change(request.id, { seasons: [2] }, SEVERANCE.catalogue);

    expect(changed?.items.map((item) => item.season)).toEqual([2]);
    expect(await service.change("missing", {}, null)).toBeNull();
  });

  it("follows or stops following what a season holds as it is ticked or unticked, as its own switch does", async () => {
    const { service, items } = aService();
    const both = { ...SEVERANCE, seasons: [1, 2] };
    const { request } = await service.add(both);
    const inSeason = async (season: number) =>
      (await items.list()).find((item) => item.season === season);
    const first = await inSeason(1);
    const second = await inSeason(2);

    if (first === undefined || second === undefined) {
      throw new Error("Both seasons should have an episode");
    }

    await items.update(first.id, { state: "available" });
    await items.update(second.id, { state: "available", isFollowed: false });

    await service.change(request.id, { seasons: [2] }, SEVERANCE.catalogue);

    expect(await inSeason(1)).toMatchObject({ state: "available", isFollowed: false });
    expect(await inSeason(2)).toMatchObject({ isFollowed: false });

    await items.update(first.id, { lastSearchedAt: AT.toISOString() });
    await service.change(request.id, { seasons: [1, 2] }, SEVERANCE.catalogue);

    expect(await inSeason(1)).toMatchObject({ isFollowed: true, lastSearchedAt: null });
    expect(await inSeason(2)).toMatchObject({ isFollowed: false });
  });

  it("follows the seasons that come after those there were when it was asked for", async () => {
    const { service } = aService();
    const firstSeason = {
      ...SEVERANCE.catalogue,
      episodes: SEVERANCE.catalogue.episodes?.filter((episode) => episode.season === 1),
    };
    const following = await service.add({ ...SEVERANCE, catalogue: firstSeason });
    const later = await service.change(following.request.id, {}, SEVERANCE.catalogue);

    expect(following.request.followsNewSeasons).toBe(true);
    expect(later?.items.map((item) => item.season)).toEqual([1, 2]);
  });

  it("follows no new season where it was asked not to", async () => {
    const { service } = aService();
    const firstSeason = {
      ...SEVERANCE.catalogue,
      episodes: SEVERANCE.catalogue.episodes?.filter((episode) => episode.season === 1),
    };
    const { request } = await service.add({
      ...SEVERANCE,
      followsNewSeasons: false,
      catalogue: firstSeason,
    });
    const later = await service.change(request.id, {}, SEVERANCE.catalogue);

    expect(later?.items.map((item) => item.season)).toEqual([1]);
  });

  it("keeps a new season it picked up when more is asked, or following stops", async () => {
    const { service } = aService();
    const firstSeason = {
      ...SEVERANCE.catalogue,
      episodes: SEVERANCE.catalogue.episodes?.filter((episode) => episode.season === 1),
    };
    const { request } = await service.add({ ...SEVERANCE, catalogue: firstSeason });

    await service.change(request.id, {}, SEVERANCE.catalogue);

    const more = await service.add({ ...SEVERANCE, followsNewSeasons: false });

    expect(more.request.seasons).toEqual([1, 2]);
    expect(more.request.followsNewSeasons).toBe(true);

    const stopped = await service.change(
      request.id,
      { followsNewSeasons: false },
      SEVERANCE.catalogue,
    );

    expect(stopped?.followsNewSeasons).toBe(false);
    expect(stopped?.seasons).toEqual([1, 2]);
    expect(stopped?.items.map((item) => item.season)).toEqual([1, 2]);
  });

  it("names the quality a request is judged at, so whoever reads it need not look up an id", async () => {
    const requests = createMemoryRecordStore<MediaRequestRecord>();
    const items = createMemoryRecordStore<RequestItemRecord>();
    const service = createRequestService({
      requests,
      items,
      profiles: {
        list: () => Promise.resolve([aProfile({ name: "Ultra HD", libraryIds: ["films"] })]),
      },
      now: () => AT,
    });

    const { request } = await service.add(DUNE);

    expect(request.profileName).toBe("Ultra HD");
    expect((await service.list())[0]?.profileName).toBe("Ultra HD");
    expect((await service.find(request.id))?.profileName).toBe("Ultra HD");
  });

  it("names no quality where no profile covers the request", async () => {
    const { service } = aService();
    const { request } = await service.add(DUNE);

    expect(request.profileName).toBeNull();
  });

  it("holds a film until it is out in the way its quality profile says", async () => {
    const requests = createMemoryRecordStore<MediaRequestRecord>();
    const items = createMemoryRecordStore<RequestItemRecord>();
    const service = createRequestService({
      requests,
      items,
      profiles: {
        list: () => Promise.resolve([aProfile({ releaseWait: "physical", libraryIds: ["films"] })]),
      },
      now: () => AT,
    });
    const { request } = await service.add({
      ...DUNE,
      catalogue: {
        ...DUNE.catalogue,
        releaseDates: { theatrical: null, digital: "2021-12-03", physical: "2022-01-11" },
      },
    });

    expect(request.releaseDate).toBe("2022-01-11");
  });

  it("brings a request up to date with the catalogue and its library", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...SEVERANCE, seasons: null });

    const updated = await service.updateCatalogue(request.id, {
      catalogue: {
        ...SEVERANCE.catalogue,
        episodes: [
          ...(SEVERANCE.catalogue.episodes ?? []),
          { season: 3, episode: 1, title: "New", airDate: "2027-01-01" },
        ],
      },
      libraryPath: "/media/TV",
    });

    expect(updated?.items).toHaveLength(3);
    expect(await service.updateCatalogue("missing", { catalogue: DUNE.catalogue })).toBeNull();
  });

  it("marks there what the library already holds of a series, and keeps where it keeps it", async () => {
    const { service, requests } = aService();
    const held = {
      mediaId: "show",
      episodes: [{ season: 1, episode: 1 }],
      folder: "/media/Series/Show",
      seasonFolders: [{ season: 1, folder: "/media/Series/Show/Season 1" }],
    };

    const { request } = await service.add({ ...SEVERANCE, seasons: null, held });

    expect(request.mediaId).toBe("show");
    expect(request.items.map((item) => [item.season, item.state])).toEqual([
      [1, "available"],
      [2, "waiting"],
    ]);
    expect(await requests.find(request.id)).toMatchObject({
      libraryFolder: "/media/Series/Show",
      seasonFolders: [{ season: 1, folder: "/media/Series/Show/Season 1" }],
    });
  });

  it("marks there what the library has come to hold when brought up to date", async () => {
    const { service, requests } = aService();
    const { request } = await service.add({ ...SEVERANCE, seasons: null });

    const updated = await service.updateCatalogue(request.id, {
      catalogue: SEVERANCE.catalogue,
      held: {
        mediaId: "show",
        episodes: [{ season: 2, episode: 1 }],
        folder: "/media/Series/Show",
      },
    });

    expect(updated?.items.map((item) => [item.season, item.state])).toEqual([
      [1, "waiting"],
      [2, "available"],
    ]);
    expect(await requests.find(request.id)).toMatchObject({ libraryFolder: "/media/Series/Show" });

    await service.updateCatalogue(request.id, { catalogue: SEVERANCE.catalogue });

    expect(await requests.find(request.id)).toMatchObject({ libraryFolder: "/media/Series/Show" });
  });

  it("marks there what the library holds of seasons added to a request", async () => {
    const { service } = aService();
    const { request } = await service.add(SEVERANCE);

    const changed = await service.change(request.id, { seasons: [1, 2] }, SEVERANCE.catalogue, {
      mediaId: "show",
      episodes: [{ season: 2, episode: 1 }],
      folder: null,
      seasonFolders: [],
    });

    expect(changed?.items.map((item) => [item.season, item.state])).toEqual([
      [1, "waiting"],
      [2, "available"],
    ]);
  });

  it("keeps only the item a film is there as from a library holding, not its folder", async () => {
    const { service, requests } = aService();
    const { request } = await service.add({
      ...DUNE,
      held: { mediaId: "film", folder: "/media/Films/Film" },
    });

    expect(await requests.find(request.id)).toMatchObject({
      libraryFolder: null,
      seasonFolders: [],
      mediaId: "film",
    });
  });

  it("follows what may still change: series still running or still wanting, and films not yet fetched", async () => {
    const { service } = aService();
    const film = await service.add(DUNE);
    const series = await service.add(SEVERANCE);
    const ended = { ...SEVERANCE.catalogue, isEnded: true };
    const wanting = await service.add({ ...SEVERANCE, tmdbId: 1, catalogue: ended });
    const held = await service.add({ ...SEVERANCE, tmdbId: 2, seasons: [1], catalogue: ended });

    await service.updateCatalogue(held.request.id, {
      catalogue: ended,
      held: {
        mediaId: "show",
        episodes: [{ season: 1, episode: 1 }],
        folder: "/media/Series/Show",
      },
    });
    await service.refuse(film.request.id, "");

    expect((await service.following()).map((one) => [one.id, one.tmdbId])).toEqual([
      [series.request.id, 95396],
      [wanting.request.id, 1],
    ]);
  });

  it("watches an artist for albums of the kinds asked for, adding kinds asked for again", async () => {
    const { service } = aService();

    const first = await service.add(PINK_FLOYD);

    expect(first.request).toMatchObject({
      kind: "artist",
      title: "Pink Floyd",
      artistName: "Pink Floyd",
      musicBrainzId: PINK_FLOYD.musicBrainzId,
      tmdbId: null,
      releaseTypes: ["album"],
      state: "waiting",
    });
    expect(first.request.items.map((item) => item.title)).toEqual(["The Wall"]);

    const again = await service.add({ ...PINK_FLOYD, releaseTypes: ["live"] });

    expect(again.isNew).toBe(false);
    expect(again.request.releaseTypes).toEqual(["album", "live"]);
    expect(again.request.items.map((item) => item.title)).toEqual(["The Wall", "Pulse"]);
    expect(await service.following()).toEqual([
      {
        id: first.request.id,
        kind: "artist",
        tmdbId: null,
        musicBrainzId: PINK_FLOYD.musicBrainzId,
        openLibraryId: null,
        libraryId: "music",
      },
    ]);
  });

  it("asks for a book by its Open Library id, with nothing to wait for but somebody to add it", async () => {
    const { service } = aService();

    const { request } = await service.add(PROJECT_HAIL_MARY);

    expect(request).toMatchObject({
      kind: "book",
      title: "Project Hail Mary",
      artistName: "Andy Weir",
      openLibraryId: 21_277_329,
      tmdbId: null,
      musicBrainzId: null,
      state: "waiting",
    });
    expect(request.items).toMatchObject([{ title: "Project Hail Mary", airDate: null }]);
  });

  it("adds to a request already made for the same book rather than making another", async () => {
    const { service } = aService();

    await service.add(PROJECT_HAIL_MARY);

    const again = await service.add({ ...PROJECT_HAIL_MARY, requestedBy: { id: "x", name: "X" } });

    expect(again.isNew).toBe(false);
    expect(await service.list()).toHaveLength(1);
  });

  it("waits for each format of a book asked for, adds a format asked later, and lets one go", async () => {
    const { service } = aService();

    const { request } = await service.add(PROJECT_HAIL_MARY);

    expect(request.bookFormats).toEqual(["ebook"]);
    expect(request.items.map((item) => item.format)).toEqual(["ebook"]);

    const again = await service.add({
      ...PROJECT_HAIL_MARY,
      bookFormats: ["audiobook"],
      requestedBy: { id: "x", name: "X" },
    });

    expect(again.request.bookFormats).toEqual(["ebook", "audiobook"]);
    expect(again.request.items.map((item) => item.format).toSorted()).toEqual([
      "audiobook",
      "ebook",
    ]);

    const changed = await service.change(request.id, { bookFormats: ["audiobook"] }, null);

    expect(changed?.items.map((item) => item.format)).toEqual(["audiobook"]);
  });

  it("keeps a book and a film with the same number apart", async () => {
    const { service } = aService();

    await service.add(PROJECT_HAIL_MARY);
    await service.add({ ...DUNE, tmdbId: 21_277_329 });

    expect(await service.list()).toHaveLength(2);
  });

  it("follows a book that has not been filed, and stops when it has been", async () => {
    const { service } = aService();
    const { request } = await service.add(PROJECT_HAIL_MARY);

    expect(await service.following()).toEqual([
      {
        id: request.id,
        kind: "book",
        tmdbId: null,
        musicBrainzId: null,
        openLibraryId: 21_277_329,
        libraryId: "books",
      },
    ]);
  });

  it("asks for an audiobook by its Audible id, and joins a second ask for the same one", async () => {
    const { service } = aService();
    const fromAudible: MediaRequestDraft = {
      ...PROJECT_HAIL_MARY,
      openLibraryId: null,
      asin: "B08G9PRS1K",
      bookFormats: ["audiobook"],
    };

    const first = await service.add(fromAudible);
    const second = await service.add(fromAudible);

    expect(first.isNew).toBe(true);
    expect(first.request).toMatchObject({
      kind: "book",
      asin: "B08G9PRS1K",
      openLibraryId: null,
      bookFormats: ["audiobook"],
    });
    expect(second.isNew).toBe(false);
    expect(second.request.id).toBe(first.request.id);
    expect(await service.following()).toEqual([
      {
        id: first.request.id,
        kind: "book",
        tmdbId: null,
        musicBrainzId: null,
        openLibraryId: null,
        asin: "B08G9PRS1K",
        libraryId: "books",
      },
    ]);
  });

  it("tells two audiobooks asked by their Audible ids apart", async () => {
    const { service } = aService();

    await service.add({ ...PROJECT_HAIL_MARY, openLibraryId: null, asin: "B08G9PRS1K" });

    const { isNew } = await service.add({
      ...PROJECT_HAIL_MARY,
      openLibraryId: null,
      asin: "B00B5HZGUG",
      catalogue: { title: "The Martian", year: 2011, artist: "Andy Weir" },
    });

    expect(isNew).toBe(true);
  });

  it("asks for one album on its own, apart from its artist", async () => {
    const { service } = aService();

    await service.add(PINK_FLOYD);

    const { request, isNew } = await service.add({
      ...PINK_FLOYD,
      kind: "album",
      musicBrainzId: "b3c6d2f6-1f0b-3a5d-8c2e-6e0f5b1a2c3d",
      releaseTypes: null,
      catalogue: { ...PINK_FLOYD.catalogue, title: "Pulse" },
    });

    expect(isNew).toBe(true);
    expect(request).toMatchObject({ kind: "album", title: "Pulse", releaseDate: "1995-05-29" });
    expect(request.items.map((item) => item.title)).toEqual(["Pulse"]);
  });

  it("follows an album filed short of its tracks, so a corrected count can reach it", async () => {
    const { service, items } = aService();
    const { request } = await service.add({
      ...PINK_FLOYD,
      kind: "album",
      musicBrainzId: "b3c6d2f6-1f0b-3a5d-8c2e-6e0f5b1a2c3d",
      releaseTypes: null,
      catalogue: { ...PINK_FLOYD.catalogue, title: "Pulse" },
    });
    const [album] = await items.list();

    await items.update(album?.id ?? "", { state: "filed", trackCount: 22, filedTrackCount: 10 });

    expect((await service.following()).map((one) => one.id)).toEqual([request.id]);

    await items.update(album?.id ?? "", { trackCount: 10 });

    expect(await service.following()).toEqual([]);
  });

  it("marks everything a request waits on available once somebody has met it by hand", async () => {
    const { service } = aService();
    const { request } = await service.add(PROJECT_HAIL_MARY);

    const met = await service.fulfil(request.id);

    expect(met?.state).toBe("available");
    expect(met?.items.every((item) => item.state === "available")).toBe(true);
  });

  it("says nothing of meeting a request that is not there", async () => {
    const { service } = aService();

    expect(await service.fulfil("9b2d4f6e-1a3c-4e5f-8a7b-0c1d2e3f4a5b")).toBeNull();
  });

  it("tries again what failed, and marks what was filed arrived", async () => {
    const { service, items } = aService();
    const { request } = await service.add({ ...DUNE, isApproved: true });
    const [item] = await items.list();

    await items.update(item?.id ?? "", {
      state: "failed",
      problem: verbatimMessage("It went wrong"),
      attempts: 3,
    });

    expect((await service.retry(request.id))?.items[0]).toMatchObject({
      state: "wanted",
      problem: null,
    });

    await items.update(item?.id ?? "", { state: "filed" });

    expect(await service.arrived(request.id, "media-1")).toMatchObject({
      request: { state: "available", mediaId: "media-1" },
      newlyAvailable: 1,
    });
    expect(await service.arrived(request.id, "media-1")).toMatchObject({ newlyAvailable: 0 });
    expect(await service.retry("missing")).toBeNull();
  });

  it("keeps both versions of a film, each arriving on its own and only once filed", async () => {
    const requests = createMemoryRecordStore<MediaRequestRecord>();
    const items = createMemoryRecordStore<RequestItemRecord>();
    const uhd = aProfile({ id: "3fa85f64-5717-4562-b3fc-2c963f66afa6", name: "UHD", position: 0 });
    const hd = aProfile({ id: "3fa85f64-5717-4562-b3fc-2c963f66afa7", name: "HD", position: 1 });
    const service = createRequestService({
      requests,
      items,
      profiles: { list: () => Promise.resolve([uhd, hd]) },
      now: () => AT,
    });
    const { request } = await service.add({ ...DUNE, profileId: hd.id, isApproved: true });

    await service.add({ ...DUNE, profileId: uhd.id, requestedBy: { id: "priya", name: "Priya" } });

    const both = await service.decideProfileAsk(request.id, { choice: "both" });

    expect(both?.versions).toEqual([uhd.id]);
    expect(both?.items.map((item) => item.versionProfileId ?? null)).toEqual([null, uhd.id]);

    const [first, version] = await items.list();

    await items.update(first?.id ?? "", { state: "filed" });

    expect(
      await service.arrivedInLibrary(request.id, {
        mediaId: "media-1",
        episodes: null,
        albums: null,
      }),
    ).toMatchObject({ request: { state: "available" }, newlyAvailable: 1, versionsArrived: [] });
    expect((await items.find(version?.id ?? ""))?.state).not.toBe("available");

    await items.update(version?.id ?? "", { state: "filed" });

    expect(await service.arrived(request.id, "media-1")).toMatchObject({
      newlyAvailable: 0,
      versionsArrived: [uhd.id],
    });
  });

  it("follows a request’s item to another the library found it as", async () => {
    const { service, items } = aService();
    const { request } = await service.add({ ...DUNE, isApproved: true });
    const [item] = await items.list();

    await items.update(item?.id ?? "", { state: "filed" });
    await service.arrived(request.id, "media-1");

    expect(await service.left(request.id, "media-2")).toMatchObject({
      state: "available",
      mediaId: "media-2",
    });
  });

  it("shows what left the library as failed, so nothing fetches it again unasked", async () => {
    const { service, items } = aService();
    const { request } = await service.add({ ...DUNE, isApproved: true });
    const [item] = await items.list();

    await items.update(item?.id ?? "", { state: "filed" });
    await service.arrived(request.id, "media-1");

    const left = await service.left(request.id, null);

    expect(left).toMatchObject({ state: "failed", mediaId: null });
    expect(left?.items[0]?.problem?.code).toBe("common.noLongerInTheLibrary");
    expect((await service.retry(request.id))?.items[0]).toMatchObject({ state: "wanted" });
    expect(await service.left("missing", null)).toBeNull();
  });

  it("marks what the library holds arrived, however it got there, and only once", async () => {
    const { service, items } = aService();
    const { request } = await service.add({ ...SEVERANCE, seasons: [1, 2] });
    const [first, second] = (await items.list()).toSorted(
      (left, right) => (left.season ?? 0) - (right.season ?? 0),
    );

    await items.update(second?.id ?? "", { state: "downloading" });

    const arrived = await service.arrivedInLibrary(request.id, {
      mediaId: "severance",
      episodes: [
        { season: 1, episode: 1 },
        { season: 2, episode: 1 },
      ],
    });

    expect(arrived?.newlyAvailable).toBe(1);
    expect(arrived?.request.mediaId).toBe("severance");
    expect(await items.find(first?.id ?? "")).toMatchObject({ state: "available" });
    expect(await items.find(second?.id ?? "")).toMatchObject({ state: "downloading" });
    expect(
      await service.arrivedInLibrary(request.id, {
        mediaId: "severance",
        episodes: [{ season: 1, episode: 1 }],
      }),
    ).toMatchObject({ newlyAvailable: 0 });
    expect(await service.arrivedInLibrary("missing", { mediaId: "x" })).toBeNull();
  });

  it("marks even what is downloading arrived for a request handed to a connected app", async () => {
    const { service, items } = aService();
    const handOff = {
      appId: "3f0e8a52-7b1c-4d2e-9f3a-5b6c7d8e9f01",
      rootFolderPath: "/movies",
      qualityProfileId: 4,
    };
    const { request } = await service.add({ ...DUNE, isApproved: true, handOff });
    const [item] = await items.list();

    await items.update(item?.id ?? "", { state: "downloading" });

    expect(await service.arrivedInLibrary(request.id, { mediaId: "dune" })).toMatchObject({
      newlyAvailable: 1,
      request: { state: "available" },
    });
  });

  it("marks albums arrived by their release groups", async () => {
    const { service } = aService();
    const { request } = await service.add(PINK_FLOYD);

    expect(
      await service.arrivedInLibrary(request.id, {
        mediaId: "the-wall",
        albums: ["a4c2e8f0-9d1b-3c5e-8f7a-2b4d6e8f0a1c"],
      }),
    ).toMatchObject({ newlyAvailable: 1 });
    expect(await service.arrivedInLibrary(request.id, { mediaId: "the-wall" })).toMatchObject({
      newlyAvailable: 0,
      request: { mediaId: "the-wall" },
    });
  });

  it("removes a request and what it waited for, and says where there is none", async () => {
    const db = await aScratchDatabase();
    const items = createDatabaseRequestItemStore(db);
    const service = createRequestService({
      requests: createDatabaseMediaRequestStore(db),
      items,
      now: () => AT,
    });
    const { request } = await service.add(SEVERANCE);

    expect(await items.list()).toHaveLength(1);
    expect(await service.remove(request.id)).toBe(true);
    expect(await items.list()).toEqual([]);
    expect(await service.find(request.id)).toBeNull();
    expect(await service.remove(request.id)).toBe(false);
  });

  it("writes a series’ episodes together, however many there are", async () => {
    const { service, items } = aService();
    const episodes = Array.from({ length: 300 }, (_, at) => ({
      season: 1,
      episode: at + 1,
      title: "An Episode",
      airDate: "2022-02-18",
    }));
    const insert = vi.spyOn(items, "insert");
    const update = vi.spyOn(items, "update");
    const { request } = await service.add({
      ...SEVERANCE,
      catalogue: { ...SEVERANCE.catalogue, episodes },
    });

    await service.arrivedInLibrary(request.id, { mediaId: "show", episodes });
    expect((await items.list()).every((item) => item.state === "available")).toBe(true);

    await service.left(request.id, null);
    expect((await items.list()).every((item) => item.state === "failed")).toBe(true);

    await service.retry(request.id);
    expect((await items.list()).every((item) => item.state === "wanted")).toBe(true);

    await service.fulfil(request.id);
    expect((await items.list()).every((item) => item.state === "available")).toBe(true);
    expect(insert).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});

describe("following a title nobody asked for", () => {
  it("keeps it as followed, approved and with nobody among those who asked", async () => {
    const { service } = aService();

    const { request } = await service.add({
      ...SEVERANCE,
      requestedBy: { id: "operator", name: "Operator" },
      origin: "monitored",
    });

    expect(request).toMatchObject({ origin: "monitored", approval: "approved", alsoAskedBy: [] });
  });

  it("makes the first person to ask for it the one who asked, approved as it was", async () => {
    const { service } = aService();

    await service.add({
      ...SEVERANCE,
      requestedBy: { id: "operator", name: "Operator" },
      origin: "monitored",
    });

    const { request } = await service.add({ ...SEVERANCE, isApproved: false, seasons: [2] });

    expect(request).toMatchObject({
      origin: "asked",
      approval: "approved",
      requestedBy: { id: "someone", name: "Someone" },
      alsoAskedBy: [],
      seasons: [1, 2],
    });
  });

  it("makes somebody joining it the one who asked, too", async () => {
    const { service } = aService();
    const { request } = await service.add({
      ...DUNE,
      isApproved: true,
      requestedBy: { id: "operator", name: "Operator" },
      origin: "monitored",
    });

    expect(await service.join(request.id, { id: "another", name: "Another" })).toMatchObject({
      origin: "asked",
      requestedBy: { id: "another", name: "Another" },
      alsoAskedBy: [],
    });
  });

  it("changes nothing of who asked for a title somebody already asked for", async () => {
    const { service } = aService();

    await service.add(DUNE);

    const { request } = await service.add({
      ...DUNE,
      isApproved: true,
      requestedBy: { id: "operator", name: "Operator" },
      origin: "monitored",
    });

    expect(request).toMatchObject({
      origin: "asked",
      approval: "awaiting",
      requestedBy: { id: "someone", name: "Someone" },
      alsoAskedBy: [],
    });
  });

  it("counts a film the library already holds as there, so nothing searches for it", async () => {
    const { service, requests } = aService();

    const { request } = await service.add({
      ...DUNE,
      isApproved: true,
      origin: "monitored",
      held: { mediaId: "dune-in-the-library" },
    });

    expect(request.items).toMatchObject([{ state: "available" }]);
    expect((await requests.find(request.id))?.mediaId).toBe("dune-in-the-library");
  });

  it("stays followed when the only person who asked for it leaves", async () => {
    const { service } = aService();

    await service.add({
      ...SEVERANCE,
      requestedBy: { id: "operator", name: "Operator" },
      origin: "monitored",
    });

    const { request } = await service.add(SEVERANCE);

    expect(request).toMatchObject({ origin: "asked", isFollowed: true });
    expect(await service.leave(request.id, { id: "someone", askingProfile: null })).toMatchObject({
      origin: "monitored",
      isFollowed: true,
    });
    expect(await service.list()).toHaveLength(1);
  });

  it("keeps a title somebody asked for followed once it is followed too", async () => {
    const { service } = aService();

    await service.add({ ...SEVERANCE, isApproved: true });

    const { request } = await service.add({
      ...SEVERANCE,
      requestedBy: { id: "operator", name: "Operator" },
      origin: "monitored",
    });

    expect(request).toMatchObject({ origin: "asked", isFollowed: true });
    expect(await service.leave(request.id, { id: "someone", askingProfile: null })).toMatchObject({
      origin: "monitored",
    });
  });

  it("lets nobody leave a title only followed, or the last asker leave one nobody follows", async () => {
    const { service } = aService();
    const followed = await service.add({
      ...DUNE,
      isApproved: true,
      requestedBy: { id: "operator", name: "Operator" },
      origin: "monitored",
    });
    const asked = await service.add({ ...SEVERANCE, isApproved: true });

    expect(
      await service.leave(followed.request.id, { id: "operator", askingProfile: null }),
    ).toBeNull();
    expect(
      await service.leave(asked.request.id, { id: "someone", askingProfile: null }),
    ).toBeNull();
  });

  it("keeps two book series apart, and joins the same one asked for twice", async () => {
    const { service } = aService();
    const seriesOf = (seriesAsin: string, title: string): MediaRequestDraft => ({
      kind: "bookSeries",
      seriesAsin,
      libraryId: "books",
      libraryPath: "/media/Books",
      requestedBy: { id: "someone", name: "Someone" },
      isApproved: true,
      catalogue: { title, year: 2020, books: [] },
    });

    const first = await service.add(seriesOf("B0SERIESAA", "The Completionist Chronicles"));
    const second = await service.add(seriesOf("B0SERIESBB", "The Wheel of Time"));
    const again = await service.add(seriesOf("B0SERIESAA", "The Completionist Chronicles"));

    expect(second.request.id).not.toBe(first.request.id);
    expect(second.request.title).toBe("The Wheel of Time");
    expect(again.request.id).toBe(first.request.id);
    expect((await service.find(first.request.id))?.title).toBe("The Completionist Chronicles");
  });

  it("asks for every main book of a series, and the companions ticked, each as a book of its own", async () => {
    const { service } = aService();
    const narration = (asin: string, narrators: string[]) => ({
      asin,
      narrators,
      runtimeMinutes: 600,
      series: "A Series",
    });
    const book = (asin: string, openLibraryId: number, position: string, isCompanion = false) => ({
      asin,
      title: `Book ${position}`,
      position,
      isCompanion,
      author: "An Author",
      year: 2020,
      openLibraryId,
      coverUrl: null,
      narrations: [
        narration(`N${asin.slice(1)}`, ["Ann"]),
        narration(`M${asin.slice(1)}`, ["Bob"]),
      ],
    });
    const series: MediaRequestDraft = {
      kind: "bookSeries",
      seriesAsin: "B0SERIES00",
      libraryId: "books",
      libraryPath: "/media/Books",
      bookFormats: ["ebook", "audiobook"],
      keepsOneNarrator: true,
      seriesNarrators: ["Bob"],
      requestedBy: { id: "someone", name: "Someone" },
      isApproved: false,
      catalogue: {
        title: "A Series",
        year: 2020,
        books: [
          book("B000000001", 1, "1"),
          book("B000000015", 15, "1.5", true),
          book("B000000002", 2, "2"),
        ],
      },
    };

    const { request } = await service.add(series);
    const every = await service.list();
    const books = every.filter((one) => one.seriesRequestId === request.id);

    expect(books.map((one) => one.openLibraryId).toSorted()).toEqual([1, 2]);
    expect(books.every((one) => one.approval === "awaiting")).toBe(true);
    expect(
      books
        .flatMap((one) => one.items.map((item) => item.narration))
        .filter(Boolean)
        .toSorted(),
    ).toEqual(["M000000001", "M000000002"]);
    expect((await service.find(request.id))?.items).toHaveLength(4);

    await service.change(request.id, { companionsWanted: ["B000000015"] }, null);
    await service.approve(request.id);

    const after = (await service.list()).filter((one) => one.seriesRequestId === request.id);

    expect(after.map((one) => one.openLibraryId).toSorted()).toEqual([1, 15, 2]);
    expect(after.every((one) => one.approval === "approved")).toBe(true);

    await service.remove(request.id);

    expect(await service.list()).toEqual([]);
  });

  it("wants the same episodes of an anime once its cours are worked out differently", async () => {
    const { service } = aService();
    const { anime, items } = anAnimeShow();
    const episodes = items.map((item) => ({
      season: item.season ?? 0,
      episode: item.episode ?? 0,
      title: item.title,
      airDate: item.airDate,
    }));
    const { request } = await service.add({
      kind: "series",
      tmdbId: 7,
      libraryId: "anime",
      libraryPath: "/media/Anime",
      seasons: [2],
      followsNewSeasons: false,
      requestedBy: { id: "someone", name: "Someone" },
      isApproved: true,
      catalogue: { title: "Show", year: 2020, episodes, anime },
    });

    expect(request.items.filter((item) => item.isFollowed).map((item) => item.cour)).toEqual(
      Array.from({ length: 12 }, () => 2),
    );

    const bySeasons = {
      ...anime,
      courSource: "seasons" as const,
      cours: [anime.cours[0], anime.cours[2]].flatMap((cour, at) =>
        cour === undefined ? [] : [{ ...cour, cour: at + 1 }],
      ),
      episodes: anime.episodes.map((one) => ({ ...one, cour: one.season })),
    };
    const changed = await service.change(
      request.id,
      { courOrder: "seasons" },
      { title: "Show", year: 2020, episodes, anime: bySeasons },
    );

    expect(changed).toMatchObject({ seasons: [1], courOrder: "seasons" });
    expect(
      changed?.items
        .filter((item) => item.isFollowed)
        .map((item) => item.episode)
        .toSorted((left, right) => (left ?? 0) - (right ?? 0)),
    ).toEqual(Array.from({ length: 12 }, (_unused, at) => at + 13));
    expect(changed?.items.every((item) => item.cour === item.season)).toBe(true);
  });
});

describe("two profiles on one account", () => {
  const KID = {
    id: "home",
    name: "The Smiths",
    askingProfile: { profileId: "11111111-1111-4111-8111-111111111111", name: "Kid" },
  };
  const DAD = {
    id: "home",
    name: "The Smiths",
    askingProfile: { profileId: "22222222-2222-4222-8222-222222222222", name: "Dad" },
  };

  it("keeps each profile that asks, though they share an account", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...DUNE, requestedBy: DAD });

    const joined = await service.join(request.id, KID);

    expect(joined?.requestedBy).toEqual(DAD);
    expect(joined?.alsoAskedBy).toEqual([KID]);
  });

  it("does not add the same profile twice", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...DUNE, requestedBy: DAD });

    await service.join(request.id, KID);

    expect((await service.join(request.id, KID))?.alsoAskedBy).toEqual([KID]);
  });

  it("takes only the profile leaving off, and leaves the rest of its account on", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...DUNE, requestedBy: DAD });

    await service.join(request.id, KID);

    const left = await service.leave(request.id, { id: "home", askingProfile: KID.askingProfile });

    expect(left?.requestedBy).toEqual(DAD);
    expect(left?.alsoAskedBy).toEqual([]);
  });

  it("counts an ask from before profiles were told apart as its whole account", async () => {
    const { service } = aService();
    const { request } = await service.add({
      ...DUNE,
      requestedBy: { id: "home", name: "The Smiths" },
    });

    expect((await service.join(request.id, KID))?.alsoAskedBy).toEqual([]);
  });

  it("renames a profile wherever it asked", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...DUNE, requestedBy: DAD });

    await service.join(request.id, KID);
    await service.renameAskers(
      [],
      [{ profileId: "11111111-1111-4111-8111-111111111111", name: "Kiddo" }, DAD.askingProfile],
    );

    expect((await service.find(request.id))?.alsoAskedBy).toEqual([
      {
        ...KID,
        askingProfile: { profileId: "11111111-1111-4111-8111-111111111111", name: "Kiddo" },
      },
    ]);
  });

  it("hands the asks of a profile that is gone back to its account, so they can still be withdrawn", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...DUNE, requestedBy: DAD });

    await service.join(request.id, KID);
    await service.renameAskers([], [DAD.askingProfile]);

    const found = await service.find(request.id);

    expect(found?.requestedBy.askingProfile).toEqual(DAD.askingProfile);
    expect(found?.alsoAskedBy).toEqual([{ ...KID, askingProfile: null }]);
  });

  it("forgets no profile where it was told of none", async () => {
    const { service } = aService();
    const { request } = await service.add({ ...DUNE, requestedBy: DAD });

    await service.renameAskers([{ id: "home", name: "The Smiths" }]);

    expect((await service.find(request.id))?.requestedBy.askingProfile).toEqual(DAD.askingProfile);
  });
});
