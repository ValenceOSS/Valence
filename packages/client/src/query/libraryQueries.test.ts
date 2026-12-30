import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { libraryQueries } from "./libraryQueries";

const fetchLibraries = vi.hoisted(() => vi.fn());
const fetchLibraryItems = vi.hoisted(() => vi.fn());
const fetchItemsAcross = vi.hoisted(() => vi.fn());
const fetchMediaDetail = vi.hoisted(() => vi.fn());
const fetchShows = vi.hoisted(() => vi.fn());
const fetchShow = vi.hoisted(() => vi.fn());
const fetchFacets = vi.hoisted(() => vi.fn());
const fetchPerson = vi.hoisted(() => vi.fn());
const fetchPersonCredits = vi.hoisted(() => vi.fn());
const fetchLikeThis = vi.hoisted(() => vi.fn());
const fetchPickedForYou = vi.hoisted(() => vi.fn(() => Promise.resolve([{ id: "heat" }])));
const fetchSeasonalFilms = vi.hoisted(() => vi.fn(() => Promise.resolve([{ id: "elf" }])));

vi.mock("@ValenceClient/library/fetchLibrary", () => ({
  fetchLibraries,
  fetchLibraryItems,
  fetchItemsAcross,
  fetchMediaDetail,
}));

vi.mock("@ValenceClient/library/fetchShows", () => ({ fetchShows, fetchShow }));
vi.mock("@ValenceClient/library/fetchFacets", () => ({ fetchFacets }));
vi.mock("@ValenceClient/library/fetchPerson", () => ({ fetchPerson, fetchPersonCredits }));
vi.mock("@ValenceClient/library/fetchLikeThis", () => ({ fetchLikeThis }));
vi.mock("@ValenceClient/library/fetchPickedForYou", () => ({ fetchPickedForYou }));
vi.mock("@ValenceClient/library/fetchSeasonalFilms", () => ({ fetchSeasonalFilms }));

const aCache = (): QueryClient =>
  new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });

beforeEach(() => {
  vi.clearAllMocks();

  fetchLibraries.mockResolvedValue([{ id: "films" }]);
  fetchLibraryItems.mockResolvedValue({ items: [{ id: "arrival" }], total: 1 });
  fetchItemsAcross.mockResolvedValue({ items: [{ id: "arrival" }], total: 1 });
  fetchMediaDetail.mockResolvedValue({ id: "arrival" });
  fetchShows.mockResolvedValue([{ id: "ted" }]);
  fetchShow.mockResolvedValue({ id: "ted" });
  fetchFacets.mockResolvedValue({ genres: [] });
  fetchPerson.mockResolvedValue({ id: 7 });
  fetchPersonCredits.mockResolvedValue({ cast: [] });
  fetchLikeThis.mockResolvedValue([{ id: "contact" }]);
});

