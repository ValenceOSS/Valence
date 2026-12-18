import type { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { createContext } from 'react';
import type { TooltipWords } from './Tooltip.types';

type TooltipGroupState = { handle: BaseTooltip.Handle<TooltipWords>; delay: number };

const TooltipGroupContext = createContext<TooltipGroupState | null>(null);

export { TooltipGroupContext };
