import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCountdown } from './useCountdown';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCountdown', () => {
  it('counts down each second to nothing', () => {
    const { result } = renderHook(() => useCountdown(2, document.body));
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(1);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(result.current).toBe(0);
  });

  it('holds still while the pointer is over the toasts', () => {
    const stack = document.createElement('div');
    const { result } = renderHook(() => useCountdown(3, stack));
    act(() => {
      stack.dispatchEvent(new Event('pointerenter'));
    });
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current).toBe(3);
    act(() => {
      stack.dispatchEvent(new Event('pointerleave'));
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(2);
  });

  it('counts nothing without seconds', () => {
    const { result } = renderHook(() => useCountdown(undefined, null));
    expect(result.current).toBe(0);
  });
});
