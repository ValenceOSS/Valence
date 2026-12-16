import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import { letTheCacheSettle } from '@ValenceTv/testing/letTheCacheSettle';
import type { ReactElement, ReactNode } from 'react';

/**
 * Draws what is tested in a cache of its own, made fresh for it, and waits until everything it
 * asked of the server has been answered and drawn.
 *
 * @param tested - What is drawn.
 * @returns What was drawn, and a way to wait again once something drawn later has asked too.
 */
const drawInACache = async (tested: ReactElement) => {
  const cache = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: 0, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
  const Scope = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cache}>{children}</QueryClientProvider>
  );

  Scope.displayName = 'Scope';

  const drawn = await render(tested, { wrapper: Scope });

  await letTheCacheSettle(cache);

  return Object.assign(drawn, { settled: () => letTheCacheSettle(cache) });
};

export { drawInACache };
