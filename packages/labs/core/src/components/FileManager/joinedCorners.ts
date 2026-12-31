import type { FileEntry } from "@ValenceLabs/core/components/FileManager/FileManager.types";
import type { FileEntryProps } from "@ValenceLabs/core/components/FileManager/FileView.types";

/**
 * The corners a selected line squares off so that a run of selected lines reads as one block:
 * the top where the line above is selected too, the bottom where the line below is.
 *
 * @param entries - The lines, in the order shown.
 * @param index - Which line this is.
 * @param entryProps - What each line is drawn with, which says whether it is selected.
 * @returns The classes that square its joined corners, or nothing.
 */
const joinedCorners = (
  entries: readonly FileEntry[],
  index: number,
  entryProps: (entry: FileEntry) => Pick<FileEntryProps, "pressed">,
): string => {
  const isPressed = (at: number) => {
    const entry = entries[at];
    return entry !== undefined && entryProps(entry).pressed === true;
  };

  if (!isPressed(index)) return "";

  return [
    isPressed(index - 1) ? "rounded-t-none" : "",
    isPressed(index + 1) ? "rounded-b-none" : "",
  ]
    .filter(Boolean)
    .join(" ");
};

export { joinedCorners };
