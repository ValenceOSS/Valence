import { useCallback, useSyncExternalStore } from "react";
import { chosenOf } from "@ValenceClient/shell/choices/chosenOf";
import { whenChosen } from "@ValenceClient/shell/choices/whenChosen";
import type { StoredChoice } from "@ValenceClient/shell/choices/StoredChoice";

/**
 * What this device has chosen for one of its choices, drawn again whenever it is answered anew.
 *
 * @param choice - Which choice.
 * @returns The answer.
 */
const useStoredChoice = <T extends string>(choice: StoredChoice<T>): T => {
  const subscribe = useCallback((told: () => void) => whenChosen(choice, told), [choice]);
  const read = useCallback(() => chosenOf(choice), [choice]);

  return useSyncExternalStore(subscribe, read, read);
};

export { useStoredChoice };
