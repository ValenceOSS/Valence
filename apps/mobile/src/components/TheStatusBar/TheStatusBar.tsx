import { useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@ValenceClient/shell/useTheme';
import { theThemeToDrawIn } from '@ValenceMobile/theme/theThemeToDrawIn';

/**
 * The clock, signal and battery along the top, drawn to read against the theme chosen in Valence
 * rather than the phone's own: light over a dark page and dark over a light one, even where the two
 * differ, and following the choice as it changes. It stays along the top on a folding phone too,
 * rather than in the strip such a phone would run down the side, so every page and sheet keeps
 * the whole width and a sheet starts beneath it, as on any other phone. A book being read asks
 * for the strip back, being drawn around it.
 */
const TheStatusBar = () => {
  const scheme = theThemeToDrawIn(useTheme().theme, useColorScheme());

  return (
    <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} verticalBarBehaviorIOS="disabled" />
  );
};

TheStatusBar.displayName = 'TheStatusBar';

export { TheStatusBar };
