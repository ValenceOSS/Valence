import { filesOf } from "@ValenceScreens/components/AdminArea/components/MediaPanel/filesOf";
import type { MediaTitle } from "@ValenceScreens/components/AdminArea/components/MediaPanel/MediaTitle.types";

/**
 * How many of a row's files are excluded, out of how many: as the server counted them for a title
 * it listed, and by the files read otherwise.
 *
 * @param title - The row.
 * @param excludedIds - The files known to be excluded.
 * @returns The two counts.
 */
const exclusionOf = (
  title: MediaTitle,
  excludedIds: ReadonlySet<string>,
): { excluded: number; files: number } => {
  if (title.row !== undefined) {
    return { excluded: title.row.excluded, files: title.row.files };
  }

  const files = filesOf(title);

  return {
    excluded: files.filter((file) => excludedIds.has(file.id)).length,
    files: files.length,
  };
};

export { exclusionOf };
