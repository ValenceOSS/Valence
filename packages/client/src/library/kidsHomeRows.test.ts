import { describe, expect, it } from 'vitest';
import { kidsHomeRows } from './kidsHomeRows';
import type { KidsHomeRowsInput } from './kidsHomeRows';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';
import { say } from '@ValenceI18n/say';

const media = (id: string, changes: Partial<MediaSummary> = {}): MediaSummary => ({
  id,
  libraryId: 'library-1',
  title: id,
  year: 2020,
  durationSeconds: 1200,
  width: 1920,
  height: 1080,
  videoCodec: 'h264',
  videoRange: 'SDR',
  addedAt: '2026-01-01T00:00:00.000Z',
  hasPoster: false,
  hasBackdrop: false,
  hasLogo: false,
  seriesId: null,
  ...changes,
});

const episode = (show: string, season: number, number: number): MediaSummary =>
  media(`${show}-${season.toString()}-${number.toString()}`, {
    seriesId: show,
    seriesTitle: show,
    seasonNumber: season,
    episodeNumber: number,
  });

const many = (prefix: string, count: number): MediaSummary[] =>
  Array.from({ length: count }, (_, at) => media(`${prefix}-${at.toString()}`));

const input = (changes: Partial<KidsHomeRowsInput> = {}): KidsHomeRowsInput => ({
  resuming: [],
  favourites: [],
  collections: [],
  ...changes,
});

