import { useContext } from "react";
import { ToggleGroupContext } from "@ValenceLabs/core/components/ToggleGroup/ToggleGroupContext";

/** Reads the look of the ToggleGroup a toggle sits in, if any. */
const useToggleGroup = () => useContext(ToggleGroupContext);

export { useToggleGroup };
