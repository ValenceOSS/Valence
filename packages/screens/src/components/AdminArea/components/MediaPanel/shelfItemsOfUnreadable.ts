import type { UnreadableFile } from "@ValenceContracts/schemas/LibraryHealth";
import { t } from "@ValenceI18n/t";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { pathInLibrary } from "@ValenceScreens/components/AdminArea/pathInLibrary";
import { folderOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/folderOfUnreadable";
import { shelfItemOfUnreadable } from "@ValenceScreens/components/AdminArea/components/MediaPanel/shelfItemOfUnreadable";
import type { ShelfItem } from "@ValenceScreens/components/AdminArea/components/MediaPanel/ShelfItem.types";

/**
 * The files a scan could not add to a shelf of books or albums, as rows of that shelf: one for
 * each folder holding more than one of them, which opens to show each file and why, as an album or
 * a book would, and one for each file that is alone in its folder or folder the scan could not open.
 * A file inside a folder's row is named by its own name and says only why, as an episode under its
 * series does, since the folder's row already says the rest.
 *
 * @param files - What could not be read.
 * @param libraryPath - Where their library is.
 * @param isSquare - Whether the shelf's covers are square, as an album's are.
 * @returns The rows, in the order their folders were first met.
 */
const shelfItemsOfUnreadable = (
  files: readonly UnreadableFile[],
  libraryPath: string | null,
  isSquare: boolean,
): ShelfItem[] => {
  const folders = new Map<string, UnreadableFile[]>();

  for (const file of files) {
    const folder = file.isFolder ? file.path : folderOfUnreadable(file);
    const key = file.isFolder ? `folder:${folder}` : folder;

    folders.set(key, [...(folders.get(key) ?? []), file]);
  }

  return [...folders.values()].flatMap((held): ShelfItem[] => {
    const [first] = held;

    if (first === undefined) {
      return [];
    }

    if (held.length === 1) {
      return [shelfItemOfUnreadable(first, libraryPath, isSquare)];
    }

    const folder = folderOfUnreadable(first);
    const group = shelfItemOfUnreadable(first, libraryPath, isSquare);

    return [
      {
        ...group,
        id: `unreadable-folder:${folder}`,
        detail: t("screens.adminArea.mediaPanel.filesThatCouldNotBeRead", {
          count: held.length.toLocaleString(),
        }),
        sizeBytes: held.some((file) => file.sizeBytes === null)
          ? null
          : held.reduce((sum, file) => sum + (file.sizeBytes ?? 0), 0),
        addedAt: new Date(Math.max(...held.map((file) => file.atMs))).toISOString(),
        place: { shown: pathInLibrary(folder, libraryPath), folder },
        readAgain: held.map((file) => file.path),
        children: held.map((file) => ({
          ...shelfItemOfUnreadable(file, libraryPath, isSquare),
          name: file.path.split(/[\\/]/u).at(-1) ?? file.path,
          detail: translateMessage(file.reason),
          place: null,
        })),
      },
    ];
  });
};

export { shelfItemsOfUnreadable };
