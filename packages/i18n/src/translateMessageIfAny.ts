import type { Message } from "@ValenceI18n/MessageSchema";
import { translateMessage } from "@ValenceI18n/translateMessage";

/**
 * Translates something a server said, or gives nothing where it said nothing.
 *
 * @param message - What the server said, if anything.
 * @returns The words to show, or null.
 */
const translateMessageIfAny = (message: Message | null | undefined): string | null =>
  message === null || message === undefined ? null : translateMessage(message);

export { translateMessageIfAny };
