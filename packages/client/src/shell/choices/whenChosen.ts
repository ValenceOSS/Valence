import { choiceListeners } from "@ValenceClient/shell/choices/choiceListeners";
import type { StoredChoice } from "@ValenceClient/shell/choices/StoredChoice";

/**
 * Watches one of this device's choices for a new answer.
 *
 * @param choice - Which choice.
 * @param listener - Told whenever it is answered.
 * @returns A way to stop watching.
 */
const whenChosen = <T extends string>(choice: StoredChoice<T>, listener: () => void) => {
  const watching = choiceListeners.get(choice.key) ?? new Set<() => void>();

  watching.add(listener);
  choiceListeners.set(choice.key, watching);

  return () => {
    watching.delete(listener);
  };
};

export { whenChosen };
