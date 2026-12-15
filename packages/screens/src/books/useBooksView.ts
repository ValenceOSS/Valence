import { useCallback, useState } from 'react';
import { z } from 'zod';
import { platformInUse } from '@ValenceClient/platform/installPlatform';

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
    const kept = BooksViewSchema.safeParse(platformInUse().store.read(STORAGE_KEY));

    return kept.success ? kept.data : 'books';
  });

  const choose = useCallback((next: BooksView) => {
    setView(next);
    platformInUse().store.write(STORAGE_KEY, next);
  }, []);

  return [view, choose];
};

export type { BooksView };

export { useBooksView };
