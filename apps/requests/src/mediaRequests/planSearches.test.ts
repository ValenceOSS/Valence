import { describe, expect, it } from "vitest";
import { planSearches } from "@ValenceRequests/mediaRequests/planSearches";

const IDS = { tmdbId: 95396, tvdbId: 371980, imdbId: "tt11280740" };

const SEVERANCE = {
  kind: "series" as const,
  title: "Severance",
  artistName: null,
  ...IDS,
};

/**
 * An episode that aired on the day given.
 */
const anEpisode = (season: number, episode: number, airDate: string | null = "2022-02-18") => ({
  id: `${season.toString()}x${episode.toString()}`,
  season,
  episode,
  airDate,
  title: "",
});

describe("planSearches", () => {
  it("asks for a film by its title and the year it came out, where the year is known", () => {
    const film = { id: "film", season: null, episode: null, airDate: null, title: "Star Trek" };

    expect(
      planSearches(
        {
          kind: "film",
          title: "Star Trek",
          year: 2009,
          tmdbId: 13475,
          tvdbId: null,
          imdbId: "tt0796366",
          artistName: null,
        },
        [film],
        [film],
        "2026-09-19",
      ),
    ).toEqual([
      {
        search: { query: "Star Trek 2009", mode: "movie", tmdbId: 13475, imdbId: "tt0796366" },
        itemIds: ["film"],
      },
    ]);
  });

  it("asks for a film by its title and catalogue ids", () => {
    const film = { id: "film", season: null, episode: null, airDate: null, title: "Dune" };

    expect(
      planSearches(
        {
          kind: "film",
          title: "Dune",
          tmdbId: 438631,
          tvdbId: null,
          imdbId: "tt1160419",
          artistName: null,
        },
        [film],
        [film],
        "2026-09-19",
      ),
    ).toEqual([
      {
        search: { query: "Dune", mode: "movie", tmdbId: 438631, imdbId: "tt1160419" },
        itemIds: ["film"],
      },
    ]);
  });

  it("asks for each album among music, by its artist and title", () => {
    const album = (id: string, title: string) => ({
      id,
      season: null,
      episode: null,
      airDate: "1973-03-01",
      title,
    });
    const albums = [album("moon", "The Dark Side of the Moon"), album("wall", "The Wall")];

    expect(
      planSearches(
        {
          kind: "artist",
          title: "Pink Floyd",
          tmdbId: null,
          tvdbId: null,
          imdbId: null,
          artistName: "Pink Floyd",
        },
        albums,
        albums,
        "2026-09-19",
      ),
    ).toEqual([
      {
        search: {
          query: "Pink Floyd The Dark Side of the Moon",
          mode: "music",
          artist: "Pink Floyd",
          album: "The Dark Side of the Moon",
        },
        itemIds: ["moon"],
      },
      {
        search: {
          query: "Pink Floyd The Wall",
          mode: "music",
          artist: "Pink Floyd",
          album: "The Wall",
        },
        itemIds: ["wall"],
      },
    ]);
  });

  it("asks for an album one kind of source after another, once they are put in an order", () => {
    const moon = {
      id: "moon",
      season: null,
      episode: null,
      airDate: "1973-03-01",
      title: "The Dark Side of the Moon",
    };
    const search = {
      query: "Pink Floyd The Dark Side of the Moon",
      mode: "music",
      artist: "Pink Floyd",
      album: "The Dark Side of the Moon",
    };

    expect(
      planSearches(
        {
          kind: "album",
          title: "The Dark Side of the Moon",
          tmdbId: null,
          tvdbId: null,
          imdbId: null,
          artistName: "Pink Floyd",
        },
        [moon],
        [moon],
        "2026-09-19",
        { songs: ["soulseek", "torrent", "usenet"], albums: ["usenet", "torrent", "soulseek"] },
      ),
    ).toEqual([
      {
        search: { ...search, protocols: ["usenet"] },
        itemIds: ["moon"],
        fallback: [
          { search: { ...search, protocols: ["torrent"] }, itemIds: ["moon"] },
          { search: { ...search, protocols: ["soulseek"] }, itemIds: ["moon"] },
        ],
      },
    ]);
  });

  it("asks for a song on Soulseek, then for its single and its album on torrents and usenet", () => {
    const joga = { id: "joga", season: null, episode: null, airDate: "1997-09-22", title: "Jóga" };
    const plans = planSearches(
      {
        kind: "song",
        title: "Jóga",
        tmdbId: null,
        tvdbId: null,
        imdbId: null,
        artistName: "Björk",
        song: {
          recordingId: "1c3b8e0f-5a5d-4c1e-9d6a-2b7f0e3a4c51",
          albumMusicBrainzId: "8f2b9b4e-2c1a-4a4d-9f0e-1b2c3d4e5f60",
          album: "Homogenic",
          place: 2,
          disc: null,
        },
      },
      [joga],
      [joga],
      "2026-09-19",
    );

    expect(plans).toEqual([
      {
        search: {
          query: "Björk Jóga",
          mode: "music",
          artist: "Björk",
          album: "Homogenic",
          track: "Jóga",
          protocols: ["soulseek"],
        },
        itemIds: ["joga"],
        fallback: [
          {
            search: {
              query: "Björk Jóga",
              mode: "music",
              artist: "Björk",
              album: "Jóga",
              protocols: ["torrent"],
            },
            itemIds: ["joga"],
          },
          {
            search: {
              query: "Björk Homogenic",
              mode: "music",
              artist: "Björk",
              album: "Homogenic",
              protocols: ["torrent"],
            },
            itemIds: ["joga"],
          },
          {
            search: {
              query: "Björk Jóga",
              mode: "music",
              artist: "Björk",
              album: "Jóga",
              protocols: ["usenet"],
            },
            itemIds: ["joga"],
          },
          {
            search: {
              query: "Björk Homogenic",
              mode: "music",
              artist: "Björk",
              album: "Homogenic",
              protocols: ["usenet"],
            },
            itemIds: ["joga"],
          },
        ],
      },
    ]);
  });

  it("asks for a season that has aired as a whole", () => {
    const items = [anEpisode(1, 1), anEpisode(1, 2)];

    expect(planSearches(SEVERANCE, items, items, "2026-09-19")).toEqual([
      { search: { query: "Severance", mode: "tv", season: 1, ...IDS }, itemIds: ["1x1", "1x2"] },
    ]);
  });

  it("asks for each episode of a season still airing, or the one episode wanted", () => {
    const second = anEpisode(1, 2);
    const premiere = anEpisode(2, 1, "2025-01-17");
    const next = anEpisode(2, 2, "2025-01-24");
    const items = [anEpisode(1, 1), second, premiere, next, anEpisode(2, 3, "2026-12-01")];

    expect(
      planSearches(SEVERANCE, items, [second, premiere, next], "2026-09-19").map(
        (planned) => planned.search,
      ),
    ).toEqual([
      { query: "Severance", mode: "tv", ...IDS },
      { query: "Severance", mode: "tv", season: 1, episode: 2, ...IDS },
      { query: "Severance", mode: "tv", season: 2, episode: 1, ...IDS },
      { query: "Severance", mode: "tv", season: 2, episode: 2, ...IDS },
    ]);
  });

  it("falls back on the whole season for the one episode wanted, once the season has aired", () => {
    const second = anEpisode(1, 2);
    const next = anEpisode(2, 2, "2025-01-24");
    const items = [anEpisode(1, 1), second, anEpisode(2, 1, "2025-01-17"), next];
    const airing = [...items, anEpisode(2, 3, "2026-12-01")];

    expect(planSearches(SEVERANCE, items, [second], "2026-09-19")).toEqual([
      {
        search: { query: "Severance", mode: "tv", season: 1, episode: 2, ...IDS },
        itemIds: ["1x2"],
        fallback: [
          { search: { query: "Severance", mode: "tv", season: 1, ...IDS }, itemIds: ["1x2"] },
        ],
      },
    ]);
    expect(planSearches(SEVERANCE, airing, [next], "2026-09-19")).toEqual([
      {
        search: { query: "Severance", mode: "tv", season: 2, episode: 2, ...IDS },
        itemIds: ["2x2"],
      },
    ]);
  });

  it("asks for the whole run first where what is wanted spans more than one season", () => {
    const first = anEpisode(1, 1);
    const second = anEpisode(2, 1, "2025-01-17");
    const planned = planSearches(SEVERANCE, [first, second], [first, second], "2026-09-19");

    expect(planned[0]?.search).toEqual({ query: "Severance", mode: "tv", ...IDS });
    expect(planned[0]?.itemIds).toEqual([first.id, second.id]);
  });

  it("asks for no whole run where only one season is wanted", () => {
    const first = anEpisode(1, 1);
    const second = anEpisode(1, 2);

    expect(
      planSearches(SEVERANCE, [first, second], [first, second], "2026-09-19").map(
        (planned) => planned.search,
      ),
    ).toEqual([{ query: "Severance", mode: "tv", season: 1, ...IDS }]);
  });

  it("searches by a title that no indexer reads as leaving words out", () => {
    const request = { ...SEVERANCE, title: "Re:ZERO -Starting Life in Another World-" };
    const episode = anEpisode(1, 1);

    expect(planSearches(request, [episode], [episode], "2026-09-19")[0]?.search.query).toBe(
      "Re:ZERO Starting Life in Another World",
    );
  });

  it("asks nothing where nothing is wanted", () => {
    expect(planSearches(SEVERANCE, [anEpisode(1, 1)], [], "2026-09-19")).toEqual([]);
  });

  it("asks for a book once for each format, among the indexers’ books or audiobooks", () => {
    const ebook = {
      id: "e",
      season: null,
      episode: null,
      format: "ebook" as const,
      airDate: null,
      title: "A Book",
    };
    const audiobook = { ...ebook, id: "a", format: "audiobook" as const };

    expect(
      planSearches(
        {
          kind: "book",
          title: "A Book",
          tmdbId: null,
          tvdbId: null,
          imdbId: null,
          artistName: "Someone",
        },
        [ebook, audiobook],
        [ebook, audiobook],
        "2026-10-09",
      ),
    ).toEqual([
      { search: { query: "A Book", mode: "book", categories: [7000, 7020] }, itemIds: ["e"] },
      { search: { query: "A Book", mode: "search", categories: [3030] }, itemIds: ["a"] },
    ]);
  });
});
