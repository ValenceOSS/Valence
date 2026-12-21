import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCopied } from './useCopied';

afterEach(() => {
  vi.useRealTimers();
});

describe('useCopied', () => {
  it('says it was copied, then lets it go after a couple of seconds', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCopied());

    expect(result.current.copied).toBe(false);
    act(() => {
      result.current.markCopied();
    });
    expect(result.current.copied).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1999);
    });
    expect(result.current.copied).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.copied).toBe(false);
  });

  it('starts the wait again when copied a second time', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useCopied(1000));

    act(() => {
      result.current.markCopied();
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });
    act(() => {
      result.current.markCopied();
    });
    act(() => {
      vi.advanceTimersByTime(800);
    });
    expect(result.current.copied).toBe(true);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current.copied).toBe(false);
  });

  it('stops waiting once it is gone', () => {
    vi.useFakeTimers();
    const clearing = vi.spyOn(window, 'clearTimeout');
    const { result, unmount } = renderHook(() => useCopied());

    act(() => {
      result.current.markCopied();
    });
    unmount();

    expect(clearing).toHaveBeenCalled();
    clearing.mockRestore();
  });

  it('has nothing to stop when it was never copied', () => {
    const clearing = vi.spyOn(window, 'clearTimeout');
    const { unmount } = renderHook(() => useCopied());

    unmount();

    expect(clearing).not.toHaveBeenCalled();
    clearing.mockRestore();
  });
});
