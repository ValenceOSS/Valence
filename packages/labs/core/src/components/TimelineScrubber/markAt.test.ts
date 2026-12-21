import { describe, expect, it } from 'vitest';
import { markAt } from './markAt';

const MARKS = [
  { label: 'June 2024', year: '2024', at: 0 },
  { label: 'May 2024', year: '2024', at: 0.4 },
];

describe('markAt', () => {
  it('finds the month a point falls in', () => {
    expect(markAt(MARKS, 0.5)?.label).toBe('May 2024');
    expect(markAt(MARKS, 0.1)?.label).toBe('June 2024');
  });

  it('has nothing to say without marks', () => {
    expect(markAt([], 0.5)).toBeUndefined();
  });
});
