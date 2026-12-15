import { describe, expect, it } from 'vitest';
import { spokenWithPlace } from '@ValenceClient/books/spokenWithPlace';
import { aBookInSeries } from '@ValenceClient/testing/aBookInSeries';

describe('spokenWithPlace', () => {
  it('adds the series and the book’s place in it', () => {
    expect(
      spokenWithPlace(
        'Golden Son',
        aBookInSeries('Golden Son', { name: 'Red Rising', position: 2 }),
      ),
    ).toBe('Golden Son, Red Rising, book 2');
  });

  it('says only what it was given for a book with no known place', () => {
    expect(spokenWithPlace('Dune', aBookInSeries('Dune'))).toBe('Dune');
    expect(
      spokenWithPlace(
        'Morning Star',
        aBookInSeries('Morning Star', { name: 'Red Rising', position: null }),
      ),
    ).toBe('Morning Star');
  });
});
