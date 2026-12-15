import type { Library, LibraryKind } from '@ValenceContracts/schemas/Library';

/**
 * A library on the landing's still server.
 *
 * @param serial - Which library it is, to keep each id apart.
 * @param name - What it is called.
 * @param kind - What it holds.
 * @param itemCount - How much it holds.
 * @returns The library.
 */
const aShowcaseLibrary = (
  serial: number,
  name: string,
  kind: LibraryKind,
  itemCount: number,
): Library => ({
  id: `00000000-0000-4000-8000-0000000000a${serial.toString()}`,
  name,
  kind,
  path: `/media/${kind}`,
  itemCount,
  lastScannedAt: '2026-12-14T09:00:00.000Z',
  defaultAudioLanguage: null,
  filesAtOnce: null,
  takesRequests: true,
  requestProfileId: null,
  requestPath: null,
  keepsShowsTogether: true,
  higherProfileAsks: 'ask',
  coverShape: 'square',
  linkedServerId: null,
});

export { aShowcaseLibrary };
