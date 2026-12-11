import type { Library } from '@ValenceContracts/schemas/Library';

/**
 * Whether a library takes a request for a song on its own: a music library that takes requests and
 * fetches them itself, since one that hands its music to another app can only ask that app for whole
 * albums.
 *
 * @param library - The library.
 * @returns Whether it does.
 */
const takesSongRequests = (
  library: Pick<Library, 'kind' | 'takesRequests' | 'fulfilment'>,
): boolean =>
  library.kind === 'music' && library.takesRequests && (library.fulfilment ?? null) === null;

export { takesSongRequests };
