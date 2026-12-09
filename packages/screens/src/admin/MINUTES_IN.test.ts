import { describe, expect, it } from 'vitest';
import { MINUTES_IN } from './MINUTES_IN';

describe('MINUTES_IN', () => {
  it('counts each unit in minutes', () => {
    expect(MINUTES_IN).toEqual({ minutes: 1, hours: 60, days: 1440 });
  });
});
