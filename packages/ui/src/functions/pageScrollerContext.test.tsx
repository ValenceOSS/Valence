import { renderHook } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import { pageScrollerContext } from '@ValenceUI/pageScrollerContext';

describe('pageScrollerContext', () => {
  it('names no scroller outside a scope', () => {
    const { result } = renderHook(() => useContext(pageScrollerContext));

    expect(result.current).toBeNull();
  });
});
