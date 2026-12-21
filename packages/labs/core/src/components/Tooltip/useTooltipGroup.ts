import { useContext } from 'react';
import type { TooltipGroupState } from './Tooltip.types';
import { TooltipGroupContext } from './TooltipGroupContext';

/** The shared chip that tooltips inside a TooltipGroup hand their words to, if there is one. */
const useTooltipGroup = (): TooltipGroupState | null => useContext(TooltipGroupContext);

export { useTooltipGroup };
