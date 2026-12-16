import { beforeEach, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { askForMoreTime } from '@ValenceClient/screenTime/askForMoreTime';
import { useGivingMoreTime } from './useGivingMoreTime';

vi.mock('@ValenceClient/screenTime/askForMoreTime', () => ({ askForMoreTime: vi.fn() }));

const asking = vi.mocked(askForMoreTime);

const withACache = (cache: QueryClient) => {
  const Scope = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cache}>{children}</QueryClientProvider>
  );

  Scope.displayName = 'Scope';

  return Scope;
};

const drawn = (cache = new QueryClient()) =>
  renderHook(() => useGivingMoreTime(), { wrapper: withACache(cache) });

beforeEach(() => {
  asking.mockReset();
});

describe('useGivingMoreTime', () => {
  it('offers fifteen, thirty or sixty minutes, fifteen to begin with', () => {
    const { result } = drawn();

    expect(result.current.choices).toEqual([15, 30, 60]);
    expect(result.current.minutes).toBe(15);
  });

  it('keeps only the digits of a PIN, and no more than eight of them', () => {
    const { result } = drawn();

    act(() => {
      result.current.typePin('12a3456789');
    });

    expect(result.current.pin).toBe('12345678');
  });

  it('waits for something shaped like a PIN before it may be given', () => {
    const { result } = drawn();

    act(() => {
      result.current.typePin('12');
    });

    expect(result.current.mayGive).toBe(false);

    act(() => {
      result.current.typePin('1234');
    });

    expect(result.current.mayGive).toBe(true);
  });

  it('asks for the time chosen with the PIN, and reads the standing again once it is given', async () => {
    asking.mockResolvedValue(null);

    const cache = new QueryClient();
    const reading = vi.spyOn(cache, 'invalidateQueries');
    const { result } = drawn(cache);

    act(() => {
      result.current.choose(30);
      result.current.typePin('2468');
    });

    await act(async () => {
      await result.current.give();
    });

    expect(asking).toHaveBeenCalledWith(30, '2468');
    expect(reading).toHaveBeenCalledWith({ queryKey: ['screenTime'] });
  });

  it('says why it was refused, and clears the PIN to try again', async () => {
    asking.mockResolvedValue('That PIN isn’t right.');

    const { result } = drawn();

    act(() => {
      result.current.typePin('1111');
    });

    await act(async () => {
      await result.current.give();
    });

    expect(result.current.problem).toBe('That PIN isn’t right.');
    expect(result.current.pin).toBe('');
    expect(result.current.refusals).toBe(1);
  });

  it('asks nothing before a PIN is typed', async () => {
    const { result } = drawn();

    await act(async () => {
      await result.current.give();
    });

    expect(asking).not.toHaveBeenCalled();
  });

  it('forgets the PIN and the refusal when it starts again', async () => {
    asking.mockResolvedValue('That PIN isn’t right.');

    const { result } = drawn();

    act(() => {
      result.current.typePin('1111');
    });

    await act(async () => {
      await result.current.give();
    });

    act(() => {
      result.current.typePin('22');
      result.current.startAgain();
    });

    expect(result.current.pin).toBe('');
    expect(result.current.problem).toBeNull();
  });

  it('goes back to fifteen minutes when it starts again, forgetting an amount of its own', () => {
    const { result } = drawn();

    act(() => {
      result.current.choose(155);
    });

    expect(result.current.minutes).toBe(155);

    act(() => {
      result.current.startAgain();
    });

    expect(result.current.minutes).toBe(15);
  });
});
