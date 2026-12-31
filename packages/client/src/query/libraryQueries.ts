import { infiniteQueryOptions, keepPreviousData, queryOptions } from "@tanstack/react-query";
import { fetchHomeShelves } from "@ValenceClient/library/fetchHomeShelves";
import {
  fetchLibraries,
  fetchItemsAcross,
  fetchLibraryItems,
  fetchMediaDetail,
} from "@ValenceClient/library/fetchLibrary";
import { fetchComingUp, fetchShows, fetchShow } from "@ValenceClient/library/fetchShows";
import { readEveryItem } from "@ValenceClient/library/readEveryItem";
import { rankBySearch } from "@ValenceClient/library/rankBySearch";
import { fetchFacets } from "@ValenceClient/library/fetchFacets";
import { fetchLeftOut } from "@ValenceClient/library/fetchLeftOut";
import { fetchPerson, fetchPersonCredits } from "@ValenceClient/library/fetchPerson";
import { findPeople } from "@ValenceClient/library/findPeople";
import { fetchLikeThis } from "@ValenceClient/library/fetchLikeThis";
import { fetchPickedForYou } from "@ValenceClient/library/fetchPickedForYou";
import { fetchSeasonalFilms } from "@ValenceClient/library/fetchSeasonalFilms";
import type { Season } from "@ValenceContracts/constants/SEASONS";
import type { ListItemsOptions } from "@ValenceClient/library/fetchLibrary";
import type { MediaSummary } from "@ValenceContracts/schemas/Library";
import { readEachLibrary } from "@ValenceClient/query/readEachLibrary";
import { MOST_IDS_IN_AN_ADDRESS } from "@ValenceClient/query/MOST_IDS_IN_AN_ADDRESS";

const FIRST_PAGE = 120;

const EVERYTHING_KEPT_MS = 10 * 60 * 1000;

const LIBRARY = ["library"] as const;

const SEASONAL_FILMS = [...LIBRARY, "seasonal-films"] as const;

/**
 * The libraries this server holds.
 *
 * @returns The query.
 */
const all = () =>
  queryOptions({
    queryKey: [...LIBRARY, "all"],
    queryFn: () => fetchLibraries(),
  });

/**
 * A page of one library, for whatever question is being asked of it.
 *
 * The options are the key, so two screens asking the same question share one answer and a screen
 * asking a different one does not overwrite it. Searching does not throw away the unsearched page,
 * which is what makes clearing a search instant.
 *
 * The answer carries the library it came from, because the last one stays on screen while the next
 * is being fetched, and a page reporting itself empty has to name the library it is empty of rather
 * than the library that has only just been asked for.
 *
 * @param libraryId - Which library, or null where none has been chosen yet.
 * @param options - What is being asked of it.
 * @returns The query.
 */
const items = (libraryId: string | null, options: ListItemsOptions = {}) =>
  queryOptions({
    queryKey: [...LIBRARY, "items", libraryId, options],
    queryFn: async () => ({ ...(await fetchLibraryItems(libraryId ?? "", options)), libraryId }),
    enabled: libraryId !== null,
    placeholderData: keepPreviousData,
  });

/**
 * Everything about one item, which is what a dialog and a hover card both want.
 *
 * @param mediaId - The item, or null where nothing is being looked at.
 * @returns The query.
 */
const detail = (mediaId: string | null) =>
  queryOptions({
    queryKey: [...LIBRARY, "detail", mediaId],
    queryFn: () => fetchMediaDetail(mediaId ?? ""),
    enabled: mediaId !== null,
  });

/**
 * The films and programmes in the libraries most like one.
 *
 * @param mediaId - The film, or any episode of the programme, or null where nothing is being looked at.
 * @param isWanted - Whether to ask, which waits on the server saying it can answer.
 * @returns The query.
 */
const likeThis = (mediaId: string | null, isWanted: boolean) =>
  queryOptions({
    queryKey: [...LIBRARY, "like-this", mediaId],
    queryFn: () => fetchLikeThis(mediaId ?? ""),
    enabled: mediaId !== null && isWanted,
  });

/**
 * The films and programmes the server reckons this profile is likeliest to enjoy.
 *
 * @param limit - How many to ask for.
 * @param isWanted - Whether to ask, which waits on the server saying it can answer.
 * @returns The query.
 */
const pickedForYou = (limit: number, isWanted: boolean) =>
  queryOptions({
    queryKey: [...LIBRARY, "picked-for-you", limit],
    queryFn: () => fetchPickedForYou(limit),
    enabled: isWanted,
  });

