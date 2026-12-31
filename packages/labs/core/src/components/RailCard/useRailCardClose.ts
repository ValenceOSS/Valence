import { useContext } from "react";
import { RailCardClose } from "@ValenceLabs/core/components/RailCard/RailCardClose";

/** Folds away the opened card these details are inside, as after a choice that takes it off its row. */
const useRailCardClose = (): (() => void) => useContext(RailCardClose);

export { useRailCardClose };
