import type { BookStandingStatus } from '@ValenceContracts/schemas/BookStanding';

/**
 * Leaves a book where the watching profile chose — finished, put aside for later, or out of the
 * rows of what it is partway through — or, given no standing, takes it back up.
 *
 * @param bookId - The book.
 * @param standing - Where to leave it, with why and how far in, or nothing to take it back up.
 * @returns Whether it was kept.
 */
const saveBookStanding = async (
  bookId: string,
  standing: { status: BookStandingStatus; note?: string | null; droppedAt?: number | null } | null,
): Promise<boolean> => {
  const response = await fetch(`/api/books/${encodeURIComponent(bookId)}/standing`, {
    method: standing === null ? 'DELETE' : 'PUT',
    credentials: 'same-origin',
    ...(standing === null
      ? {}
      : { headers: { 'content-type': 'application/json' }, body: JSON.stringify(standing) }),
  }).catch(() => null);

  return response !== null && response.ok;
};

export { saveBookStanding };
