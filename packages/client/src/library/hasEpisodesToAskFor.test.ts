import { describe, expect, it } from 'vitest';
import { hasEpisodesToAskFor } from './hasEpisodesToAskFor';

const missing = (at: number, hasAired = true) => ({ at, episode: null, hasAired });

describe('hasEpisodesToAskFor', () => {
  it('finds an aired episode nobody has asked for', () => {
    expect(hasEpisodesToAskFor([missing(2)], [], 1)).toBe(true);
  });

  it('finds nothing where every missing episode is on its way or still to air', () => {
    expect(
      hasEpisodesToAskFor(
        [missing(2), missing(3, false)],
        [{ season: 1, episode: 2, state: 'requested' }],
        1,
      ),
    ).toBe(false);
  });
});
