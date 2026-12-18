import { useContext } from 'react';
import { TooltipGroupContext } from './TooltipGroupContext';

/** The shared chip that tooltips inside a TooltipGroup hand their words to, if there is one. */
const useTooltipGroup = () => useContext(TooltipGroupContext);

export { useTooltipGroup };
