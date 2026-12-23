const VALENCE_SANS = {
  light: 'ValenceSans-Light',
  regular: 'ValenceSans-Regular',
  medium: 'ValenceSans-Medium',
  semibold: 'ValenceSans-SemiBold',
  bold: 'ValenceSans-Bold',
  extrabold: 'ValenceSans-Bold',
  black: 'ValenceSans-Bold',
} as const;

const FONTS = {
  sans: VALENCE_SANS,
  body: VALENCE_SANS,
  display: VALENCE_SANS,
  mono: {
    regular: 'ValenceMono-Regular',
    medium: 'ValenceMono-Medium',
    bold: 'ValenceMono-Bold',
  },
  jakarta: {
    light: 'PlusJakartaSans-Light',
    regular: 'PlusJakartaSans-Regular',
    medium: 'PlusJakartaSans-Medium',
    semibold: 'PlusJakartaSans-SemiBold',
    bold: 'PlusJakartaSans-Bold',
    extrabold: 'PlusJakartaSans-ExtraBold',
  },
  manrope: {
    regular: 'Manrope-Regular',
    medium: 'Manrope-Medium',
    semibold: 'Manrope-SemiBold',
    bold: 'Manrope-Bold',
    extrabold: 'Manrope-ExtraBold',
  },
} as const;

export { FONTS };
