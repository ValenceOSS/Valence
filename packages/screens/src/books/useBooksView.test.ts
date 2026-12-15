import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useBooksView } from '@ValenceScreens/books/useBooksView';

afterEach(() => {
  window.localStorage.clear();
});

describe('useBooksView', () => {
  it('shows every book until another view is chosen', () => {
    expect(renderHook(() => useBooksView()).result.current[0]).toBe('books');
  });

  it('remembers the view chosen on this device', () => {
    const first = renderHook(() => useBooksView());

    act(() => {
      first.result.current[1]('series');
    });

    expect(first.result.current[0]).toBe('series');
    expect(renderHook(() => useBooksView()).result.current[0]).toBe('series');
  });

  it('shows every book where what is kept is not a view', () => {
    window.localStorage.setItem('valence.booksView', 'shelves');

    expect(renderHook(() => useBooksView()).result.current[0]).toBe('books');
  });
});
