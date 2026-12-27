import { afterEach, describe, expect, it } from 'vitest';
import { coverPage } from './coverPage';
import { forgetPageCovers } from './forgetPageCovers';
import { isPageCovered } from './isPageCovered';

afterEach(forgetPageCovers);

describe('isPageCovered', () => {
  it('says the page is uncovered when nothing stands over it', () => {
    expect(isPageCovered()).toBe(false);
  });

  it('says the page is covered while something stands over it', () => {
    coverPage();
    expect(isPageCovered()).toBe(true);
  });
});
