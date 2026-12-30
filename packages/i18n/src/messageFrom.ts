import type { Message } from './MessageSchema';
import type { RefusalBody } from './RefusalBody';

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
