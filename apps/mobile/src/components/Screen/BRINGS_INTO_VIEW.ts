import { createContext } from 'react';
import type { ComponentRef } from 'react';
import type { View } from 'react-native';

const BRINGS_INTO_VIEW = createContext<((view: ComponentRef<typeof View>) => void) | null>(null);

export { BRINGS_INTO_VIEW };
