import { describe, expect, it } from 'vitest';
import { dayParts } from './dayParts';

describe('dayParts', () => {
  it('writes a day in the parts a ruler shows', () => {
    expect(dayParts('2026-12-22', 'en-GB')).toEqual({
      weekday: 'T',
      number: '22',
      month: 'December',
      whole: 'Tuesday 22 December',
      isWeekend: false,
      isMonday: false,
    });
  });

  it('names the year with January, where a new one starts', () => {
    expect(dayParts('2027-01-04', 'en-GB').month).toBe('January 2027');
  });

  it('knows a weekend and a Monday', () => {
    expect(dayParts('2026-12-26', 'en-GB').isWeekend).toBe(true);
    expect(dayParts('2026-12-28', 'en-GB').isMonday).toBe(true);
  });
});
