import type { Message } from './MessageSchema';
import { toMessage } from './toMessage';
import { verbatimMessage } from './verbatimMessage';

/**
 * Names several things as one message, such as "a, b and c".
 *
 * @param items - The names, or messages, to name.
 * @returns The message.
 */
const toListMessage = ([first, second, ...others]: readonly [
  string | Message,
  ...(string | Message)[],
]): Message => {
  if (second === undefined) {
    return typeof first === 'string' ? verbatimMessage(first) : first;
  }

  return others.length === 0
    ? toMessage('common.list.pair', { first, second })
    : toMessage('common.list.series', { first, rest: toListMessage([second, ...others]) });
};

export { toListMessage };
