import type { Message } from "./MessageSchema";
import { toMessage } from "./toMessage";

/**
 * Runs several separate reasons together as one message.
 *
 * @param messages - The reasons, in order.
 * @returns The message.
 */
const toReasonsMessage = ([first, second, ...others]: readonly [Message, ...Message[]]): Message =>
  second === undefined
    ? first
    : toMessage("common.list.andAlso", { first, rest: toReasonsMessage([second, ...others]) });

export { toReasonsMessage };
