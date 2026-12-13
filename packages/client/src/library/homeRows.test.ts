import { describe, expect, it } from 'vitest';
import { homeRows, ROW_LIMIT } from './homeRows';
import type { HomeRowsInput } from './homeRows';
import type { MediaSummary } from '@ValenceContracts/schemas/Library';

const media = (id: string, changes: Partial<MediaSummary> = {}): MediaSummary => ({
  id,
  libraryId: 'library-1',
  title: id,
  year: 2020,
  durationSeconds: 3600,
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

const episode = (id: string, season: number, number: number): MediaSummary =>
  media(id, {
    seriesId: 'series-1',
    seriesTitle: 'The Programme',
    seasonNumber: season,
    episodeNumber: number,
  });

const many = (prefix: string, count: number): MediaSummary[] =>
  Array.from({ length: count }, (_, at) => media(`${prefix}-${at.toString()}`));

const input = (changes: Partial<HomeRowsInput> = {}): HomeRowsInput => ({
  resuming: [],
  picked: [],
  recent: [],
  because: [],
  acclaimed: [],
  genres: [],
  decades: [],
  more: [],
  ...changes,
});

describe('homeRows', () => {
  it('lays the rows out in the order the page is browsed by', () => {
    const rows = homeRows(
      input({
        resuming: many('resume', 4),
        picked: many('picked', 4),
        recent: many('recent', 4),
        acclaimed: many('acclaimed', 4),
        genres: [
          { genre: 'Drama', items: many('drama', 4) },
          { genre: 'Comedy', items: many('comedy', 4) },
        ],
      }),
    );

    expect(rows.map((row) => row.title)).toEqual([
      'Continue watching',
      'Recently added',
      'Picked for you',
      'Critically acclaimed',
      'Drama',
      'Comedy',
    ]);
    expect(rows.map((row) => row.id)).toEqual([
      'resume',
      'recent',
      'picked',
      'acclaimed',
      'genre:Drama',
      'genre:Comedy',
    ]);
  });

  it('puts the films of the season after what is new and before what is picked for the profile', () => {
    const rows = homeRows(
      input({
        recent: many('recent', 4),
        picked: many('picked', 4),
        seasonal: { season: 'christmas', items: many('festive', 4) },
        because: [
          {
            watched: { title: 'A Film', mediaId: 'film', seriesId: null },
            items: many('like-film', 4),
          },
        ],
      }),
    );

    expect(rows.map((row) => [row.id, row.title])).toEqual([
      ['recent', 'Recently added'],
      ['seasonal:christmas', 'Christmas films'],
      ['picked', 'Picked for you'],
      ['because:film', 'Because you watched A Film'],
    ]);
  });

  it('leads the films of the season to the films page, and each category row to its own', () => {
    const rows = homeRows(
      input({
        seasonal: { season: 'christmas', items: many('festive', 4) },
        genres: [{ genre: 'Drama', items: many('drama', 4) }],
        decades: [{ decade: 1990, items: many('nineties', 4) }],
        recent: many('recent', 4),
      }),
    );

    expect(rows.map((row) => [row.id, row.opens])).toEqual([
      ['recent', undefined],
      ['seasonal:christmas', { section: 'films', filters: 'occasion:christmas' }],
      ['genre:Drama', { section: 'search', filters: 'genre:Drama' }],
      ['decade:1990', { section: 'search', filters: 'decade:1990' }],
    ]);
  });

  it('names a Halloween row for Halloween, and draws no seasonal row with too little in it', () => {
    expect(
      homeRows(input({ seasonal: { season: 'halloween', items: many('spooky', 4) } })).map(
        (row) => row.title,
      ),
    ).toEqual(['Halloween films']);
    expect(
      homeRows(input({ seasonal: { season: 'christmas', items: many('festive', 3) } })),
    ).toEqual([]);
  });

  it('puts the rows plugins add after what is well thought of and before the genres, even with one title', () => {
    const rows = homeRows(
      input({
        acclaimed: many('acclaimed', 4),
        genres: [{ genre: 'Drama', items: many('drama', 4) }],
        fromPlugins: [
          {
            id: 'plugin:trending:hot',
            title: 'Hot right now, from Trending',
            items: [media('hot')],
          },
          { id: 'plugin:trending:empty', title: 'Nothing, from Trending', items: [] },
        ],
      }),
    );

    expect(rows.map((row) => row.id)).toEqual(['acclaimed', 'plugin:trending:hot', 'genre:Drama']);
  });

  it('draws a row of what is like each title watched lately after what is new, named for it', () => {
    const rows = homeRows(
      input({
        recent: many('recent', 4),
        because: [
          {
            watched: { title: 'The Programme', mediaId: 'episode', seriesId: 'series-1' },
            items: many('like-programme', 4),
          },
          {
            watched: { title: 'A Film', mediaId: 'film', seriesId: null },
            items: many('like-film', 4),
          },
        ],
        acclaimed: many('acclaimed', 4),
      }),
    );

    expect(rows.map((row) => [row.id, row.title])).toEqual([
      ['recent', 'Recently added'],
      ['because:series-1', 'Because you watched The Programme'],
      ['because:film', 'Because you watched A Film'],
      ['acclaimed', 'Critically acclaimed'],
    ]);
  });

  it('draws no row of what is like a title with too little in it', () => {
    const rows = homeRows(
      input({
        because: [
          {
            watched: { title: 'A Film', mediaId: 'film', seriesId: null },
            items: many('like-film', 3),
          },
        ],
      }),
    );

    expect(rows).toEqual([]);
  });

  it('holds no row longer than its limit, however much there is', () => {
    const [recent] = homeRows(input({ recent: many('recent', 40) }));

    expect(recent?.items).toHaveLength(ROW_LIMIT);
  });

  it('leaves out a row too thin to be worth scrolling', () => {
    const rows = homeRows(
      input({
        picked: many('picked', 3),
        acclaimed: many('acclaimed', 3),
        genres: [{ genre: 'Drama', items: many('d', 3) }],
      }),
    );

    expect(rows).toEqual([]);
  });

  it('draws Recently added with even one thing in it, since every library has something new', () => {
    const rows = homeRows(input({ recent: [media('only')] }));

    expect(rows.map((row) => row.id)).toEqual(['recent']);
  });

  it('keeps a single thing to carry on with, since that one thing is the point', () => {
    const rows = homeRows(input({ resuming: [media('half-watched')] }));

    expect(rows.map((row) => row.id)).toEqual(['resume']);
  });

  it('stands a programme as one card, at the episode it begins with', () => {
    const [recent] = homeRows(
      input({
        recent: [episode('second', 1, 2), episode('first', 1, 1), ...many('film', 3)],
      }),
    );

    expect(recent?.items.map((item) => item.id)).toEqual(['first', 'film-0', 'film-1', 'film-2']);
  });

  it('keeps the episode somebody is part way through in Continue watching, its card standing for the programme', () => {
    const [resume] = homeRows(input({ resuming: [episode('three', 1, 3)] }));

    expect(resume?.items.map((item) => item.id)).toEqual(['three']);
    expect(resume?.standsForShows).toBe(true);
  });

  it('says a row of programmes stands each for the whole programme, so a card opens it', () => {
    const rows = homeRows(
      input({
        recent: [episode('first', 1, 1)],
        genres: [{ genre: 'Drama', items: [episode('drama', 2, 3), ...many('drama-film', 3)] }],
      }),
    );

    expect(rows.map((row) => [row.id, row.standsForShows])).toEqual([
      ['recent', true],
      ['genre:Drama', true],
    ]);
  });

  it('lets one film stand in more than one row', () => {
    const shared = media('shared');
    const rows = homeRows(
      input({
        recent: [shared, ...many('recent', 3)],
        acclaimed: [shared, ...many('acclaimed', 3)],
      }),
    );

    expect(rows.every((row) => row.items.some((item) => item.id === 'shared'))).toBe(true);
  });

  it('offers a film under one category only, the first that has it', () => {
    const both = media('avengers');
    const rows = homeRows(
      input({
        genres: [
          { genre: 'Action', items: [both, ...many('action', 4)] },
          { genre: 'Adventure', items: [both, ...many('adventure', 4)] },
        ],
      }),
    );

    expect(rows.map((row) => row.items.some((item) => item.id === 'avengers'))).toEqual([
      true,
      false,
    ]);
  });

  it('offers a programme under one category only, whichever of its episodes each was sent', () => {
    const rows = homeRows(
      input({
        genres: [
          { genre: 'Drama', items: [episode('pilot', 1, 1), ...many('drama', 4)] },
          { genre: 'Mystery', items: [episode('finale', 3, 8), ...many('mystery', 4)] },
        ],
      }),
    );

    expect(rows.map((row) => row.items.some((item) => item.seriesId === 'series-1'))).toEqual([
      true,
      false,
    ]);
  });

  it('still lets a film stand in a row at the top and in its category', () => {
    const both = media('avengers');
    const rows = homeRows(
      input({
        recent: [both],
        genres: [{ genre: 'Action', items: [both, ...many('action', 4)] }],
      }),
    );

    expect(rows.every((row) => row.items.some((item) => item.id === 'avengers'))).toBe(true);
  });

  it('drops a category its repeats leave too thin, and keeps its titles free for the next', () => {
    const shared = many('shared', 4);
    const rows = homeRows(
      input({
        genres: [
          { genre: 'Action', items: shared },
          { genre: 'Adventure', items: [...shared, media('only-adventure')] },
          { genre: 'Fantasy', items: [media('only-adventure'), ...many('fantasy', 3)] },
        ],
      }),
    );

    expect(rows.map((row) => row.id)).toEqual(['genre:Action', 'genre:Fantasy']);
    expect(rows[1]?.items.map((item) => item.id)).toContain('only-adventure');
  });

  it('carries the rule on through the decades and the rows after them', () => {
    const film = media('film');
    const rows = homeRows(
      input({
        genres: [{ genre: 'Drama', items: [film, ...many('drama', 3)] }],
        decades: [{ decade: 2020, items: [film, ...many('new', 4)] }],
        more: [{ id: 'more:0', title: 'Drama A–Z', items: [film, ...many('again', 4)] }],
      }),
    );

    expect(rows.filter((row) => row.items.some((item) => item.id === 'film'))).toHaveLength(1);
  });

  it('shows a thing once within a row', () => {
    const repeated = media('repeated');
    const [recent] = homeRows(input({ recent: [repeated, repeated, ...many('recent', 3)] }));

    expect(recent?.items.map((item) => item.id)).toEqual([
      'repeated',
      'recent-0',
      'recent-1',
      'recent-2',
    ]);
  });

  it('names a decade the way somebody says it rather than as the year it starts on', () => {
    const rows = homeRows(input({ decades: [{ decade: 2010, items: many('old', 4) }] }));

    expect(rows.map((row) => row.title)).toEqual(['From the 2010s']);
    expect(rows.map((row) => row.id)).toEqual(['decade:2010']);
  });

  it('puts the decades after the genres, since the genres are the closer answer', () => {
    const rows = homeRows(
      input({
        genres: [{ genre: 'Drama', items: many('drama', 4) }],
        decades: [{ decade: 2020, items: many('new', 4) }],
      }),
    );

    expect(rows.map((row) => row.id)).toEqual(['genre:Drama', 'decade:2020']);
  });

  it('draws the endless tail last, and calls each row what it was handed', () => {
    const rows = homeRows(
      input({
        genres: [{ genre: 'Drama', items: many('drama', 4) }],
        more: [{ id: 'more:0', title: 'New in Drama', items: many('again', 4) }],
      }),
    );

    expect(rows.map((row) => row.id)).toEqual(['genre:Drama', 'more:0']);
    expect(rows.at(-1)?.title).toBe('New in Drama');
  });

  it('leaves out a decade too thin to be worth a row, as it does everything else', () => {
    const rows = homeRows(input({ decades: [{ decade: 1990, items: many('old', 3) }] }));

    expect(rows).toEqual([]);
  });

  it('has no rows for a server with nothing to show', () => {
    expect(homeRows(input())).toEqual([]);
  });
});

describe('the rows that come round again', () => {
  const categories = input({
    genres: [
      { genre: 'Action', items: many('action', 5) },
      { genre: 'Comedy', items: many('comedy', 5) },
      { genre: 'Drama', items: many('drama', 5) },
    ],
  });

  it('draws the category rows again after them, as many as asked, each round holding every one', () => {
    const rows = homeRows({ ...categories, again: 7 });
    const firstTime = rows.slice(0, 3);
    const again = rows.slice(3);

    expect(again.map((row) => row.id)).toEqual([
      'again:1:0',
      'again:1:1',
      'again:1:2',
      'again:2:0',
      'again:2:1',
      'again:2:2',
      'again:3:0',
    ]);
    expect(new Set(again.slice(0, 3).map((row) => row.title))).toEqual(
      new Set(firstTime.map((row) => row.title)),
    );
    expect(new Set(again.slice(3, 6).map((row) => row.title))).toEqual(
      new Set(firstTime.map((row) => row.title)),
    );
  });

  it('draws them again in the same order each time it is asked', () => {
    expect(homeRows({ ...categories, again: 6 }).map((row) => row.title)).toEqual(
      homeRows({ ...categories, again: 6 }).map((row) => row.title),
    );
  });

  it('draws nothing again where there is no category row to come back to', () => {
    expect(homeRows(input({ recent: many('recent', 5), again: 4 })).map((row) => row.id)).toEqual([
      'recent',
    ]);
  });

  it('puts the shelves a server sends after the rest, named and as they are', () => {
    const rows = homeRows({
      resuming: [],
      picked: [],
      recent: [],
      because: [],
      acclaimed: [],
      genres: [],
      decades: [],
      more: [],
      shelves: [
        {
          id: 'again:1:0',
          kind: 'again',
          genre: 'Drama',
          order: null,
          decade: null,
          page: 0,
          items: [],
        },
      ],
    });

    expect(rows).toEqual([
      {
        id: 'again:1:0',
        title: 'Drama',
        items: [],
        standsForShows: true,
        opens: { section: 'search', filters: 'genre:Drama' },
        genre: 'Drama',
      },
    ]);
  });

  it('marks each row drawn from a genre with it, and no other row', () => {
    const rows = homeRows(
      input({
        recent: many('new', 6),
        genres: [{ genre: 'Animation', items: many('cartoon', 6) }],
        decades: [{ decade: 1990, items: many('nineties', 6) }],
      }),
    );

    expect(rows.map((rail) => [rail.id, rail.genre])).toEqual([
      ['recent', undefined],
      ['genre:Animation', 'Animation'],
      ['decade:1990', undefined],
    ]);
  });
});
