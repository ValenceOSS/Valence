import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useLookedUpPicture } from './useLookedUpPicture';

afterEach(() => {
  vi.unstubAllGlobals();
});

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
);

describe('useLookedUpPicture', () => {
  it('draws any other picture at once, without asking after it', () => {
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    const { result } = renderHook(() => useLookedUpPicture('/api/music/albums/a/artwork'), {
      wrapper,
    });

    expect(result.current).toEqual({ src: '/api/music/albums/a/artwork', isLooking: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('draws a looked-up picture only once the server says it is ready', async () => {
    const src = '/api/music/catalogue/artists/picture?name=Drake';

    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(new Uint8Array([1]), { status: 200 }))),
    );

    const { result } = renderHook(() => useLookedUpPicture(src), { wrapper });

    expect(result.current).toEqual({ src: null, isLooking: true });

    await waitFor(() => {
      expect(result.current).toEqual({ src, isLooking: false });
    });
  });

  it('stops looking where the server has no picture', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(new Response(null, { status: 404 }))),
    );

    const { result } = renderHook(
      () => useLookedUpPicture('/api/music/catalogue/artists/picture?name=Nobody'),
      { wrapper },
    );

    await waitFor(() => {
      expect(result.current).toEqual({ src: null, isLooking: false });
    });
  });
});