/**
 * The films in the libraries the server ties to a season, best rated first.
 *
 * @param season - Which season, or null outside every season.
 * @param limit - How many to ask for.
 * @param isWanted - Whether to ask, which waits on the server saying it can answer.
 * @returns The query.
 */
const seasonalFilms = (season: Season | null, limit: number, isWanted: boolean) =>
  queryOptions({
    queryKey: [...SEASONAL_FILMS, season, limit],
    queryFn: () => (season === null ? Promise.resolve([]) : fetchSeasonalFilms(season, limit)),
    enabled: season !== null && isWanted,
  });

/**
 * The programmes in a library, grouped from their episodes.
 *
 * @param libraryId - Which library, or null where none has been chosen yet.
 * @returns The query.
 */
const shows = (libraryId: string | null) =>
  queryOptions({
    queryKey: [...LIBRARY, "shows", libraryId],
    queryFn: () => fetchShows(libraryId ?? ""),
    enabled: libraryId !== null,
  });

/**
 * One programme, with its seasons.
 *
 * @param libraryId - Which library it is in.
 * @param showId - Which programme, or null where none is open.
 * @returns The query.
 */
const show = (libraryId: string | null, showId: string | null) =>
  queryOptions({
    queryKey: [...LIBRARY, "show", libraryId, showId],
    queryFn: () => fetchShow(libraryId ?? "", showId ?? ""),
    enabled: libraryId !== null && showId !== null,
  });

/**
 * The programmes with an episode still to air, soonest first. Kept for ten minutes, since what is
 * coming up changes by the day and the catalogue behind it is read only every few hours.
 *
 * @returns The query.
 */
const comingUp = () =>
  queryOptions({
    queryKey: [...LIBRARY, "coming-up"],
    queryFn: () => fetchComingUp(),
    staleTime: 10 * 60 * 1000,
  });

/**
 * What a library can be filtered by — its genres, its years, its ratings.
 *
 * @returns The query.
 */
const facets = () =>
  queryOptions({
    queryKey: [...LIBRARY, "facets"],
    queryFn: () => fetchFacets(),
  });

/**
 * Somebody in the cast or crew.
 *
 * @param personId - Who, or null where nobody is open.
 * @returns The query.
 */
const person = (personId: number | null) =>
  queryOptions({
    queryKey: [...LIBRARY, "person", personId],
    queryFn: () => fetchPerson(personId ?? 0),
    enabled: personId !== null,
  });

/**
 * The people in what the server holds whose names match a search.
 *
 * @param search - What was typed.
 * @returns The query.
 */
const people = (search: string) =>
  queryOptions({
    queryKey: [...LIBRARY, "people", search.trim()],
    queryFn: () => findPeople(search),
    enabled: search.trim() !== "",
  });

/**
 * What of theirs is here.
 *
 * @param personId - Who, or null where nobody is open.
 * @returns The query.
 */
const credits = (personId: number | null) =>
  queryOptions({
    queryKey: [...LIBRARY, "credits", personId],
    queryFn: () => fetchPersonCredits(personId ?? 0),
    enabled: personId !== null,
  });

/**
 * Reads what every library holds together, in one request ordered across them all and left
 * uncounted, so a rail costs the server one read rather than one for each library. A list of ids too
 * long for one address is still read a library at a time, a group of ids at a time.
 *
 * @param libraryIds - The libraries to ask.
 * @param options - What is being asked.
 * @returns What was found.
 */
const readAcross = async (
  libraryIds: readonly string[],
  options: ListItemsOptions,
): Promise<MediaSummary[]> =>
  options.ids !== undefined && options.ids.length > MOST_IDS_IN_AN_ADDRESS
    ? readEachLibrary(libraryIds, async (libraryId) =>
        fetchLibraryItems(libraryId, options).then((page) => page.items),
      )
    : fetchItemsAcross(libraryIds, options, false).then((page) => page.items);

/**
 * The same question asked of every library at once, which is what a page showing the whole server
 * rather than one folder of it wants — the films page, the newest page, and the hero.
 *
 * One answer rather than one per library, because these pages want a single answer: a grid that
 * renders when three of five libraries have replied is a grid that reorders itself while somebody
 * is reading it. The limit is of the whole answer, the best across every library rather than the
 * best of each. A search is ranked across every library at once, so the best answer leads wherever
 * it was found, and a show takes one place in it however many of its episodes match, so a long one
 * cannot push out everything else.
 *
 * @param libraryIds - The libraries to ask.
 * @param options - What is being asked of each.
 * @returns The query.
 */