describe("libraryQueries", () => {
  it("keys the people found by what was typed, and asks nothing for an empty search", () => {
    expect(libraryQueries.people(" amy ").queryKey).toEqual(["library", "people", "amy"]);
    expect(libraryQueries.people("  ").enabled).toBe(false);
  });

  it("asks for the libraries this server holds", async () => {
    await expect(aCache().fetchQuery(libraryQueries.all())).resolves.toEqual([{ id: "films" }]);
  });

  it("keys a page by the library and by what was asked of it", () => {
    expect(libraryQueries.items("films", { search: "dune" }).queryKey).toEqual([
      "library",
      "items",
      "films",
      { search: "dune" },
    ]);
  });

  it("says which library a page came from, so a page can name what it is empty of", async () => {
    const page = await aCache().fetchQuery(libraryQueries.items("films", { limit: 2 }));

    expect(page).toMatchObject({ libraryId: "films", items: [{ id: "arrival" }] });
    expect(fetchLibraryItems).toHaveBeenCalledWith("films", { limit: 2 });
  });

  it("asks nothing where no library has been chosen", () => {
    expect(libraryQueries.items(null).enabled).toBe(false);
    expect(libraryQueries.detail(null).enabled).toBe(false);
    expect(libraryQueries.shows(null).enabled).toBe(false);
    expect(libraryQueries.show("films", null).enabled).toBe(false);
    expect(libraryQueries.person(null).enabled).toBe(false);
    expect(libraryQueries.credits(null).enabled).toBe(false);
    expect(libraryQueries.across([]).enabled).toBe(false);
  });

  it("reads one item, one programme and one library of programmes", async () => {
    const cache = aCache();

    await expect(cache.fetchQuery(libraryQueries.detail("arrival"))).resolves.toEqual({
      id: "arrival",
    });

    await expect(cache.fetchQuery(libraryQueries.shows("films"))).resolves.toEqual([{ id: "ted" }]);
    await expect(cache.fetchQuery(libraryQueries.show("films", "ted"))).resolves.toEqual({
      id: "ted",
    });
  });

  it("reads what is like an item, once there is one and the server can say", async () => {
    expect(libraryQueries.likeThis(null, true).enabled).toBe(false);
    expect(libraryQueries.likeThis("arrival", false).enabled).toBe(false);

    await expect(aCache().fetchQuery(libraryQueries.likeThis("arrival", true))).resolves.toEqual([
      { id: "contact" },
    ]);
    expect(fetchLikeThis).toHaveBeenCalledWith("arrival");
  });

  it("reads what is picked for the profile, once the server can say", async () => {
    expect(libraryQueries.pickedForYou(12, false).enabled).toBe(false);

    await expect(aCache().fetchQuery(libraryQueries.pickedForYou(12, true))).resolves.toEqual([
      { id: "heat" },
    ]);
    expect(fetchPickedForYou).toHaveBeenCalledWith(12);
  });

  it("reads the films of the season, once the server can say and only in a season", async () => {
    expect(libraryQueries.seasonalFilms("christmas", 12, false).enabled).toBe(false);
    expect(libraryQueries.seasonalFilms(null, 12, true).enabled).toBe(false);

    await expect(
      aCache().fetchQuery(libraryQueries.seasonalFilms("christmas", 12, true)),
    ).resolves.toEqual([{ id: "elf" }]);
    expect(fetchSeasonalFilms).toHaveBeenCalledWith("christmas", 12);
  });

  it("reads what a library can be narrowed by", async () => {
    await expect(aCache().fetchQuery(libraryQueries.facets())).resolves.toEqual({ genres: [] });
  });

  it("reads somebody and what of theirs is here", async () => {
    const cache = aCache();

    await expect(cache.fetchQuery(libraryQueries.person(7))).resolves.toEqual({ id: 7 });
    await expect(cache.fetchQuery(libraryQueries.credits(7))).resolves.toEqual({ cast: [] });
  });

  it("asks every library the same question in one request, uncounted", async () => {
    const found = await aCache().fetchQuery(
      libraryQueries.across(["films", "shows"], { limit: 3 }),
    );

    expect(found).toEqual([{ id: "arrival" }]);
    expect(fetchItemsAcross).toHaveBeenCalledWith(["films", "shows"], { limit: 3 }, false);
    expect(fetchLibraryItems).not.toHaveBeenCalled();
  });

  it("asks for each show once in a search, so its episodes never fill the answer", async () => {
    fetchItemsAcross.mockResolvedValueOnce({
      items: [
        { id: "long", title: "Pilot", seriesTitle: "The Superb Show" },
        { id: "named", title: "Super", seriesTitle: null },
      ],
      total: 2,
    });

    const found = await aCache().fetchQuery(libraryQueries.across(["films"], { search: "super" }));

    expect(found.map((item) => item.id)).toEqual(["named", "long"]);
    expect(fetchItemsAcross).toHaveBeenCalledWith(
      ["films"],
      { search: "super", showsOnce: true },
      false,
    );
  });

  it("asks each library in turn where too many titles are named to fit in one address", async () => {
    const ids = Array.from({ length: 151 }, (_, at) => `title-${at.toString()}`);

    fetchLibraryItems.mockImplementation((libraryId: string) =>
      libraryId === "films"
        ? Promise.reject(new Error("gone"))
        : Promise.resolve({ items: [{ id: "arrival" }], total: 1 }),
    );

    await expect(
      aCache().fetchQuery(libraryQueries.across(["films", "shows"], { ids })),
    ).resolves.toEqual([{ id: "arrival" }]);
    expect(fetchLibraryItems).toHaveBeenCalledWith("shows", { ids });
    expect(fetchItemsAcross).not.toHaveBeenCalled();
  });

  it("asks every library at once and counts what matches, for a row that pages", async () => {
    fetchItemsAcross.mockResolvedValue({ items: [{ id: "arrival" }], total: 40 });

    await expect(
      aCache().fetchQuery(libraryQueries.acrossCounted(["shows", "films"], { genre: "Drama" })),
    ).resolves.toEqual({ items: [{ id: "arrival" }], total: 40 });
    expect(fetchItemsAcross).toHaveBeenCalledWith(["shows", "films"], { genre: "Drama" });
  });

  it("holds one counted answer however the libraries were ordered when asked", () => {
    expect(libraryQueries.acrossCounted(["b", "a"]).queryKey).toEqual(
      libraryQueries.acrossCounted(["a", "b"]).queryKey,
    );
  });

  it("holds one answer however the libraries were ordered when asked", () => {
    expect(libraryQueries.across(["b", "a"], { limit: 1 }).queryKey).toEqual(
      libraryQueries.across(["a", "b"], { limit: 1 }).queryKey,
    );
  });
});
