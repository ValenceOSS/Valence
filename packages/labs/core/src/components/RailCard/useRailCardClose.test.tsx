import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useRailCardClose } from './useRailCardClose';

describe('useRailCardClose', () => {
  it('does nothing outside an opened card', () => {
    const { result } = renderHook(() => useRailCardClose());

    expect(result.current()).toBeUndefined();
  });
});
