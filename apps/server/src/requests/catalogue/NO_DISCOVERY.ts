import type { Discovery } from "@ValenceServer/requests/catalogue/Discovery";

const NOTHING_FOUND = () => Promise.resolve(new Map<string, string>());

const NO_DISCOVERY: Discovery = {
  browse: () => Promise.resolve({ matches: [], hasMore: false }),
  search: () => Promise.resolve({ matches: [], hasMore: false }),
  studios: () => Promise.resolve([]),
  genres: () => Promise.resolve([]),
  personWork: () => Promise.resolve({ titles: [], timeline: [] }),
  similarTitles: () => Promise.resolve([]),
  bookShelves: () => Promise.resolve([]),
  searchBooks: () => Promise.resolve([]),
  searchAudiobooks: () => Promise.resolve([]),
  aboutBook: () => Promise.resolve(null),
  describeBook: () => Promise.resolve(null),
  charts: () => Promise.resolve({ albums: [], artists: [] }),
  musicReleases: () => Promise.resolve([]),
  describeTitle: () => Promise.resolve(null),
  describeMusic: () => Promise.resolve(null),
  describeAppleAlbum: () => Promise.resolve(null),
  describeDeezerAlbum: () => Promise.resolve(null),
  findOnMusicBrainz: () => Promise.resolve(null),
  findAppleOnMusicBrainz: () => Promise.resolve(null),
  lookup: {
    films: NOTHING_FOUND,
    series: NOTHING_FOUND,
    episodesHeld: () => Promise.resolve(new Map()),
    seriesFiles: () => Promise.resolve([]),
    matchedSeasons: () => Promise.resolve(new Map()),
    heldTitles: () => Promise.resolve([]),
    titleFiles: () => Promise.resolve({ folder: null, files: [] }),
    artists: NOTHING_FOUND,
    albums: NOTHING_FOUND,
    albumQualities: () => Promise.resolve(new Map()),
    songs: () => Promise.resolve(new Map()),
    seriesNarrators: () => Promise.resolve([]),
    artistsNamed: NOTHING_FOUND,
    albumsNamed: NOTHING_FOUND,
    booksNamed: NOTHING_FOUND,
    booksAt: NOTHING_FOUND,
    elsewhere: () => Promise.resolve(new Map()),
    filmIn: () => Promise.resolve(null),
  },
};

export { NO_DISCOVERY };
