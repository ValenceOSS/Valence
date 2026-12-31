import type { CountedKey } from "./CountedKey";
import { i18n } from "./i18n";
import type { Message } from "./MessageSchema";
import type { StringKey } from "./StringKey";
import { t } from "./t";
import { wordsFor } from "./wordsFor";

/**
 * Whether this app's own strings hold a key a server sent.
 *
 * @param code - The key the server sent.
 * @param count - How many were counted, for a counted string.
 */
const isKnown = (code: string, count: number | undefined): code is StringKey | CountedKey =>
  i18n.exists(code, count === undefined ? {} : { count });

/**
 * Translates something a server said into the language being spoken, from this app's own strings
 * where it knows the key, and in the server's English where it does not: text that came from
 * elsewhere, or a newer server.
 *
 * @param message - What the server said.
 * @returns The words to show.
 */
const translateMessage = (message: Message): string => {
  const { code } = message;
  const { count } = message.values;
  const counted = typeof count === "number" ? count : undefined;

  if (code === null || !isKnown(code, counted)) {
    return message.message;
  }

  return t(code, {
    ...wordsFor(message.values, translateMessage),
    defaultValue: message.message,
  });
};

export { translateMessage };
