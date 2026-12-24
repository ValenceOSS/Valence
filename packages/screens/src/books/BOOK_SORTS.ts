const BOOK_SORTS = ['title', 'author', 'added', 'newest'] as const;

type BookSort = (typeof BOOK_SORTS)[number];

export type { BookSort };

export { BOOK_SORTS };
