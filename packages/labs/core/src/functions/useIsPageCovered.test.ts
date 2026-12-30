import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { coverPage } from './coverPage';
import { forgetPageCovers } from './forgetPageCovers';
import { useIsPageCovered } from './useIsPageCovered';

afterEach(forgetPageCovers);

describe('useIsPageCovered', () => {
  it('follows the page being covered and uncovered', () => {
    const { result } = renderHook(() => useIsPageCovered());
    expect(result.current).toBe(false);

    let standDown = () => {};
    act(() => {
      standDown = coverPage();
    });
    expect(result.current).toBe(true);

    act(() => {
      standDown();
    });
    expect(result.current).toBe(false);
  });
});
