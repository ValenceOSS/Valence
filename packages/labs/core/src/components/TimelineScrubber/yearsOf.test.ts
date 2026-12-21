import { describe, expect, it } from 'vitest';
import { yearsOf } from './yearsOf';

describe('yearsOf', () => {
  it('keeps the first month of each year', () => {
    expect(
      yearsOf([
        { label: 'Jan 2025', year: '2025', at: 0 },
        { label: 'Dec 2024', year: '2024', at: 0.2 },
        { label: 'Nov 2024', year: '2024', at: 0.4 },
      ]).map((m) => m.year),
    ).toEqual(['2025', '2024']);
  });
});
