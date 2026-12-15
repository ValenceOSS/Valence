import { describe, expect, it } from 'vitest';
import { bookGridRowHeight } from '@ValenceScreens/components/BookLibrary/bookGridRowHeight';

describe('bookGridRowHeight', () => {
  it('is a book’s tall cover at the size chosen, and the words beneath it', () => {
    expect(bookGridRowHeight('medium', 'poster')).toBe(160 * 1.5 + 72);
  });

  it('is a square cover’s height where the covers are square', () => {
    expect(bookGridRowHeight('small', 'square')).toBe(120 + 72);
    expect(bookGridRowHeight('large', 'square')).toBe(210 + 72);
  });
});
