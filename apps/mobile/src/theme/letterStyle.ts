import { Platform } from "react-native";
import type { TextStyle } from "react-native";
import type { LetterFont } from "@ValenceContracts/schemas/LetterFont";
import { LETTER_FACES } from "@ValenceMobile/theme/LETTER_FACES";
import { LETTER_SITS_LOW_BY } from "@ValenceMobile/theme/LETTER_SITS_LOW_BY";
import { LETTER_SITS_RIGHT_BY } from "@ValenceMobile/theme/LETTER_SITS_RIGHT_BY";

const LINE_IS_WIDE = 1.6;

/**
 * How the letter standing in for a picture is set in one of the faces it can be drawn in, so it sits
 * in the middle of its circle. Each face places its capitals at a height of its own in the line, which
 * Android shows plainly. In a slanted face each letter also leans to the right by its own amount, and
 * in the pixel one leaves a column empty after it, so those are moved back across by as much, the pixel
 * ones to halfway between the middle of their edges and of their weight, as their blocks are heavy; the
 * line is wider than any letter, so one leaning out of its own width is not cut off.
 *
 * @param font - The face it is drawn in.
 * @param size - How large it is.
 * @param letter - The letter.
 * @returns How to set it.
 */
const letterStyle = (font: LetterFont, size: number, letter: string): TextStyle => {
  const lean = LETTER_SITS_RIGHT_BY[font];
  const right = lean === undefined ? 0 : (lean.letters[letter] ?? lean.usually);
  const low = Platform.OS === "android" ? LETTER_SITS_LOW_BY[font] : 0;

  return {
    fontFamily: LETTER_FACES[font],
    fontSize: size,
    includeFontPadding: false,
    minWidth: size * LINE_IS_WIDE,
    textAlign: "center",
    transform: [{ translateX: -right * size }, { translateY: -low * size }],
  };
};

export { letterStyle };
