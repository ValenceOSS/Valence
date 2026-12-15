import { useCallback, useState } from 'react';
import { z } from 'zod';

const BooksViewSchema = z.enum(['books', 'series']);

type BooksView = z.infer<typeof BooksViewSchema>;

const STORAGE_KEY = 'valence.booksView';

/**
 * Whether this viewer looks at a library of books book by book or series by series, remembered on
 * this device the way the size of the cards is, and every book until they choose.
 *
 * @returns The view, and a way to choose another and remember it.
 */
const useBooksView = (): [BooksView, (view: BooksView) => void] => {
  const [view, setView] = useState<BooksView>(() => {
    try {
      const kept = BooksViewSchema.safeParse(window.localStorage.getItem(STORAGE_KEY));

      return kept.success ? kept.data : 'books';
    } catch {
      return 'books';
    }
  });

  const choose = useCallback((next: BooksView) => {
    setView(next);

    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  }, []);

  return [view, choose];
};

export type { BooksView };

export { useBooksView };
