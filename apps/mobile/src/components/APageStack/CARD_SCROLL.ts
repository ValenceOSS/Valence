import { createContext } from "react";
import type { ACardScroll } from "@ValenceMobile/components/APageStack/APageStack.types";

const CARD_SCROLL = createContext<ACardScroll | null>(null);

export { CARD_SCROLL };
