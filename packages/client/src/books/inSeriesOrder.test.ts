import { describe, expect, it } from 'vitest';
import { inSeriesOrder } from '@ValenceClient/books/inSeriesOrder';
import { aBookInSeries as aBook } from '@ValenceClient/testing/aBookInSeries';

describe('inSeriesOrder', () => {
  it('orders by place, then year, then title, with no place last', () => {
    expect(
      inSeriesOrder([
        aBook('Loose', { name: 'S', position: null }),
        aBook('Third', { name: 'S', position: 3 }),
        aBook('Later', { name: 'S', position: null }, 2020),
        aBook('First', { name: 'S', position: 1 }),
        aBook('Earlier', { name: 'S', position: null }, 2010),
      ]).map((book) => book.title),
    ).toEqual(['First', 'Third', 'Loose', 'Earlier', 'Later']);
  });

  it('puts a place between two in between them', () => {
    expect(
      inSeriesOrder([
        aBook('Two', { name: 'S', position: 2 }),
        aBook('Novella', { name: 'S', position: 1.5 }),
        aBook('Prequel', { name: 'S', position: 0 }),
      ]).map((book) => book.title),
    ).toEqual(['Prequel', 'Novella', 'Two']);
  });
});
