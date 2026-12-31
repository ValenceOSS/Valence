import { createContext } from "react";
import type { Shell } from "@ValenceClient/shell/shell.types";

const shellContext = createContext<Shell | null>(null);

export { shellContext };
