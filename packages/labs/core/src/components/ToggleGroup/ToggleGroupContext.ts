import { createContext } from "react";
import type { ToggleGroupSetting } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroup.types";

const ToggleGroupContext = createContext<ToggleGroupSetting | null>(null);

export { ToggleGroupContext };
