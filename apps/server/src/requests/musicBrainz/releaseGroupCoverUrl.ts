import type { ReleaseType } from '@ValenceContracts/schemas/MediaRequest';

/**
 * Where a record's cover is read from: this server, which finds it once — in Apple's catalogue,
 * by the record's name, artist and type, or on the Cover Art Archive where Apple has none — and
 * keeps it.
 *
 * @param releaseGroupId - The record's MusicBrainz release group.
 * @param hint - What it is called, who it is by and, where known, what type of release, which
 *   Apple's catalogue is searched with.
 * @returns The picture's address.
 */
const releaseGroupCoverUrl = (
  releaseGroupId: string,
  hint: { title: string; artist: string | null; type?: ReleaseType | null } | null = null,
): string => {
  const asked =
    hint === null || hint.artist === null
      ? ''
      : `?${new URLSearchParams({
          title: hint.title,
          artist: hint.artist,
          ...(hint.type === undefined || hint.type === null ? {} : { type: hint.type }),
        }).toString()}`;

  return `/api/music/catalogue/covers/${encodeURIComponent(releaseGroupId)}${asked}`;
};

export { releaseGroupCoverUrl };
