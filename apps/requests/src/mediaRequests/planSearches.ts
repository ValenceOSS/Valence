import { BOOK_CATEGORIES } from '@ValenceCore/releases/BOOK_CATEGORIES';
import { queryTitleOf } from '@ValenceRequests/mediaRequests/queryTitleOf';
import { searchTitleOf } from '@ValenceRequests/mediaRequests/searchTitleOf';
import { planAnimeSearches } from '@ValenceRequests/mediaRequests/planAnimeSearches';
import { MUSIC_SOURCES_DEFAULTS } from '@ValenceContracts/schemas/MusicSources';
import type { ReleaseProtocol, ReleaseSearch } from '@ValenceContracts/schemas/Indexer';
import type { MusicSourceOrder, MusicSources } from '@ValenceContracts/schemas/MusicSources';
import type { MediaRequestRecord } from '@ValenceRequests/mediaRequests/MediaRequestRecord';
import type { RequestItemRecord } from '@ValenceRequests/mediaRequests/RequestItemRecord';

type PlannedSearch = {
  search: ReleaseSearch;
  itemIds: string[];
  queries?: string[];
  fallback?: PlannedSearch[];
};

/**
 * Searches made one kind of source after another, in the order given, each next one searched only
 * where those before it found nothing worth fetching.
 *
 * @param order - The kinds of source, first searched first.
 * @param searchesOf - What to ask one kind of source.
 * @param itemIds - What the searches are for.
 * @returns The first kind's searches, the rest falling back in turn; nothing where there are none.
 */
const inOrder = (
  order: MusicSourceOrder,
  searchesOf: (protocol: ReleaseProtocol) => ReleaseSearch[],
  itemIds: string[],
): PlannedSearch[] => {
  const [first, ...rest] = order.flatMap((kind) =>
    searchesOf(kind).map((search) => ({ search: { ...search, protocols: [kind] }, itemIds })),
  );

  return first === undefined ? [] : [rest.length === 0 ? first : { ...first, fallback: rest }];
};

type Plannable = Pick<
  RequestItemRecord,
  'id' | 'season' | 'episode' | 'format' | 'airDate' | 'title'
>;

/**
 * What to ask the indexers for a request's films or episodes that are wanted, by a title safe to
 * search with and the catalogue ids it has, which an indexer that takes them is asked by first: a
 * film by its title, its year and ids; a book once for each format, an ebook among the indexers' books and
 * an audiobook among their audiobooks; a season that has finished airing, with more
 * than one episode of it wanted, as a whole, since a season is usually released as one; and any
 * other episode on its own, the one episode wanted of a season that has finished airing falling
 * back on the whole season where it is not found alone, since a pack may be all there is of it. An
 * album is searched among the indexers' music, by its artist and title — everywhere at once, or one
 * kind of source after another where the administrator has put them in an order.
 *
 * A song is searched one kind of source after another, in the order the administrator set for
 * songs: on Soulseek by its artist, its album and its own title, so a file of the song alone is
 * found; and on torrents and usenet for its own single first, by its artist and title, and then for
 * the album it is on, of which only the song is kept.
 *
 * Where what is wanted spans more than one season, the whole run is asked for first, without a
 * season named — which is what a `tvsearch` with no season returns, and what every pack of several
 * seasons or of the complete run is found by. It goes first so that a pack answering for the lot
 * is weighed before the seasons are asked for one at a time; whether one is worth taking is for
 * the judge to say, not the search.
 *
 * Anime is asked for by every name it goes by and in both ways it is numbered, a finished cour as a
 * batch first; see `planAnimeSearches`.
 *
 * @param request - What was asked for.
 * @param items - All its films or episodes, so a season is only searched whole once all of it aired.
 * @param wanted - The ones to search for.
 * @param today - Today, as a calendar date.
 * @param sources - The order the kinds of source are searched in for music.
 * @returns The searches, each with what it is for.
 */
