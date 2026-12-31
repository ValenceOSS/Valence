import { useSyncExternalStore } from "react";
import { THE_CARRIED } from "@ValenceMobile/carrying/THE_CARRIED";
import type { TheCarriedNow } from "@ValenceMobile/carrying/makeTheCarried.types";

/**
 * Who draws each carried thing right now, read so that the places on screen and the layer above
 * them change together, in the same moment, whenever it changes.
 *
 * @returns Who draws what.
 */
const useTheCarried = (): TheCarriedNow =>
  useSyncExternalStore(THE_CARRIED.listen, THE_CARRIED.now);

export { useTheCarried };
