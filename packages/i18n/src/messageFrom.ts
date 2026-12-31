import type { Message } from "@ValenceI18n/MessageSchema";
import type { RefusalBody } from "@ValenceI18n/RefusalBody";

/**
 * Reads a server's refusal as the message it gave.
 *
 * @param body - The body of the refusal.
 * @returns The message.
 */
const messageFrom = ({ error, code, values }: RefusalBody): Message => ({
  code,
  message: error,
  values,
});

export { messageFrom };
