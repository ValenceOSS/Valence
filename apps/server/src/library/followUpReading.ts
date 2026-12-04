import { isEpisodicKind } from '@ValenceContracts/functions/isEpisodicKind';
import type { LibraryKind } from '@ValenceContracts/schemas/Library';

type FollowUps = {
  fetchLogos: (libraryId: string) => Promise<object | null | undefined>;
  detectSegments: (
    libraryId: string,
    isChaptersOnly?: boolean,
  ) => Promise<object | null | undefined>;
  regeneratePreviews: (libraryId: string) => Promise<object | null | undefined>;
  regenerateTrickplay: (libraryId: string) => Promise<object | null | undefined>;
};

/**
 * Asks for everything a library needs once new files have been read into it — the title lettering,
 * the intros and credits to skip, or for films only those their chapters name, the hover previews
 * and the scrubbing thumbnails — however those files arrived.
 *
 * @param work - What can be asked of the library.
 * @param libraryId - The library that has just been read.
 * @param kind - What the library holds; music has none of this to do.
 */
const followUpReading = async (
  work: FollowUps,
  libraryId: string,
  kind: LibraryKind | undefined,
): Promise<void> => {
  if (kind === 'music') {
    return;
  }

  await work.fetchLogos(libraryId);

  if (kind !== undefined && isEpisodicKind(kind)) {
    await work.detectSegments(libraryId);
  } else if (kind === 'movies') {
    await work.detectSegments(libraryId, true);
  }

  await work.regeneratePreviews(libraryId);
  await work.regenerateTrickplay(libraryId);
};

export { followUpReading };
