import { createContext } from 'react';
import type { View } from 'react-native';

const HoldsThePane = createContext<(pane: View | null) => void>(() => {});

export { HoldsThePane };
