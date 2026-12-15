import { describe, expect, it } from 'vitest';
import { seriesKeyOf } from '@ValenceClient/books/seriesKeyOf';

describe('seriesKeyOf', () => {
  it('knows a series however its capitals and spaces are written', () => {
    expect(seriesKeyOf(' Red Rising ')).toBe(seriesKeyOf('red rising'));
  });

  it('has no key for no series, or a name of nothing but spaces', () => {
    expect(seriesKeyOf(null)).toBeNull();
    expect(seriesKeyOf(undefined)).toBeNull();
    expect(seriesKeyOf('   ')).toBeNull();
  });
});
