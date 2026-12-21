import { Dimensions, Platform, StyleSheet } from 'react-native';
import { largerSizes } from '@ValenceMobile/platform/largerSizes';

const A_TABLET_FROM = 700;

const ON_A_TABLET = 1.2;

const screen = Dimensions.get('screen');

const DRAWN_LARGER = (
  Platform.OS === 'ios' ? Platform.isPad : Math.min(screen.width, screen.height) >= A_TABLET_FROM
)
  ? ON_A_TABLET
  : 1;

if (DRAWN_LARGER !== 1) {
  Object.assign(StyleSheet, { create: largerSizes(DRAWN_LARGER) });
}

export { DRAWN_LARGER };
