import { createContext } from 'react';
import type { DropdownState } from './DropdownContext.types';

const DropdownContext = createContext<DropdownState | null>(null);

export { DropdownContext };
