import { IndexerFailure } from "@ValenceRequests/indexers/IndexerFailure";
import type { Message } from "@ValenceI18n/MessageSchema";

const A_MINUTE = 60_000;

/**
 * A site's browser check that could not be got past. Each one can hold a search up for a minute, so
 * it carries a pause that rests the site's indexer from the first.
 *
 * @param said - What happened.
 * @returns The failure.
 */
const checkFailed = (said: Message): IndexerFailure =>
  new IndexerFailure(said, "CloudflareCheckFailed", { ms: A_MINUTE, isExact: false });

export { checkFailed };
