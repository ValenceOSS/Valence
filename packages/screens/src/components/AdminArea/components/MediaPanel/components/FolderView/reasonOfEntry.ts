import { translateMessage } from "@ValenceI18n/translateMessage";
import { t } from "@ValenceI18n/t";
import type { LibraryEntry } from "@ValenceContracts/schemas/LibraryFiles";

/**
 * Says why a video is not in the library, for the folder view's details pane: what the last scan
 * said of it where it said something, or else what keeps it out.
 *
 * @param entry - The file.
 * @returns Why, or nothing where it is in the library or is not a video kept out of it.
 */
const reasonOfEntry = (entry: LibraryEntry): string | null => {
  if (entry.reason !== null && entry.reason !== undefined) {
    return translateMessage(entry.reason);
  }

  switch (entry.status) {
    case "leftOut":
      return t("screens.adminArea.folderView.excludedFromTheLibrary");
    case "sample":
      return t("screens.adminArea.folderView.looksLikeASample");
    case "skipped":
      return t("screens.adminArea.folderView.inAFolderScansSkip");
    case "notReadYet":
      return t("screens.adminArea.folderView.theLibraryHasNotReadItYet");
    case "inLibrary":
    case "unmatched":
    case "extra":
    case "unreadable":
    case "sidecar":
    case "orphaned":
    case "notAVideo":
    case null:
    case undefined:
      return null;
  }
};

export { reasonOfEntry };
