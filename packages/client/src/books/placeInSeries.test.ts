import { describe, expect, it } from 'vitest';
import { placeInSeries } from '@ValenceClient/books/placeInSeries';
import { aBookInSeries as aBook } from '@ValenceClient/testing/aBookInSeries';

describe('placeInSeries', () => {
  it('says a place short for the cover and in full with the series', () => {
    expect(placeInSeries(aBook('Golden Son', { name: 'Red Rising', position: 2 }))).toEqual({
      word: '#2',
      label: 'Red Rising, book 2',
    });
  });

  it('says a place between two as it is', () => {
    expect(placeInSeries(aBook('Novella', { name: 'S', position: 1.5 }))?.word).toBe('#1.5');
  });

  it('says nothing for a book in no series, or with no known place in one', () => {
    expect(placeInSeries(aBook('Alice'))).toBeNull();
    expect(placeInSeries(aBook('Loose', { name: 'S', position: null }))).toBeNull();
  });
});
