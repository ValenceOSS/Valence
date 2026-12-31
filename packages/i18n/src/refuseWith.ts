import type { RefusalBody } from "@ValenceI18n/RefusalBody";
import type { Message } from "@ValenceI18n/MessageSchema";

/**
 * The body a server answers with when it refuses for a reason it already holds as a message,
 * such as a problem a download client reported.
 *
 * @param message - Why it refuses.
 */
const refuseWith = (message: Message): RefusalBody => ({
  error: message.message,
  code: message.code,
  values: message.values,
});

export { refuseWith };
