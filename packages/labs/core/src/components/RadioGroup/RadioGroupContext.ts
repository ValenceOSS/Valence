import { createContext } from "react";
import type { RadioLook } from "@ValenceLabs/core/components/RadioGroup/RadioGroup.types";

const RadioGroupContext = createContext<RadioLook>("plain");

export { RadioGroupContext };
