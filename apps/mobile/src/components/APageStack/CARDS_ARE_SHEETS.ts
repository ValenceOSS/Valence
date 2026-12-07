import { Platform } from 'react-native';

const CARDS_ARE_SHEETS = Platform.OS === 'ios';

export { CARDS_ARE_SHEETS };
