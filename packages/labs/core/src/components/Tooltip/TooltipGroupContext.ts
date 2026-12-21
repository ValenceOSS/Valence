import { createContext } from 'react';
import type { TooltipGroupState } from './Tooltip.types';

const TooltipGroupContext = createContext<TooltipGroupState | null>(null);

export { TooltipGroupContext };
