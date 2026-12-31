import type { Message } from "@ValenceI18n/MessageSchema";

/**
 * Holds text that came from elsewhere, such as a download client or a plugin, as a message that is
 * shown as it came.
 *
 * @param text - The text.
 * @returns The message.
 */
const verbatimMessage = (text: string): Message => ({ code: null, message: text, values: {} });

export { verbatimMessage };
