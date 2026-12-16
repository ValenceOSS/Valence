import { notifyManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react-native';
import type { QueryClient } from '@tanstack/react-query';

/**
 * Waits until nothing in a cache is still being asked of the server, and every screen reading it
 * has drawn how each question ended, asking again until what those answers drew asks nothing more.
 *
 * @param cache - The cache the test drew into.
 * @returns Once every answer has been drawn.
 */
const letTheCacheSettle = async (cache: QueryClient): Promise<void> => {
  await waitFor(() => {
    expect(cache.isFetching() + cache.isMutating()).toBe(0);
  });
  await act(
    () =>
      new Promise<void>((resolve) => {
        notifyManager.schedule(resolve);
      }),
  );

  if (cache.isFetching() + cache.isMutating() > 0) {
    await letTheCacheSettle(cache);
  }
};

export { letTheCacheSettle };
