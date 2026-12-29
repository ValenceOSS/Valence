import type { Message, MessageValues } from './MessageSchema';
import type { StringKey } from './StringKey';
import type { CountedKey } from './CountedKey';
import { t } from './t';
import { wordsFor } from './wordsFor';

/**
 * Holds something a server tells a person, to store or to send: its key, its English with the gaps
 * filled, and the values, so a client can translate it again. A `count` among the values picks the
 * form for that many.
 *
 * @param key - The string.
 * @param values - What fills its gaps; a value may itself be a message.
 * @returns The message.
 */
const toMessage = (key: StringKey | CountedKey, values: MessageValues = {}): Message => ({
  code: key,
  message: t(
    key,
    wordsFor(values, (inner) => inner.message),
  ),
  values,
});

export { toMessage };
