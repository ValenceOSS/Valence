import { toMessage } from "./toMessage";
import type { RefusalBody } from "./RefusalBody";
import type { CountedKey } from "./CountedKey";
import type { MessageValues } from "./MessageSchema";
import type { StringKey } from "./StringKey";

/**
 * The body a server answers with when it refuses: the English under `error`, where every client
 * has always read it, with the code and values beside it to translate it by.
 *
 * @param key - Which words.
 * @param values - What fills the gaps in them.
 */
const refuse = (
  key: StringKey | CountedKey,
  values: MessageValues = {},
): RefusalBody & { code: string } => ({
  error: toMessage(key, values).message,
  code: key,
  values,
});

export { refuse };
