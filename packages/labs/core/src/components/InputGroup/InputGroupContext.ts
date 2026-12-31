import { createContext } from "react";
import type { InputGroupState } from "@ValenceLabs/core/components/InputGroup/InputGroupContext.types";

const InputGroupContext = createContext<InputGroupState | null>(null);

export { InputGroupContext };
