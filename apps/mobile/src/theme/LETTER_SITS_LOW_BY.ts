import type { LetterFont } from "@ValenceContracts/schemas/LetterFont";
import { PLUS_JAKARTA_SANS_AS_STORED } from "@ValenceContracts/schemas/LetterFont";

const LETTER_SITS_LOW_BY: Record<LetterFont, number> = {
  [PLUS_JAKARTA_SANS_AS_STORED]: -0.035,
  manrope: 0.023,
  playfair: 0.061,
  spaceMono: 0.029,
  bebas: -0.05,
  pacifico: 0,
  caveat: 0.027,
  pixel: -0.065,
};

export { LETTER_SITS_LOW_BY };
