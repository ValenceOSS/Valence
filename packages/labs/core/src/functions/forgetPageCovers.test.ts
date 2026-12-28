import { describe, expect, it } from 'vitest';
import { coverPage } from './coverPage';
import { forgetPageCovers } from './forgetPageCovers';
import { isPageCovered } from './isPageCovered';

describe('forgetPageCovers', () => {
  it('uncovers the page however many covers stand', () => {
    coverPage();
    coverPage();

    forgetPageCovers();
    expect(isPageCovered()).toBe(false);
  });
});