describe('kidsHomeRows', () => {
  it('lays the rows out as a kids’ page is browsed: carrying on, favourites, collections, shows, films', () => {
    const rows = kidsHomeRows(
      input({
        resuming: many('resume', 2),
        favourites: [
          {
            showId: 'bluey',
            title: 'Bluey',
            episodes: [1, 2, 3, 4].map((at) => episode('bluey', 1, at)),
            lastWatchedId: 'bluey-1-2',
          },
        ],
        collections: [{ id: 'c1', name: 'Dinosaurs', items: many('dino', 4) }],
        shows: [1, 2, 3, 4].map((at) => episode(`show${at.toString()}`, 1, 1)),
        films: many('film', 4),
      }),
    );

    expect(rows.map((rail) => rail.id)).toEqual([
      'resume',
      'show:bluey',
      'collection:c1',
      'kids-shows',
      'kids-films',
    ]);
    expect(rows.map((rail) => rail.title)).toEqual([
      say('common.continueWatching'),
      'Bluey',
      'Dinosaurs',
      say('common.shows'),
      say('common.films'),
    ]);
  });

  it('leads with the programmes they watch most, drawn round, before anything else', () => {
    const loved = [episode('garden', 1, 2), episode('trucks', 1, 1)];
    const [first, second] = kidsHomeRows(input({ yourShows: loved, resuming: many('resume', 2) }));

    expect(first).toMatchObject({
      id: 'your-shows',
      title: say('common.yourShows'),
      items: loved,
      standsForShows: true,
      isRound: true,
    });
    expect(second?.id).toBe('resume');
  });

  it('draws no row of their programmes before they have watched any', () => {
    expect(kidsHomeRows(input({ resuming: many('resume', 2) })).map((rail) => rail.id)).toEqual([
      'resume',
    ]);
  });

  it('draws carrying on with even one thing in it, each programme as one card', () => {
    const [resuming] = kidsHomeRows(input({ resuming: [episode('bluey', 1, 3)] }));

    expect(resuming?.items).toHaveLength(1);
    expect(resuming?.standsForShows).toBe(true);
  });

  it('draws nothing for a page with nothing on it', () => {
    expect(kidsHomeRows(input())).toEqual([]);
  });

  it('draws a favourite programme as its episodes, opening the programme from its title', () => {
    const episodes = [3, 1, 2, 4].map((at) => episode('bluey', 1, at));
    const [rail] = kidsHomeRows(
      input({
        favourites: [{ showId: 'bluey', title: 'Bluey', episodes, lastWatchedId: 'bluey-1-1' }],
      }),
    );

    expect(rail?.items.map((one) => one.id)).toEqual([
      'bluey-1-1',
      'bluey-1-2',
      'bluey-1-3',
      'bluey-1-4',
    ]);
    expect(rail?.standsForShows).toBe(false);
    expect(rail?.showOf?.id).toBe('bluey-1-1');
  });

  it('starts a favourite programme at the season they are on, coming round to the earlier ones', () => {
    const episodes = [
      ...[1, 2].map((at) => episode('bluey', 1, at)),
      ...[1, 2].map((at) => episode('bluey', 2, at)),
      ...[1, 2].map((at) => episode('bluey', 3, at)),
    ];
    const [rail] = kidsHomeRows(
      input({
        favourites: [{ showId: 'bluey', title: 'Bluey', episodes, lastWatchedId: 'bluey-2-2' }],
      }),
    );

    expect(rail?.items.map((one) => one.id)).toEqual([
      'bluey-2-1',
      'bluey-2-2',
      'bluey-3-1',
      'bluey-3-2',
      'bluey-1-1',
      'bluey-1-2',
    ]);
  });

  it('starts at the beginning where the episode watched last is not among them', () => {
    const episodes = [1, 2, 3, 4].map((at) => episode('bluey', 1, at));
    const [rail] = kidsHomeRows(
      input({
        favourites: [{ showId: 'bluey', title: 'Bluey', episodes, lastWatchedId: 'elsewhere' }],
      }),
    );

    expect(rail?.items[0]?.id).toBe('bluey-1-1');
  });

  it('holds no more episodes than a row holds', () => {
    const episodes = Array.from({ length: 30 }, (_, at) => episode('bluey', 1, at + 1));
    const [rail] = kidsHomeRows(
      input({
        favourites: [{ showId: 'bluey', title: 'Bluey', episodes, lastWatchedId: 'bluey-1-1' }],
      }),
    );

    expect(rail?.items).toHaveLength(20);
  });

  it('leaves out a favourite programme with too few episodes for a row', () => {
    const episodes = [1, 2, 3].map((at) => episode('bluey', 1, at));

    expect(
      kidsHomeRows(
        input({
          favourites: [{ showId: 'bluey', title: 'Bluey', episodes, lastWatchedId: 'bluey-1-1' }],
        }),
      ),
    ).toEqual([]);
  });

  it('stands a programme in a collection as one card, and leaves out a collection too small', () => {
    const rows = kidsHomeRows(
      input({
        collections: [
          {
            id: 'c1',
            name: 'Dogs',
            items: [...many('dog', 3), episode('bluey', 1, 1), episode('bluey', 1, 2)],
          },
          { id: 'c2', name: 'Cats', items: many('cat', 3) },
        ],
      }),
    );

    expect(rows.map((rail) => rail.id)).toEqual(['collection:c1']);
    expect(rows[0]?.items).toHaveLength(4);
    expect(rows[0]?.standsForShows).toBe(true);
  });

  it('stands each programme among the best shows as one card', () => {
    const [rail] = kidsHomeRows(
      input({
        shows: [
          episode('bluey', 1, 1),
          episode('bluey', 1, 2),
          ...[1, 2, 3, 4].map((at) => episode(`show${at.toString()}`, 1, 1)),
        ],
      }),
    );

    expect(rail?.id).toBe('kids-shows');
    expect(rail?.items).toHaveLength(5);
    expect(rail?.standsForShows).toBe(true);
  });

  it('leaves out a row of shows or films too small to be worth one', () => {
    expect(
      kidsHomeRows(
        input({
          shows: [1, 2, 3].map((at) => episode(`show${at.toString()}`, 1, 1)),
          films: many('film', 3),
        }),
      ),
    ).toEqual([]);
  });

  it('holds no more of the best films than a row holds, each once', () => {
    const best = many('film', 25);
    const [rail] = kidsHomeRows(input({ films: [...best, ...best] }));

    expect(rail?.id).toBe('kids-films');
    expect(rail?.items).toHaveLength(20);
  });

  it('marks no row as drawn from a genre somebody could keep off the page', () => {
    const rows = kidsHomeRows(input({ shows: many('show', 4), films: many('film', 4) }));

    expect(rows.every((rail) => rail.genre === undefined)).toBe(true);
  });
});