const across = (libraryIds: readonly string[], options: ListItemsOptions = {}) => {
  const isSearching = options.search !== undefined && options.search.trim() !== "";

  return queryOptions({
    queryKey: [...LIBRARY, "across", [...libraryIds].sort(), options],
    queryFn: async () =>
      isSearching
        ? rankBySearch(
            await readAcross(libraryIds, { showsOnce: true, ...options }),
            options.search ?? "",
          )
        : readAcross(libraryIds, options),
    enabled: libraryIds.length > 0,
  });
};

/**
 * The same question asked of every library at once, answered with how many match in all as well as
 * the page asked for, for a row that needs to know how much more there is behind it.
 *
 * @param libraryIds - The libraries to ask.
 * @param options - What is being asked.
 * @returns The query.
 */
const acrossCounted = (libraryIds: readonly string[], options: ListItemsOptions = {}) =>
  queryOptions({
    queryKey: [...LIBRARY, "across", "counted", [...libraryIds].sort(), options],
    queryFn: async () => fetchItemsAcross(libraryIds, options),
    enabled: libraryIds.length > 0,
  });

/**
 * The first page of what matches a question in every library at once, for a page that lists a whole
 * library to draw while the rest is still coming, so its first cards and their pictures are asked
 * for at once rather than after every page of every library has arrived.
 *
 * @param libraryIds - The libraries to ask.
 * @param options - What is being asked of each, without a limit, which is this query's.
 * @returns The query.
 */
const beginningOfEverything = (
  libraryIds: readonly string[],
  options: Omit<ListItemsOptions, "limit" | "offset"> = {},
) =>
  queryOptions({
    queryKey: [...LIBRARY, "everything", "beginning", [...libraryIds].sort(), options],
    queryFn: async () => readAcross(libraryIds, { ...options, limit: FIRST_PAGE, offset: 0 }),
    enabled: libraryIds.length > 0,
  });

/**
 * Everything that matches a question in every library at once, however many that is, for the pages
 * that list a whole library rather than a taste of it.
 *
 * Asked of every library together for the same reason as `across`, so the whole list is in one
 * order rather than one library after another. A library of programmes can run to thousands of
 * episodes, so the list is kept for ten minutes rather than read again on every visit; a change to a
 * library throws it away at once, as it does every library list.
 *
 * @param libraryIds - The libraries to ask.
 * @param options - What is being asked of each, without a limit, since a limit is what this is for
 *   not having.
 * @returns The query.
 */
const everything = (
  libraryIds: readonly string[],
  options: Omit<ListItemsOptions, "limit" | "offset"> = {},
) =>
  queryOptions({
    queryKey: [...LIBRARY, "everything", [...libraryIds].sort(), options],
    queryFn: async () => readEveryItem(libraryIds, options),
    enabled: libraryIds.length > 0,
    staleTime: EVERYTHING_KEPT_MS,
  });

/**
 * The files and folders left out of a library's scans.
 *
 * @param libraryId - The library.
 * @returns The query.
 */
const leftOut = (libraryId: string) =>
  queryOptions({
    queryKey: [...LIBRARY, libraryId, "left-out"],
    queryFn: () => fetchLeftOut(libraryId),
  });

/**
 * The front page's endless shelves, a page at a time, each page carrying on from where the last
 * left off.
 *
 * @param libraryIds - The libraries to draw from.
 * @param leaning - The genres the viewer leans towards, most first.
 * @param count - How many shelves to read a page.
 * @returns The query.
 */
const homeShelves = (libraryIds: readonly string[], leaning: readonly string[], count: number) =>
  infiniteQueryOptions({
    queryKey: [...LIBRARY, "home-shelves", [...libraryIds].sort(), leaning, count],
    queryFn: ({ pageParam }) => fetchHomeShelves({ libraryIds, leaning, cursor: pageParam, count }),
    initialPageParam: "",
    getNextPageParam: (last) => last.cursor ?? undefined,
    enabled: libraryIds.length > 0,
    staleTime: Number.POSITIVE_INFINITY,
  });

const libraryQueries = {
  all,
  homeShelves,
  items,
  detail,
  likeThis,
  pickedForYou,
  seasonalFilms,
  shows,
  show,
  everything,
  beginningOfEverything,
  comingUp,
  facets,
  person,
  people,
  credits,
  across,
  acrossCounted,
  leftOut,
  key: LIBRARY,
  seasonalFilmsKey: SEASONAL_FILMS,
};

export { libraryQueries };
