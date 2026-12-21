import { StyleSheet } from 'react-native';
import { DRAWN_LARGER } from '@ValenceMobile/platform/DRAWN_LARGER';

const ON_A_PHONE = 112;

const ON_A_TABLET = 200;

const EPISODE_STILL = StyleSheet.create({
  still: {
    alignItems: 'center',
    aspectRatio: 16 / 9,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    overflow: 'hidden',
    width: DRAWN_LARGER === 1 ? ON_A_PHONE : ON_A_TABLET / DRAWN_LARGER,
  },
}).still;

export { EPISODE_STILL };
