import { describe, expect, it } from 'vitest';
import { seriesAuthors } from '@ValenceClient/books/seriesAuthors';
import { aBookInSeries as aBook } from '@ValenceClient/testing/aBookInSeries';

describe('seriesAuthors', () => {
  it('names each author once, in the order the books name them', () => {
    expect(
      seriesAuthors({
        books: [
          aBook('One', null, null, ['Ann', 'Bo']),
          aBook('Two', null, null, null),
          aBook('Three', null, null, ['Bo', 'Cy']),
        ],
      }),
    ).toEqual(['Ann', 'Bo', 'Cy']);
  });
});
