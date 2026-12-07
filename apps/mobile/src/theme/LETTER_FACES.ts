import { FONTS } from '@ValenceNative/theme/FONTS';
import type { LetterFont } from '@ValenceContracts/schemas/LetterFont';
import { PLUS_JAKARTA_SANS_AS_STORED } from '@ValenceContracts/schemas/LetterFont';

const LETTER_FACES: Record<LetterFont, string> = {
  [PLUS_JAKARTA_SANS_AS_STORED]: FONTS.jakarta.semibold,
  manrope: FONTS.manrope.extrabold,
  playfair: 'PlayfairDisplay-Bold',
  spaceMono: 'SpaceMono-Bold',
  bebas: 'BebasNeue-Regular',
  pacifico: 'Pacifico-Regular',
  caveat: 'Caveat-Bold',
  pixel: 'PressStart2P-Regular',
};

export { LETTER_FACES };
