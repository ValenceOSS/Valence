import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLoadedImage } from './useLoadedImage';

const made: { onload: (() => void) | null; src: string }[] = [];

class FakeImage {
  onload: (() => void) | null = null;
  src = '';

  constructor() {
    made.push(this);
  }
}

afterEach(() => {
  made.length = 0;
  vi.unstubAllGlobals();
});

describe('useLoadedImage', () => {
  it('gives nothing until the picture has loaded, then its address', () => {
    vi.stubGlobal('Image', FakeImage);

    const { result } = renderHook(() => useLoadedImage('/banner'));

    expect(result.current).toBeNull();

    act(() => {
      made[0]?.onload?.();
    });

    expect(result.current).toBe('/banner');
  });

  it('tries nothing where there is no picture', () => {
    vi.stubGlobal('Image', FakeImage);

    const { result } = renderHook(() => useLoadedImage(null));

    expect(result.current).toBeNull();
    expect(made).toHaveLength(0);
  });
});
