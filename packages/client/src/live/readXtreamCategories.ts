import { sendToLiveTv } from "@ValenceClient/live/sendToLiveTv";
import { XtreamCategoriesSchema } from "@ValenceContracts/schemas/LiveTv";
import type { Sent } from "@ValenceClient/requests/sendToRequests";
import type { XtreamCategories, XtreamLogin } from "@ValenceContracts/schemas/LiveTv";

/**
 * Signs in to an Xtream provider and lists its live categories, before it is added as a source.
 *
 * @param login - The server and the account.
 * @returns The account and its categories, or why the provider would not give them.
 */
const readXtreamCategories = (login: XtreamLogin): Promise<Sent<XtreamCategories | null>> =>
  sendToLiveTv("/xtream/categories", "POST", XtreamCategoriesSchema, login);

export { readXtreamCategories };
