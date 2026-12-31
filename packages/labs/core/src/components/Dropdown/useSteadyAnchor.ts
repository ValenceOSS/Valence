import { useMemo, type RefObject } from "react";
import { steadyAnchor } from "@ValenceLabs/core/components/Dropdown/steadyAnchor";

/** Keeps one steady anchor for a popup for as long as its trigger's ref stays the same. */
const useSteadyAnchor = (trigger: RefObject<HTMLElement | null>) =>
  useMemo(() => steadyAnchor(trigger), [trigger]);

export { useSteadyAnchor };
