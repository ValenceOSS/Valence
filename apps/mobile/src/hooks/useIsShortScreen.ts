import { useWindowDimensions } from 'react-native';

const SHORT_BELOW = 760;

/**
 * Whether the screen is too short for a page meant for a phone held upright to fit at its full
 * size, as on the iPhone Duo folded or a small iPhone, so the page can draw what is on it smaller
 * rather than leave some of it below the bottom.
 *
 * @returns Whether the screen is short.
 */
const useIsShortScreen = (): boolean => useWindowDimensions().height < SHORT_BELOW;

export { useIsShortScreen };
