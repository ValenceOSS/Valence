import { createContext } from 'react';
import type { ToggleGroupSetting } from './ToggleGroup.types';

const ToggleGroupContext = createContext<ToggleGroupSetting | null>(null);

export { ToggleGroupContext };
