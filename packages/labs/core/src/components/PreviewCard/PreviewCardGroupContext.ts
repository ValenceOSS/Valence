import { createContext } from "react";
import type { PreviewCardGroupState } from "@ValenceLabs/core/components/PreviewCard/PreviewCard.types";

const PreviewCardGroupContext = createContext<PreviewCardGroupState | null>(null);

export { PreviewCardGroupContext };
