import { useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@ValenceClient/shell/useTheme';
import { theThemeToDrawIn } from '@ValenceMobile/theme/theThemeToDrawIn';

/**
 * The clock, signal and battery along the top, drawn to read against the theme chosen in Valence
 * rather than the phone's own: light over a dark page and dark over a light one, even where the two
 * differ, and following the choice as it changes.
 */
const TheStatusBar = () => {
  const scheme = theThemeToDrawIn(useTheme().theme, useColorScheme());

  return <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />;
};

TheStatusBar.displayName = 'TheStatusBar';

export { TheStatusBar };
