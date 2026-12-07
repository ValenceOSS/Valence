const SATOSHI = {
  light: 'Satoshi-Light',
  regular: 'Satoshi-Regular',
  medium: 'Satoshi-Medium',
  semibold: 'Satoshi-SemiBold',
  bold: 'Satoshi-Bold',
  extrabold: 'Satoshi-ExtraBold',
  black: 'Satoshi-Black',
} as const;

const FONTS = {
  sans: SATOSHI,
  body: SATOSHI,
  display: {
    medium: 'ClashGrotesk-Medium',
    semibold: 'ClashGrotesk-SemiBold',
    bold: 'ClashGrotesk-Bold',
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
