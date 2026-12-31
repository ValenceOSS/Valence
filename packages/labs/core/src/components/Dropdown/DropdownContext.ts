import { createContext } from "react";
import type { DropdownState } from "@ValenceLabs/core/components/Dropdown/DropdownContext.types";

const DropdownContext = createContext<DropdownState | null>(null);

export { DropdownContext };
