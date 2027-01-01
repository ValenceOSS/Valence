import { Platform } from "react-native";
import { lineFor } from "@ValenceTv/theme/lineFor";

/**
 * Sets the height of a line of text on Android, which left to itself puts room above the letters for
 * accents taller than any it draws, so they sit low in a badge or beside an icon, and sets the lines
 * of a longer text almost touching. Apple TV spaces the typeface as it should be by itself.
 *
 * @param size - The text's size, in points.
 * @returns The style to lay the text out with.
 */
const lineOnAndroid = (size: number): { lineHeight?: number } =>
  Platform.OS === "android" ? { lineHeight: lineFor(size) } : {};

export { lineOnAndroid };
