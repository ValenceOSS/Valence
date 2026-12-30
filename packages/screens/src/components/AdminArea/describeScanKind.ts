import { t } from "@ValenceI18n/t";

const WORDS: Record<string, string> = {
  scan: t("screens.adminArea.describeScanKind.scanning"),
  rescan: t("screens.adminArea.describeScanKind.readingEveryFileIn"),
  regeneratePreviews: t("screens.adminArea.describeScanKind.regeneratingPreviewsFor"),
  "library.scan": t("screens.adminArea.describeScanKind.scanning"),
  "library.readAgain": t("screens.adminArea.describeScanKind.readingTheCorrectedFilesIn"),
  "library.regeneratePreviews": t("screens.adminArea.describeScanKind.regeneratingPreviewsFor"),
  "library.regenerateTrickplay": t("screens.adminArea.describeScanKind.regeneratingThumbnailsFor"),
  "library.detectSegments": t("screens.adminArea.describeScanKind.detectingIntrosIn"),
  "library.reset": t("screens.adminArea.describeScanKind.rebuilding"),
  "library.clearParts": t("screens.adminArea.describeScanKind.clearingPartsOf"),
};

/**
 * Names the work running against a library as a phrase reading into the library's own name, so the
 * progress bar says what is happening to what rather than pairing a code with a name.
 *
 * @param kind - The work being done, as the server reports it.
 * @param libraryName - The library it is being done to.
 * @returns The phrase to show.
 */
const describeScanKind = (kind: string, libraryName: string): string =>
  `${WORDS[kind] ?? t("screens.adminArea.describeScanKind.workingOn")} ${libraryName}`;

export { describeScanKind };
