import type { MessageValues } from "@ValenceI18n/MessageSchema";

/**
 * Turns a message's values into the words that fill its gaps, writing each message inside it by
 * the given means.
 *
 * @param values - The message's values.
 * @param translateInner - Writes a message held inside it.
 * @returns The words for each gap.
 */
const wordsFor = (
  values: MessageValues,
  translateInner: (inner: Exclude<MessageValues[string], string | number>) => string,
): Record<string, string | number> =>
  Object.fromEntries(
    Object.entries(values).map(([name, value]) => [
      name,
      typeof value === "object" ? translateInner(value) : value,
    ]),
  );

export { wordsFor };
