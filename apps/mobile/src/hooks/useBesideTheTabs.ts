import { Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { besideTheTabs } from '@ValenceMobile/components/TheTabs/besideTheTabs';
import { hasLiquidGlass } from '@ValenceMobile/platform/hasLiquidGlass';

/**
 * Where what is playing sits beside the tabs, on a screen wide enough for both where the tabs float
 * over the page. It goes by the screen alone, never by what is playing, so the player's place is
 * settled before anything plays.
 *
 * @returns Where it goes, or nothing where the player goes above the tabs.
 */
const useBesideTheTabs = () => {
  const { width } = useWindowDimensions();
  const room = useSafeAreaInsets();
  const isFloating = Platform.OS === 'android' || hasLiquidGlass();

  return isFloating ? besideTheTabs(width, room.bottom) : null;
};

export { useBesideTheTabs };
