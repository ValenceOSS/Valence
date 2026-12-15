import { describe, expect, it } from 'vitest';
import { seriesIn } from '@ValenceClient/books/seriesIn';
import { aBookInSeries as aBook } from '@ValenceClient/testing/aBookInSeries';

describe('seriesIn', () => {
  it('finds every series, a series of one included, in the order their first books come', () => {
    const found = seriesIn([
      aBook('Dune', { name: 'Dune', position: 1 }),
      aBook('Alice'),
      aBook('Golden Son', { name: 'Red Rising', position: 2 }),
      aBook('Red Rising', { name: ' red rising', position: 1 }),
    ]);

    expect(found.map((series) => series.name)).toEqual(['Dune', 'Red Rising']);
    expect(found[1]?.books.map((book) => book.title)).toEqual(['Red Rising', 'Golden Son']);
  });

  it('finds nothing among books in no series', () => {
    expect(seriesIn([aBook('Alice'), aBook('Emma', { name: '  ', position: 1 })])).toEqual([]);
  });
});
