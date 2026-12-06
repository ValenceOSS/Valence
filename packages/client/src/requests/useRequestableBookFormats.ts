import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { requestsQueries } from '@ValenceClient/query/requestsQueries';
import { BOOK_FORMATS } from '@ValenceContracts/schemas/MediaRequest';
import type { BookFormat } from '@ValenceContracts/schemas/MediaRequest';

/**
 * The formats of a book that can be asked for on this server: those a library holding them takes
 * requests for, both where the server is too old to say, and none while requesting is off or not
 * yet known.
 *
 * @returns The formats, in the order they are offered.
 */
const useRequestableBookFormats = (): readonly BookFormat[] => {
  const requesting = useQuery(requestsQueries.availability());
  const formats =
    requesting.data?.isEnabled === true ? (requesting.data.bookFormats ?? BOOK_FORMATS) : undefined;

  return useMemo(() => [...(formats ?? [])], [formats]);
};

export { useRequestableBookFormats };
