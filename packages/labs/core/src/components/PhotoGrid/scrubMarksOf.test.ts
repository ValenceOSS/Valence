import { describe, expect, it } from 'vitest';
import { scrubMarksOf } from './scrubMarksOf';

const head = (id: string, month: string) => ({
  kind: 'head' as const,
  group: { id, title: id, month, year: '2024', photos: [] },
  size: 50,
});

describe('scrubMarksOf', () => {
  it('marks each month once, where it starts', () => {
    expect(
      scrubMarksOf([head('a', 'June'), head('b', 'June'), head('c', 'May'), head('d', 'May')]),
    ).toEqual([
      { label: 'June 2024', year: '2024', at: 0 },
      { label: 'May 2024', year: '2024', at: 0.5 },
    ]);
  });

  it('measures against how far the grid can scroll', () => {
    expect(scrubMarksOf([head('a', 'June'), head('b', 'May')], 50)[1]!.at).toBe(1);
  });
});
