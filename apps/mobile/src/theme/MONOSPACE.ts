import { Platform } from 'react-native';

// oxlint-disable-next-line valence/no-hard-coded-strings -- the names of fonts, not words
const MONOSPACE = Platform.select({ ios: 'Menlo', default: 'monospace' });

export { MONOSPACE };
