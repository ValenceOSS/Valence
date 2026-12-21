import { createContext } from 'react';
import type { SharedValue } from 'react-native-reanimated';

const CARRIED_SCALE = createContext<SharedValue<number> | null>(null);

export { CARRIED_SCALE };
