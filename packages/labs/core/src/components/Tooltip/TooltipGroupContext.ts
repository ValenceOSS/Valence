import type { Tooltip as BaseTooltip } from '@base-ui/react/tooltip';
import { createContext, useContext } from 'react';
import type { TooltipWords } from './Tooltip.types';

type TooltipGroupState = { handle: BaseTooltip.Handle<TooltipWords>; delay: number };

const TooltipGroupContext = createContext<TooltipGroupState | null>(null);

/** The shared chip that tooltips inside a TooltipGroup hand their words to, if there is one. */
const useTooltipGroup = () => useContext(TooltipGroupContext);

export { TooltipGroupContext, useTooltipGroup };
