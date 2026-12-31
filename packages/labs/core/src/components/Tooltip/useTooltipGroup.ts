import { useContext } from "react";
import type { TooltipGroupState } from "@ValenceLabs/core/components/Tooltip/Tooltip.types";
import { TooltipGroupContext } from "@ValenceLabs/core/components/Tooltip/TooltipGroupContext";

/** The shared chip that tooltips inside a TooltipGroup hand their words to, if there is one. */
const useTooltipGroup = (): TooltipGroupState | null => useContext(TooltipGroupContext);

export { useTooltipGroup };
