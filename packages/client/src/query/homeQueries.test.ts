import { describe, expect, it } from 'vitest';
import { homeQueries } from './homeQueries';

describe('homeQueries', () => {
  it('keeps what is kept off the home page under the home key', () => {
    const query = homeQueries.preferences();

    expect(query.queryKey).toEqual(['home', 'preferences']);
    expect(query.queryKey.slice(0, 1)).toEqual(homeQueries.key);
    expect(query.enabled).toBe(true);
  });

  it('asks nothing where it is not wanted', () => {
    expect(homeQueries.preferences(false).enabled).toBe(false);
  });
});
