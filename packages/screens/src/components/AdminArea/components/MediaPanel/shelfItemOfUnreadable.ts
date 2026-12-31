import type { UnreadableFile } from "@ValenceContracts/schemas/LibraryHealth";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { pathInLibrary } from "@ValenceScreens/components/AdminArea/pathInLibrary";
import { folderOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/folderOfUnreadable";
import { nameOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/nameOfUnreadable";
import type { ShelfItem } from "@ValenceScreens/components/AdminArea/components/MediaPanel/ShelfItem.types";

/**
 * A file a scan could not add to a shelf of books or albums, or a folder it could not open, as a row
 * of that shelf: saying it is not in the library and why, with a way to its folder, and the file to
 * read again for another try.
 *
 * @param file - What could not be read.
 * @param libraryPath - Where its library is.
 * @param isSquare - Whether the shelf's covers are square, as an album's are.
 * @returns The row, marked as not in the library.
 */
const shelfItemOfUnreadable = (
  file: UnreadableFile,
  libraryPath: string | null,
  isSquare: boolean,
): ShelfItem => ({
  id: `unreadable:${file.path}`,
  name: nameOfUnreadable(file, libraryPath),
  year: null,
  detail: t("screens.adminArea.mediaPanel.notInTheLibraryReason", {
    reason: translateMessage(file.reason),
  }),
  cover: null,
  isSquare,
  sizeBytes: file.sizeBytes,
  addedAt: new Date(file.atMs).toISOString(),
  onCorrect: null,
  place: { shown: pathInLibrary(file.path, libraryPath), folder: folderOfUnreadable(file) },
  unreadable: file,
  readAgain: [file.path],
});

export { shelfItemOfUnreadable };
