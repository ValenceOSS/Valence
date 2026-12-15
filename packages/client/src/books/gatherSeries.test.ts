import { describe, expect, it } from 'vitest';
import { gatherSeries } from '@ValenceClient/books/gatherSeries';
import { aBookInSeries as aBook } from '@ValenceClient/testing/aBookInSeries';

describe('gatherSeries', () => {
  it('gathers a series into one place on the shelf, where its first book was', () => {
    const shelf = gatherSeries([
      aBook('Alice'),
      aBook('Golden Son', { name: 'Red Rising', position: 2 }),
      aBook('Pride and Prejudice'),
      aBook('Red Rising', { name: 'red rising ', position: 1 }),
    ]);

    expect(shelf.map((one) => (one.kind === 'book' ? one.book.title : one.series.name))).toEqual([
      'Alice',
      'Red Rising',
      'Pride and Prejudice',
    ]);
    expect(
      shelf[1]?.kind === 'series' ? shelf[1].series.books.map((book) => book.title) : [],
    ).toEqual(['Red Rising', 'Golden Son']);
  });

  it('leaves a series of one as the book', () => {
    expect(gatherSeries([aBook('Dune', { name: 'Dune', position: 1 })])[0]?.kind).toBe('book');
  });
});
