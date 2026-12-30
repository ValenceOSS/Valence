import type { Me } from "@ValenceContracts/functions/isMyAsk";
import { nameOfAskerFor } from "@ValenceClient/requests/nameOfAskerFor";
import { translateMessage } from "@ValenceI18n/translateMessage";
import { toListMessage } from "@ValenceI18n/toListMessage";
import type { MediaRequest } from "@ValenceContracts/schemas/MediaRequest";

/**
 * Everybody who asked for something, named together, the first asker first.
 *
 * @param request - The request.
 * @returns Their names.
 */
const namesOfAskers = (
  request: Pick<MediaRequest, "requestedBy" | "alsoAskedBy">,
  me: Me | null = null,
): string => {
  const names: [string, ...string[]] = [
    nameOfAskerFor(request.requestedBy, me),
    ...request.alsoAskedBy.map((asker) => nameOfAskerFor(asker, me)),
  ];

  return translateMessage(toListMessage(names));
};

export { namesOfAskers };
