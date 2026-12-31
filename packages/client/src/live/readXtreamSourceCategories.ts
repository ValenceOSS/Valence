import { sendToLiveTv } from "@ValenceClient/live/sendToLiveTv";
import { XtreamCategoriesSchema } from "@ValenceContracts/schemas/LiveTv";
import type { Sent } from "@ValenceClient/requests/sendToRequests";
import type { XtreamCategories } from "@ValenceContracts/schemas/LiveTv";

/**
 * Lists an Xtream source's live categories, with the ones it keeps.
 *
 * @param id - The source.
 * @returns The account, its categories and the ones kept, or why the provider would not give them.
 */
const readXtreamSourceCategories = (id: string): Promise<Sent<XtreamCategories | null>> =>
  sendToLiveTv(`/sources/${encodeURIComponent(id)}/categories`, "GET", XtreamCategoriesSchema);

export { readXtreamSourceCategories };
