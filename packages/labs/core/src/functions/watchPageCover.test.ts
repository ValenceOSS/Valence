import { afterEach, describe, expect, it, vi } from 'vitest';
import { coverPage } from './coverPage';
import { forgetPageCovers } from './forgetPageCovers';
import { watchPageCover } from './watchPageCover';

afterEach(forgetPageCovers);

describe('watchPageCover', () => {
  it('tells whoever is watching when the page is covered and uncovered', () => {
    const tell = vi.fn();
    const stop = watchPageCover(tell);

    coverPage()();
    expect(tell).toHaveBeenCalledTimes(2);

    stop();
    coverPage();
    expect(tell).toHaveBeenCalledTimes(2);
  });
});
