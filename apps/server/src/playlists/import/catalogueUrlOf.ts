import { PlaylistImportSourceSchema } from '@ValenceContracts/schemas/PlaylistImportSource';

/**
 * The address of the catalogue playlist a playlist is kept in step with, where it follows one of
 * the editors' playlists on Apple Music or Deezer.
 *
 * @param stored - Where it was imported from, as kept, or nothing where it was not.
 * @returns The address, or nothing.
 */
const catalogueUrlOf = (stored: string | null): string | null => {
  if (stored === null) {
    return null;
  }

  try {
    const source = PlaylistImportSourceSchema.safeParse(JSON.parse(stored));

    return source.success && (source.data.kind === 'apple' || source.data.kind === 'deezer')
      ? source.data.url
      : null;
  } catch {
    return null;
  }
};

export { catalogueUrlOf };