const planSearches = (
  request: Pick<
    MediaRequestRecord,
    'kind' | 'title' | 'tmdbId' | 'tvdbId' | 'imdbId' | 'artistName' | 'anime'
  > &
    Partial<Pick<MediaRequestRecord, 'aliases' | 'year' | 'song'>>,
  items: readonly Plannable[],
  wanted: readonly Plannable[],
  today: string,
  sources: MusicSources = MUSIC_SOURCES_DEFAULTS,
): PlannedSearch[] => {
  if (wanted.length === 0) {
    return [];
  }

  const anime = request.anime ?? null;

  if (request.kind === 'series' && anime !== null) {
    return planAnimeSearches(
      { ...request, aliases: request.aliases ?? [] },
      anime,
      items,
      wanted,
      today,
    );
  }

  const query = queryTitleOf(request.title);
  const ids = {
    ...(request.tmdbId === null ? {} : { tmdbId: request.tmdbId }),
    ...(request.imdbId === null ? {} : { imdbId: request.imdbId }),
    ...(request.kind === 'series' && request.tvdbId !== null ? { tvdbId: request.tvdbId } : {}),
  };

  if (request.kind === 'film') {
    return [
      {
        search: {
          query: searchTitleOf({ ...request, year: request.year ?? null }),
          mode: 'movie',
          ...ids,
        },
        itemIds: wanted.map((item) => item.id),
      },
    ];
  }

  if (request.kind === 'book') {
    return wanted.map((item) => ({
      search:
        item.format === 'audiobook'
          ? { query, mode: 'search', categories: [...BOOK_CATEGORIES.audiobook] }
          : { query, mode: 'book', categories: [...BOOK_CATEGORIES.ebook] },
      itemIds: [item.id],
    }));
  }

  if (request.kind === 'song') {
    const artist = queryTitleOf(request.artistName ?? request.title);
    const track = queryTitleOf(request.title);
    const album = queryTitleOf(request.song?.album ?? request.title);

    return inOrder(
      sources.songs,
      (protocol): ReleaseSearch[] =>
        protocol === 'soulseek'
          ? [{ query: `${artist} ${track}`, mode: 'music', artist, album, track }]
          : [
              { query: `${artist} ${track}`, mode: 'music', artist, album: track },
              ...(album === track
                ? []
                : [{ query: `${artist} ${album}`, mode: 'music' as const, artist, album }]),
            ],
      wanted.map((item) => item.id),
    );
  }

  if (request.kind === 'artist' || request.kind === 'album') {
    const artist = queryTitleOf(request.artistName ?? request.title);

    return wanted.flatMap((item): PlannedSearch[] => {
      const album = queryTitleOf(item.title);
      const search: ReleaseSearch = { query: `${artist} ${album}`, mode: 'music', artist, album };

      return sources.albums === null
        ? [{ search, itemIds: [item.id] }]
        : inOrder(sources.albums, () => [search], [item.id]);
    });
  }

  const seasons = [
    ...new Set(wanted.flatMap((item) => (item.season === null ? [] : [item.season]))),
  ];

  const wholeRun: PlannedSearch[] =
    seasons.length > 1
      ? [{ search: { query, mode: 'tv', ...ids }, itemIds: wanted.map((item) => item.id) }]
      : [];

  const bySeason = seasons
    .toSorted((left, right) => left - right)
    .flatMap((season): PlannedSearch[] => {
      const inSeason = wanted.filter((item) => item.season === season);
      const hasAired = items
        .filter((item) => item.season === season)
        .every((item) => item.airDate !== null && item.airDate <= today);

      if (hasAired && inSeason.length > 1) {
        return [
          {
            search: { query, mode: 'tv', season, ...ids },
            itemIds: inSeason.map((item) => item.id),
          },
        ];
      }

      return inSeason.flatMap((item): PlannedSearch[] =>
        item.episode === null
          ? []
          : [
              {
                search: { query, mode: 'tv', season, episode: item.episode, ...ids },
                itemIds: [item.id],
                ...(hasAired
                  ? {
                      fallback: [
                        { search: { query, mode: 'tv', season, ...ids }, itemIds: [item.id] },
                      ],
                    }
                  : {}),
              },
            ],
      );
    });

  return [...wholeRun, ...bySeason];
};

export type { PlannedSearch };

export { planSearches };
