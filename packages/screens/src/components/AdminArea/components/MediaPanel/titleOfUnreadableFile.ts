import type { UnreadableFile } from "@ValenceContracts/schemas/LibraryHealth";
import { nameOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/nameOfUnreadable";
import type { MediaTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/MediaTitle.types";

/**
 * A file a scan could not add, or a folder it could not open, as a row of the media list: named the
 * way the list would have named it, and holding nothing that was never read from it.
 *
 * @param file - The file, with why it could not be read.
 * @param libraryPath - Where its library is.
 * @returns The row, marked as a file rather than a title.
 */
const titleOfUnreadableFile = (file: UnreadableFile, libraryPath: string | null): MediaTitle => {
  const name = nameOfUnreadable(file, libraryPath);
  const foundAt = new Date(file.atMs).toISOString();

  return {
    id: `unreadable:${file.path}`,
    libraryId: file.libraryId,
    kind: "film",
    name,
    order: name.toLowerCase(),
    year: null,
    lead: {
      id: `unreadable:${file.path}`,
      libraryId: file.libraryId,
      title: name,
      year: null,
      durationSeconds: 0,
      width: 0,
      height: 0,
      videoCodec: "",
      videoRange: "",
      addedAt: foundAt,
      hasPoster: false,
      hasBackdrop: false,
      hasLogo: false,
      seriesId: null,
    },
    episodes: [],
    parts: [],
    seasons: 0,
    sizeBytes: file.sizeBytes,
    addedAt: foundAt,
    posterFrom: null,
    isMatched: false,
    unreadable: file,
  };
};

export { titleOfUnreadableFile };
