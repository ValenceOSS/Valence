import { platformInUse } from "@ValenceClient/platform/installPlatform";
import type { StoredChoice } from "@ValenceClient/shell/choices/StoredChoice";

/**
 * What this device has chosen for one of its choices, or the choice's fallback where nothing was
 * chosen or what was kept is no longer one of its answers.
 *
 * @param choice - Which choice.
 * @returns The answer.
 */
const chosenOf = <T extends string>(choice: StoredChoice<T>): T => {
  const kept = platformInUse().store.read(choice.key);

  return choice.values.find((value) => value === kept) ?? choice.fallback;
};

export { chosenOf };
