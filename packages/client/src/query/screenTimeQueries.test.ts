import { describe, expect, it } from 'vitest';
import { screenTimeQueries } from './screenTimeQueries';

describe('screenTimeQueries', () => {
  it('keeps screen time under a key of its own, so the socket can refresh it', () => {
    expect(screenTimeQueries.mine().queryKey).toEqual(['screenTime', 'mine']);
    expect(screenTimeQueries.ofProfile('kid').queryKey).toEqual([
      'screenTime',
      'profile',
      'kid',
      'mine',
    ]);
  });
});
