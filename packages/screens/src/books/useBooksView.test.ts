import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { forgetPlatform } from '@ValenceClient/platform/installPlatform';
import { installATestClient } from '@ValenceScreens/testing/installATestClient';
import { useBooksView } from '@ValenceScreens/books/useBooksView';

const held = new Map<string, string>();

beforeEach(() => {
  held.clear();
  installATestClient({
    store: {
      read: (key) => held.get(key) ?? null,
      write: (key, value) => {
        held.set(key, value);
      },
      forget: (key) => {
        held.delete(key);
      },
    },
  });
});

afterEach(() => {
  forgetPlatform();
});

describe('useBooksView', () => {
  it('shows every book until another view is chosen', () => {
    expect(renderHook(() => useBooksView()).result.current[0]).toBe('books');
  });

  it('remembers the view chosen in the device’s own store', () => {
    const first = renderHook(() => useBooksView());

    act(() => {
      first.result.current[1]('series');
    });

    expect(first.result.current[0]).toBe('series');
    expect(held.get('valence.booksView')).toBe('series');
    expect(renderHook(() => useBooksView()).result.current[0]).toBe('series');
  });

  it('shows every book where what is kept is not a view', () => {
    held.set('valence.booksView', 'shelves');

    expect(renderHook(() => useBooksView()).result.current[0]).toBe('books');
  });
});
