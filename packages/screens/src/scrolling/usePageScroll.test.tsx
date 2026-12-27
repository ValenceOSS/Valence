import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { pageScrollerContext } from '@ValenceLabs/core/functions/pageScrollerContext';
import { usePageScroll } from './usePageScroll';

describe('usePageScroll', () => {
  it('starts at the top of the page', () => {
    const { result } = renderHook(() => usePageScroll());

    expect(result.current.scrollY.get()).toBe(0);
  });

  it('follows the scroller a scope names, not the page', () => {
    const still = { current: document.createElement('div') };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <pageScrollerContext.Provider value={still}>{children}</pageScrollerContext.Provider>
    );

    window.scrollTo = () => {};
    const { result } = renderHook(() => usePageScroll(), { wrapper });

    expect(result.current.scrollY.get()).toBe(0);
  });
});
