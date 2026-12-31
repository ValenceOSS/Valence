import { platformInUse } from "@ValenceClient/platform/installPlatform";
import { choiceListeners } from "@ValenceClient/shell/choices/choiceListeners";
import type { StoredChoice } from "@ValenceClient/shell/choices/StoredChoice";

/**
 * Remembers an answer to one of this device's choices and tells whoever is watching it. The
 * fallback is remembered as nothing, so a device that never moved from it follows any change to
 * it, and an answer that is not one of the choice's is read as the fallback.
 *
 * @param choice - Which choice.
 * @param said - The answer, as a control handed it back.
 */
const chooseFor = <T extends string>(choice: StoredChoice<T>, said: string): void => {
  const { store } = platformInUse();
  const answer = choice.values.find((value) => value === said) ?? choice.fallback;

  if (answer === choice.fallback) {
    store.forget(choice.key);
  } else {
    store.write(choice.key, answer);
  }

  for (const listener of choiceListeners.get(choice.key) ?? []) {
    listener();
  }
};

export { chooseFor };
