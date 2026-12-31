import { createContext } from "react";
import type { TooltipGroupState } from "@ValenceLabs/core/components/Tooltip/Tooltip.types";

const TooltipGroupContext = createContext<TooltipGroupState | null>(null);

export { TooltipGroupContext };
